import React, { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { SoftShadows } from '@react-three/drei'
import * as THREE from 'three'
import Player from './player/Player.jsx'
import Studio from './scenes/Studio.jsx'
import Stadium from './scenes/Stadium.jsx'
import Tunnel from './scenes/Tunnel.jsx'
import CameraDirector from './camera/CameraDirector.jsx'
import Effects from './Effects.jsx'
import Hud from './ui/Hud.jsx'
import Keys from './ui/Keys.jsx'
import { DESIGNS, buildJerseyTexture, tryLoadCustomDesign } from './jerseys/designs.js'
import { useStore, setState } from './store.js'

const urlFlags = new URLSearchParams(window.location.search)

export default function App() {
  const [kits, setKits] = useState(null) // [{ design, map }]
  const jersey = useStore((s) => s.jersey)
  const env = useStore((s) => s.env)
  const hud = useStore((s) => s.hud)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const designs = [...DESIGNS]
      const custom = await tryLoadCustomDesign()
      if (custom) designs.push(custom)
      const maps = []
      for (const d of designs) {
        maps.push({ design: d, map: await buildJerseyTexture(d) })
      }
      if (alive) {
        setKits(maps)
        setState({ jerseyCount: maps.length })
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  if (!kits) {
    return (
      <div className="loading">
        <div className="loading-mark" />
        <div className="loading-text">BUILDING KITS…</div>
      </div>
    )
  }

  const kit = kits[jersey % kits.length]

  return (
    <>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.92,
          outputColorSpace: THREE.SRGBColorSpace
        }}
        camera={{ position: [0.6, 1.45, 3.1], fov: 35, near: 0.05, far: 200 }}
      >
        <SoftShadows size={22} samples={14} focus={0.6} />

        {env === 'studio' && <Studio accent={kit.design.accent} />}
        {env === 'stadium' && <Stadium />}
        {env === 'tunnel' && <Tunnel accent={kit.design.accent} />}

        <Player design={kit.design} jerseyMap={kit.map} />

        <CameraDirector />
        {!urlFlags.has('noeffects') && <Effects />}
      </Canvas>

      <Hud designs={kits.map((k) => k.design)} />
      <Keys />
    </>
  )
}
