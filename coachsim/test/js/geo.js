// Geometry helpers: a road path with arc-length lookup, and a merging builder (one mesh per material).
import * as THREE from 'three';

export class Path {
  constructor(pts) { // pts [[x,z],...] local metres
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const L = curve.getLength(); this.len = L; const n = Math.ceil(L);
    this.x = new Float32Array(n + 1); this.z = new Float32Array(n + 1); this.tx = new Float32Array(n + 1); this.tz = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const u = Math.min(1, i / L); const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      this.x[i] = p.x; this.z[i] = p.z; const l = Math.hypot(t.x, t.z); this.tx[i] = t.x / l; this.tz[i] = t.z / l;
    }
    this.n = n;
  }
  // frame at arc length s (clamped); left normal n = (tz, -tx)
  at(s, o = {}) {
    const f = Math.max(0, Math.min(this.n - 1e-4, s)); const i = Math.floor(f), k = f - i;
    o.x = this.x[i] + (this.x[i + 1] - this.x[i]) * k; o.z = this.z[i] + (this.z[i + 1] - this.z[i]) * k;
    let tx = this.tx[i] + (this.tx[i + 1] - this.tx[i]) * k, tz = this.tz[i] + (this.tz[i + 1] - this.tz[i]) * k; const l = Math.hypot(tx, tz);
    o.tx = tx / l; o.tz = tz / l; o.nx = o.tz; o.nz = -o.tx;
    if (s > this.n) { o.x += o.tx * (s - this.n); o.z += o.tz * (s - this.n); } else if (s < 0) { o.x += o.tx * s; o.z += o.tz * s; }
    return o;
  }
  // world point at (s, d)
  pt(s, d, o = {}) { const f = this.at(s, o); o.x = f.x + f.nx * d; o.z = f.z + f.nz * d; return o; }
  heading(s) { const f = this.at(s); return Math.atan2(-f.tz, f.tx); } // yaw for an object whose local +x is forward along +s
  // project world (x,z) -> {s,d}; hint s speeds search
  project(x, z, hint = -1) {
    let lo = 0, hi = this.n; if (hint >= 0) { lo = Math.max(0, Math.floor(hint - 40)); hi = Math.min(this.n, Math.ceil(hint + 40)); }
    let best = 1e18, bi = lo;
    for (let i = lo; i <= hi; i += 1) { const dx = x - this.x[i], dz = z - this.z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    const i = Math.min(bi, this.n - 1); const dx = x - this.x[i], dz = z - this.z[i];
    const s = i + dx * this.tx[i] + dz * this.tz[i]; const d = dx * this.tz[i] - dz * this.tx[i];
    return { s, d };
  }
}

// Collects triangles per material key, outputs meshes.
export class Builder {
  constructor() { this.b = new Map(); }
  get(k) { let e = this.b.get(k); if (!e) { e = { p: [], n: [], uv: [], c: [] }; this.b.set(k, e); } return e; }
  // quad a,b,c,d (counter-clockwise seen from front) each [x,y,z]; uvs [[u,v]x4]
  quad(k, a, b, c, d, uv, col) {
    const e = this.get(k);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const P = [a, b, c, a, c, d], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]];
    for (let i = 0; i < 6; i++) { e.p.push(P[i][0], P[i][1], P[i][2]); e.n.push(nx, ny, nz); e.uv.push(U[i][0], U[i][1]); if (col) e.c.push(col[0], col[1], col[2]); }
  }
  tri(k, a, b, c, uv) {
    const e = this.get(k);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    for (const [P, U] of [[a, uv[0]], [b, uv[1]], [c, uv[2]]]) { e.p.push(...P); e.n.push(nx / l, ny / l, nz / l); e.uv.push(U[0], U[1]); }
  }
  // oriented box: centre (x,y,z) bottom-centre, yaw, size w (along local x), h, dpt (along local z); uv scale metres
  box(k, x, y, z, yaw, w, h, dpt, uvs = 1, faces = 63) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const hw = w / 2, hd = dpt / 2;
    const v = [P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd), P(hw, 0, -hd), P(-hw, 0, -hd), P(-hw, h, -hd), P(hw, h, -hd)];
    const U = (a, b) => [[0, 0], [a * uvs, 0], [a * uvs, b * uvs], [0, b * uvs]];
    if (faces & 1) this.quad(k, v[0], v[1], v[2], v[3], U(w, h)); // +z
    if (faces & 2) this.quad(k, v[4], v[5], v[6], v[7], U(w, h)); // -z
    if (faces & 4) this.quad(k, v[1], v[4], v[7], v[2], U(dpt, h)); // +x
    if (faces & 8) this.quad(k, v[5], v[0], v[3], v[6], U(dpt, h)); // -x
    if (faces & 16) this.quad(k, v[3], v[2], v[7], v[6], U(w, dpt)); // top
    if (faces & 32) this.quad(k, v[5], v[4], v[1], v[0], U(w, dpt)); // bottom
  }
  meshes(mats, { cast = true, receive = true } = {}) {
    const out = [];
    for (const [k, e] of this.b) {
      if (!e.p.length) continue; const m = mats[k]; if (!m) { console.warn('no mat', k); continue; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2));
      if (e.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(e.c, 3));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast && !m.userData.noCast; mesh.receiveShadow = receive; mesh.name = k; out.push(mesh);
    }
    return out;
  }
}

// Merge child meshes of an Object3D into one geometry per material (for instancing vehicle models)
export function bakeByMaterial(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const k = o.material.uuid; if (!groups.has(k)) groups.set(k, { mat: o.material, gs: [] }); groups.get(k).gs.push(g);
  });
  const out = [];
  for (const { mat, gs } of groups.values()) {
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.computeBoundingSphere(); out.push({ geo, mat });
  }
  return out;
}
