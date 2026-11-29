import assert from 'node:assert/strict'
import { formatLiveStats, loadLiveStats } from './src/config/liveStats.js'
import { createPresence, recordStart, DEDUPE_MS } from './worker/liveStatsLogic.js'
assert.equal(formatLiveStats(null), null)
assert.equal(formatLiveStats({online:-1,total:0}), null)
assert.equal(formatLiveStats({online:2,total:99}), 'Be one of the first drivers')
assert.equal(formatLiveStats({online:3,total:100}), '3 online · 100 driving sessions started')
assert.equal(formatLiveStats({online:123456,total:100000}), '1,23,456 online · 1,00,000 driving sessions started')
assert.equal(formatLiveStats({online:NaN,total:10}), null)
assert.equal(await loadLiveStats(async () => { throw new Error('offline') }), null)
assert.equal(await loadLiveStats(async () => ({ok:false})), null)
assert.equal(await loadLiveStats(async () => ({ok:true,headers:{get:()=> 'text/html'}})), null)
let presenceClock = 0, lastPurge = null, writes = 0, purges = 0
const rows = new Map()
const presenceStore = {
  get: hash => rows.get(hash) ?? null,
  put: (hash, time) => { writes++; rows.set(hash, time) },
  countAfter: cutoff => [...rows.values()].filter(time => time > cutoff).length,
  lastPurge: () => lastPurge,
  purge: cutoff => { purges++; for (const [hash,time] of rows) if (time <= cutoff) rows.delete(hash) },
  setLastPurge: time => { lastPurge = time },
}
const hash = 'a'.repeat(64), presence = createPresence(presenceStore, () => presenceClock)
assert.equal(presence.beat(hash), true)
presenceClock = 16000; assert.equal(createPresence(presenceStore, () => presenceClock).beat(hash), false)
assert.equal(writes, 1); assert.equal(presence.count(), 1)
presenceClock = 90000; assert.equal(presence.count(), 1)
presenceClock = 150000; assert.equal(presence.count(), 0)
presenceClock = 180000; assert.equal(presence.beat(hash), true)
assert.equal(purges, 2)
presenceClock = 200000; assert.equal(presence.beat('b'.repeat(64)), true); assert.equal(purges, 2)
presenceClock = 800000; assert.equal(presence.beat('c'.repeat(64)), true); assert.equal(purges, 3)
assert.deepEqual([...rows.keys()], ['c'.repeat(64)])
assert.equal(DEDUPE_MS, 24 * 60 * 60 * 1000)
const hashes = new Set(); let total = 0, purgeCutoff

const storage = { transactionSync: fn => fn() }
const sql = { exec: (query, ...args) => {
  if (query.startsWith('DELETE')) purgeCutoff = args[0]
  if (query.startsWith('INSERT OR IGNORE')) { const exists = hashes.has(args[0]); hashes.add(args[0]); return {rowsWritten:exists ? 0 : 1} }
  if (query.startsWith('UPDATE')) total++
  return {rowsWritten:0}
} }
assert.equal(recordStart(storage, sql, 'hash', 100), true)
assert.equal(recordStart(storage, sql, 'hash', 101), false)
assert.equal(total, 1)
assert.equal(purgeCutoff, 101 - DEDUPE_MS)
console.log('Live counter thresholds and formatting passed')

const { handleApi, jsonResponse } = await import('./worker/liveStatsHttp.js')
let called = 0
const env = { LIVE_STATS: { idFromName: () => 'global', get: () => ({ fetch: async () => { called++; return jsonResponse({ ok: true }) } }) } }
const request = (path, options) => new Request('https://example.test' + path, options)
for (const [req, status] of [
  [request('/api/stats', { method:'POST' }), 405],
  [request('/api/hb', { method:'POST', headers:{origin:'https://other.test', 'content-type':'application/json'}, body:'{}' }), 403],
  [request('/api/hb', { method:'POST', body:'{}' }), 415],
  [request('/api/hb', { method:'POST', headers:{'content-type':'application/json'}, body:'{' }), 400],
  [request('/api/hb', { method:'POST', headers:{'content-type':'application/json'}, body:'{}' }), 400],
  [request('/api/hb', { method:'POST', headers:{'content-type':'application/json'}, body:'x'.repeat(201) }), 413],
]) {
  const response = await handleApi(req, env)
  assert.equal(response.status, status)
  assert.match(response.headers.get('content-type'), /^application\/json/)
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('access-control-allow-origin'), null)
}
assert.equal(called, 0)

