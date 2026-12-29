import { roadFrame, terrainHeight } from './roadProfile.js'

const widths = [-320, -180, -100, -55, -26, -10, 10, 26, 55, 100, 180, 320]
export function ghatsNoise(cell, salt) {
  let n = Math.imul(cell ^ salt, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// Match the highway strip's triangular interpolation rather than the underlying
// continuous height function, so roots sit on the actual rendered terrain.
export function ghatsGroundHeight(offset, globalZ, distance) {
  let i = 0
  while (i < widths.length - 2 && offset > widths[i + 1]) i++
  const left = widths[i], right = widths[i + 1]
  const x = Math.max(0, Math.min(1, (offset - left) / (right - left)))
  const z0 = Math.floor(globalZ / 4) * 4, z = (globalZ - z0) / 4
  const y0 = roadFrame(z0 - distance, distance, 1, 'forest').y - 0.08
  const y1 = roadFrame(z0 + 4 - distance, distance, 1, 'forest').y - 0.08
  const a = y0 + terrainHeight(left, z0, 'forest'), b = y0 + terrainHeight(right, z0, 'forest')
  const c = y1 + terrainHeight(left, z0 + 4, 'forest'), d = y1 + terrainHeight(right, z0 + 4, 'forest')
  return x + z <= 1 ? a * (1 - x - z) + b * x + c * z : d * (x + z - 1) + b * (1 - z) + c * (1 - x)
}
