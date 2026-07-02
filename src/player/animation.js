// Procedural animation controller — layered, weight-blended clips:
// idle breathing, weight shifting, natural look-around, slow turn, walk cycle.
// All rotations are composed additively over the rest pose each frame.

const clamp01 = (v) => Math.max(0, Math.min(1, v))

export class Animator {
  constructor(bones) {
    this.b = bones
    this.t = 0
    // blend weights (tweened externally via gsap)
    this.w = { idle: 1, walk: 0 }
    this.basePositions = {}
    for (const k of Object.keys(bones)) {
      this.basePositions[k] = bones[k].position.clone()
    }
  }

  reset() {
    this.t = 0
  }

  update(dt) {
    this.t += dt
    const t = this.t
    const b = this.b
    const wI = this.w.idle
    const wW = this.w.walk

    // zero out pose (rotations are additive from rest)
    for (const k of Object.keys(b)) {
      b[k].rotation.set(0, 0, 0)
      b[k].position.copy(this.basePositions[k])
    }

    // ---------- base pose (always on): relaxed athletic stance ----------
    b.forearmL.rotation.x -= 0.14
    b.forearmR.rotation.x -= 0.14
    b.upperArmL.rotation.z += 0.05
    b.upperArmR.rotation.z -= 0.05
    b.head.rotation.x -= 0.03

    // ---------- idle layer ----------
    if (wI > 0.001) {
      // breathing (~3.8s cycle)
      const br = Math.sin(t * 1.65)
      b.chest.rotation.x += br * 0.014 * wI
      b.chest.position.z += br * 0.0035 * wI
      b.neck.rotation.x -= br * 0.01 * wI
      b.shoulderL.rotation.z += br * 0.012 * wI
      b.shoulderR.rotation.z -= br * 0.012 * wI

      // weight shifting (~9s cycle)
      const s = Math.sin(t * 0.7)
      b.hips.position.x += s * 0.02 * wI
      b.hips.position.y -= Math.abs(s) * 0.006 * wI
      b.hips.rotation.z -= s * 0.045 * wI
      b.spine.rotation.z += s * 0.032 * wI
      b.chest.rotation.z += s * 0.02 * wI
      b.head.rotation.z -= s * 0.014 * wI
      b.upLegL.rotation.z += s * 0.035 * wI
      b.upLegR.rotation.z += s * 0.035 * wI

      // slow turn in place (subtle, keeps him alive on long shots)
      b.root.rotation.y += (Math.sin(t * 0.1) * 0.16 + Math.sin(t * 0.043 + 1.3) * 0.1) * wI

      // natural look-around: layered slow sines read like intentional glances
      const lookY = Math.sin(t * 0.27) * 0.55 + Math.sin(t * 0.113 + 2.1) * 0.45
      const lookX = Math.sin(t * 0.19 + 0.7) * 0.3
      b.head.rotation.y += lookY * 0.3 * wI
      b.neck.rotation.y += lookY * 0.16 * wI
      b.head.rotation.x += lookX * 0.08 * wI
      b.chest.rotation.y += lookY * 0.05 * wI

      // micro arm sway
      b.upperArmL.rotation.x += Math.sin(t * 0.7 + 1.0) * 0.02 * wI
      b.upperArmR.rotation.x += Math.sin(t * 0.7 + 2.4) * 0.02 * wI
    }

    // ---------- walk layer (slow confident walk, in place) ----------
    if (wW > 0.001) {
      const om = Math.PI * 2 * 0.72 // step rate
      const th = t * om
      const A = 0.42

      const swingL = Math.sin(th)
      const swingR = Math.sin(th + Math.PI)

      b.upLegL.rotation.x += -A * swingL * wW
      b.upLegR.rotation.x += -A * swingR * wW
      // knee flexion peaks during each leg's swing phase
      b.legL.rotation.x += 0.62 * Math.pow(clamp01(Math.sin(th + 0.85)), 1.4) * wW
      b.legR.rotation.x += 0.62 * Math.pow(clamp01(Math.sin(th + Math.PI + 0.85)), 1.4) * wW
      // ankles keep the feet near-level
      b.footL.rotation.x += (0.4 * A * swingL - 0.28 * clamp01(Math.sin(th + 0.85))) * wW
      b.footR.rotation.x += (0.4 * A * swingR - 0.28 * clamp01(Math.sin(th + Math.PI + 0.85))) * wW

      // pelvis + torso counter-motion
      b.hips.position.y += (-0.018 + 0.02 * Math.abs(Math.cos(th))) * wW
      b.hips.rotation.y += 0.09 * swingL * wW
      b.hips.rotation.z += 0.035 * Math.sin(th) * wW
      b.chest.rotation.y += -0.075 * swingL * wW
      b.spine.rotation.x += 0.03 * wW
      b.head.rotation.y += 0.045 * swingL * wW

      // arm swing (opposite phase to same-side leg)
      b.upperArmL.rotation.x += 0.3 * swingL * wW
      b.upperArmR.rotation.x += 0.3 * swingR * wW
      b.forearmL.rotation.x += (-0.1 - 0.12 * clamp01(swingL)) * wW
      b.forearmR.rotation.x += (-0.1 - 0.12 * clamp01(swingR)) * wW

      // breathing still present while walking
      const br = Math.sin(t * 2.2)
      b.chest.rotation.x += br * 0.008 * wW
    }
  }
}
