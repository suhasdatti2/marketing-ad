import * as THREE from 'three'
import { latheLoft, limbTube, primSphere, primBox, clipTriangles, mergeGeoms, makeSkinnedMesh } from './geoUtils.js'
import { J } from './rig.js'

const V = (k) => new THREE.Vector3(...J[k])

export function buildBodyMeshes(skeleton, inf) {
  const meshes = []

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc08d67,
    roughness: 0.58,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffd9b8),
    clearcoat: 0.04,
    clearcoatRoughness: 0.7
  })
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f0c0a, roughness: 0.82, metalness: 0 })
  const stubbleMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.95, transparent: true, opacity: 0.3, depthWrite: false })
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0x9d968e, roughness: 0.5 })
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1d120c, roughness: 0.35 })

  // ---- torso (mostly hidden under the jersey but grounds silhouette) ----
  const torso = latheLoft(
    [
      { y: 0.97, rx: 0.15, rz: 0.104 },
      { y: 1.02, rx: 0.157, rz: 0.109 },
      { y: 1.1, rx: 0.146, rz: 0.1 },
      { y: 1.2, rx: 0.152, rz: 0.106 },
      { y: 1.3, rx: 0.165, rz: 0.115, cz: 0.004 },
      { y: 1.4, rx: 0.171, rz: 0.113, cz: 0.002 },
      { y: 1.46, rx: 0.156, rz: 0.1 },
      { y: 1.5, rx: 0.095, rz: 0.078 },
      { y: 1.53, rx: 0.056, rz: 0.056, cz: -0.004 }
    ],
    44
  )

  // deltoids
  const deltL = primSphere([0.18, 1.432, -0.002], 0.057, [1.05, 1.22, 0.95])
  const deltR = primSphere([-0.18, 1.432, -0.002], 0.057, [1.05, 1.22, 0.95])

  // neck
  const neck = limbTube([V('neck').setZ(0.005), [0, 1.6, 0.008]], [0.054, 0.05], 18, { cap: false })

  // ---- arms (continuous shoulder -> wrist -> hand, no seam) ----
  const buildArm = (s) => {
    const wristY = J[s === 1 ? 'handL' : 'handR'][1]
    const x = s * 0.318
    const arm = limbTube(
      [
        V(s === 1 ? 'upperArmL' : 'upperArmR'),
        [s * 0.23, 1.32, 0.0],
        V(s === 1 ? 'forearmL' : 'forearmR'),
        [s * 0.298, 1.07, 0.02],
        [x, wristY, 0.035], // wrist
        [x + s * 0.004, wristY - 0.055, 0.05], // palm
        [x + s * 0.002, wristY - 0.125, 0.052] // finger tips (relaxed, slightly forward)
      ],
      [0.055, 0.052, 0.043, 0.043, 0.03, { u: 0.028, v: 0.044 }, { u: 0.02, v: 0.03 }],
      20
    )
    return arm
  }
  const armL = buildArm(1)
  const armR = buildArm(-1)
  // thumb nubs
  const thumbL = primSphere([0.298, J.handL[1] - 0.05, 0.06], 0.017, [1, 1.5, 0.8])
  const thumbR = primSphere([-0.298, J.handR[1] - 0.05, 0.06], 0.017, [1, 1.5, 0.8])

  // ---- legs ----
  const legLg = limbTube(
    [V('upLegL'), [0.103, 0.78, 0.012], V('legL'), [0.112, 0.4, -0.002], [0.112, 0.24, -0.015], V('footL')],
    [0.084, 0.079, 0.056, { u: 0.06, v: 0.064 }, 0.047, 0.035],
    18
  )
  const legRg = limbTube(
    [V('upLegR'), [-0.103, 0.78, 0.012], V('legR'), [-0.112, 0.4, -0.002], [-0.112, 0.24, -0.015], V('footR')],
    [0.084, 0.079, 0.056, { u: 0.06, v: 0.064 }, 0.047, 0.035],
    18
  )

  const bodyGeo = mergeGeoms([torso, deltL, deltR, neck, armL, armR, thumbL, thumbR, legLg, legRg])
  meshes.push(makeSkinnedMesh(bodyGeo, skinMat, skeleton, inf.body))

  // ---- head ----
  const cranium = primSphere([0, 1.682, 0.0], 0.097, [0.88, 1.06, 1.0], 32)
  const jaw = primSphere([0, 1.617, 0.018], 0.075, [0.8, 0.74, 0.88], 24)
  const chin = primSphere([0, 1.582, 0.05], 0.028, [0.9, 0.7, 0.9], 16)
  const nose = primSphere([0, 1.655, 0.098], 0.02, [0.55, 1.05, 0.85], 16)
  const earL = primSphere([0.086, 1.665, -0.008], 0.026, [0.32, 1.0, 0.7], 12)
  const earR = primSphere([-0.086, 1.665, -0.008], 0.026, [0.32, 1.0, 0.7], 12)
  const headGeo = mergeGeoms([cranium, jaw, chin, nose, earL, earR])
  meshes.push(makeSkinnedMesh(headGeo, skinMat, skeleton, inf.head))

  // ---- hair: short crop with low fade ----
  let hairTop = primSphere([0, 1.688, -0.004], 0.1015, [0.885, 1.06, 1.01], 32)
  hairTop = clipTriangles(hairTop, (c) => c.y > 1.7 || (c.z < 0.015 && c.y > 1.652) || (c.z < -0.045 && c.y > 1.615))
  const hairMesh = makeSkinnedMesh(hairTop, hairMat, skeleton, inf.head)
  hairMesh.castShadow = true
  meshes.push(hairMesh)

  // stubble beard shell
  let beard = mergeGeoms([
    primSphere([0, 1.616, 0.019], 0.0765, [0.81, 0.75, 0.89], 24),
    primSphere([0, 1.582, 0.051], 0.029, [0.92, 0.72, 0.92], 16)
  ])
  beard = clipTriangles(beard, (c) => c.y < 1.638 && c.z > -0.03 && !(c.z > 0.055 && c.y > 1.615))
  const beardMesh = makeSkinnedMesh(beard, stubbleMat, skeleton, inf.head)
  beardMesh.castShadow = false
  meshes.push(beardMesh)

  // ---- eyes & brows ----
  const scleraL = primSphere([0.033, 1.667, 0.0865], 0.0105, [1.0, 0.55, 0.5], 12)
  const scleraR = primSphere([-0.033, 1.667, 0.0865], 0.0105, [1.0, 0.55, 0.5], 12)
  const eyesMesh = makeSkinnedMesh(mergeGeoms([scleraL, scleraR]), scleraMat, skeleton, inf.head)
  eyesMesh.castShadow = false
  meshes.push(eyesMesh)

  const irisL = primSphere([0.033, 1.666, 0.0915], 0.0065, [1, 0.85, 0.45], 10)
  const irisR = primSphere([-0.033, 1.666, 0.0915], 0.0065, [1, 0.85, 0.45], 10)
  const irisMesh = makeSkinnedMesh(mergeGeoms([irisL, irisR]), irisMat, skeleton, inf.head)
  irisMesh.castShadow = false
  meshes.push(irisMesh)

  const browL = primBox([0.036, 1.692, 0.0875], [0.034, 0.0062, 0.007], [0, -0.25, -0.1])
  const browR = primBox([-0.036, 1.692, 0.0875], [0.034, 0.0062, 0.007], [0, 0.25, 0.1])
  const browMesh = makeSkinnedMesh(mergeGeoms([browL, browR]), hairMat, skeleton, inf.head)
  browMesh.castShadow = false
  meshes.push(browMesh)

  return meshes
}
