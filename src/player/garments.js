import * as THREE from 'three'
import { latheLoft, limbTube, mergeGeoms, makeSkinnedMesh, computeSkin } from './geoUtils.js'
import { ATLAS } from '../jerseys/atlas.js'
import { getFabricNormalTexture } from '../jerseys/fabricNormal.js'
import { J } from './rig.js'

const V = (k) => new THREE.Vector3(...J[k])

// ---------------- JERSEY ----------------
// Torso shell split into front/back halves at the side seams so each half maps
// onto its own atlas panel with a planar (photo-like) projection.

const HEM_Y = 0.955
const COLLAR_Y = 1.527
const HALF_W = 0.215 // world half-width that maps to the full panel width

const SECTIONS = [
  { y: 0.955, rx: 0.176, rz: 0.13 },
  { y: 1.0, rx: 0.173, rz: 0.127 },
  { y: 1.08, rx: 0.167, rz: 0.12 },
  { y: 1.2, rx: 0.171, rz: 0.124 },
  { y: 1.32, rx: 0.181, rz: 0.13, cz: 0.004 },
  { y: 1.42, rx: 0.182, rz: 0.125 },
  { y: 1.465, rx: 0.162, rz: 0.11 },
  { y: 1.5, rx: 0.112, rz: 0.088 },
  { y: 1.527, rx: 0.07, rz: 0.067, cz: -0.002 }
]

function panelUV(region, mirrorX) {
  const A = ATLAS[region]
  return (phi01, t01, vert) => {
    let nx = THREE.MathUtils.clamp(vert.x / HALF_W, -1, 1)
    if (mirrorX) nx = -nx
    const u = A.u0 + ((nx + 1) / 2) * (A.u1 - A.u0)
    const v = A.v0 + THREE.MathUtils.clamp((vert.y - HEM_Y) / (COLLAR_Y - HEM_Y), 0, 1) * (A.v1 - A.v0)
    return [u, v]
  }
}

function hemWave(geo) {
  // subtle waviness at the hem so the cloth doesn't end in a perfect line
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const f = Math.max(0, 1 - (y - HEM_Y) / 0.09)
    if (f > 0) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const a = Math.atan2(x, z)
      // bias outward so nothing underneath pokes through
      const wob = 0.003 + Math.sin(a * 5 + 1.2) * 0.003 + Math.sin(a * 9 + 4.0) * 0.002
      const len = Math.sqrt(x * x + z * z) || 1
      p.setX(i, x + (x / len) * wob * f)
      p.setZ(i, z + (z / len) * wob * f)
      p.setY(i, y + Math.sin(a * 7 + 2) * 0.003 * f)
    }
  }
  p.needsUpdate = true
  // keep the smooth loft normals — the displacement is tiny
  return geo
}

function buildSleeve(side) {
  // tube around the upper arm, shoulder -> above elbow
  const s = side === 'L' ? 1 : -1
  const shoulder = new THREE.Vector3(s * 0.158, 1.458, -0.005)
  const a1 = new THREE.Vector3(s * 0.202, 1.415, -0.003)
  const a2 = new THREE.Vector3(s * 0.238, 1.33, 0.0)
  const cuffP = new THREE.Vector3(s * 0.264, 1.235, 0.005)
  const A = ATLAS[side === 'L' ? 'sleeveL' : 'sleeveR']
  // phi = 0 tracks the shoulder ridge -> outer seam, where the taping belongs
  const uOffset = 0
  const uvFn = (phi01, t01) => {
    let u01 = (phi01 + 0.5 + uOffset + 1) % 1
    const u = A.u0 + u01 * (A.u1 - A.u0)
    const v = A.v1 - t01 * (A.v1 - A.v0) // shoulder at v1, cuff at v0
    return [u, v]
  }
  return limbTube([shoulder, a1, a2, cuffP], [{ u: 0.074, v: 0.07 }, 0.071, 0.067, 0.062], 22, { uvFn, cap: false })
}

