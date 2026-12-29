import { test, expect, dismissHint } from './fixture.js'

test('highway loads its road material maps', async ({ page }) => {
  const maps = new Map()
  page.on('response', response => {
    const match = response.url().match(/\/asphalt-01\/(diff|normal|rough)\.webp/)
    if (match) maps.set(match[1], response.status())
  })
  await page.goto('/')
  await dismissHint(page)
  await page.getByRole('button', { name: 'Western Ghats' }).click()
  await page.getByRole('button', { name: /Start free drive/i }).click()
  await expect(page.getByLabel('Driving instruments')).toBeVisible({ timeout: 45000 })
  await expect.poll(() => [...maps.values()], { timeout: 45000 }).toHaveLength(3)
  expect([...maps.values()]).toEqual([200, 200, 200])
})
