import { test, expect, dismissHint } from './fixture.js'

test('failed free roam chunk provides retry @slow', async ({ page }) => {
  await page.route('**/assets/FreeRoamWorld-*.js', route => route.abort())
  await page.goto('/'); await dismissHint(page)
  await page.getByRole('button',{name:'Thar Free Roam (beta)'}).click()
  await page.getByRole('button',{name:/Start free drive/i}).click()
  await expect(page.getByText('Could not load this part of the game.')).toBeVisible({timeout:45000})
  await page.unroute('**/assets/FreeRoamWorld-*.js')
  await page.getByRole('button',{name:'Retry (reload page)'}).click()
  await expect(page.getByRole('button',{name:/Start free drive/i})).toBeVisible()
})

test('failed optional counter chunk leaves the menu usable @slow', async ({ page }) => {
  await page.route('**/assets/LiveStats-*.js', route => route.abort())
  await page.goto('/'); await dismissHint(page)
  await expect(page.getByRole('button',{name:/Start free drive/i})).toBeVisible()
})
