import { ChunkBoundary } from '@/ui/common/ChunkBoundary'
import { Canvas } from '@react-three/fiber'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { lazy, Suspense, useEffect, useState } from 'react'
const FreeRoamWorld = lazy(() => import('@/game/world/FreeRoamWorld').then(module => ({ default: module.FreeRoamWorld })))
import { GraphicsStats } from '@/game/GraphicsStats'
const GameWorld = lazy(() => import('@/game/world/GameWorld').then(module => ({ default: module.GameWorld })))
import { QualitySuggestion } from '@/game/QualitySuggestion'
import { AdaptiveDpr } from '@/game/AdaptiveDpr'

function LoadedFreeRoam({ onLoaded }) {
  useEffect(() => { onLoaded() }, [onLoaded])
  return <FreeRoamWorld />
}

// React Three Fiber host for the game scene.
// Phase 1: mounts an empty (placeholder) world with clamped pixel ratio.
// Phase 2+ will add the player vehicle, cameras, traffic, physics, and effects.
export function GameCanvas() {
  const showStats = import.meta.env.DEV && new URLSearchParams(window.location.search).has('stats')
  const quality = useSettingsStore(s => s.quality)
  const environment = useSettingsStore(s => s.environment)
  const [loadingFreeRoam, setLoadingFreeRoam] = useState(environment === 'thar_test')
  return (
    <ChunkBoundary>
    {environment === 'thar_test' && loadingFreeRoam && <div role="status" className="fixed inset-0 z-10 grid place-items-center pointer-events-none text-white">Loading free roam…</div>}
    <Canvas
      onCreated={({ gl }) => { gl.domElement.tabIndex = 0; gl.domElement.setAttribute('aria-label', 'Driving view') }}
      shadows={quality === 'high'}
      dpr={quality === 'low' ? 1 : quality === 'high' ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 5, 12], fov: 60 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#7db8f0']} />
      <fog attach="fog" args={['#bcd4ec', 220, 640]} />
      {environment === 'thar_test' ? <Suspense fallback={null}><LoadedFreeRoam onLoaded={() => setLoadingFreeRoam(false)} /></Suspense> : <Suspense fallback={null}><GameWorld /></Suspense>}
      {showStats && <GraphicsStats />}
      <QualitySuggestion />
      <AdaptiveDpr key={quality} />
    </Canvas>
    </ChunkBoundary>
  )
}

export default GameCanvas
