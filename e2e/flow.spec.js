import { test, expect, dismissHint } from './fixture.js'
import { mkdirSync } from 'node:fs'

test('drive, keyboard and pause flow @slow', async ({ page }, testInfo) => {
  await page.goto('/'); await dismissHint(page)
  await page.getByRole('button',{name:'Thar Free Roam (beta)'}).click()
  await page.getByRole('button',{name:/Start free drive/i}).click()
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(page.getByLabel('Driving instruments')).toBeVisible({timeout:45000})
  for (const width of [320,390,768,1366,1920]) { await page.setViewportSize({width,height:width < 800 ? 844 : 768}); mkdirSync('e2e-artifacts',{recursive:true}); await page.screenshot({path:`e2e-artifacts/hud-${testInfo.project.name}-${width}.png`}) }
  await page.keyboard.press('Control+m')
  await expect(page.getByRole('dialog',{name:'Road map'})).toHaveCount(0)
  await page.keyboard.press('m')
  await expect(page.getByRole('dialog',{name:'Road map'})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog',{name:'Road map'})).toHaveCount(0)
  for(const key of ['r','h','c','p','1']) await page.keyboard.press(key)
  await page.keyboard.press('Escape')
  await expect(page.getByText('Take a breath.')).toBeVisible()
  await page.getByRole('button',{name:'Resume driving'}).click()
  await expect(page.getByLabel('Driving instruments')).toBeVisible()
})
