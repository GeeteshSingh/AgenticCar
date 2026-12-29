import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { WORLD } from '@/game/config/gameConfig'
import { Billboards } from './Billboards'
import { NightLamps } from './NightLamps'
import { RouteLandmarks } from './RouteLandmarks'
import { roadFrame, terrainHeight, WORLD_PALETTES } from './roadProfile'
const GhatsVegetation = lazy(() => import('./GhatsVegetation').then(module => ({ default: module.GhatsVegetation })))
const GhatsLandmarks = lazy(() => import('./GhatsLandmarks').then(module => ({ default: module.GhatsLandmarks })))
const GhatsGuardrails = lazy(() => import('./GhatsLandmarks').then(module => ({ default: module.GhatsGuardrails })))

const LENGTH = 48
const COUNT = 16
const STEPS = 12
const WIDTHS = [-320, -180, -100, -55, -26, -10, 10, 26, 55, 100, 180, 320]
const WATER_WIDTHS = [26, 400]
const TEMP = new THREE.Object3D()
const hash = (n, m) => ((n % m) + m) % m

// Fixed geometry pools; positions are rewritten in place. Adjacent strips
// sample identical absolute coordinates at their seam, including on recycle.
function makeStrip(offsets, steps = STEPS, textured = false) {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array((steps + 1) * offsets.length * 3)
  const indices = []
  for (let z = 0; z < steps; z++) {
    for (let x = 0; x < offsets.length - 1; x++) {
      const a = z * offsets.length + x
      indices.push(a, a + offsets.length, a + 1, a + 1, a + offsets.length, a + offsets.length + 1)
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
  if (textured) geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((steps + 1) * offsets.length * 2), 2).setUsage(THREE.DynamicDrawUsage))
  geometry.setIndex(indices)
  return geometry
}

