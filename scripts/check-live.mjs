import { randomUUID } from 'node:crypto'
const base = process.argv[2]?.replace(/\/$/, ''), safe = process.argv.includes('--safe')
if (!base) { console.error('Usage: node scripts/check-live.mjs <url> [--safe]'); process.exit(2) }
let failures = 0
async function check(name, action, predicate) {
  try { const response = await action(); const ok = await predicate(response); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${response.status}`); if (!ok) failures++; return response }
  catch (error) { failures++; console.log(`FAIL ${name}: ${error.message}`) }
}
const get = path => fetch(base+path, {redirect:'follow',signal:AbortSignal.timeout(10000)})
const head = path => fetch(base+path, {method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(10000)})
const root = await check('root security headers', () => get('/'), r => r.ok && ['x-content-type-options','x-frame-options','permissions-policy'].every(h=>r.headers.has(h)) && (r.headers.has('content-security-policy') || r.headers.has('content-security-policy-report-only')))
const html = root ? await root.text() : '', asset = html.match(/(?:src|href)="(\/assets\/[^"\s]+\.js)"/)?.[1]
await check('stats JSON and security', () => get('/api/stats'), r => r.status===200 && /application\/json/.test(r.headers.get('content-type')||'') && /s-maxage=15/.test(r.headers.get('cache-control')||'') && r.headers.get('x-content-type-options')==='nosniff')
await check('stats HEAD', () => head('/api/stats'), r => r.status===405)
for(const path of ['/privacy','/terms']) await check(path, () => get(path), r => r.status===200 && /text\/html/.test(r.headers.get('content-type')||''))
await check('old brand asset', () => head('/brand/wayfound'), r => r.status===404)
if(asset) await check('hashed asset cache', () => head(asset), r => r.ok && /immutable/.test(r.headers.get('cache-control')||''))
else { console.log('FAIL hashed asset: no main JavaScript found'); failures++ }
if (!safe) {
  const post = body => fetch(base+'/api/hb',{method:'POST',headers:{'content-type':'application/json'},body,signal:AbortSignal.timeout(10000)})
  await check('bad JSON', () => post('{'), r => r.status===400)
  await check('oversized body', () => post('x'.repeat(201)), r => r.status===413)
  const body=JSON.stringify({id:randomUUID()})
  await check('heartbeat', () => post(body), r => r.status===200)
  await check('heartbeat throttle', () => post(body), r => r.status===429)
} else console.log('SKIP write requests (--safe)')
if(failures) process.exitCode=1
