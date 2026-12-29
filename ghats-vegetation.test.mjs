import assert from 'node:assert/strict'
import { ghatsGroundHeight, ghatsNoise } from './src/game/world/ghatsPlacement.js'
import { roadFrame, terrainHeight } from './src/game/world/roadProfile.js'
for (const cell of [-100, -1, 0, 1, 100]) {
  assert.equal(ghatsNoise(cell, 17), ghatsNoise(cell, 17))
  assert.ok(ghatsNoise(cell, 17) >= 0 && ghatsNoise(cell, 17) < 1)
}
for (const distance of [0, 97.25, 10000]) {
  for (const offset of [-55, -26, 10, 26, 55]) {
    for (const z of [-4, 0, 128]) {
      const expected = roadFrame(z - distance, distance, 1, 'forest').y + terrainHeight(offset, z, 'forest') - .08
      assert.ok(Math.abs(ghatsGroundHeight(offset, z, distance) - expected) < 1e-9)
    }
  }
  const left = ghatsGroundHeight(22, 128 - 1e-7, distance)
  const right = ghatsGroundHeight(22, 128 + 1e-7, distance)
  assert.ok(Math.abs(left - right) < 1e-5)
}
console.log('Ghats placement is deterministic and terrain-aligned across strip seams')
