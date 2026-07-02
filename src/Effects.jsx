import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, N8AO, Bloom, DepthOfField, Vignette, Noise, ChromaticAberration, SMAA } from '@react-three/postprocessing'
import { focusTarget } from './focus.js'

function FocusTracker({ dofRef }) {
  useFrame(() => {
    if (dofRef.current) {
      dofRef.current.target = focusTarget
    }
  })
  return null
}

const flags = new URLSearchParams(window.location.search)
const noAO = flags.has('noao')
const noDof = flags.has('nodof')

export default function Effects() {
  const dofRef = useRef()
  return (
    <>
      <EffectComposer multisampling={0}>
        {!noDof && <DepthOfField ref={dofRef} focalLength={0.055} bokehScale={3.2} height={720} />}
        {!noAO && <N8AO aoRadius={0.55} distanceFalloff={1.2} intensity={3.2} quality="medium" />}
        <Bloom intensity={0.42} luminanceThreshold={1.0} luminanceSmoothing={0.22} mipmapBlur radius={0.7} />
        <ChromaticAberration offset={[0.00045, 0.0002]} radialModulation modulationOffset={0.6} />
        <Vignette eskil={false} offset={0.26} darkness={0.66} />
        <Noise premultiply opacity={0.06} />
        <SMAA />
      </EffectComposer>
      {!noDof && <FocusTracker dofRef={dofRef} />}
    </>
  )
}
