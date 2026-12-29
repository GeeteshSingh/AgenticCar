import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { roadFrame } from './roadProfile'
import { ghatsGroundHeight, ghatsNoise } from './ghatsPlacement'
import { nearBillboard } from './billboardClearance'

const SPECS = [
  ['assets/vegetation/jungle-rainforest-tree.glb', 10.5],
  ['assets/vegetation/banyan-tree.glb', 11.5],
  ['assets/vegetation/bamboo-grove-cluster.glb', 8.0],
  ['assets/vegetation/banana-plant-tree.glb', 5.5],
  ['assets/vegetation/tropical_tree.glb', 9.5],
  ['assets/vegetation/shrub_04.glb', 2.6],
  ['assets/props/rocks_mossy_b_rock10.glb', 2.8],
  ['assets/props/indian-tea-stall.glb', 4.2],
  ['assets/props/indian-bus-stand.glb', 4.6],
  ['assets/props/traditional-kerala-house.glb', 6.4],
]

const SLOTS = SPECS.length
const SPACING = 38

function FittedProp({ url, targetHeight }) {
  const gltf = useGLTF(url)
  const obj = useMemo(() => {
    const root = gltf.scene.clone(true)
    const box = new THREE.Box3().setFromObject(root)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const s = size.y > 0.01 ? targetHeight / size.y : 1
    root.scale.setScalar(s)
    root.position.set(-center.x * s, -box.min.y * s, -center.z * s)
    root.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false
        child.receiveShadow = false
      }
    })
    return root
  }, [gltf, targetHeight])
  return <primitive object={obj} />
}

export function GhatsLandmarks({ distanceRef }) {
  const group = useRef()
  useFrame(() => {
    if (!group.current) return
    const distance = distanceRef.current || 0
    const origin = Math.floor(distance / SPACING)
    for (let i = 0; i < SLOTS; i++) {
      const slot = origin + i - 2
      const poolIndex = ((slot % SLOTS) + SLOTS) % SLOTS
      const child = group.current.children[poolIndex]
      if (!child) continue
      const globalZ = slot * SPACING
      const z = globalZ - distance
      const side = slot % 2 ? 1 : -1
      const isBuilding = (poolIndex % SPECS.length) >= 7
      const offset = side * (isBuilding ? 15.5 : 13 + ghatsNoise(slot, 31) * 18)
      const frame = roadFrame(z, distance, 1, 'forest')
      const y = ghatsGroundHeight(offset, globalZ, distance)
      child.visible = !nearBillboard(globalZ) && z > -40 && z < 340
      child.position.set(frame.x + offset, y - (isBuilding ? 0.15 : 0.25), z)
      child.rotation.y = isBuilding ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : ghatsNoise(slot, 73) * Math.PI * 2
    }
  })
  return <group ref={group}>
    {Array.from({ length: SLOTS }, (_, index) => {
      const [file, height] = SPECS[index % SPECS.length]
      return <group key={index}>
        <Suspense fallback={null}>
          <FittedProp url={`${import.meta.env.BASE_URL}${file}`} targetHeight={height} />
        </Suspense>
      </group>
    })}
  </group>
}
