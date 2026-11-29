import { DurableObject } from 'cloudflare:workers'
import { cleanupExpired, createAdmission, createPresence, presenceLimit, recordStart, DEDUPE_MS } from './liveStatsLogic.js'
import { guardAlarm, guardFailure, handleApi, jsonResponse } from './liveStatsHttp.js'
import { LIVE_STATS_TIMING } from '../src/config/liveStatsTiming.js'

export class LiveStats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.storage = ctx.storage; this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS counter (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)')
    this.sql.exec('INSERT OR IGNORE INTO counter (id,total) VALUES (1,0)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS starts (hash TEXT PRIMARY KEY, created INTEGER NOT NULL)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS presence (session_hash TEXT PRIMARY KEY, last_seen INTEGER NOT NULL)')
    this.sql.exec('CREATE INDEX IF NOT EXISTS presence_last_seen ON presence(last_seen)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS presence_meta (id INTEGER PRIMARY KEY, last_purge INTEGER NOT NULL)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS admission (id INTEGER PRIMARY KEY, state TEXT NOT NULL)')
    const sql = this.sql
    this.admission = createAdmission({
      read: () => { const row = sql.exec('SELECT state FROM admission WHERE id=1').toArray()[0]; return row ? JSON.parse(row.state) : null },
      write: state => sql.exec('INSERT INTO admission (id,state) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state', JSON.stringify(state)),
    })
    this.presenceStore = {
      get: hash => sql.exec('SELECT last_seen FROM presence WHERE session_hash = ?', hash).toArray()[0]?.last_seen ?? null,
      put: (hash, time) => sql.exec('INSERT INTO presence (session_hash,last_seen) VALUES (?,?) ON CONFLICT(session_hash) DO UPDATE SET last_seen=excluded.last_seen', hash, time),
      countAfter: cutoff => sql.exec('SELECT COUNT(*) AS count FROM presence WHERE last_seen > ?', cutoff).one().count,
      lastPurge: () => sql.exec('SELECT last_purge FROM presence_meta WHERE id=1').toArray()[0]?.last_purge ?? null,
      purge: cutoff => sql.exec('DELETE FROM presence WHERE last_seen <= ?', cutoff),
      setLastPurge: time => sql.exec('INSERT INTO presence_meta (id,last_purge) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET last_purge=excluded.last_purge', time),
    }
    this.presence = createPresence(this.presenceStore)
  }
  async fetch(request) {
    return guardFailure('DO_REQUEST', async () => {
    const path = new URL(request.url).pathname, now = Date.now()
    if (request.method === 'GET' && path === '/api/stats') {
      const total = this.sql.exec('SELECT total FROM counter WHERE id=1').one().total
      return jsonResponse({online:this.presence.count(), total}, 200, 'public, s-maxage=15')
    }
    if (request.method !== 'POST' || !['/api/hb','/api/start'].includes(path)) return jsonResponse({ error: 'Not found' }, 404)
    const { id } = await request.json()
    if (id && (path === '/api/hb' || path === '/api/start')) {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))
      const hash = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
      const previous = this.presenceStore.get(hash)
      if (path === '/api/start' && this.sql.exec('SELECT 1 FROM starts WHERE hash = ? AND created > ?', hash, now - DEDUPE_MS).toArray().length) return jsonResponse({ ok: true })
      if (path === '/api/hb' || previous === null) {
        if (previous !== null && now - previous < LIVE_STATS_TIMING.minHeartbeatMs) return jsonResponse({ error: 'Rate limited' }, 429)
        if (presenceLimit(previous === null, this.sql.exec('SELECT COUNT(*) AS n FROM presence').one().n) === 429) return jsonResponse({ error: 'Rate limited' }, 429)
        const lastPurge = this.presenceStore.lastPurge()
        const due = lastPurge === null || now - lastPurge >= LIVE_STATS_TIMING.purgeIntervalMs
        const expired = due ? this.sql.exec('SELECT COUNT(*) AS n FROM presence WHERE last_seen <= ?', now - LIVE_STATS_TIMING.retentionMs).one().n : 0
        const status = this.admission.accept(previous === null, expired, path === '/api/start' ? 8 : 4)
        if (status !== 200) return jsonResponse({ error: status === 503 ? 'unavailable' : 'Rate limited' }, status)
        this.presence.beat(hash, now)
        await this.scheduleCleanup()
        if (path === '/api/hb') return jsonResponse({ ok: true })
      } else {
        const status = this.admission.accept(false, 0, 4)
        if (status !== 200) return jsonResponse({ error: status === 503 ? 'unavailable' : 'Rate limited' }, status)
      }
      recordStart(this.storage, this.sql, hash, now, count => this.admission.accountDeletes(count))
      await this.scheduleCleanup()
    }
    return jsonResponse({ ok: true })
    })
  }
  async scheduleCleanup() {
    const p = this.sql.exec('SELECT MIN(last_seen) AS oldest FROM presence').one().oldest
    const s = this.sql.exec('SELECT MIN(created) AS oldest FROM starts').one().oldest
    const deadlines = []
    if (p !== null) deadlines.push(p + LIVE_STATS_TIMING.retentionMs)
    if (s !== null) deadlines.push(s + DEDUPE_MS)
    if (!deadlines.length) return
    const next = Math.min(...deadlines), existing = await this.storage.getAlarm()
    if (existing === null || next < existing) await this.storage.setAlarm(next)
  }
  async alarm() {
    return guardAlarm(this.storage, Date.now, async () => {
      const sql = this.sql
      const next = cleanupExpired({
        deletePresenceBefore: cutoff => this.admission.accountDeletes(sql.exec('DELETE FROM presence WHERE last_seen <= ?', cutoff).rowsWritten),
        deleteStartsBefore: cutoff => this.admission.accountDeletes(sql.exec('DELETE FROM starts WHERE created <= ?', cutoff).rowsWritten),
        oldestPresence: () => sql.exec('SELECT MIN(last_seen) AS oldest FROM presence').one().oldest,
        oldestStart: () => sql.exec('SELECT MIN(created) AS oldest FROM starts').one().oldest,
      }, Date.now())
      if (next !== null) await this.storage.setAlarm(next)
    })
  }
}

export default {
  fetch(request, env) {
    return guardFailure('WORKER_REQUEST', async () => {
    const path = new URL(request.url).pathname
    if (path.startsWith('/api/')) return handleApi(request, env)
    return env.ASSETS.fetch(request)
    })
  },
}
