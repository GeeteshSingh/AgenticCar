export function updateSUVWheels(wheels, angle, speed, steer, dt, playing) {
  if (playing) angle += Math.min(Math.max(dt, 0), 0.05) * speed / 3.6 / 0.385
  for (const wheel of wheels) {
    wheel.spin.rotation.x = angle
    if (wheel.front) wheel.steer.rotation.y = (steer || 0) * 0.32
  }
  return angle
}
