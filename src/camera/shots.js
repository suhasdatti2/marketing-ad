// 10 cinematic camera paths. Each shot maps eased progress p (0..1) to
// camera position / look-at / fov. 'wrap' shots loop seamlessly; others yoyo.
const lerp = (a, b, t) => a + (b - a) * t
const L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

export const SHOTS = [
  {
    id: 'hero',
    name: 'Hero Orbit',
    dur: 26,
    wrap: true,
    fn: (p) => {
      const a = p * Math.PI * 2 + Math.PI * 0.12
      const r = 3.05
      return {
        pos: [Math.sin(a) * r, 1.42 + Math.sin(p * Math.PI * 4) * 0.09, Math.cos(a) * r],
        look: [0, 1.2, 0],
        fov: 35
      }
    }
  },
  {
    id: 'chest',
    name: 'Chest Close-Up',
    dur: 15,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([0.5, 1.52, 2.15], [0.1, 1.28, 1.02], p),
      look: L3([0, 1.3, 0.1], [0.01, 1.29, 0.12], p),
      fov: 32
    })
  },
  {
    id: 'logo',
    name: 'Crest Focus',
    dur: 13,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([0.55, 1.5, 1.35], [0.17, 1.35, 0.68], p),
      look: [0.068, 1.33, 0.14],
      fov: 30
    })
  },
  {
    id: 'sleeve',
    name: 'Sleeve Detail',
    dur: 13,
    ease: 'sine.inOut',
    fn: (p) => {
      const a = lerp(0.35, 1.55, p)
      const r = lerp(0.95, 0.7, p)
      return {
        pos: [0.235 + Math.sin(a) * r, lerp(1.52, 1.34, p), Math.cos(a) * r],
        look: [0.235, 1.38, 0.0],
        fov: 30
      }
    }
  },
  {
    id: 'back',
    name: 'Back Name',
    dur: 14,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([-0.4, 1.66, -1.75], [0.02, 1.36, -0.88], p),
      look: L3([0, 1.4, -0.1], [0, 1.37, -0.1], p),
      fov: 32
    })
  },
  {
    id: 'wide',
    name: 'Wide Cinematic',
    dur: 20,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([7.2, 1.1, 8.2], [4.4, 3.6, 5.0], p),
      look: [0, 1.25, 0],
      fov: 30
    })
  },
  {
    id: 'low',
    name: 'Low Angle Hero',
    dur: 16,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([1.25, 0.42, 2.35], [-1.15, 0.55, 2.25], p),
      look: [0, 1.4, 0],
      fov: 40
    })
  },
  {
    id: 'sideWalk',
    name: 'Walk — Tracking',
    dur: 15,
    walk: true,
    ease: 'sine.inOut',
    fn: (p) => ({
      pos: L3([2.5, 1.3, 0.9], [2.25, 1.1, -0.55], p),
      look: [0, 1.18, 0],
      fov: 34
    })
  },
  {
    id: 'orbitWalk',
    name: 'Walk — Orbit',
    dur: 24,
    wrap: true,
    walk: true,
    fn: (p) => {
      const a = p * Math.PI * 2 + Math.PI * 0.3
      const r = 2.65
      return {
        pos: [Math.sin(a) * r, 1.35, Math.cos(a) * r],
        look: [0, 1.2, 0],
        fov: 36
      }
    }
  },
  {
    id: 'zoom',
    name: 'Dramatic Push-In',
    dur: 11,
    ease: 'power3.inOut',
    fn: (p) => ({
      pos: L3([0.25, 1.55, 5.9], [0.0, 1.29, 1.12], p),
      look: L3([0, 1.28, 0], [0, 1.3, 0.1], p),
      fov: lerp(34, 29, p)
    })
  }
]
