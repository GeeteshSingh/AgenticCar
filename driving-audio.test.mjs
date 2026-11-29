import assert from 'node:assert/strict'
import { engineMix, trafficMix, soundProfile } from './src/game/audio/drivingMix.js'
const idle = engineMix(0, .12, 'playing', 'suv')
assert.ok(idle.frequency >= 80, 'idle fundamental is audible on ordinary speakers')
assert.ok(idle.gain >= .015, 'saved low volume has useful idle output')
assert.ok(engineMix(120, .12, 'playing', 'suv').frequency > idle.frequency)
assert.equal(engineMix(100, 1, 'paused', 'suv').gain, 0)
assert.equal(engineMix(100, 0, 'playing', 'suv').gain, 0)
assert.equal(engineMix(20, 1, 'playing', 'cycle').gain, 0, 'bicycle has no motor')
const vehicles = [{active:true,x:3,z:5,speed:80,direction:-1}, {active:true,x:-3,z:15,speed:50,direction:1}, {active:false,x:0,z:0,speed:80}, {active:true,x:0,z:500,speed:80}]
const nearby = trafficMix(vehicles, 0, 80, .5, 'playing')
assert.equal(nearby.length, 2)
assert.ok(nearby[0].gain > nearby[1].gain)
assert.ok(nearby[0].pan < 0 && nearby[1].pan > 0)
assert.deepEqual(trafficMix(vehicles, 0, 80, .5, 'paused'), [])
assert.ok(trafficMix(Array(30).fill(vehicles[0]),0,80,1,'playing').length <= 3)
console.log('Engine audibility, pause/mute, bicycle and bounded spatial traffic tests passed')

const types = ['suv','truck','cycle','hatch','sedan','auto','bike','bus','pickup']
assert.equal(new Set(types.map(type => soundProfile(type).horn.join(','))).size, 9)
assert.equal(new Set(types.filter(type => type !== 'cycle').map(type => engineMix(60, 1, 'playing', type).frequency)).size, 8)
assert.equal(engineMix(75, 1, 'playing', 'suv', 150).frequency, engineMix(50, 1, 'playing', 'suv', 100).frequency, 'audio follows relative speed')
assert.equal(engineMix(999, 1, 'playing', 'suv', 150).frequency, engineMix(150, 1, 'playing', 'suv', 150).frequency, 'audio progress is capped')

const { createGestureUnlock } = await import('./src/game/audio/gestureUnlock.js')
let attempts = 0, unlocked = false
const unlock = createGestureUnlock(() => { attempts++; return Promise.resolve(true) }, () => { unlocked = true })
assert.equal(attempts, 0)
await unlock(); await unlock()
assert.equal(attempts, 1)
assert.equal(unlocked, true)
const { mock } = await import('node:test')
mock.timers.enable({ apis: ['setTimeout'] })
let scheduledAttempts = 0
const slowUnlock = createGestureUnlock(() => { scheduledAttempts++; return new Promise(resolve => setTimeout(() => resolve(true), 100)) }, () => {})
const pendingA = slowUnlock(), pendingB = slowUnlock()
assert.equal(scheduledAttempts, 1)
mock.timers.tick(100)
assert.equal(await pendingA, true)
assert.equal(await pendingB, true)
mock.timers.reset()
