import { LIVE_STATS } from '../config/liveStats.js'

export function sessionId() {
  try {
    let id = sessionStorage.getItem('wayfound-live-session')
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('wayfound-live-session', id) }
    return id
  } catch { return null }
}
export function createCounterBackoff(now = Date.now) {
  let until = 0
  return { blocked: () => now() < until, observe: status => { if (status === 429 || status === 503) until = now() + LIVE_STATS.backoffMs } }
}
const counterBackoff = createCounterBackoff()
export async function sendCounter(path, id) {
  if (!id) return false
  if (counterBackoff.blocked()) return 429
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), LIVE_STATS.timeoutMs)
  try {
    const response = await fetch(path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id}), credentials:'omit', signal:controller.signal })
    counterBackoff.observe(response.status)
    return response.status
  } catch { return false } finally { clearTimeout(timer) }
}

// Shared across effect mounts, including React Strict Mode remounts.
export function createHeartbeatScheduler({ send, visible, now, setTimer, clearTimer, subscribe, readLast = () => null, writeLast = () => {} }) {
  let saved = null
  try { saved = readLast() } catch { /* Storage may be disabled. */ }
  let users = 0, last = Number.isFinite(saved) && saved <= now() ? saved : -Infinity, timer, unlisten, backoffUntil = 0
  const schedule = () => {
    clearTimer(timer)
    if (!users) return
    timer = setTimer(() => { tick(false) }, Math.max(1, last + LIVE_STATS.heartbeatMs - now(), backoffUntil - now()))
  }
  const tick = (event) => {
    if (visible() && now() >= backoffUntil && now() - last >= (event ? 25000 : LIVE_STATS.heartbeatMs)) {
      last = now()
      try { writeLast(last) } catch { /* Storage may be disabled. */ }
      void Promise.resolve(send()).then(status => { if (status === 429 || status === 503) { backoffUntil = now() + LIVE_STATS.backoffMs; schedule() } })
    }
    if (users) {
      clearTimer(timer)
      timer = setTimer(() => tick(false), visible() ? Math.max(1, last + LIVE_STATS.heartbeatMs - now(), backoffUntil - now()) : LIVE_STATS.heartbeatMs)
    }
  }
  return () => {
    users++
    if (users === 1) { unlisten = subscribe(() => tick(true)); tick(false) }
    else schedule()
    return () => { if (--users === 0) { clearTimer(timer); unlisten() } }
  }
}

export const mountHeartbeat = createHeartbeatScheduler({
  send: () => sendCounter('/api/hb', sessionId()),
  readLast: () => { const value = sessionStorage.getItem('wayfound-heartbeat-at'); return value === null ? null : Number(value) },
  writeLast: value => sessionStorage.setItem('wayfound-heartbeat-at', String(value)),
  visible: () => !document.hidden,
  now: () => Date.now(),
  setTimer: (fn, delay) => setTimeout(fn, delay),
  clearTimer: timer => clearTimeout(timer),
  subscribe: fn => {
    document.addEventListener('visibilitychange', fn)
    window.addEventListener('focus', fn)
    return () => { document.removeEventListener('visibilitychange', fn); window.removeEventListener('focus', fn) }
  },
})
