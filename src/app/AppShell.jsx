import { DrivingAudio } from '@/game/audio/DrivingAudio'
import { lazy, Suspense } from 'react'
import { ChunkBoundary } from '@/ui/common/ChunkBoundary'
const RadioPanel = lazy(() => import('@/ui/radio/RadioPanel').then(module => ({ default: module.RadioPanel })))
import { SettingsPanel } from '@/ui/settings/SettingsPanel'
import { GameRouter } from '@/app/GameRouter'

// Top-level application shell. Composes the persistent UI chrome (dark
// background, full-viewport layout) with the phase-driven GameRouter.
// Per-frame and in-scene concerns live inside the R3F tree, not here.
export function AppShell() {
  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <GameRouter />
      <SettingsPanel />
      <ChunkBoundary fallback={<button className="radio-chunk-status" onClick={() => window.location.reload()}>Radio unavailable · Retry</button>}><Suspense fallback={<span className="radio-chunk-status" role="status">Loading radio…</span>}><RadioPanel /></Suspense></ChunkBoundary>
      <DrivingAudio />
    </div>
  )
}

export default AppShell
