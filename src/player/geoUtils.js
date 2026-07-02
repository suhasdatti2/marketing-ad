import * as THREE from 'three'

// ---------- generic mesh builders (all output non-indexed world-space geometry) ----------

// Loft through horizontal elliptical sections: [{ y, cx, cz, rx, rz }]
// phi = 0 faces +Z (front). Optional uvFn(phi01, t01, vert) writes custom UVs.
export function latheLoft(sections, radial = 40, { phiStart = 0, phiLength = Math.PI * 2, uvFn = null } = {}) {
  const rows = sections.length
  const grid = []
  for (let i = 0; i < rows; i++) {
    const s = sections[i]
    const row = []
    for (let j = 0; j <= radial; j++) {
      const phi = phiStart + (j / radial) * phiLength
      const x = (s.cx || 0) + Math.sin(phi) * s.rx
      const z = (s.cz || 0) + Math.cos(phi) * s.rz
      row.push(new THREE.Vector3(x, s.y, z))
    }
    grid.push(row)
  }
  return gridToGeometry(grid, (i, j) => {
    if (!uvFn) return [j / radial, i / (rows - 1)]
    return uvFn((phiStart + (j / radial) * phiLength) / (Math.PI * 2), i / (rows - 1), grid[i][j])
  })
}

// Tube along a polyline with per-point radius (parallel-transport frames).
// uvFn(phi01, t01, vert) — phi01 = 0 at the frame "up" direction.
export function limbTube(points, radii, radial = 16, { scaleU = 1, scaleV = 1, uvFn = null, cap = true } = {}) {
  const pts = points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p)))
  const n = pts.length
  // parallel transport frames
  const tangents = []
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    tangents.push(new THREE.Vector3().subVectors(b, a).normalize())
  }
  let up = Math.abs(tangents[0].y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)
  const normals = []
  const binormals = []
  for (let i = 0; i < n; i++) {
    const t = tangents[i]
    const b = new THREE.Vector3().crossVectors(t, up).normalize()
    const nn = new THREE.Vector3().crossVectors(b, t).normalize()
    normals.push(nn)
    binormals.push(b)
    up = nn
  }
  const grid = []
  for (let i = 0; i < n; i++) {
    const row = []
    const r = radii[i]
    const ru = (r.u !== undefined ? r.u : r) * scaleU
    const rv = (r.v !== undefined ? r.v : r) * scaleV
    for (let j = 0; j <= radial; j++) {
      const phi = (j / radial) * Math.PI * 2
      const v = new THREE.Vector3()
        .addScaledVector(normals[i], Math.cos(phi) * rv)
        .addScaledVector(binormals[i], Math.sin(phi) * ru)
        .add(pts[i])
      row.push(v)
    }
    grid.push(row)
  }
  let geo = gridToGeometry(grid, (i, j) => {
    if (!uvFn) return [j / radial, i / (n - 1)]
    return uvFn(j / radial, i / (n - 1), grid[i][j])
  })
  if (cap) {
    const capGeos = []
    for (const end of [0, n - 1]) {
      const r = radii[end]
      const rr = Math.max(r.u !== undefined ? r.u : r, r.v !== undefined ? r.v : r)
      const s = new THREE.SphereGeometry(1, radial, 8)
      s.scale((r.u !== undefined ? r.u : r) * scaleU, rr * 0.9, (r.v !== undefined ? r.v : r) * scaleV)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangents[end].clone().multiplyScalar(end === 0 ? -1 : 1))
      s.applyQuaternion(q)
      s.translate(pts[end].x, pts[end].y, pts[end].z)
      capGeos.push(s.toNonIndexed())
    }
    geo = mergeGeoms([geo, ...capGeos])
  }
  return geo
}