assert.equal((await handleApi(request('/api/stats'), { ...env, LIVE_STATS_ENABLED:'false' })).status, 404)
assert.equal(called, 0)

const { createHeartbeatScheduler } = await import('./src/game/liveStatsClient.js')
let clock = 0, visible = true, listener, heartbeatCount = 0, pendingTimer, timerAt
const mountHeartbeatTest = createHeartbeatScheduler({
  send: async () => { heartbeatCount++; return false }, // includes 429/failure: no retry
  visible: () => visible, now: () => clock,
  setTimer: (fn, ms) => { pendingTimer = fn; timerAt = clock + ms; return fn },
  clearTimer: () => { pendingTimer = null },
  subscribe: fn => { listener = fn; return () => { listener = null } },
})
const firstMount = mountHeartbeatTest()
const secondMount = mountHeartbeatTest()
assert.equal(heartbeatCount, 1)
clock = 1000; visible = false; listener(); visible = true; listener(); listener()
assert.equal(heartbeatCount, 1)
firstMount(); secondMount()
const remount = mountHeartbeatTest()
assert.equal(heartbeatCount, 1)
clock = 25000; listener(); assert.equal(heartbeatCount, 2)
clock = 30000; listener(); assert.equal(heartbeatCount, 2)
assert.equal(timerAt, 85000)
clock = timerAt; pendingTimer(); assert.equal(heartbeatCount, 3)
remount()

const { createStatsPoller } = await import('./src/config/liveStats.js')
let pollClock = 0, pollVisible = true, polls = 0, pollListener, pollTimer, pollAt, finishLoad
const poller = createStatsPoller({
  load: () => { polls++; return new Promise(resolve => { finishLoad = resolve }) },
  visible: () => pollVisible, now: () => pollClock,
  setTimer: (fn, ms) => { pollTimer = fn; pollAt = pollClock + ms; return fn },
  clearTimer: () => { pollTimer = null },
  subscribe: fn => { pollListener = fn; return () => {} },
})
const valuesA = [], valuesB = []
const stopA = poller(value => valuesA.push(value))
const stopB = poller(value => valuesB.push(value))
pollListener(); await Promise.resolve(); assert.equal(polls, 1)
finishLoad({online: 3,total: 100})
await new Promise(resolve => setTimeout(resolve, 0))
assert.deepEqual(valuesA.at(-1), valuesB.at(-1))
pollClock = 5000; pollListener(); assert.equal(polls, 1)
assert.equal(pollAt, 60000)
pollClock = 60000; pollVisible = false; pollTimer(); assert.equal(polls, 1)
pollVisible = true; pollListener(); await Promise.resolve(); assert.equal(polls, 2)
finishLoad(null); await new Promise(resolve => setTimeout(resolve, 0))
assert.equal(pollAt, 360000)
stopA(); stopB()

const { guardFailure } = await import('./worker/liveStatsHttp.js')
const oldError = console.error, logs = []
console.error = code => logs.push(code)
const brokenStorage = { read() { throw new Error('private storage detail') } }
const failed = await guardFailure('DO_REQUEST', () => brokenStorage.read())
console.error = oldError
assert.equal(failed.status, 503)
assert.deepEqual(await failed.json(), {error:'unavailable'})
assert.equal(failed.headers.get('cache-control'), 'no-store')
assert.equal(failed.headers.get('x-content-type-options'), 'nosniff')
assert.deepEqual(logs, ['DO_REQUEST'])