function buildCollar() {
  // elliptical ring at the neck, dipping slightly at the front
  const A = ATLAS.collar
  const R = { x: 0.074, z: 0.07 }
  const tube = 0.0135
  const segs = 40
  const rad = 10
  const pos = []
  const uv = []
  const pt = (i, j) => {
    const phi = (i / segs) * Math.PI * 2 // 0 = front (+Z)
    const dip = Math.max(0, Math.cos(phi)) * 0.02
    const cx = Math.sin(phi) * R.x
    const cz = Math.cos(phi) * R.z - 0.002
    const cy = COLLAR_Y + 0.006 - dip
    const th = (j / rad) * Math.PI * 2
    // tube cross-section in the plane spanned by radial dir + Y
    const rl = Math.sqrt(cx * cx + cz * cz) || 1
    const rx = cx / rl
    const rz = cz / rl
    const off = Math.cos(th) * tube
    const offY = Math.sin(th) * tube * 1.35
    return new THREE.Vector3(cx + rx * off, cy + offY, cz + rz * off)
  }
  const uvAt = (i, j) => {
    const u01 = ((i / segs) + 0.5) % 1 // front of collar = center of region
    return [A.u0 + u01 * (A.u1 - A.u0), A.v0 + (j / rad) * (A.v1 - A.v0)]
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < rad; j++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1)
      const ua = uvAt(i, j), ub = uvAt(i + 1, j), uc = uvAt(i + 1, j + 1), ud = uvAt(i, j + 1)
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z)
      uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}

export function buildJerseyMesh(skeleton, inf, map) {
  const front = latheLoft(SECTIONS, 26, {
    phiStart: -Math.PI / 2,
    phiLength: Math.PI,
    uvFn: panelUV('front', false)
  })
  const back = latheLoft(SECTIONS, 26, {
    phiStart: Math.PI / 2,
    phiLength: Math.PI,
    uvFn: panelUV('back', true)
  })
  hemWave(front)
  hemWave(back)
  const sleeveL = buildSleeve('L')
  const sleeveR = buildSleeve('R')
  const collar = buildCollar()
  const geo = mergeGeoms([front, back, sleeveL, sleeveR, collar])

  const mat = new THREE.MeshPhysicalMaterial({
    map,
    normalMap: getFabricNormalTexture(),
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.82,
    sheen: 0.4,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xdfe4ea),
    side: THREE.DoubleSide
  })
  const mesh = makeSkinnedMesh(geo, mat, skeleton, inf.jersey)
  return mesh
}

// ---------------- SHORTS ----------------

export function buildShortsMeshes(skeleton, inf, colors) {
  const meshes = []
  const baseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colors.base),
    roughness: 0.65,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffffff)
  })
  const trimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colors.trim), roughness: 0.6 })

  const waist = latheLoft(
    [
      { y: 1.05, rx: 0.158, rz: 0.11 },
      { y: 1.0, rx: 0.161, rz: 0.113 },
      { y: 0.94, rx: 0.166, rz: 0.12 },
      { y: 0.88, rx: 0.173, rz: 0.128 }
    ],
    32
  )
  const legTube = (s) =>
    latheLoft(
      [
        { y: 0.88, cx: s * 0.075, rx: 0.115, rz: 0.125 },
        { y: 0.8, cx: s * 0.09, rx: 0.108, rz: 0.115 },
        { y: 0.72, cx: s * 0.1, rx: 0.104, rz: 0.108 }
      ],
      24
    )
  const geo = mergeGeoms([waist, legTube(1), legTube(-1)])
  meshes.push(makeSkinnedMesh(geo, baseMat, skeleton, inf.shorts))

  // hem trim rings + waistband
  const trims = mergeGeoms([
    latheLoft([{ y: 0.725, cx: 0.1, rx: 0.106, rz: 0.11 }, { y: 0.7, cx: 0.1, rx: 0.105, rz: 0.109 }], 24),
    latheLoft([{ y: 0.725, cx: -0.1, rx: 0.106, rz: 0.11 }, { y: 0.7, cx: -0.1, rx: 0.105, rz: 0.109 }], 24),
    latheLoft([{ y: 1.055, rx: 0.157, rz: 0.109 }, { y: 1.035, rx: 0.16, rz: 0.112 }], 32)
  ])
  meshes.push(makeSkinnedMesh(trims, trimMat, skeleton, inf.shorts))
  return meshes
}

