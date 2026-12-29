import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '@/stores/useGameStore'
import { updateSUVWheels } from './suvWheels'

// The incoming model is partitioned into a body and four axle-derived wheel meshes.
const wheels = [
  ['wheel_negz_negx', -0.46, -0.381, -0.584, false],
  ['wheel_negz_posx', 0.46, -0.381, -0.584, false],
  ['wheel_posz_negx', -0.46, -0.382, 0.581, true],
  ['wheel_posz_posx', 0.46, -0.382, 0.581, true],
]

export function DesertSUV({ stateRef }) {
  const gltf = useGLTF(`${import.meta.env.BASE_URL}assets/vehicles/desert-suv.glb`)
  const parts = useMemo(() => {
    const body = gltf.scene.getObjectByName('body').clone()
    const wheelGroups = wheels.map(([name, x, y, z, front]) => {
      const steer = new THREE.Group()
      const spin = new THREE.Group()
      const mesh = gltf.scene.getObjectByName(name).clone()
      steer.position.set(x, y, z)
      mesh.position.set(-x, -y, -z)
      mesh.castShadow = true
      spin.add(mesh)
      steer.add(spin)
      return { steer, spin, front }
    })
    body.castShadow = true
    body.receiveShadow = true
    body.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material = child.material.clone()
        child.material.envMapIntensity = 1.2
      }
    })
    return { body, wheelGroups }
  }, [gltf])
  const angle = useRef(0)
  useFrame((_, dt) => {
    const game = useGameStore.getState()
    angle.current = updateSUVWheels(parts.wheelGroups, angle.current, game.speedKmh, stateRef.current.steer, dt, game.phase === 'playing')
  })
  // Fit the model bounds to the existing SUV dimensions; physics stays authoritative.
  return <group position={[0, 0.95, 0]} scale={[1.68, 1.48, 2.13]} dispose={null}>
    <primitive object={parts.body} />
    {parts.wheelGroups.map((wheel, i) => <primitive key={wheels[i][0]} object={wheel.steer} />)}
  </group>
}
