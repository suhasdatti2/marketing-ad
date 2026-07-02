import React, { useEffect, useState } from 'react'
import { useStore } from '../store.js'
import { SHOTS } from '../camera/shots.js'

const ENV_NAMES = { studio: 'STUDIO', stadium: 'STADIUM', tunnel: 'TUNNEL' }

export default function Hud({ designs }) {
  const shotIndex = useStore((s) => s.shotIndex)
  const env = useStore((s) => s.env)
  const jersey = useStore((s) => s.jersey)
  const slowmo = useStore((s) => s.slowmo)
  const hud = useStore((s) => s.hud)
  const bars = useStore((s) => s.bars)
  const st = { shotIndex, env, jersey, slowmo, hud, bars }
  const [flash, setFlash] = useState(false)

  // brief shot-name flash on change
  useEffect(() => {
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 2600)
    return () => clearTimeout(t)
  }, [st.shotIndex, st.env, st.jersey, st.slowmo])

  const design = designs[st.jersey]
  const shot = SHOTS[st.shotIndex]

  return (
    <div className="hud-root">
      {/* cinematic letterbox */}
      <div className={`bar bar-top ${st.bars ? 'on' : ''}`} />
      <div className={`bar bar-bottom ${st.bars ? 'on' : ''}`} />

      {st.hud && (
        <>
          <div className="brand">
            <span className="brand-mark" />
            KIT FILM <em>/ CINEMATIC</em>
          </div>

          <div className="jersey-tag">
            <div className="jersey-label">{design?.label || ''}</div>
            <div className="env-label">
              {ENV_NAMES[st.env]} {st.slowmo ? '· SLOW-MO' : ''}
            </div>
          </div>

          <div className={`shot-name ${flash ? 'show' : ''}`}>
            <span className="shot-index">{String(st.shotIndex + 1).padStart(2, '0')}</span>
            {shot.name}
          </div>

          <div className="controls">
            <div className="controls-title">DIRECTOR</div>
            <div className="keys">
              <span><b>1</b> Hero Orbit</span>
              <span><b>2</b> Walk Cycle</span>
              <span><b>3</b> Close-Up</span>
              <span><b>4</b> Logo Focus</span>
              <span><b>5</b> Stadium</span>
              <span><b>6</b> Studio</span>
              <span><b>7</b> Tunnel</span>
              <span><b>8</b> Slow-Mo</span>
              <span><b>9</b> Back View</span>
              <span><b>0</b> Restart</span>
              <span><b>C</b> Next Shot</span>
              <span><b>J</b> Jersey</span>
              <span><b>B</b> Letterbox</span>
              <span><b>H</b> Hide UI</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
