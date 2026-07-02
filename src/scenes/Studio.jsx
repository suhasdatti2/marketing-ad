import React, { useMemo } from 'react'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { Dust, LightCone } from './atmosphere.jsx'
import Spot from './Spot.jsx'
import { createCanvas } from '../textures/canvasUtils.js'

export default function Studio({ accent = '#8ec8ea' }) {
  const backdropTex = useMemo(() => {
    const c = createCanvas(1024, 1024)
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(512, 430, 60, 512, 512, 760)
    g.addColorStop(0, '#171a20')
    g.addColorStop(0.45, '#08090d')
    g.addColorStop(1, '#010102')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 1024)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])

  return (
    <group>
      <color attach="background" args={['#020204']} />
      <fogExp2 attach="fog" args={['#030408', 0.085]} />

      {/* glossy dark floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[12, 64]} />
        <MeshReflectorMaterial
          blur={[360, 100]}
          resolution={1024}
          mixBlur={0.85}
          mixStrength={2.2}
          roughness={0.75}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#060709"
          metalness={0.25}
          mirror={0.4}
        />
      </mesh>

      {/* backdrop cylinder */}
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[13.5, 13.5, 12, 48, 1, true]} />
        <meshBasicMaterial map={backdropTex} side={THREE.BackSide} toneMapped={false} />
      </mesh>

      {/* key light */}
      <Spot
        position={[3.2, 4.4, 3.4]}
        angle={0.38}
        penumbra={1}
        intensity={95}
        color="#fff2e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        target={[0, 1.1, 0]}
      />
      {/* cool rim from behind */}
      <Spot position={[-3.6, 3.4, -3.2]} angle={0.42} penumbra={1} intensity={120} color="#7fa8ff" target={[0, 1.3, 0]} />
      {/* accent kicker matching the kit */}
      <Spot position={[4.4, 2.2, -3.4]} angle={0.45} penumbra={1} intensity={55} color={accent} target={[0, 1.2, 0]} />
      {/* soft fill */}
      <pointLight position={[-2.4, 1.6, 3.6]} intensity={4} color="#ffe8d8" />
      <ambientLight intensity={0.05} />

      {/* volumetrics */}
      <LightCone position={[3.2, 4.4, 3.4]} target={[0, 0.5, 0]} color="#ffe9cf" intensity={0.05} radiusTop={0.2} radiusBottom={2.4} />
      <LightCone position={[-3.6, 3.4, -3.2]} target={[0, 0.6, 0]} color="#7fa8ff" intensity={0.06} radiusTop={0.16} radiusBottom={2.1} />

      <Dust count={520} area={[7, 3.6, 7]} opacity={0.4} />

      {/* HDR-style reflections from area light shapes */}
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={3.5} position={[0, 4.5, 4]} rotation-x={-Math.PI / 4} scale={[6, 2, 1]} color="#fff4e6" />
        <Lightformer intensity={2.4} position={[-5, 2.4, -1]} rotation-y={Math.PI / 2} scale={[5, 1.2, 1]} color="#8fb4ff" />
        <Lightformer intensity={1.6} position={[5, 3, 1]} rotation-y={-Math.PI / 2} scale={[5, 0.8, 1]} color="#ffffff" />
        <Lightformer form="ring" intensity={2} position={[0, 5.5, -3]} scale={4} color="#ffffff" />
      </Environment>
    </group>
  )
}
