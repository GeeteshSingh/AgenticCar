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
  const ridges = useMemo(() => [ridgeGeometry(535, 132, 1.1), ridgeGeometry(430, 82, 2.4), ridgeGeometry(340, 48, 3.8)], [])
  useEffect(() => () => ridges.forEach(geometry => geometry.dispose()), [ridges])
  return <group>
    <mesh geometry={ridges[0]}><meshStandardMaterial color="#4a6266" roughness={1} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 18, 480]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1400, 120]} />
      <meshBasicMaterial color="#b9c8c4" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={ridges[1]}><meshStandardMaterial color="#2e4a3d" roughness={1} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 8, 385]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1400, 90]} />
      <meshBasicMaterial color="#aebfb9" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={ridges[2]}><meshStandardMaterial color="#233b2e" roughness={1} side={THREE.DoubleSide} /></mesh>
    {[[-280, 175, 490, 95, 22], [-40, 195, 510, 120, 26], [240, 180, 485, 105, 24], [430, 168, 500, 88, 20]].map(([x, y, z, w, h], i) => (
      <mesh key={i} position={[x, y, z]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#f1f5f9" transparent opacity={0.32} depthWrite={false} />
      </mesh>
    ))}
  </group>
}
