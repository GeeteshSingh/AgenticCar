import { playerVehicle } from '@/game/config/playerVehicles'
import { useSettingsStore } from '@/stores/useSettingsStore'
import * as THREE from 'three'
import { VEHICLE } from '@/game/config/vehicleConfig'

// Chase camera. Smoothly follows a target transform (ref state) with slight
// lag, increases FOV with speed, and adds subtle lateral offset on steering.
// Returns an update(camera, targetState, dt) function.

const OFFSET = new THREE.Vector3(0, 4.2, -9.5) // behind (-z is backward since car faces +z)
const LOOK_OFFSET = new THREE.Vector3(0, 1.2, 6)
const BASE_FOV = 60
const MAX_FOV_BONUS = 18

const _desiredPos = new THREE.Vector3()
const _lookTarget = new THREE.Vector3()
const _smoothPos = new THREE.Vector3()
const _smoothLook = new THREE.Vector3()

export function createChaseCamera() {
  const initialized = { current: false }
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  return {
    initialized,
    update(camera, target, dt) {
      if (!target) return
      const vehicle = playerVehicle(useSettingsStore.getState().vehicle)
      const t = Math.min(1, 4.5 * dt) // position smoothing factor

      // Desired camera position relative to car heading
      _desiredPos.set(
        target.lateralX + OFFSET.x + target.steer * 1.2,
        Math.max(OFFSET.y, vehicle.height + 2),
        -Math.max(-OFFSET.z, vehicle.length * 1.6),
      )
      _lookTarget.set(
        target.lateralX + (target.lookX || 0) + LOOK_OFFSET.x,
        LOOK_OFFSET.y + (target.lookY || 0),
        LOOK_OFFSET.z + 2,
      )

      if (!initialized.current) {
        _smoothPos.copy(_desiredPos)
        _smoothLook.copy(_lookTarget)
        initialized.current = true
      } else {
        _smoothPos.lerp(_desiredPos, t)
        _smoothLook.lerp(_lookTarget, Math.min(1, 6 * dt))
      }

      camera.position.copy(_smoothPos)
      camera.lookAt(_smoothLook)

      // Speed-based FOV
      const settings = useSettingsStore.getState()
      const reduced = settings.reduceEffects || reducedMotion?.matches
      const factor = reduced ? 0 : settings.quality === 'low' ? 0.5 : settings.quality === 'high' ? 1 : .75
      const fovBonus = Math.min(1, Math.abs(target.speed) / VEHICLE.maxSpeed) * MAX_FOV_BONUS * factor
      camera.fov += (BASE_FOV + fovBonus - camera.fov) * Math.min(1, 3 * dt)
      camera.updateProjectionMatrix()
    },
    reset() {
      initialized.current = false
    },
  }
}
