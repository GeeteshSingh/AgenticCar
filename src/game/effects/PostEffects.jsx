import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useSettingsStore } from '@/stores/useSettingsStore'

export function PostEffects() {
  const quality = useSettingsStore((s) => s.quality)
  const reduceEffects = useSettingsStore((s) => s.reduceEffects)
  if (quality === 'low' || reduceEffects) return null
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.05} intensity={quality === 'high' ? 0.35 : 0.22} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export default PostEffects
