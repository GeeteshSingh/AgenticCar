import { test as base, expect } from '@playwright/test'
const expectedFailures = new WeakMap()
export function allowBlockedRequest(page, pattern) {
  const patterns = expectedFailures.get(page) || []
  patterns.push(pattern)
  expectedFailures.set(page, patterns)
}
export const test = base.extend({
  page: async ({ page }, runFixture) => {
    const errors = []
    page.on('pageerror', error => {
      const expected = /Failed to fetch dynamically imported module/i.test(error.message) && (expectedFailures.get(page) || []).some(pattern => pattern.test(error.message))
      if (!expected) errors.push(`pageerror: ${error.message}`)
    })
    page.on('console', message => {
      const value = `${message.text()} ${message.location().url || ''}`
      const expected = (expectedFailures.get(page) || []).some(pattern => pattern.test(value)) && /ERR_FAILED|Failed to fetch dynamically imported module|status of 404/i.test(value)
      if (message.type() === 'error' && !expected && !/favicon|logo|radioudaan|nrjaudio|THREE\.Clock/i.test(message.text())) errors.push(message.text())
    })
    await page.route('**/api/hb', route => route.fulfill({status:200,json:{ok:true}}))
    await page.route('**/api/start', route => route.fulfill({status:200,json:{ok:true}}))
    await page.addInitScript(() => {
      window.__cspViolations = []
      window.__audioCreations = []
      document.addEventListener('securitypolicyviolation', e => window.__cspViolations.push({ directive:e.violatedDirective, url:e.blockedURI }))
      for (const name of ['AudioContext','webkitAudioContext']) {
        const Native = window[name]
        if (Native) window[name] = new Proxy(Native, { construct(target, args, newTarget) { window.__audioCreations.push(new Error('AudioContext creation').stack); return Reflect.construct(target, args, newTarget) } })
      }
    })
    await runFixture(page)
    if (page.url() !== 'about:blank') {
      const violations = await page.evaluate(() => window.__cspViolations || []).catch(() => [])
      expect(violations, 'CSP violations').toEqual([])
    }
    expect(errors, 'Unexpected console/page errors').toEqual([])
  },
})
export { expect }
export async function dismissHint(page) { const button=page.getByRole('button',{name:'Got it'}); if(await button.isVisible().catch(()=>false)) await button.click() }
