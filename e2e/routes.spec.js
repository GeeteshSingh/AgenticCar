import { test, expect, dismissHint } from './fixture.js'

test('each route loads and remains pausable without CSP violations @slow', async ({ page }) => {
  test.setTimeout(180000)
  page.on('dialog', dialog => dialog.accept())
  await page.goto('/'); await dismissHint(page)
  const names=await page.locator('.drive-environments button').allTextContents()
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) {
    await page.getByRole('button',{name,exact:true}).click()
    await page.getByRole('button',{name:/Start free drive/i}).click()
    await expect(page.getByLabel('Driving instruments')).toBeVisible({timeout:45000})
    await expect(page.getByText('Loading free roam…')).toHaveCount(0, {timeout:45000})
    await page.getByLabel('Driving view').focus()
    await page.keyboard.press('Escape'); await expect(page.getByText('Take a breath.')).toBeVisible()
    await page.getByRole('button',{name:'Return to main menu'}).click()
    await expect(page.getByRole('button',{name:/Start free drive/i})).toBeVisible()
  }
})
