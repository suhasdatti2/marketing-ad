import React, { useMemo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { Dust, LightCone } from './atmosphere.jsx'
import Spot from './Spot.jsx'
import { createCanvas, canvasTexture, makeRng } from '../textures/canvasUtils.js'

function usePitchTexture() {
  return useMemo(() => {
    const S = 1024
    const c = createCanvas(S, S)
    const ctx = c.getContext('2d')
    // mowing stripes
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#0e3d1c' : '#124a22'
      ctx.fillRect((i * S) / 12, 0, S / 12 + 1, S)
    }
    // grain
    const rng = makeRng(9)
    ctx.globalAlpha = 0.05
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#1c5c2c' : '#082b12'
      ctx.fillRect(rng() * S, rng() * S, 2, 2)
    }
    ctx.globalAlpha = 1
    // lines: center circle + halfway line
    ctx.strokeStyle = 'rgba(240,248,240,0.85)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(S / 2, S / 2, S * 0.14, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, S / 2)
    ctx.lineTo(S, S / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(S / 2, S / 2, 7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(240,248,240,0.9)'
    ctx.fill()
    return canvasTexture(c)
  }, [])
}

function useCrowdTexture() {
  return useMemo(() => {
    const c = createCanvas(512, 256)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#07080d'
    ctx.fillRect(0, 0, 512, 256)
    const rng = makeRng(4)
    const cols = ['#2a3550', '#4a3b46', '#513f31', '#3a4a58', '#5c5648', '#31404f', '#6b2231', '#20303f']
    for (let y = 8; y < 256; y += 9) {
      for (let x = 3; x < 512; x += 6) {
        if (rng() > 0.14) {
          ctx.fillStyle = cols[(rng() * cols.length) | 0]
          ctx.globalAlpha = 0.5 + rng() * 0.5
          ctx.fillRect(x + rng() * 2, y + rng() * 3, 3, 4)
        }
      }
    }
    ctx.globalAlpha = 1
    const tex = canvasTexture(c)
    tex.wrapS = THREE.RepeatWrapping
    tex.repeat.x = 6
    return tex
  }, [])
}

function FloodTower({ position, aimAt = [0, 0, 0], real = false }) {
  const heads = []
  for (let r = 0; r < 3; r++) {
    for (let q = 0; q < 4; q++) {
      heads.push([q * 0.9 - 1.35, r * 0.9 - 0.9])
    }
  }
  const dir = new THREE.Vector3(...aimAt).sub(new THREE.Vector3(position[0], position[1], position[2]))
  return (
    <group position={position}>
      <mesh position={[0, -11, 0]}>
        <cylinderGeometry args={[0.28, 0.42, 22, 10]} />
        <meshStandardMaterial color="#191d22" roughness={0.8} />
      </mesh>
      <group rotation={[0, Math.atan2(dir.x, dir.z), 0]}>
        <mesh>
          <boxGeometry args={[3.6, 3.0, 0.3]} />
          <meshStandardMaterial color="#14171c" roughness={0.7} />
        </mesh>
        {heads.map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.22]}>
            <sphereGeometry args={[0.3, 12, 8]} />
            <meshStandardMaterial color="#ffffff" emissive="#f4f8ff" emissiveIntensity={7} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {real && (
        <Spot
          position={[0, 0, 0]}
          target={aimAt}
          angle={0.5}
          penumbra={0.9}
          intensity={2600}
          color="#eef4ff"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0003}
        />
      )}
    </group>
  )
}

export default function Stadium() {
  const pitch = usePitchTexture()
  const crowd = useCrowdTexture()

  const standSides = [
    { pos: [0, 5.4, -30], rot: 0, len: 64 },
    { pos: [0, 5.4, 30], rot: Math.PI, len: 64 },
    { pos: [-30, 5.4, 0], rot: Math.PI / 2, len: 64 },
    { pos: [30, 5.4, 0], rot: -Math.PI / 2, len: 64 }
  ]

  return (
    <group>
      <color attach="background" args={['#030408']} />
      <fogExp2 attach="fog" args={['#04060c', 0.016]} />

      {/* pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial map={pitch} roughness={0.92} color="#9fb59f" />
      </mesh>

      {/* stands: tilted crowd walls + roof line */}
      {standSides.map((s, i) => (
        <group key={i} position={s.pos} rotation={[0, s.rot, 0]}>
          <mesh rotation={[-0.5, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[s.len, 13]} />
            <meshStandardMaterial map={crowd} roughness={1} emissive="#aab4cc" emissiveMap={crowd} emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 7.6, -3.4]}>
            <boxGeometry args={[s.len, 0.5, 3]} />
            <meshStandardMaterial color="#0c0e13" roughness={0.8} />
          </mesh>
          {/* upper tier */}
          <mesh rotation={[-0.42, 0, 0]} position={[0, 10.6, -6.2]}>
            <planeGeometry args={[s.len, 8]} />
            <meshStandardMaterial map={crowd} roughness={1} emissive="#8a94b0" emissiveMap={crowd} emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}

      {/* floodlight towers */}
      <FloodTower position={[-22, 15, -22]} aimAt={[0, 1, 0]} real />
      <FloodTower position={[22, 15, -22]} aimAt={[0, 1, 0]} />
      <FloodTower position={[-22, 15, 22]} aimAt={[0, 1, 0]} />
      <FloodTower position={[22, 15, 22]} aimAt={[0, 1, 0]} real />

      {/* hero lighting on the player */}
      <Spot position={[4, 6, 5]} target={[0, 1.2, 0]} angle={0.35} penumbra={1} intensity={480} color="#fdf3e3" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
      <Spot position={[-5, 4.5, -4]} target={[0, 1.3, 0]} angle={0.4} penumbra={1} intensity={320} color="#8fb0ff" />
      <ambientLight intensity={0.12} color="#31394d" />
      <hemisphereLight intensity={0.25} color="#3a4258" groundColor="#0c1408" />

      <LightCone position={[-22, 15, -22]} target={[0, 0.5, 0]} color="#dfe9ff" intensity={0.035} radiusTop={0.6} radiusBottom={5} />
      <LightCone position={[22, 15, 22]} target={[0, 0.5, 0]} color="#dfe9ff" intensity={0.035} radiusTop={0.6} radiusBottom={5} />

      <Dust count={500} area={[16, 6, 16]} opacity={0.3} size={0.03} />

      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.6} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} color="#5d6b8f" />
        <Lightformer intensity={1} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[12, 2, 1]} color="#aabbee" />
        <Lightformer intensity={1} position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[12, 2, 1]} color="#aabbee" />
      </Environment>
    </group>
  )
}
