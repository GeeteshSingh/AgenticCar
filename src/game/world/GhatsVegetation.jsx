import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { roadFrame } from './roadProfile'
import { ghatsGroundHeight, ghatsNoise } from './ghatsPlacement'
import { nearBillboard } from './billboardClearance'

const temp = new THREE.Object3D()
const leafColor = new THREE.Color()
const maxTrees = 420, maxGrass = 420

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
  useFrame(({ camera }) => {
    if (!bark.current || !leaves.current || !distant.current || !grassRef.current) return
    const distance = distanceRef.current || 0, originCell = Math.floor(distance / 8), low = quality === 'low'
    let near = 0, far = 0, count = 0
    for (let i = 0; i < maxTrees; i++) {
      const side = i % 2 ? 1 : -1, cell = originCell + Math.floor(i / 2) - 10
      if (low && ghatsNoise(cell, side * 101) < .2) continue
      const globalZ = cell * 8 + ghatsNoise(cell, side * 17) * 7
      const z = globalZ - distance
      if (z < -45 || z > 390) continue
      const offset = side * (15 + ghatsNoise(cell, side * 43) * 62)
      if (Math.abs(offset) < 26 && nearBillboard(globalZ)) continue
      const frame = roadFrame(z, distance, 1, 'forest')
      const y = ghatsGroundHeight(offset, globalZ, distance)
      const scale = 6.2 + ghatsNoise(cell, side * 71) * 4.4
      const variant = ghatsNoise(cell, side * 211)
      temp.position.set(frame.x + offset, y, z)
      temp.rotation.set(0, ghatsNoise(cell, side * 89) * Math.PI * 2, 0)
      temp.scale.set(scale * (variant > .7 ? 1.25 : 1), scale, scale * (variant > .7 ? 1.25 : 1))
      if (z < (low ? 75 : 130)) {
        temp.updateMatrix(); bark.current.setMatrixAt(near, temp.matrix); leaves.current.setMatrixAt(near, temp.matrix)
        if (variant < .18) leafColor.set('#9c8648')
        else if (variant > .65) leafColor.set('#2c5230')
        else leafColor.set('#4c7542')
        leaves.current.setColorAt(near, leafColor)
        near++
      } else {
        // The card was rendered from the supplied model and cropped to its silhouette.
        temp.position.y += scale * .36
        temp.rotation.set(0, Math.atan2(camera.position.x - temp.position.x, camera.position.z - temp.position.z), 0)
        temp.scale.set(scale * .56, scale * .70, 1)
        temp.updateMatrix(); distant.current.setMatrixAt(far++, temp.matrix)
      }
    }
    for (let i = 0; i < maxGrass; i++) {
      const side = i % 2 ? 1 : -1, cell = Math.floor(distance / 3) + Math.floor(i / 2) - 8
      if (low && ghatsNoise(cell, side * 197) < .2) continue
      const globalZ = cell * 3 + ghatsNoise(cell, side * 127) * 2.6, z = globalZ - distance
      if (z < -20 || z > 130) continue
      const offset = side * (9.8 + ghatsNoise(cell, side * 139) * 16)
      const frame = roadFrame(z, distance, 1, 'forest')
      temp.position.set(frame.x + offset, ghatsGroundHeight(offset, globalZ, distance), z)
      temp.rotation.set(0, ghatsNoise(cell, side * 151) * Math.PI * 2, 0)
      temp.scale.setScalar(3.0 + ghatsNoise(cell, side * 163) * 2.5)
      temp.updateMatrix(); grassRef.current.setMatrixAt(count++, temp.matrix)
    }
    bark.current.count = leaves.current.count = near; distant.current.count = far; grassRef.current.count = count
    for (const mesh of [bark.current, leaves.current, distant.current, grassRef.current]) mesh.instanceMatrix.needsUpdate = true
    if (leaves.current.instanceColor) leaves.current.instanceColor.needsUpdate = true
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
