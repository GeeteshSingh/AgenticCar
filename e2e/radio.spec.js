import { test, expect, dismissHint, allowBlockedRequest } from './fixture.js'
import { mkdirSync } from 'node:fs'

test('radio search, failed logo, sheet close and typing @slow', async ({ page }, testInfo) => {
  allowBlockedRequest(page, /broken\.example\.com\/logo\.png/)
  await page.addInitScript(() => { HTMLMediaElement.prototype.play = async function () {} })
  await page.route('**/json/countrycodes**', route => route.fulfill({json:[]}))
  await page.route('**/json/stations/search**', route => route.fulfill({json:[{stationuuid:'12345678-1234-4234-8234-123456789abc',name:'Demo Radio',url_resolved:'https://stream.example.com/live',favicon:'https://broken.example.com/logo.png'}]}))
  await page.route('https://broken.example.com/**', route => route.fulfill({status:404,body:''}))
  await page.goto('/'); await dismissHint(page)
  await page.getByRole('button',{name:'Radio',exact:true}).click()
  const panel=page.getByRole('region',{name:'Internet radio'})
  await expect(panel).toBeVisible()
  const search=page.getByPlaceholder('Search radio stations')
  await search.fill('mcrh1p')
  await expect(search).toHaveValue('mcrh1p')
  await page.getByRole('button',{name:'Find stations'}).click()
  await expect(page.getByText('Demo Radio')).toBeVisible()
  await expect(page.locator('.radio-logo')).toBeVisible()
  for(const width of [320,390,768,1366,1920]) {
    await page.setViewportSize({width,height:width<800?844:768})
    mkdirSync('e2e-artifacts',{recursive:true})
    await page.screenshot({path:`e2e-artifacts/radio-${testInfo.project.name}-${width}.png`})
  }
  await panel.focus(); await page.keyboard.press('Escape'); await expect(panel).toHaveCount(0)
  await page.getByRole('button',{name:'Radio',exact:true}).click()
  await page.getByRole('button',{name:'Close radio'}).click(); await expect(panel).toHaveCount(0)
})
