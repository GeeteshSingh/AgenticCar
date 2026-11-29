import { test, expect } from './fixture.js'
import { randomUUID } from 'node:crypto'

test.describe.configure({ mode: 'serial' })

test('local counter rejects invalid requests and throttles', async ({ request }) => {
  const head = await request.head('/api/stats'); expect(head.status()).toBe(405)
  const bad = await request.post('/api/hb',{headers:{'content-type':'application/json'},data:'{' }); expect(bad.status()).toBe(400)
  const large = await request.post('/api/hb',{headers:{'content-type':'application/json'},data:'x'.repeat(201)}); expect(large.status()).toBe(413)
  const id=randomUUID(), first=await request.post('/api/hb',{data:{id}}), second=await request.post('/api/hb',{data:{id}})
  expect(first.status()).toBe(200); expect(second.status()).toBe(429)
  expect(first.headers()['x-content-type-options']).toBe('nosniff')
})
