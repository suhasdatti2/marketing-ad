import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createCanvas } from '../textures/canvasUtils.js'

// ---------- floating dust motes ----------
export function Dust({ count = 420, size = 0.024, opacity = 0.5, area = [7, 3.4, 7], color = '#ffffff' }) {
  const ref = useRef()
  const { positions, speeds, sprite } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const speeds = []
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * area[0]
      positions[i * 3 + 1] = Math.random() * area[1] + 0.05
      positions[i * 3 + 2] = (Math.random() - 0.5) * area[2]
      speeds.push({
        y: 0.01 + Math.random() * 0.035,
        x: (Math.random() - 0.5) * 0.02,
        p: Math.random() * Math.PI * 2
      })
    }
    const c = createCanvas(64, 64)
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.4)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    const sprite = new THREE.CanvasTexture(c)
    return { positions, speeds, sprite }
  }, [count, area])

  useFrame((state, dt) => {
    const p = ref.current?.geometry.attributes.position
    if (!p) return
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      let y = p.getY(i) - speeds[i].y * dt
      let x = p.getX(i) + Math.sin(t * 0.3 + speeds[i].p) * speeds[i].x * dt * 10
      if (y < 0.02) y = area[1]
      if (x > area[0] / 2) x = -area[0] / 2
      if (x < -area[0] / 2) x = area[0] / 2
      p.setY(i, y)
      p.setX(i, x)
    }
    p.needsUpdate = true
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        color={color}
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

// ---------- fake volumetric light cone ----------
const coneVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const coneFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    // v = 1 at the narrow (source) end -> brightest, fading toward the floor
    float axial = pow(vUv.y, 1.35);
    float a = axial * uIntensity;
    gl_FragColor = vec4(uColor, a);
  }
`

export function LightCone({ position = [0, 5, 0], target = [0, 0, 0], color = '#bcd4ff', intensity = 0.16, radiusTop = 0.14, radiusBottom = 1.9 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: coneVert,
        fragmentShader: coneFrag,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: intensity }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      }),
    [color, intensity]
  )
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...position)
    const b = new THREE.Vector3(...target)
    const dir = new THREE.Vector3().subVectors(b, a)
    const len = dir.length()
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5)
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize())
    return { pos: mid, quat, len }
  }, [position, target])
  return (
    <mesh position={pos} quaternion={quat} material={mat} renderOrder={5}>
      <cylinderGeometry args={[radiusTop, radiusBottom, len, 32, 1, true]} />
    </mesh>
  )
}
