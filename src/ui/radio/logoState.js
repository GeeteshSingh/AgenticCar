const KEY = 'wayfound-failed-radio-logos'
let saved = []
try { const value = JSON.parse(sessionStorage.getItem(KEY) || '[]'); if (Array.isArray(value)) saved = value.filter(url => typeof url === 'string').slice(-200) } catch { /* Storage may be unavailable. */ }
const failed = new Set(saved)
export const logoAvailable = url => Boolean(url) && !failed.has(url)
export function rememberFailedLogo(url) {
  if (!url) return
  failed.add(url)
  while (failed.size > 200) failed.delete(failed.values().next().value)
  try { sessionStorage.setItem(KEY, JSON.stringify([...failed])) } catch { /* Keep the in-memory fallback. */ }
}
