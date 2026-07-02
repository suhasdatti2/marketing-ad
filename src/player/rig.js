import * as THREE from 'three'

// World-space joint positions, rest pose (relaxed A-pose), ~1.86 m athlete
export const J = {
  root: [0, 0, 0],
  hips: [0, 1.02, 0],
  spine: [0, 1.13, 0.005],
  chest: [0, 1.3, 0.005],
  neck: [0, 1.505, -0.005],
  head: [0, 1.585, 0.0],
  shoulderL: [0.06, 1.46, -0.005],
  upperArmL: [0.185, 1.45, -0.005],
  forearmL: [0.272, 1.185, 0.01],
  handL: [0.318, 0.955, 0.035],
  handEndL: [0.335, 0.83, 0.055],
  upLegL: [0.095, 0.99, 0.005],
  legL: [0.107, 0.545, 0.01],
  footL: [0.112, 0.1, -0.02],
  toeL: [0.112, 0.03, 0.115]
}
// mirror right side
for (const k of Object.keys(J)) {
  if (k.endsWith('L')) {
    const [x, y, z] = J[k]
    J[k.slice(0, -1) + 'R'] = [-x, y, z]
  }
}

export const BONE_NAMES = [
  'root', 'hips', 'spine', 'chest', 'neck', 'head',
  'shoulderL', 'upperArmL', 'forearmL', 'handL',
  'shoulderR', 'upperArmR', 'forearmR', 'handR',
  'upLegL', 'legL', 'footL', 'toeL',
  'upLegR', 'legR', 'footR', 'toeR'
]

const PARENTS = {
  hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  shoulderL: 'chest', upperArmL: 'shoulderL', forearmL: 'upperArmL', handL: 'forearmL',
  shoulderR: 'chest', upperArmR: 'shoulderR', forearmR: 'upperArmR', handR: 'forearmR',
  upLegL: 'hips', legL: 'upLegL', footL: 'legL', toeL: 'footL',
  upLegR: 'hips', legR: 'upLegR', footR: 'legR', toeR: 'footR'
}

export function buildSkeleton() {
  const bones = {}
  const list = []
  for (const name of BONE_NAMES) {
    const b = new THREE.Bone()
    b.name = name
    bones[name] = b
    list.push(b)
  }
  for (const name of BONE_NAMES) {
    if (name === 'root') continue
    const parent = bones[PARENTS[name]]
    parent.add(bones[name])
    const p = J[name]
    const pp = J[PARENTS[name]]
    bones[name].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2])
  }
  bones.root.position.set(...J.root)
  bones.root.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton(list)
  const index = {}
  list.forEach((b, i) => (index[b.name] = i))
  return { bones, skeleton, index }
}

const V = (k) => new THREE.Vector3(...J[k])
const seg = (index, name, a, b, r) => ({ bone: index[name], a: V(a), b: V(b), r })
const segP = (index, name, a, bVec, r) => ({ bone: index[name], a: V(a), b: bVec, r })

// Influence sets: which bones can deform which mesh
export function influenceSets(index) {
  const torso = [
    seg(index, 'hips', 'hips', 'spine', 0.17),
    seg(index, 'spine', 'spine', 'chest', 0.17),
    seg(index, 'chest', 'chest', 'neck', 0.19),
    seg(index, 'neck', 'neck', 'head', 0.075)
  ]
  const head = [
    segP(index, 'head', 'head', new THREE.Vector3(0, 1.8, 0), 0.16),
    seg(index, 'neck', 'neck', 'head', 0.07)
  ]
  const armL = [
    seg(index, 'shoulderL', 'shoulderL', 'upperArmL', 0.095),
    seg(index, 'upperArmL', 'upperArmL', 'forearmL', 0.08),
    seg(index, 'forearmL', 'forearmL', 'handL', 0.068),
    seg(index, 'handL', 'handL', 'handEndL', 0.075)
  ]
  const armR = [
    seg(index, 'shoulderR', 'shoulderR', 'upperArmR', 0.095),
    seg(index, 'upperArmR', 'upperArmR', 'forearmR', 0.08),
    seg(index, 'forearmR', 'forearmR', 'handR', 0.068),
    seg(index, 'handR', 'handR', 'handEndR', 0.075)
  ]
  const legL = [
    seg(index, 'upLegL', 'upLegL', 'legL', 0.12),
    seg(index, 'legL', 'legL', 'footL', 0.095),
    seg(index, 'footL', 'footL', 'toeL', 0.075),
    seg(index, 'toeL', 'toeL', 'toeL', 0.045)
  ]
  const legR = [
    seg(index, 'upLegR', 'upLegR', 'legR', 0.12),
    seg(index, 'legR', 'legR', 'footR', 0.095),
    seg(index, 'footR', 'footR', 'toeR', 0.075),
    seg(index, 'toeR', 'toeR', 'toeR', 0.045)
  ]

  return {
    body: [...torso, ...head, ...armL, ...armR, ...legL, ...legR],
    head,
    jersey: [
      seg(index, 'hips', 'hips', 'spine', 0.19),
      seg(index, 'spine', 'spine', 'chest', 0.19),
      seg(index, 'chest', 'chest', 'neck', 0.21),
      seg(index, 'shoulderL', 'shoulderL', 'upperArmL', 0.1),
      seg(index, 'shoulderR', 'shoulderR', 'upperArmR', 0.1),
      seg(index, 'upperArmL', 'upperArmL', 'forearmL', 0.085),
      seg(index, 'upperArmR', 'upperArmR', 'forearmR', 0.085)
    ],
    shorts: [
      seg(index, 'hips', 'hips', 'spine', 0.2),
      seg(index, 'upLegL', 'upLegL', 'legL', 0.125),
      seg(index, 'upLegR', 'upLegR', 'legR', 0.125)
    ],
    sockL: [
      seg(index, 'upLegL', 'upLegL', 'legL', 0.1),
      seg(index, 'legL', 'legL', 'footL', 0.1),
      seg(index, 'footL', 'footL', 'toeL', 0.07)
    ],
    sockR: [
      seg(index, 'upLegR', 'upLegR', 'legR', 0.1),
      seg(index, 'legR', 'legR', 'footR', 0.1),
      seg(index, 'footR', 'footR', 'toeR', 0.07)
    ],
    bootL: [
      seg(index, 'legL', 'legL', 'footL', 0.08),
      seg(index, 'footL', 'footL', 'toeL', 0.09),
      seg(index, 'toeL', 'toeL', 'toeL', 0.06)
    ],
    bootR: [
      seg(index, 'legR', 'legR', 'footR', 0.08),
      seg(index, 'footR', 'footR', 'toeR', 0.09),
      seg(index, 'toeR', 'toeR', 'toeR', 0.06)
    ]
  }
}
