import { test, expect, dismissHint } from './fixture.js'
import { mkdirSync } from 'node:fs'

test('touch controls and map remain usable @slow', async ({ page, isMobile }, testInfo) => {
  test.skip(!isMobile, 'Touch layout is checked by mobile projects')
  await page.goto('/'); await dismissHint(page)
  await page.getByRole('button',{name:'Thar Free Roam (beta)'}).click()
  await page.getByRole('button',{name:/Start free drive/i}).click()
  await expect(page.getByLabel('Driving instruments')).toBeVisible({timeout:45000})
  for (const width of [320,390,768]) {
    await page.setViewportSize({width,height:844})
    const steer=page.getByRole('button',{name:'Steer left'}), controls=page.getByRole('button',{name:'Controls'})
    await expect(steer).toBeVisible(); const box=await steer.boundingBox(); expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44)
    await controls.click(); const respawn=page.getByRole('button',{name:/Respawn/}).first(), map=page.getByRole('button',{name:/^Map/})
    await expect(respawn).toBeVisible(); await expect(map).toBeVisible()
    mkdirSync('e2e-artifacts',{recursive:true}); await page.screenshot({path:`e2e-artifacts/hud-${testInfo.project.name}-${width}.png`})
    await map.click(); await expect(page.getByRole('dialog',{name:'Road map'})).toBeVisible(); await page.getByRole('button',{name:'Close',exact:true}).click()
  }
})
