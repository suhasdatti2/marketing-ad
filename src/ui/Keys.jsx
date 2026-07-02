import { useEffect } from 'react'
import { getState, setState } from '../store.js'
import { SHOTS } from '../camera/shots.js'

function setShot(i) {
  const shot = SHOTS[i]
  setState({ shotIndex: i, shotName: shot.name, walk: !!shot.walk })
}

export default function Keys() {
  useEffect(() => {
    const onKey = (e) => {
      const st = getState()
      switch (e.key.toLowerCase()) {
        case '1': setShot(0); break                 // Hero Orbit
        case '2': setShot(7); break                 // Walk Cycle (tracking)
        case '3': setShot(1); break                 // Chest Close-Up
        case '4': setShot(2); break                 // Logo Focus
        case '5': setState({ env: 'stadium' }); break
        case '6': setState({ env: 'studio' }); break
        case '7': setState({ env: 'tunnel' }); break
        case '8': setState({ slowmo: !st.slowmo }); break
        case '9': setShot(4); break                 // Back Name
        case '0': setState({ restartToken: st.restartToken + 1 }); break
        case 'c': setShot((st.shotIndex + 1) % SHOTS.length); break
        case 'j': setState({ jersey: (st.jersey + 1) % st.jerseyCount }); break
        case 'h': setState({ hud: !st.hud }); break
        case 'b': setState({ bars: !st.bars }); break
        default: break
      }
    }
    window.addEventListener('keydown', onKey)
    // dev hooks for the screenshot tooling
    window.__setShot = setShot
    window.__setState = setState
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}
