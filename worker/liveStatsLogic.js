import { LIVE_STATS_TIMING } from '../src/config/liveStatsTiming.js'
export const DEDUPE_MS = 24 * 60 * 60 * 1000
export const validSession = id => typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)
export const presenceLimit = (isNew, count) => isNew && count >= LIVE_STATS_TIMING.maxRows ? 429 : 200
export function createAdmission(store, now = Date.now) {
  return {
    accept(isNew, extraWrites = 0) {
      const time = now(), minute = Math.floor(time / 60000), day = Math.floor(time / 86400000)
      const previous = store.read() || {}
      const state = { minute, day, newSessions: previous.minute === minute ? previous.newSessions : 0, heartbeats: previous.minute === minute ? previous.heartbeats : 0, writes: previous.day === day ? previous.writes : 0 }
      if (state.writes + 1 + extraWrites > LIVE_STATS_TIMING.dailyWrites) return 503
      if (state.heartbeats >= LIVE_STATS_TIMING.heartbeatsPerMinute || (isNew && state.newSessions >= LIVE_STATS_TIMING.newPerMinute)) return 429
      state.heartbeats++; if (isNew) state.newSessions++
      state.writes += 1 + extraWrites
      store.write(state)
      return 200
    },
  }
}
// The adapter receives only SHA-256 hashes; callers supply a clock for deterministic tests.
export function createPresence(store, now = Date.now) {
  return {
    beat(hash) {
      const time = now(), previous = store.get(hash)
      if (previous !== null && time - previous < LIVE_STATS_TIMING.minHeartbeatMs) return false
      store.put(hash, time)
      const lastPurge = store.lastPurge()
      if (lastPurge === null || time - lastPurge >= LIVE_STATS_TIMING.purgeIntervalMs) {
        store.purge(time - LIVE_STATS_TIMING.retentionMs)
        store.setLastPurge(time)
      }
      return true
    },
    count() { return store.countAfter(now() - LIVE_STATS_TIMING.presenceMs) },
  }
}
export function recordStart(storage, sql, hash, now) {
  let added = false
  storage.transactionSync(() => {
    sql.exec('DELETE FROM starts WHERE created <= ?', now - DEDUPE_MS)
    const inserted = sql.exec('INSERT OR IGNORE INTO starts (hash,created) VALUES (?,?)', hash, now)
    if (inserted.rowsWritten) { sql.exec('UPDATE counter SET total=total+1 WHERE id=1'); added = true }
  })
  return added
}

