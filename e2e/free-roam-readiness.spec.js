import { test, expect, dismissHint } from './fixture.js'

test('pause works while the free-roam world is still loading', async ({ page }) => {
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route(/\/(?:src\/game\/world\/FreeRoamWorld\.jsx|assets\/FreeRoamWorld-[^/]+\.js)(?:\?.*)?$/, async route => {
    await gate
    await route.continue().catch(() => {})
  })
  try {
    await page.goto('/')
    await dismissHint(page)
    await page.getByRole('button', { name: 'Thar Free Roam (beta)' }).click()
    await page.getByRole('button', { name: /Start free drive/i }).click()
    await expect(page.getByLabel('Driving instruments')).toBeVisible({ timeout: 45000 })
    await expect(page.getByText('Loading free roam…')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByText('Take a breath.')).toBeVisible()
    release()
    await expect(page.getByText('Loading free roam…')).toBeHidden({ timeout: 60000 })
    await page.getByRole('button', { name: 'Resume driving' }).click()
    await expect(page.getByText('Take a breath.')).toBeHidden()
  } finally {
    release()
  }
})