// A small repeatable aggregate pattern keeps the road material local and avoids
// an additional network request. Coordinates follow the road as it recycles.
function makeSurfaceTexture(seedStart, spread, baseShade) {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = seedStart
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const shade = Math.min(255, baseShade + ((seed >>> 24) % spread))
    pixels.set([shade, shade, shade, 255], i * 4)
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

function makeAsphaltTexture() {
  return makeSurfaceTexture(9173, 32, 205)
}

function writeStrip(geometry, offsets, start, distance, environment, lift, terrain = false, frames) {
  const points = geometry.attributes.position.array
  const uv = geometry.attributes.uv?.array
  for (let i = 0; i <= STEPS; i++) {
    const z = start + i * LENGTH / STEPS
    const frame = frames ? frames[i] : roadFrame(z, distance, 1, environment)
    for (let j = 0; j < offsets.length; j++) {
      const k = (i * offsets.length + j) * 3
      points[k] = frame.x + offsets[j]
      points[k + 1] = frame.y + lift + (terrain ? terrainHeight(offsets[j], distance + z, environment) : 0)
      points[k + 2] = z
      if (uv) {
        const u = (i * offsets.length + j) * 2
        uv[u] = offsets[j] / 8
        uv[u + 1] = (distance + z) / 8
      }
    }
  }
  geometry.attributes.position.needsUpdate = true
  if (uv) geometry.attributes.uv.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}

function LaneStuds({ distanceRef, environment }) {
  const ref = useRef()
  const half = WORLD.roadWidth / 2 - 0.25
  const rows = 30
  const spacing = 12
  useFrame(() => {
    if (!ref.current) return
    const distance = distanceRef.current || 0
    const startSlot = Math.floor(distance / spacing) - 2
    let idx = 0
    for (let r = 0; r < rows; r++) {
      const z = (startSlot + r) * spacing - distance
      const frame = roadFrame(z, distance, 1, environment)
      for (const offset of [-half, 0, half]) {
        TEMP.position.set(frame.x + offset, frame.y + 0.045, z)
        TEMP.rotation.set(0, frame.heading || 0, 0)
        TEMP.scale.set(0.14, 0.04, 0.18)
        TEMP.updateMatrix()
        ref.current.setMatrixAt(idx++, TEMP.matrix)
      }
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[null, null, rows * 3]} frustumCulled={false}>
    <boxGeometry args={[1, 1, 1]} />
    <meshBasicMaterial color="#fde68a" toneMapped={false} />
  </instancedMesh>
}

export function EndlessHighway({ scrollRef, distanceRef, settings = {} }) {
  const travelled = useRef(0)
  const trees = useRef()
  const trunks = useRef()
  const rocks = useRef()
  const environment = settings.environment || 'countryside'
  const palette = WORLD_PALETTES[environment] || WORLD_PALETTES.countryside
  const asphalt = useMemo(() => makeAsphaltTexture(), [])
  const groundTex = useMemo(() => makeSurfaceTexture(4421, 36, 212), [])
  const shoulderTex = useMemo(() => makeSurfaceTexture(7719, 44, 198), [])
  const materials = useMemo(() => ({
    ground: new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }),
    shoulder: new THREE.MeshStandardMaterial({ map: shoulderTex, roughness: 1 }),
    road: new THREE.MeshStandardMaterial({ color: '#414a52', map: asphalt, roughness: 0.98 }),
    white: new THREE.MeshBasicMaterial({ color: '#e6e5ce' }),
    yellow: new THREE.MeshBasicMaterial({ color: '#efcc81' }),
    water: new THREE.MeshStandardMaterial({ color: '#559ba9', roughness: 0.35, metalness: 0.2 }),
  }), [asphalt, groundTex, shoulderTex])
  useEffect(() => {
    materials.ground.color.set(palette.ground)
    materials.shoulder.color.set(palette.shoulder)
    const wet = settings.weather === 'rain'
    materials.road.roughness = wet ? 0.22 : 0.98
    materials.road.metalness = wet ? 0.35 : 0
    materials.road.envMapIntensity = wet ? 1.8 : 1
    materials.road.needsUpdate = true
  }, [materials, palette, settings.weather])
  useEffect(() => {
    let active = true
    const loaded = []
    const loader = new THREE.TextureLoader()
    for (const [file, property] of [['diff', 'map'], ['normal', 'normalMap'], ['rough', 'roughnessMap']]) {
      loader.load(`${import.meta.env.BASE_URL}assets/textures/asphalt-01/${file}.webp`, (texture) => {
        if (!active) { texture.dispose(); return }
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        if (property === 'map') {
          texture.colorSpace = THREE.SRGBColorSpace
          materials.road.color.set('#ffffff')
        }
        loaded.push(texture)
        materials.road[property] = texture
        materials.road.needsUpdate = true
      })
    }
    materials.road.normalScale.set(0.45, 0.45)
    return () => { active = false; loaded.forEach((texture) => texture.dispose()) }
  }, [materials])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  useEffect(() => () => asphalt.dispose(), [asphalt])
  useEffect(() => () => groundTex.dispose(), [groundTex])
  useEffect(() => () => shoulderTex.dispose(), [shoulderTex])
  const half = WORLD.roadWidth / 2
  const roadWidths = useMemo(() => [-half, half], [half])
  const shoulderWidths = useMemo(() => [-10, -half, half, 10], [half])
  const strips = useMemo(() => Array.from({ length: COUNT }, () => ({
    ground: makeStrip(WIDTHS, STEPS, true),
    water: makeStrip([26, 400]),
    road: makeStrip([-half, half], STEPS, true),
    shoulder: makeStrip([-10, -half, half, 10], STEPS, true),
    lines: [-half + 0.25, -4, 0, 4, half - 0.25].map((x) => ({ x, offsets: [x - 0.065, x + 0.065], geometry: makeStrip([x - 0.065, x + 0.065]) })),
  })), [half])
  useEffect(() => () => {
    for (const strip of strips) {
      strip.ground.dispose(); strip.road.dispose(); strip.shoulder.dispose(); strip.water.dispose()
      for (const line of strip.lines) line.geometry.dispose()
    }
  }, [strips])

  useFrame((_, dt) => {
    if (distanceRef) travelled.current = distanceRef.current
    else travelled.current += Math.max(0, scrollRef?.current || 0) * Math.min(dt, 0.1)
    const distance = travelled.current
    const base = Math.floor(distance / LENGTH) * LENGTH - distance - LENGTH * 2
    for (let i = 0; i < COUNT; i++) {
      const start = base + i * LENGTH
      const strip = strips[i]
      const frames = Array.from({ length: STEPS + 1 }, (_, row) => roadFrame(start + row * LENGTH / STEPS, distance, 1, environment))
      if (environment === 'coast') writeStrip(strip.water, WATER_WIDTHS, start, distance, environment, -3, false, frames)
      writeStrip(strip.ground, WIDTHS, start, distance, environment, -0.08, true, frames)
      writeStrip(strip.shoulder, shoulderWidths, start, distance, environment, -0.03, false, frames)
      writeStrip(strip.road, roadWidths, start, distance, environment, 0, false, frames)
      for (const line of strip.lines) {
        writeStrip(line.geometry, line.offsets, start, distance, environment, 0.018, false, frames)
        // Turn off alternate quads in lane markers using degenerate triangles.
        if (Math.abs(line.x) !== half - 0.25) {
          const indices = line.geometry.index.array
          for (let row = 0; row < STEPS; row++) {
            const a = row * 2
            const hidden = ((Math.round((distance + start) / 4) + row) % 3 + 3) % 3 === 0
            const k = row * 6
            indices[k] = a
            indices[k + 1] = hidden ? a : a + 2
            indices[k + 2] = hidden ? a : a + 1
            indices[k + 3] = hidden ? a : a + 1
            indices[k + 4] = hidden ? a : a + 2
            indices[k + 5] = hidden ? a : a + 3
          }
          line.geometry.index.needsUpdate = true
        }
      }
    }
    if (!trees.current || !trunks.current || !rocks.current) return
    const low = settings.quality === 'low'
    for (let i = 0; i < 240; i++) {
      const side = i % 2 === 0 ? -1 : 1
      const globalZ = (Math.floor(distance / 8) + Math.floor(i / 2) - 10) * 8
      const z = globalZ - distance
      const frame = roadFrame(z, distance, 1, environment)
      const cell = Math.floor(globalZ / 8)
      const offset = side * (16 + hash(cell * 37, 60))
      const scale = 0.8 + hash(cell * 13, 10) / 10
      const visible = (!low || hash(cell, 3) === 0) && !(environment === 'coast' && side > 0) && !((environment === 'desert' || environment === 'thar_test') && hash(cell, 5) !== 0)
      const y = frame.y + terrainHeight(offset, globalZ, environment)
      const treeHeight = environment === 'coast' ? 7 : (environment === 'desert' || environment === 'thar_test') ? 1.8 : environment === 'forest' ? 5 : environment === 'kashmir' ? 5.5 : 3.5
      if (environment !== 'forest') {
        TEMP.position.set(frame.x + offset, y + scale * treeHeight, z)
        TEMP.rotation.set(0, cell, 0)
        const crownWidth = (environment === 'desert' || environment === 'thar_test') ? 1.25 : environment === 'coast' ? 1.5 : environment === 'forest' ? 1.8 : 1.4
        const crownHeight = (environment === 'desert' || environment === 'thar_test') ? 0.45 : environment === 'coast' ? 0.35 : 1.1
        TEMP.scale.set(visible ? scale * crownWidth : 0, visible ? scale * crownHeight : 0, visible ? scale * crownWidth : 0)
        TEMP.updateMatrix(); trees.current.setMatrixAt(i, TEMP.matrix)
        TEMP.position.y = y + scale * treeHeight / 2
        TEMP.scale.set(visible ? scale * 0.12 : 0, visible ? scale * treeHeight / 2 : 0, visible ? scale * 0.12 : 0)
        TEMP.updateMatrix(); trunks.current.setMatrixAt(i, TEMP.matrix)
      }
      const rockOffset = side * (48 + hash(cell * 19, 220))
      TEMP.position.set(frame.x + rockOffset, frame.y + terrainHeight(rockOffset, globalZ, environment) - 3, z)
      if (environment === 'forest') TEMP.scale.set(0, 0, 0)
      else TEMP.scale.set(7 + hash(cell, 8), (environment === 'desert' || environment === 'thar_test') ? 1 + hash(cell, 3) : 4 + hash(cell, 5), 8 + hash(cell, 5))
      TEMP.updateMatrix(); rocks.current.setMatrixAt(i, TEMP.matrix)
    }
    trees.current.instanceMatrix.needsUpdate = true
    trunks.current.instanceMatrix.needsUpdate = true
    rocks.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <RouteLandmarks distanceRef={distanceRef || travelled} environment={environment} />
      <NightLamps distanceRef={distanceRef || travelled} environment={environment} time={settings.time} cycle={settings.cycle} />
      <Billboards distanceRef={distanceRef || travelled} environment={environment} />
      <LaneStuds distanceRef={distanceRef || travelled} environment={environment} />
      {environment === 'forest' && <>
        <Suspense fallback={null}><GhatsVegetation distanceRef={distanceRef || travelled} quality={settings.quality} /></Suspense>
        <Suspense fallback={null}><GhatsLandmarks distanceRef={distanceRef || travelled} /></Suspense>
        <Suspense fallback={null}><GhatsGuardrails distanceRef={distanceRef || travelled} /></Suspense>
      </>}
      {strips.map((strip, i) => <group key={i}>
        {environment === 'coast' && <mesh geometry={strip.water} material={materials.water} />}
        <mesh geometry={strip.ground} material={materials.ground} receiveShadow />
        <mesh geometry={strip.shoulder} material={materials.shoulder} receiveShadow />
        <mesh geometry={strip.road} material={materials.road} receiveShadow />
        {strip.lines.map((line) => <mesh key={line.x} geometry={line.geometry} material={line.x === 0 ? materials.yellow : materials.white} />)}
      </group>)}
      <instancedMesh ref={trees} args={[null, null, 240]} visible={environment !== 'forest'} frustumCulled={false}>
        {environment === 'coast' ? <PalmCrownGeometry /> : environment === 'kashmir' ? <coneGeometry args={[2.2, 6, 7]} /> : <icosahedronGeometry args={[2.2, 1]} />}<meshStandardMaterial color={palette.foliage} roughness={1} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[null, null, 240]} visible={environment !== 'forest'} frustumCulled={false}>
        <cylinderGeometry args={[1, 1.4, 2, 5]} /><meshStandardMaterial color="#635244" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={rocks} args={[null, null, 240]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={palette.hills} roughness={1} />
      </instancedMesh>

    </group>
  )
}

export default EndlessHighway

function PalmCrownGeometry() {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const vertices = []
    for (let i = 0; i < 7; i++) {
      const angle = i / 7 * Math.PI * 2
      const x = Math.cos(angle) * 3, z = Math.sin(angle) * 3
      const sideX = -Math.sin(angle) * 0.6, sideZ = Math.cos(angle) * 0.6
      vertices.push(0, 0.8, 0, x + sideX, 0, z + sideZ, x * 1.25, -1, z * 1.25,
        0, 0.8, 0, x * 1.25, -1, z * 1.25, x - sideX, 0, z - sideZ)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.computeVertexNormals()
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive object={geometry} attach="geometry" />
}
