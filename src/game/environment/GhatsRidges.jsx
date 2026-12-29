import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

// A fixed, distant backdrop: it never participates in road or collision sampling.
function ridgeGeometry(depth, base, phase) {
  const segments = 80
  const positions = new Float32Array((segments + 1) * 6)
  const indices = []
  for (let i = 0; i <= segments; i++) {
    const x = -700 + i * 17.5
    const height = base + 26 * Math.sin(x / 110 + phase) + 14 * Math.sin(x / 47 + phase * 1.7) + 6 * Math.sin(x / 19 + phase)
    positions.set([x, -65, depth, x, height, depth], i * 6)
    if (i < segments) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function GhatsRidges() {
  const ridges = useMemo(() => [ridgeGeometry(535, 125, 1.1), ridgeGeometry(430, 75, 2.4)], [])
  useEffect(() => () => ridges.forEach(geometry => geometry.dispose()), [ridges])
  return <group>
    <mesh geometry={ridges[0]}><meshStandardMaterial color="#879c97" roughness={1} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={ridges[1]}><meshStandardMaterial color="#577967" roughness={1} side={THREE.DoubleSide} /></mesh>
  </group>
}
