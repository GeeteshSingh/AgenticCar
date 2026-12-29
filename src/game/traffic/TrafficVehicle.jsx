import { Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const CAR_MODELS = [
  'blue-hatchback-car.glb',
  'cream-hatchback-car.glb',
  'classic-indian-sedan-car.glb',
  'white-taxi-sedan.glb',
  'minivan.glb',
  'blue-hatchback-car.glb',
  'auto-rickshaw.glb',
]
const TRUCK_MODELS = ['indian-decorated-truck.glb', 'indian-state-transport-bus.glb', 'indian-tourist-bus.glb']
for (const file of [...new Set([...CAR_MODELS, ...TRUCK_MODELS])]) {
  useGLTF.preload(`${import.meta.env.BASE_URL}assets/vehicles/traffic/${file}`)
}

function pickModel(id, type) {
  let hash = 0
  const text = String(id || '0')
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  const list = type === 'truck' ? TRUCK_MODELS : CAR_MODELS
  return list[hash % list.length]
}

const MODEL_HEIGHTS = {
  'blue-hatchback-car.glb': 1.45,
  'cream-hatchback-car.glb': 1.45,
  'classic-indian-sedan-car.glb': 1.45,
  'white-taxi-sedan.glb': 1.45,
  'minivan.glb': 1.70,
  'auto-rickshaw.glb': 1.78,
  'indian-decorated-truck.glb': 3.05,
  'indian-state-transport-bus.glb': 3.05,
  'indian-tourist-bus.glb': 3.05,
}

function FittedTrafficModel({ url, modelFile }) {
  const gltf = useGLTF(url)
  const targetHeight = MODEL_HEIGHTS[modelFile] ?? 1.5
  const clone = useMemo(() => {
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
  return <primitive object={clone} />
}

// Merge repeated parts per pooled vehicle so wheels and lights don't each add a draw call.
function mergedBoxes(boxes) {
  const parts = boxes.map(([x, y, z, w, h, l]) => {
    const geometry = new THREE.BoxGeometry(w, h, l)
    geometry.translate(x, y, z)
    return geometry
  })
  const merged = mergeGeometries(parts)
  parts.forEach(geometry => geometry.dispose())
  return merged
}
function wheels(w, l) {
  const parts = []
  for (const x of [-w * .46, w * .46]) for (const z of [-l * .32, l * .32]) {
    const wheel = new THREE.CylinderGeometry(.33, .33, .2, 10)
    wheel.rotateZ(Math.PI / 2); wheel.translate(x, .32, z); parts.push(wheel)
  }
  const merged = mergeGeometries(parts)
  parts.forEach(geometry => geometry.dispose())
  return merged
}
function mutedPaint(hex) {
  const c = new THREE.Color(hex)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  c.setHSL(hsl.h, Math.min(hsl.s, 0.42), Math.min(Math.max(hsl.l, 0.24), 0.62))
  return c.getStyle()
}

export function TrafficVehicle({ vehicleRef }) {
  const w = vehicleRef?.width ?? 2, l = vehicleRef?.length ?? 4, h = vehicleRef?.height ?? 1.4
  const color = vehicleRef?.color ?? '#ef4444', flashed = (vehicleRef?.flash ?? 0) > 0
  const paint = useMemo(() => mutedPaint(color), [color])
  const type = vehicleRef?.type
  const parts = useMemo(() => ({
    wheels: wheels(w, l),
    headlights: mergedBoxes([-1, 1].map(side => [side * w * .32, h * .4, l / 2 + .02, .3, .12, .05])),
    taillights: mergedBoxes([-1, 1].map(side => [side * w * .32, h * .4, -l / 2 - .02, .3, .12, .05])),
  }), [w, l, h])
  useEffect(() => () => { parts.wheels.dispose(); parts.headlights.dispose(); parts.taillights.dispose() }, [parts])
  const truck = type === 'truck'
  const modelFile = pickModel(vehicleRef?.id, type)
  const modelUrl = `${import.meta.env.BASE_URL}assets/vehicles/traffic/${modelFile}`
  const fallback = <>
    <mesh castShadow position={[0, h * .3, 0]}><boxGeometry args={[w, h * .42, l]}/><meshStandardMaterial color={flashed ? '#fff' : paint} metalness={.45} roughness={.35}/></mesh>
    <mesh castShadow position={[0, h * .72, truck ? l * .28 : -l * .04]}><boxGeometry args={[w * .84, h * .43, truck ? l * .24 : l * .5]}/><meshStandardMaterial color="#1d2830" metalness={.6} roughness={.18}/></mesh>
    {truck && <mesh position={[0, h * .66, -l * .14]}><boxGeometry args={[w * .94, h * .7, l * .6]}/><meshStandardMaterial color="#8d9186" roughness={.85}/></mesh>}
    <mesh geometry={parts.wheels}><meshStandardMaterial color="#171c1c" roughness={.9}/></mesh>
    <mesh geometry={parts.headlights}><meshStandardMaterial color="#f7e6c3" emissive="#bd9270" emissiveIntensity={.5}/></mesh>
    <mesh geometry={parts.taillights}><meshStandardMaterial color="#df4133" emissive="#c12f25" emissiveIntensity={.8}/></mesh>
  </>
  return <group>
    <Suspense fallback={fallback}>
      <FittedTrafficModel url={modelUrl} modelFile={modelFile} />
    </Suspense>
  </group>
}
export default TrafficVehicle
