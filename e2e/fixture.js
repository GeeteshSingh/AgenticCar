import { test as base, expect } from '@playwright/test'
const expectedFailures = new WeakMap()
export function allowBlockedRequest(page, pattern) {
  const patterns = expectedFailures.get(page) || []
  patterns.push(pattern)
  expectedFailures.set(page, patterns)
}
export const test = base.extend({
  page: async ({ page, browserName }, runFixture) => {
    const errors = []
    const pendingConsole = []
    page.on('pageerror', error => {
      const patterns = expectedFailures.get(page) || []
      const namedImport = /Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(error.message) && patterns.some(pattern => pattern.test(error.message))
      const webkitImport = browserName === 'webkit' && error.message === 'Importing a module script failed.' && patterns.some(pattern => pattern.test('FreeRoamWorld-test.js'))
      const expected = namedImport || webkitImport
      if (!expected) errors.push(`pageerror: ${error.message}`)
    })
    page.on('console', message => {
      if (message.type() !== 'error') return
      pendingConsole.push((async () => {
        const detail = message.text() === 'JSHandle@object' ? await message.args()[0]?.evaluate(value => String(value)).catch(() => '') : message.text()
        const value = `${detail} ${message.location().url || ''}`
        const patterns = expectedFailures.get(page) || []
        const expected = patterns.some(pattern => pattern.test(value)) && /ERR_FAILED|Failed to fetch dynamically imported module|error loading dynamically imported module|status of 404/i.test(value)
        const webkitImport = browserName === 'webkit' && detail === 'TypeError: Importing a module script failed.' && patterns.some(pattern => pattern.test('FreeRoamWorld-test.js') || pattern.test('LiveStats-test.js'))
        const cspNotice = browserName === 'webkit' && /^The Content Security Policy '.+' was delivered in report-only mode, but does not specify a 'report-to'; the policy will have no effect\. Please either add a 'report-to' directive, or deliver the policy via the 'Content-Security-Policy' header\.$/.test(detail)
        if (!expected && !webkitImport && !cspNotice && !/favicon|logo|radioudaan|nrjaudio|THREE\.Clock/i.test(detail)) errors.push(detail)
      })())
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
    await Promise.all(pendingConsole)
    if (page.url() !== 'about:blank') {
      const violations = await page.evaluate(() => window.__cspViolations || []).catch(() => [])
      expect(violations, 'CSP violations').toEqual([])
    }
    expect(errors, 'Unexpected console/page errors').toEqual([])
  },
})
export { expect }
export async function dismissHint(page) { const button=page.getByRole('button',{name:'Got it'}); if(await button.isVisible().catch(()=>false)) await button.click() }
