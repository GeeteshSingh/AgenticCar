import { test, expect, dismissHint, allowBlockedRequest } from './fixture.js'
import { mkdirSync } from 'node:fs'

test('menu, first-run hint, offline and counter @slow', async ({ page }, testInfo) => {
  await page.route('**/api/stats', route => route.fulfill({json:{online:3,total:0},headers:{'access-control-allow-origin':'*'}}))
  const response=await page.goto('/')
  expect(response.status()).toBe(200)
  expect(response.headers()['x-content-type-options']).toBe('nosniff')
  expect(response.headers()['x-frame-options']).toBe('DENY')
  await expect(page).toHaveTitle('WayFound')
  await expect(page.getByRole('dialog',{name:'How to drive'})).toBeVisible()
  await dismissHint(page)
  await expect(page.getByText('3 online')).toBeVisible()
  for (const width of [320,390,768,1366,1920]) {
    await page.setViewportSize({width,height:width < 800 ? 844 : 768})
    mkdirSync('e2e-artifacts',{recursive:true})
    await page.screenshot({path:`e2e-artifacts/menu-${testInfo.project.name}-${width}.png`})
  }
  await page.reload(); await expect(page.getByRole('dialog',{name:'How to drive'})).toHaveCount(0)
  await page.context().setOffline(true)
  await expect(page.getByRole('button',{name:/Start free drive/i})).toBeVisible()
  await page.context().setOffline(false)
})

test('missing API hides counter @slow', async ({ page }) => {
  allowBlockedRequest(page, /\/api\//)
  await page.route('**/api/**', route => route.abort())
  await page.goto('/'); await dismissHint(page)
  await expect(page.getByRole('button',{name:/Start free drive/i})).toBeVisible()
  await expect(page.locator('.live-stats-pill')).toHaveCount(0)
})
