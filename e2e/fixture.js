import { test as base, expect } from '@playwright/test'
export const test = base.extend({
  page: async ({ page }, runFixture) => {
    const errors = []
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
    page.on('console', message => { if (message.type() === 'error' && !/favicon|logo|radioudaan|nrjaudio|THREE\.Clock/i.test(message.text())) errors.push(message.text()) })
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
