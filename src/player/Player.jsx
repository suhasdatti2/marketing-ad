import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { buildSkeleton, influenceSets } from './rig.js'
import { buildBodyMeshes } from './body.js'
import { buildJerseyMesh, buildShortsMeshes, buildSockMeshes, buildBootMeshes } from './garments.js'
import { Animator } from './animation.js'
import { useStore, getState, subscribe } from '../store.js'

export default function Player({ design, jerseyMap }) {
  const groupRef = useRef()

  const rig = useMemo(() => {
    const { bones, skeleton, index } = buildSkeleton()
    const inf = influenceSets(index)
    const animator = new Animator(bones)
    return { bones, skeleton, index, inf, animator }
  }, [])

  // static meshes (body) — built once
  const bodyMeshes = useMemo(() => buildBodyMeshes(rig.skeleton, rig.inf), [rig])

  // jersey — rebuilt when the design texture changes
  const jerseyMesh = useMemo(() => {
    if (!jerseyMap) return null
    return buildJerseyMesh(rig.skeleton, rig.inf, jerseyMap)
  }, [rig, jerseyMap])

  const kitMeshes = useMemo(() => {
    if (!design) return []
    return [
      ...buildShortsMeshes(rig.skeleton, rig.inf, design.shorts),
      ...buildSockMeshes(rig.skeleton, rig.inf, design.socks),
      ...buildBootMeshes(rig.skeleton, rig.inf, design.boots)
    ]
  }, [rig, design])

  // assemble scene graph imperatively (skinned meshes + bone root)
  useEffect(() => {
    const g = groupRef.current
    if (!g) return
    g.add(rig.bones.root)
    const all = [...bodyMeshes, ...kitMeshes]
    if (jerseyMesh) all.push(jerseyMesh)
    for (const m of all) g.add(m)
    g.updateMatrixWorld(true)
    return () => {
      for (const m of all) g.remove(m)
      g.remove(rig.bones.root)
    }
  }, [rig, bodyMeshes, kitMeshes, jerseyMesh])

  // walk-mode blending
  const walk = useStore((s) => s.walk)
  useEffect(() => {
    gsap.to(rig.animator.w, {
      idle: walk ? 0.15 : 1,
      walk: walk ? 1 : 0,
      duration: 1.1,
      ease: 'power2.inOut',
      overwrite: true
    })
  }, [walk, rig])

  // restart hook
  useEffect(() => {
    return subscribe(() => {})
  }, [])
  const lastRestart = useRef(getState().restartToken)

  useFrame((_, dt) => {
    const st = getState()
    if (st.restartToken !== lastRestart.current) {
      lastRestart.current = st.restartToken
      rig.animator.reset()
    }
    if (typeof window !== 'undefined' && !window.__seekAnim) {
      window.__seekAnim = (s) => {
        rig.animator.t = s
      }
    }
    const speed = st.slowmo ? 0.35 : 1
    rig.animator.update(Math.min(dt, 0.05) * speed)
  })

  return <group ref={groupRef} />
}