function gridToGeometry(grid, uvAt) {
  // indexed grid -> smooth vertex normals, then unrolled for merging
  const rows = grid.length
  const cols = grid[0].length
  const pos = []
  const uv = []
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = grid[i][j]
      pos.push(p.x, p.y, p.z)
      const [u, v] = uvAt(i, j)
      uv.push(u, v)
    }
  }
  const idx = []
  const at = (i, j) => i * cols + j
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      idx.push(at(i, j), at(i + 1, j), at(i + 1, j + 1))
      idx.push(at(i, j), at(i + 1, j + 1), at(i, j + 1))
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // weld the wrap seam normals (first/last column share positions)
  const normal = geo.attributes.normal
  for (let i = 0; i < rows; i++) {
    const a = at(i, 0)
    const b = at(i, cols - 1)
    const p0 = grid[i][0]
    const p1 = grid[i][cols - 1]
    if (p0.distanceToSquared(p1) < 1e-10) {
      const nx = (normal.getX(a) + normal.getX(b)) / 2
      const ny = (normal.getY(a) + normal.getY(b)) / 2
      const nz = (normal.getZ(a) + normal.getZ(b)) / 2
      normal.setXYZ(a, nx, ny, nz)
      normal.setXYZ(b, nx, ny, nz)
    }
  }
  return geo.toNonIndexed()
}

export function primSphere(pos, r, scale = [1, 1, 1], seg = 24) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)).toNonIndexed()
  g.scale(...scale)
  g.translate(...pos)
  return g
}

export function primBox(pos, size, rot = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(...size).toNonIndexed()
  const e = new THREE.Euler(...rot)
  g.applyQuaternion(new THREE.Quaternion().setFromEuler(e))
  g.translate(...pos)
  return g
}

// Remove triangles whose centroid fails the predicate
export function clipTriangles(geo, keepFn) {
  const src = geo.index ? geo.toNonIndexed() : geo
  const p = src.attributes.position
  const n = src.attributes.normal
  const uv = src.attributes.uv
  const pos = []
  const norms = []
  const uvs = []
  const c = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    c.set(0, 0, 0)
    for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(p, i + k))
    c.multiplyScalar(1 / 3)
    if (keepFn(c)) {
      for (let k = 0; k < 3; k++) {
        pos.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k))
        if (n) norms.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k))
        if (uv) uvs.push(uv.getX(i + k), uv.getY(i + k))
      }
    }
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  if (n) out.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3))
  else out.computeVertexNormals()
  return out
}

export function mergeGeoms(list) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g))
  let total = 0
  for (const g of geos) total += g.attributes.position.count
  const pos = new Float32Array(total * 3)
  const norm = new Float32Array(total * 3)
  const uv = new Float32Array(total * 2)
  let o = 0
  for (const g of geos) {
    const n = g.attributes.position.count
    pos.set(g.attributes.position.array, o * 3)
    if (g.attributes.normal) norm.set(g.attributes.normal.array, o * 3)
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2)
    o += n
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

// ---------- skinning solver ----------
// influences: [{ bone: index, a: Vector3, b: Vector3, r: number }]
// Weights via gaussian kernel on distance to segment — smooth blends at joints.
export function computeSkin(geo, influences) {
  const p = geo.attributes.position
  const count = p.count
  const idx = new Uint16Array(count * 4)
  const wgt = new Float32Array(count * 4)
  const v = new THREE.Vector3()
  const ab = new THREE.Vector3()
  const av = new THREE.Vector3()
  const closest = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(p, i)
    const cands = []
    for (const inf of influences) {
      ab.subVectors(inf.b, inf.a)
      av.subVectors(v, inf.a)
      const t = THREE.MathUtils.clamp(av.dot(ab) / ab.lengthSq(), 0, 1)
      closest.copy(inf.a).addScaledVector(ab, t)
      const d = v.distanceTo(closest)
      const w = Math.exp(-2.2 * (d / inf.r) * (d / inf.r))
      cands.push([inf.bone, w])
    }
    cands.sort((x, y) => y[1] - x[1])
    const top = cands.slice(0, 4)
    let sum = 0
    for (const t of top) sum += t[1]
    if (sum < 1e-8) {
      top[0][1] = 1
      sum = 1
    }
    for (let k = 0; k < 4; k++) {
      idx[i * 4 + k] = top[k] ? top[k][0] : 0
      wgt[i * 4 + k] = top[k] ? top[k][1] / sum : 0
    }
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4))
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4))
  return geo
}

export function makeSkinnedMesh(geo, material, skeleton, influences) {
  computeSkin(geo, influences)
  const mesh = new THREE.SkinnedMesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.bind(skeleton, new THREE.Matrix4())
  return mesh
}
