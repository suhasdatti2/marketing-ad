import React, { useMemo } from 'react'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { Dust, LightCone } from './atmosphere.jsx'
import Spot from './Spot.jsx'
import { createCanvas, canvasTexture, makeRng } from '../textures/canvasUtils.js'

function useConcreteTexture() {
  return useMemo(() => {
    const S = 512
    const c = createCanvas(S, S)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#15171b'
    ctx.fillRect(0, 0, S, S)
    const rng = makeRng(17)
    ctx.globalAlpha = 0.06
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#2a2e36' : '#0a0b0e'
      ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2 + rng() * 3)
    }
    ctx.globalAlpha = 1
    // panel seams
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'
    ctx.lineWidth = 3
    for (let x = 0; x <= S; x += S / 4) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke()
    }
    for (let y = 0; y <= S; y += S / 3) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke()
    }
    const tex = canvasTexture(c)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(4, 1.2)
    return tex
  }, [])
}

export default function Tunnel({ accent = '#8ec8ea' }) {
  const concrete = useConcreteTexture()

  // corridor runs along -Z behind the player; bright mouth glow far behind
  const W = 4.4
  const H = 3.3
  const L = 20

  const strips = []
  for (let z = -2; z > -L + 2; z -= 2.4) strips.push(z)

  return (
    <group>
      <color attach="background" args={['#010102']} />
      <fogExp2 attach="fog" args={['#07080b', 0.075]} />

      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -L / 2 + 4]} receiveShadow>
        <planeGeometry args={[W + 2, L + 12]} />
        <MeshReflectorMaterial
          blur={[300, 100]}
          resolution={1024}
          mixBlur={0.85}
          mixStrength={3.2}
          roughness={0.5}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#101114"
          metalness={0.4}
          mirror={0.45}
        />
      </mesh>

      {/* walls + ceiling */}
      <mesh position={[-W / 2, H / 2, -L / 2 + 3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[L + 6, H]} />
        <meshStandardMaterial map={concrete} roughness={0.85} />
      </mesh>
      <mesh position={[W / 2, H / 2, -L / 2 + 3]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[L + 6, H]} />
        <meshStandardMaterial map={concrete} roughness={0.85} />
      </mesh>
      <mesh position={[0, H, -L / 2 + 3]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, L + 6]} />
        <meshStandardMaterial color="#101216" roughness={0.9} />
      </mesh>

      {/* ceiling light strips */}
      {strips.map((z, i) => (
        <group key={i}>
          <mesh position={[0, H - 0.02, z]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.6, 0.16]} />
            <meshStandardMaterial color="#ffffff" emissive="#dfe8ff" emissiveIntensity={9} toneMapped={false} />
          </mesh>
          {i % 2 === 0 && <pointLight position={[0, H - 0.4, z]} intensity={7} color="#cfdcff" distance={7} />}
        </group>
      ))}

      {/* bright mouth at the far end — silhouette rim */}
      <mesh position={[0, H / 2 - 0.1, -L + 2.5]}>
        <planeGeometry args={[W - 0.2, H - 0.2]} />
        <meshBasicMaterial color="#cfe0ff" toneMapped={false} />
      </mesh>
      <Spot position={[0, 2.2, -L + 3]} target={[0, 1.2, 2]} angle={0.6} penumbra={1} intensity={900} color="#cfe0ff" />
      <LightCone position={[0, 2.6, -L + 3]} target={[0, 0.8, 3.5]} color="#bcd0ff" intensity={0.07} radiusTop={0.9} radiusBottom={3.2} />

      {/* key + accent on the player at the tunnel mouth */}
      <Spot
        position={[2.6, 3.1, 3.6]}
        target={[0, 1.2, 0]}
        angle={0.4}
        penumbra={1}
        intensity={200}
        color="#ffedd8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
      />
      <Spot position={[-2.8, 2.4, 1.6]} target={[0, 1.3, 0]} angle={0.5} penumbra={1} intensity={90} color={accent} />
      <ambientLight intensity={0.05} />

      <Dust count={600} area={[4, 3, 14]} opacity={0.5} size={0.02} />

      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} position={[0, 3, -8]} scale={[3, 2, 1]} color="#cfe0ff" />
        <Lightformer intensity={1.2} position={[0, 3.2, 2]} rotation-x={Math.PI / 2} scale={[2, 8, 1]} color="#aab6d4" />
      </Environment>
    </group>
  )
}
