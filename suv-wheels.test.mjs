import assert from 'node:assert/strict'
import { updateSUVWheels } from './src/game/player/suvWheels.js'
const wheels = [true, true, false, false].map(front => ({ front, spin: { rotation: { x: 0 } }, steer: { rotation: { y: 0 } } }))
const angle = updateSUVWheels(wheels, 0, 36, 1, 0.05, true)
assert.ok(angle > 0)
assert.equal(wheels[0].spin.rotation.x, angle)
assert.ok(wheels[0].steer.rotation.y > 0)
assert.equal(wheels[2].steer.rotation.y, 0)
assert.equal(updateSUVWheels(wheels, angle, 36, 0, 0.05, false), angle)
assert.ok(updateSUVWheels(wheels, angle, -36, -1, 0.05, true) < angle)
console.log('SUV wheel spin, steering, pause and reverse passed')
