import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { roadFrame } from './roadProfile'
import { ghatsGroundHeight, ghatsNoise } from './ghatsPlacement'

const temp = new THREE.Object3D()
const maxTrees = 240, maxGrass = 192

export function GhatsVegetation({ distanceRef, quality }) {
  const tree = useGLTF(`${import.meta.env.BASE_URL}assets/vegetation/pachira-b.glb`)
  const grass = useGLTF(`${import.meta.env.BASE_URL}assets/vegetation/grass.glb`)
  const cardSource = useLoader(THREE.TextureLoader, `${import.meta.env.BASE_URL}assets/vegetation/pachira-card.png`)
  const card = useMemo(() => { const texture = cardSource.clone(); texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true; return texture }, [cardSource])
  const bark = useRef(), leaves = useRef(), distant = useRef(), grassRef = useRef()
  const treeBark = tree.scene.getObjectByName('bark'), treeLeaves = tree.scene.getObjectByName('leaves')
  const grassMesh = useMemo(() => { let found; grass.scene.traverse(child => { if (child.isMesh && !found) found = child }); return found }, [grass])
  const grassGeometry = useMemo(() => { grassMesh.updateMatrix(); return grassMesh.geometry.clone().applyMatrix4(grassMesh.matrix) }, [grassMesh])
  const grassMaterial = useMemo(() => { const material = grassMesh.material.clone(); material.transparent = false; material.alphaTest = .45; material.side = THREE.DoubleSide; return material }, [grassMesh])
  useEffect(() => () => grassMaterial.dispose(), [grassMaterial])
  useEffect(() => () => grassGeometry.dispose(), [grassGeometry])
  useEffect(() => () => card.dispose(), [card])
  useFrame(() => {
    if (!bark.current || !leaves.current || !distant.current || !grassRef.current) return
    const distance = distanceRef.current || 0, originCell = Math.floor(distance / 8), low = quality === 'low'
    let near = 0, far = 0, count = 0
    for (let i = 0; i < maxTrees; i++) {
      const side = i % 2 ? 1 : -1, cell = originCell + Math.floor(i / 2) - 10
      if (low && ghatsNoise(cell, side * 101) < .45) continue
      const globalZ = cell * 8 + ghatsNoise(cell, side * 17) * 7
      const z = globalZ - distance
      if (z < -45 || z > 390) continue
      const offset = side * (15 + ghatsNoise(cell, side * 43) * 62)
      const frame = roadFrame(z, distance, 1, 'forest')
      const y = ghatsGroundHeight(offset, globalZ, distance)
      const scale = 5.8 + ghatsNoise(cell, side * 71) * 3.4
      temp.position.set(frame.x + offset, y, z)
      temp.rotation.set(0, ghatsNoise(cell, side * 89) * Math.PI * 2, 0)
      temp.scale.setScalar(scale)
      if (z < (low ? 75 : 130)) {
        temp.updateMatrix(); bark.current.setMatrixAt(near, temp.matrix); leaves.current.setMatrixAt(near, temp.matrix); near++
      } else {
        // The card was rendered from the supplied model and cropped to its silhouette.
        temp.position.y += scale * .36
        temp.rotation.set(0, 0, 0)
        temp.scale.set(scale * .56, scale * .70, 1)
        temp.updateMatrix(); distant.current.setMatrixAt(far++, temp.matrix)
      }
    }
    for (let i = 0; i < maxGrass; i++) {
      if (low && i % 2) continue
      const side = i % 2 ? 1 : -1, cell = Math.floor(distance / 3) + Math.floor(i / 2) - 8
      const globalZ = cell * 3 + ghatsNoise(cell, side * 127) * 2.6, z = globalZ - distance
      if (z < -20 || z > 130) continue
      const offset = side * (10.8 + ghatsNoise(cell, side * 139) * 12)
      const frame = roadFrame(z, distance, 1, 'forest')
      temp.position.set(frame.x + offset, ghatsGroundHeight(offset, globalZ, distance), z)
      temp.rotation.set(0, ghatsNoise(cell, side * 151) * Math.PI * 2, 0)
      temp.scale.setScalar(2 + ghatsNoise(cell, side * 163) * 2)
      temp.updateMatrix(); grassRef.current.setMatrixAt(count++, temp.matrix)
    }
    bark.current.count = leaves.current.count = near; distant.current.count = far; grassRef.current.count = count
    for (const mesh of [bark.current, leaves.current, distant.current, grassRef.current]) mesh.instanceMatrix.needsUpdate = true
  })
  return <group>
    <instancedMesh ref={bark} args={[treeBark.geometry, treeBark.material, maxTrees]} count={0} frustumCulled={false} />
    <instancedMesh ref={leaves} args={[treeLeaves.geometry, treeLeaves.material, maxTrees]} count={0} frustumCulled={false} />
    <instancedMesh ref={distant} args={[undefined, undefined, maxTrees]} count={0} frustumCulled={false}>
      <planeGeometry args={[1, 1]} /><meshStandardMaterial map={card} transparent alphaTest={.4} depthWrite side={THREE.DoubleSide} roughness={1} />
    </instancedMesh>
    <instancedMesh ref={grassRef} args={[grassGeometry, grassMaterial, maxGrass]} count={0} frustumCulled={false} />
  </group>
}