// ---------------- SOCKS ----------------

export function buildSockMeshes(skeleton, inf, colors) {
  const meshes = []
  const baseMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colors.base), roughness: 0.8 })
  const bandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colors.band), roughness: 0.8 })
  for (const s of [1, -1]) {
    const key = s === 1 ? 'sockL' : 'sockR'
    const sock = limbTube(
      [
        [s * 0.108, 0.43, 0.0],
        [s * 0.112, 0.36, -0.004],
        [s * 0.112, 0.24, -0.014],
        [s * 0.112, 0.115, -0.018],
        [s * 0.112, 0.075, -0.014]
      ],
      [0.071, { u: 0.068, v: 0.072 }, 0.056, 0.047, 0.048],
      16,
      { cap: false }
    )
    meshes.push(makeSkinnedMesh(sock, baseMat, skeleton, inf[key]))
    const band = limbTube(
      [
        [s * 0.1065, 0.462, 0.002],
        [s * 0.108, 0.425, 0.0]
      ],
      [0.0735, 0.0725],
      16,
      { cap: false }
    )
    meshes.push(makeSkinnedMesh(band, bandMat, skeleton, inf[key]))
  }
  return meshes
}

// ---------------- CLEATS ----------------

export function buildBootMeshes(skeleton, inf, colors) {
  const meshes = []
  const bootMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colors.base),
    roughness: 0.32,
    clearcoat: 0.8,
    clearcoatRoughness: 0.25
  })
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colors.accent),
    roughness: 0.4,
    emissive: new THREE.Color(colors.accent),
    emissiveIntensity: 0.08
  })
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe8e6e2, roughness: 0.5 })

  for (const s of [1, -1]) {
    const key = s === 1 ? 'bootL' : 'bootR'
    const x = s * 0.112
    // upper — a low tube along the foot, heel to toe
    const upper = limbTube(
      [
        [x, 0.085, -0.075],
        [x, 0.075, -0.03],
        [x, 0.062, 0.04],
        [x, 0.05, 0.1],
        [x, 0.038, 0.15]
      ],
      [
        { u: 0.038, v: 0.042 },
        { u: 0.044, v: 0.05 },
        { u: 0.046, v: 0.046 },
        { u: 0.042, v: 0.036 },
        { u: 0.032, v: 0.022 }
      ],
      16,
      { scaleV: 0.98 }
    )
    // ankle collar
    const collar = limbTube(
      [
        [x, 0.115, -0.045],
        [x, 0.085, -0.05]
      ],
      [0.037, 0.04],
      12,
      { cap: false }
    )
    const geo = mergeGeoms([upper, collar])
    // flatten the underside onto the sole plane
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0.022) p.setY(i, 0.022)
    }
    geo.computeVertexNormals()
    meshes.push(makeSkinnedMesh(geo, bootMat, skeleton, inf[key]))

    // sole plate + studs
    const soleParts = []
    const sole = new THREE.BoxGeometry(0.088, 0.014, 0.255).toNonIndexed()
    sole.translate(x, 0.016, 0.038)
    soleParts.push(sole)
    for (const [oz, ox] of [[-0.06, -0.025], [-0.06, 0.025], [0.02, -0.03], [0.02, 0.03], [0.09, -0.028], [0.09, 0.028], [0.135, 0]]) {
      const stud = new THREE.ConeGeometry(0.008, 0.014, 6).toNonIndexed()
      stud.rotateX(Math.PI)
      stud.translate(x + ox, 0.007, 0.038 + oz)
      soleParts.push(stud)
    }
    meshes.push(makeSkinnedMesh(mergeGeoms(soleParts), soleMat, skeleton, inf[key]))

    // accent swoosh-ish side blade
    const blade = new THREE.BoxGeometry(0.004, 0.028, 0.11).toNonIndexed()
    blade.rotateZ(s * -0.12)
    blade.rotateY(s * 0.08)
    blade.translate(x + s * 0.043, 0.055, 0.02)
    meshes.push(makeSkinnedMesh(blade, accentMat, skeleton, inf[key]))
  }
  return meshes
}
