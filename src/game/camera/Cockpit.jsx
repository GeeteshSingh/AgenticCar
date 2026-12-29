import { useEffect, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { playerVehicle } from '@/game/config/playerVehicles'

const CABIN_THEME = {
  suv:      { dash: '#1f2933', trim: '#7c5338', accent: '#38bdf8', wheel: '#12181f' },
  truck:    { dash: '#2b241d', trim: '#b7791f', accent: '#f59e0b', wheel: '#1a1612' },
  hatch:    { dash: '#232931', trim: '#64748b', accent: '#34d399', wheel: '#14191e' },
  sedan:    { dash: '#2a2622', trim: '#9a7b56', accent: '#fbbf24', wheel: '#1c1917' },
  auto:     { dash: '#182b22', trim: '#d97706', accent: '#fde047', wheel: '#111d17' },
  bus:      { dash: '#24292e', trim: '#c53030', accent: '#f6ad55', wheel: '#17191c' },
  pickup:   { dash: '#222b26', trim: '#687f6f', accent: '#84cc16', wheel: '#151c18' },
  supercar: { dash: '#11161d', trim: '#ea580c', accent: '#f97316', wheel: '#0b0e12' },
}

// Camera-local, right-hand-drive cabin: no remote models or texture downloads.
export function Cockpit({ targetRef }) {
  const { camera, scene } = useThree()
  const wheel = useRef()
  const vehicle = useSettingsStore(s => s.vehicle)
  const info = playerVehicle(vehicle)
  const open = ['cycle', 'bike'].includes(info.type)
  const theme = CABIN_THEME[info.type] || CABIN_THEME.suv
  useEffect(() => {
    if (camera.parent) return
    scene.add(camera)
    return () => scene.remove(camera)
  }, [camera, scene])
  useFrame(() => { if (wheel.current) wheel.current.rotation.z = -(targetRef.current?.yaw || 0) * 5 })
  const panel = (position, size, color) => <mesh position={position}><boxGeometry args={size}/><meshBasicMaterial color={color}/></mesh>
  return createPortal(<group>
    {!open && <>
      {panel([0, -.5, -.85], [2.4, .34, .5], theme.dash)}
      {panel([0, -.32, -.91], [2.3, .032, .38], theme.trim)}
      {[-1, 1].map(side => <mesh key={side} position={[side * 1.02, .12, -.9]} rotation={[0, 0, side * -.24]}><boxGeometry args={[.042, 1.22, .08]}/><meshBasicMaterial color={theme.dash}/></mesh>)}
      {panel([0, .59, -.92], [2.1, .055, .1], theme.dash)}
      {panel([-.22, .46, -.95], [.26, .08, .03], theme.dash)}
      {panel([-.22, .46, -.925], [.22, .055, .01], '#94b8c2')}
      {panel([-.12, -.4, -.57], [.27, .12, .025], '#0f2530')}
      {[-.05, .08].map(x => <mesh key={x} position={[x, -.37, -.55]}><circleGeometry args={[.034, 20]}/><meshBasicMaterial color={theme.accent}/></mesh>)}
    </>}
    <group ref={wheel} position={[open ? 0 : .26, -.32, -.52]}>
      {open ? panel([0, 0, 0], [.7, .035, .035], theme.trim) : <>
        <mesh><torusGeometry args={[.17, .022, 10, 32]}/><meshBasicMaterial color={theme.wheel}/></mesh>
        {panel([0, -.065, 0], [.024, .14, .03], theme.trim)}
        {panel([0, 0, 0], [.31, .024, .03], theme.trim)}
        <mesh><circleGeometry args={[.052, 20]}/><meshBasicMaterial color={theme.dash}/></mesh>
      </>}
    </group>
  </group>, camera)
}