const { createAdmission } = await import('./worker/liveStatsLogic.js')
let admissionClock = 0, admissionState = null, admissionWrites = 0
const admission = createAdmission({
  read: () => admissionState,
  write: value => { admissionState = value; admissionWrites++ },
}, () => admissionClock)
for (let i = 0; i < 1000; i++) assert.equal(admission.accept(true), i < 30 ? 200 : 429)
assert.equal(admissionWrites, 30)
admissionClock = 60000
for (let i = 0; i < 120; i++) assert.equal(admission.accept(false), 200)
assert.equal(admission.accept(false), 429)
admissionState = {minute:1, day:0, newSessions:0, heartbeats:0, writes:40000}
assert.equal(admission.accept(false), 503)
admissionClock = 86400000
assert.equal(admission.accept(false), 200)
let backoffClock = 0, backoffListener, backoffAt, backoffSends = 0
const mountBackoff = createHeartbeatScheduler({ send: async () => { backoffSends++; return 429 }, visible: () => true, now: () => backoffClock, setTimer: (fn, ms) => { backoffAt = backoffClock + ms; return fn }, clearTimer: () => {}, subscribe: fn => { backoffListener = fn; return () => {} } })
const stopBackoff = mountBackoff(); await Promise.resolve()
backoffClock = 30000; backoffListener(); assert.equal(backoffSends, 1)
assert.equal(backoffAt, 300000)
stopBackoff()
const { presenceLimit } = await import('./worker/liveStatsLogic.js')
assert.equal(presenceLimit(true, 1999), 200)
assert.equal(presenceLimit(true, 2000), 429)
assert.equal(presenceLimit(false, 2000), 200)
const { cleanupExpired } = await import('./worker/liveStatsLogic.js')
const expiryRows = [{ last: 0 }, { last: 200000 }], startRows = []
const cleanupStore = {
  deletePresenceBefore: cutoff => { for (let i=expiryRows.length-1;i>=0;i--) if (expiryRows[i].last <= cutoff) expiryRows.splice(i,1) },
  deleteStartsBefore: cutoff => { for (let i=startRows.length-1;i>=0;i--) if (startRows[i] <= cutoff) startRows.splice(i,1) },
  oldestPresence: () => expiryRows.length ? Math.min(...expiryRows.map(x => x.last)) : null,
  oldestStart: () => startRows.length ? Math.min(...startRows) : null,
}
assert.equal(cleanupExpired(cleanupStore, 450000), 650000)
assert.equal(expiryRows.length, 1)
assert.equal(cleanupExpired(cleanupStore, 650000), null)
assert.equal(expiryRows.length, 0)
admission.accountDeletes(17)
assert.equal(admissionState.writes, 55)
let budgetState = null
const budget = createAdmission({read: () => budgetState, write: value => { budgetState = value }}, () => 0)
assert.equal(budget.accept(true), 200)
assert.ok(budgetState.writes >= 4, 'account for presence and admission rows and indexes')
const { guardAlarm } = await import('./worker/liveStatsHttp.js')
let rescheduled = null
console.error = () => {}
const alarmFailure = await guardAlarm({ setAlarm: async time => { rescheduled = time } }, () => 1000, async () => { throw new Error('hidden') })
console.error = oldError
assert.equal(alarmFailure.status, 503)
assert.equal(rescheduled, 61000)
const { createCounterBackoff } = await import('./src/game/liveStatsClient.js')
let sharedClock = 0
const sharedBackoff = createCounterBackoff(() => sharedClock)
sharedBackoff.observe(503)
assert.equal(sharedBackoff.blocked(), true)
sharedClock = 299999; assert.equal(sharedBackoff.blocked(), true)
sharedClock = 300000; assert.equal(sharedBackoff.blocked(), false)
presenceClock = 900000
assert.equal(presence.beat('d'.repeat(64), 850000), true)
assert.equal(rows.get('d'.repeat(64)), 850000)
let storedHeartbeat = 1000, reloadClock = 2000, reloadCalls = 0
const reloadMount = createHeartbeatScheduler({ send: () => { reloadCalls++ }, visible: () => true, now: () => reloadClock, setTimer: () => 1, clearTimer: () => {}, subscribe: () => () => {}, readLast: () => storedHeartbeat, writeLast: value => { storedHeartbeat = value } })
const stopReload = reloadMount()
assert.equal(reloadCalls, 0)
stopReload()
