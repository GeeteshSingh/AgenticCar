import { ChunkBoundary } from '@/ui/common/ChunkBoundary'
import { lazy, Suspense } from 'react'
const MarketPanel = lazy(() => import('@/ui/shop/MarketPanel').then(module => ({ default: module.MarketPanel })))
import { requestHorn, requestAudioStart } from '@/game/audio/drivingMix'
import { useCallback, useEffect, useRef, useState } from 'react'
const RoadMap = lazy(() => import('./RoadMap').then(module => ({ default: module.RoadMap })))
import { shouldIgnoreHotkey } from '@/game/input/keyPolicy'
import { PLAYER_VEHICLES, playerVehicle } from '@/game/config/playerVehicles'
import { routeName } from '@/game/config/environmentConfig'
import { useGameStore } from '@/stores/useGameStore'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { ObjectiveDisplay } from '@/ui/hud/ObjectiveDisplay'
import '../menus/experience.css'

export function GameHUD() {
  const speed = useGameStore(s => s.speedKmh)
  const distance = useGameStore(s => s.distanceMeters)
  const integrity = useGameStore(s => s.integrity)
  const nearbyPlace = useGameStore(s => s.nearbyPlace)
  const score = useGameStore(s => s.score)
  const mode = useGameStore(s => s.mode)
  const camera = useGameStore(s => s.cameraMode)
  const pause = useGameStore(s => s.pause)
  const environment = useSettingsStore(s => s.environment)
  const vehicle = useSettingsStore(s=>s.vehicle)
  const engineVolume = useSettingsStore(s=>s.engineVolume)
  const [shortcuts, setShortcuts] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const fullscreen = async () => { try { if (document.fullscreenElement) await document.exitFullscreen?.(); else await document.documentElement.requestFullscreen?.() } catch { /* Fullscreen is optional. */ } }
  const [mapOpen, setMapOpen] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const [pulse, setPulse] = useState(null)
  useEffect(() => {
    let timer, combo = 0, lastAt = 0
    const onToast = (e) => {
      if (e.detail?.reset) { combo = 0; lastAt = 0; setPulse(null); return }
      const { label, tone } = e.detail || {}
      if (!label) return
      const now = performance.now()
      combo = now - lastAt < 4500 ? combo + 1 : 1
      lastAt = now
      const base = tone === 'nearmiss' ? 50 : 100
      const text = combo > 1 ? `${label} x${combo} +${base * combo}` : `${label} +${base}`
      setPulse({ id: now, text, tone })
      clearTimeout(timer)
      timer = setTimeout(() => setPulse(null), 950)
    }
    window.addEventListener('wayfound-toast', onToast)
    return () => { window.removeEventListener('wayfound-toast', onToast); clearTimeout(timer) }
  }, [])
  const closeMap = useCallback(() => setMapOpen(false), [])
  useEffect(() => {
    const key = e => {
      if (e.code === 'KeyL' && !e.repeat && !shouldIgnoreHotkey(e)) setLegendOpen(open => !open)
      if (e.code !== 'KeyM' || e.repeat || shouldIgnoreHotkey(e)) return
      if (useSettingsStore.getState().environment === 'thar_test') setMapOpen(open => !open)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const stuck = useGameStore(s => s.stuckHint)
  const fade = useGameStore(s => s.respawnFade)
  const relaxed = mode === 'relaxed' || environment === 'thar_test'
  return <div className="drive-hud hud-style-c" aria-label="Driving instruments">
    <button className="fullscreen-action" onClick={fullscreen} aria-label="Toggle fullscreen">Fullscreen</button>
    {mapOpen && environment === 'thar_test' && <ChunkBoundary onClose={closeMap}><Suspense fallback={null}><RoadMap onClose={closeMap} /></Suspense></ChunkBoundary>}
    {fade > 0 && !useSettingsStore.getState().reduceEffects && <div key={fade} className="respawn-fade" aria-hidden="true" />}
    {stuck && <button className="respawn-hint" onClick={() => window.dispatchEvent(new Event('wayfound-respawn'))}>Stuck? Respawn</button>}
    <div className="drive-hud-context"><span className="drive-hud-route">{routeName(environment)}</span><button className="drive-hud-mobile-toggle" aria-expanded={controlsOpen} onClick={() => setControlsOpen(!controlsOpen)}>Controls</button><div className={`drive-hud-actions ${controlsOpen ? 'is-open' : ''}`}><span className="drive-hud-menu-route">{routeName(environment)}</span><span>{playerVehicle(vehicle).name}</span><button className="drive-hud-pause" aria-expanded={legendOpen} onClick={() => setLegendOpen(open => !open)}>Legend · L</button><button className="drive-hud-pause" onClick={pause}>Pause</button><button className="drive-hud-mobile-settings" onClick={() => {setControlsOpen(false); window.dispatchEvent(new Event('wayfound-open-settings'))}}>Settings</button></div></div>
    {shortcuts && <div className="vehicle-shortcuts" aria-label="Switch vehicle">{PLAYER_VEHICLES.slice(0, 9).map((v, i) => <button key={v.name} aria-pressed={vehicle === i} onClick={() => {useSettingsStore.getState().setSetting('vehicle', i); setShortcuts(false)}}><kbd>{i + 1}</kbd> {v.name}</button>)}</div>}
    {nearbyPlace && <div className="drive-hud-objective" role="status">{nearbyPlace} {nearbyPlace.startsWith('Desert Market') && <button className="drive-hud-pause" onClick={() => { pause(); setShopOpen(true) }}>Enter shop</button>}</div>}
    {shopOpen && <ChunkBoundary onClose={() => { setShopOpen(false); useGameStore.getState().resume() }}><Suspense fallback={<div role="status" className="fixed inset-0 z-50 grid place-items-center bg-slate-950 text-white">Opening shop…</div>}><MarketPanel onClose={() => { setShopOpen(false); useGameStore.getState().resume() }} /></Suspense></ChunkBoundary>}
    {!relaxed && <div className={`drive-hud-objective ${controlsOpen ? "controls-open" : ""}`}><ObjectiveDisplay /></div>}
    {legendOpen && <div role="dialog" aria-label="Controls legend" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 40, minWidth: 280, padding: '18px 22px', borderRadius: 14, background: 'rgba(10,20,28,0.95)', border: '1px solid #475569', color: '#f1f5f9', boxShadow: '0 20px 50px rgba(0,0,0,0.6)', pointerEvents: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <strong style={{ fontSize: 14, letterSpacing: '0.04em' }}>Controls</strong>
        <button onClick={() => setLegendOpen(false)} style={{ color: '#94a3b8', fontSize: 12 }}>Close · L</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 18px', fontSize: 13 }}>
        <kbd>W / A / S / D</kbd><span>Drive &amp; steer</span>
        <kbd>C</kbd><span>Cycle camera (chase / hood / interior)</span>
        <kbd>1 – 9</kbd><span>Switch vehicle (double-tap 1 = Supercar)</span>
        <kbd>H</kbd><span>Horn</span>
        <kbd>R</kbd><span>Respawn on road</span>
        <kbd>L</kbd><span>Toggle this legend</span>
        <kbd>Esc</kbd><span>Pause</span>
      </div>
    </div>}
    {pulse && <div key={pulse.id} role="status" className={`overtake-toast ${pulse.tone === 'overtake' ? 'is-overtake' : ''}`}>{pulse.text || pulse.label}</div>}
    <div className="drive-hud-dashboard">
      <SpeedGauge speed={speed} topSpeed={playerVehicle(vehicle).topSpeedKmh} distance={distance} pulse={Boolean(pulse)} />
      <div className="drive-hud-stats">
        <div className="drive-hud-stat">{Math.round(score).toLocaleString()}<small>score</small></div>
        {!relaxed && <div className="drive-hud-stat">{Math.round(integrity)}%<small>integrity</small></div>}
      </div>
    </div>
  </div>
}

function SpeedGauge({ speed, topSpeed = 160, distance = 0, pulse = false }) {
  const abs = Math.abs(speed)
  const ratio = Math.min(1, abs / Math.max(60, topSpeed))
  const angle = -132 + ratio * 264
  const gear = speed < 0 ? 'R' : abs < 2 ? 'N' : Math.min(6, Math.max(1, Math.ceil(ratio * 6)))
  const arcColor = ratio > 0.85 ? '#f43f5e' : ratio > 0.65 ? '#f59e0b' : '#34d399'
  const ticks = Array.from({ length: 13 }, (_, i) => -132 + i * 22)
  return <div className="speed-gauge" aria-label={`${Math.round(abs)} kilometers per hour`}>
    <svg viewBox="0 0 180 180" width="172" height="172">
      <defs>
        <radialGradient id="wf-dial" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(20,38,52,0.92)" />
          <stop offset="100%" stopColor="rgba(7,14,20,0.95)" />
        </radialGradient>
      </defs>
      <circle cx="90" cy="90" r="84" fill="url(#wf-dial)" stroke={pulse ? '#f59e0b' : 'rgba(148,163,184,0.35)'} strokeWidth={pulse ? 4 : 2.5} />
      <circle cx="90" cy="90" r="76" fill="none" stroke="rgba(51,65,85,0.6)" strokeWidth="1" />
      <circle cx="90" cy="90" r="68" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="7" strokeDasharray="312 120" transform="rotate(138 90 90)" strokeLinecap="round" />
      <circle cx="90" cy="90" r="68" fill="none" stroke={arcColor} strokeWidth="7" strokeDasharray={`${Math.round(ratio * 312)} 432`} transform="rotate(138 90 90)" strokeLinecap="round" />
      {ticks.map((deg, idx) => <line key={deg} x1="90" y1="22" x2="90" y2={idx % 2 === 0 ? 31 : 27} stroke={idx >= 10 ? '#f43f5e' : '#94a3b8'} strokeWidth={idx % 2 === 0 ? 2 : 1.2} transform={`rotate(${deg} 90 90)`} strokeLinecap="round" />)}
      <g transform={`rotate(${angle} 90 90)`}>
        <polygon points="87,96 93,96 90,34" fill="#f59e0b" />
      </g>
      <circle cx="90" cy="90" r="7" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
      <rect x="74" y="48" width="32" height="20" rx="5" fill="rgba(52,211,153,0.14)" stroke={arcColor} strokeWidth="1.2" />
      <text x="90" y="62" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">{gear}</text>
      <text x="90" y="128" textAnchor="middle" fill="#f8fafc" fontSize="34" fontWeight="700" style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(abs)}</text>
      <text x="90" y="142" textAnchor="middle" fill="#94a3b8" fontSize="9.5" letterSpacing="2">KM/H</text>
      <text x="90" y="158" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="600">{(distance / 1000).toFixed(2)} km</text>
    </svg>
  </div>
}
export default GameHUD
