import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { SHOTS } from './shots.js'
import { getState, subscribe } from '../store.js'
import { focusTarget } from '../focus.js'

const eases = {}
function easeFn(name) {
  if (!name) return (t) => t
  if (!eases[name]) eases[name] = gsap.parseEase(name)
  return eases[name]
}

export default function CameraDirector() {
  const camera = useThree((s) => s.camera)
  const time = useRef(0)
  const shotIndex = useRef(getState().shotIndex)
  const restart = useRef(getState().restartToken)
  const blend = useRef({ m: 1 })
  const fromPos = useRef(new THREE.Vector3())
  const fromLook = useRef(new THREE.Vector3(0, 1.2, 0))
  const fromFov = useRef(35)
  const curLook = useRef(new THREE.Vector3(0, 1.2, 0))
  const tmpPos = useRef(new THREE.Vector3())
  const tmpLook = useRef(new THREE.Vector3())

  useEffect(() => {
    return subscribe((st) => {
      if (st.shotIndex !== shotIndex.current || st.restartToken !== restart.current) {
        // capture current camera state as blend source
        fromPos.current.copy(camera.position)
        fromLook.current.copy(curLook.current)
        fromFov.current = camera.fov
        shotIndex.current = st.shotIndex
        restart.current = st.restartToken
        time.current = 0
        blend.current.m = 0
        gsap.to(blend.current, { m: 1, duration: 1.7, ease: 'power2.inOut', overwrite: true })
      }
    })
  }, [camera])

  useFrame((_, dt) => {
    const st = getState()
    const shot = SHOTS[shotIndex.current]
    const speed = st.slowmo ? 0.35 : 1
    time.current += Math.min(dt, 0.05) * speed

    // dev hooks: probe + seek (used by the screenshot tooling)
    if (typeof window !== 'undefined' && !window.__seekCam) {
      window.__seekCam = (s) => {
        time.current = s
        blend.current.m = 1
      }
      window.__probe = () => ({
        t: time.current,
        shot: shotIndex.current,
        cam: camera.position.toArray().map((v) => +v.toFixed(2)),
        fov: camera.fov,
        blend: blend.current.m
      })
    }

    // progress: wrap or yoyo
    let p = time.current / shot.dur
    if (shot.wrap) {
      p = p % 1
    } else {
      const cycle = Math.floor(p)
      p = p % 1
      if (cycle % 2 === 1) p = 1 - p // yoyo back
    }
    p = easeFn(shot.ease)(p)

    const { pos, look, fov = 35 } = shot.fn(p)
    tmpPos.current.set(pos[0], pos[1], pos[2])
    tmpLook.current.set(look[0], look[1], look[2])

    const m = blend.current.m
    if (m < 1) {
      tmpPos.current.lerpVectors(fromPos.current, tmpPos.current, m)
      tmpLook.current.lerpVectors(fromLook.current, tmpLook.current, m)
    }
    const targetFov = m < 1 ? fromFov.current + (fov - fromFov.current) * m : fov

    camera.position.copy(tmpPos.current)
    camera.lookAt(tmpLook.current)
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
    curLook.current.copy(tmpLook.current)
    focusTarget.copy(tmpLook.current)
  })

  return null
}
