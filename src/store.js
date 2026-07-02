// Tiny global store (pub/sub) — avoids extra dependencies.
const state = {
  shotIndex: 0,          // index into SHOTS
  env: 'studio',         // 'studio' | 'stadium' | 'tunnel'
  jersey: 0,             // index into loaded jerseys
  jerseyCount: 3,
  walk: false,           // walk animation on/off
  slowmo: false,
  hud: true,
  bars: true,
  restartToken: 0,       // bump to restart current shot + animation
  shotName: 'Hero Orbit'
}

const listeners = new Set()

export function getState() {
  return state
}

export function setState(patch) {
  Object.assign(state, patch)
  listeners.forEach((l) => l(state))
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// React hook
import { useSyncExternalStore } from 'react'
export function useStore(selector = (s) => s) {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state)
  )
}
