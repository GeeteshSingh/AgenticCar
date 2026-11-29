import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

test('static hosting headers retain the expected security policies', () => {
  const headers = readFileSync('public/_headers', 'utf8')
  for (const line of ['X-Content-Type-Options: nosniff', 'Referrer-Policy:', 'X-Frame-Options: DENY', 'Cross-Origin-Opener-Policy: same-origin', 'geolocation=(self)', 'camera=()', 'microphone=()', 'payment=()']) assert.ok(headers.includes(line), line)
  const policy = headers.match(/^\s*Content-Security-Policy-Report-Only:\s*(.+)$/mi)?.[1]
  assert.ok(policy)
  for (const directive of ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "'wasm-unsafe-eval'"]) assert.ok(policy.includes(directive), directive)
  const connect = policy.split(';').find(d => d.trim().startsWith('connect-src '))
  assert.equal(connect.trim(), "connect-src 'self' https://de1.api.radio-browser.info https://nl1.api.radio-browser.info https://at1.api.radio-browser.info")
  const script = policy.split(';').find(d => d.trim().startsWith('script-src '))
  assert.ok(script)
  assert.doesNotMatch(script, /'unsafe-eval'|'unsafe-inline'/)
})

test('source avoids dangerous HTML injection primitives and external scripts', () => {
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])
  for (const file of walk('src').filter(f => /\.[cm]?[jt]sx?$/.test(f))) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /dangerouslySetInnerHTML|\binnerHTML\s*=|\bdocument\.write\s*\(|\beval\s*\(/, file)
  }
  assert.doesNotMatch(readFileSync('index.html', 'utf8'), /<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\//i)
})

test('only hashed assets receive immutable caching', () => {
  const headers = readFileSync('public/_headers', 'utf8')
  assert.match(headers, /^\/assets\/\*\s*\n\s+Cache-Control: public, max-age=31536000, immutable\s*$/m)
  assert.doesNotMatch(headers.split('/assets/*')[0], /Cache-Control:/)
})

test('security contact file includes a clearly marked placeholder and expiry', () => {
  const security = readFileSync('public/.well-known/security.txt', 'utf8')
  assert.match(security, /Contact: mailto:EDIT-ME@example\.com/)
  assert.match(security, /Expires: 2027-11-29T00:00:00\.000Z/)
})
