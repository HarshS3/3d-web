import React from 'react'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'

/**
 * PostProcessing
 *
 * Lightweight neon-style postprocessing. Bloom needs emissive materials or bright colors
 * (see EventPortals) to really pop.
 */
function PostProcessing() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={0.6}
        luminanceThreshold={0.32}
        luminanceSmoothing={0.9}
      />
      <Vignette eskil={false} offset={0.12} darkness={0.9} />
    </EffectComposer>
  )
}

export default PostProcessing
