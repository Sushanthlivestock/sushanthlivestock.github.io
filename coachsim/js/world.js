// Streamed city: OSM roads, buildings, parks, rail from pre-built tiles; water, ground, route guide.
import * as THREE from 'three';
const ROAD_Y = [0.075, 0.066, 0.058, 0.05, 0.042, 0.036];

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function speckle(g, w, h, base, n, amp) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (Math.random() - 0.5) * amp; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
}
// road texture: u across the full width, v along (1 unit = 10 m)
function roadTex(lanes, oneway) {
  return canvasTex(128, 256, (g, w, h) => {
    speckle(g, w, h, '#4a4b4d', 2500, 0.18);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(w * 0.2, 0, w * 0.15, h); g.fillRect(w * 0.65, 0, w * 0.15, h); // tyre tracks
    if (lanes >= 2) {
      g.fillStyle = '#e9e6dc'; g.fillRect(2, 0, 3, h); g.fillRect(w - 5, 0, 3, h);
      for (let k = 1; k < lanes; k++) {
        const x = Math.round(k * w / lanes) - 1, centre = !oneway && k === lanes / 2;
        if (centre && lanes >= 4) { g.fillStyle = '#e8c84a'; g.fillRect(x - 3, 0, 2, h); g.fillRect(x + 2, 0, 2, h); }
        else { g.fillStyle = centre ? '#efe9d8' : '#dedbd0'; for (let y = 0; y < h; y += 64) g.fillRect(x, y, 3, 34); }
      }
    }
  });
}
function facadeTex(night) {
  return canvasTex(128, 128, (g, w, h) => {
    if (night) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    else speckle(g, w, h, '#ffffff', 600, 0.12);
    for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
      const x = fx * 32 + 7, y = fy * 32 + 9;
      if (night) { const r = Math.random(); g.fillStyle = r < 0.45 ? `rgba(255,${200 + Math.random() * 40 | 0},${120 + Math.random() * 60 | 0},1)` : r < 0.55 ? '#cfe8ff' : '#000'; g.fillRect(x, y, 18, 15); }
      else { g.fillStyle = '#5d6770'; g.fillRect(x, y, 18, 15); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y, 18, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 2, y + 15, 22, 3); }
    }
  });
}
const PALETTE = ['#efe6d2', '#f4efe4', '#e8d9b8', '#f1d7c4', '#dfe6ea', '#e6e0d0', '#f3e7b9', '#d9d2c5', '#ead1d1', '#d7e4cf', '#f6f2ea', '#cfc6b8'].map(c => new THREE.Color(c));

export class World {
  constructor(scene, meta, base = 'data/') {
    this.scene = scene; this.meta = meta; this.base = base; this.T = meta.tile;
    this.tiles = new Map(); this.queue = []; this.loading = 0; this.radius = 1200;
    this.grid = new Map(); // collision: cell -> [{poly, tile}]
    this.group = new THREE.Group(); scene.add(this.group);
    this.roadMats = {};
    this.facade = facadeTex(false); this.facadeN = facadeTex(true);
    this.bldMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.facade, roughness: 0.92, metalness: 0, emissive: 0xffffff, emissiveMap: this.facadeN, emissiveIntensity: 0 });
    this.roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    this.parkMat = new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 1, side: THREE.DoubleSide });
    this.railMat = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g, w, h) => { speckle(g, w, h, '#6b6156', 900, 0.3); g.fillStyle = '#4a3b2c'; for (let y = 0; y < h; y += 8) g.fillRect(6, y, w - 12, 4); g.fillStyle = '#9aa0a6'; g.fillRect(16, 0, 4, h); g.fillRect(w - 20, 0, 4, h); }), roughness: 0.9 });
    this.tankMat = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.6 });
    this.buildGround(); this.buildWater(); this.buildTerminalsBase();
  }
  roadMat(lanes, ow) {
    const L = Math.max(1, Math.min(ow ? 4 : 6, lanes)), k = (ow ? 'o' : 't') + L;
    if (!this.roadMats[k]) this.roadMats[k] = new THREE.MeshStandardMaterial({ map: roadTex(L, ow), roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    return this.roadMats[k];
  }
  buildGround() {
    const tex = canvasTex(256, 256, (g, w, h) => { speckle(g, w, h, '#b9a98c', 7000, 0.22); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,120,70,${Math.random() * 0.18})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 20, 0, 7); g.fill(); } });
    tex.repeat.set(1500, 1500);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; this.scene.add(m); this.ground = m;
  }
  polyMesh(polys, y, mat, uvScale = 0) {
    const pos = [], idx = [], uv = [];
    for (const p of polys) {
      const v2 = p.map(q => new THREE.Vector2(q[0], q[1]));
      if (THREE.ShapeUtils.isClockWise(v2)) v2.reverse();
      const tri = THREE.ShapeUtils.triangulateShape(v2, []); const o = pos.length / 3;
      for (const v of v2) { pos.push(v.x, y, v.y); uv.push(v.x * uvScale, v.y * uvScale); }
      for (const t of tri) idx.push(o + t[0], o + t[2], o + t[1]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // ensure normals face up
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  buildWater() {
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x2f5f78, roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide });
    this.water = this.polyMesh(this.meta.water, 0.03, this.waterMat); this.scene.add(this.water);
    // Tank Bund style stone edge along water bodies
    this.waterPolys = this.meta.water;
  }
  buildTerminalsBase() {
    const apron = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { speckle(g, w, h, '#8d8b86', 2500, 0.2); g.strokeStyle = 'rgba(40,40,40,0.25)'; g.strokeRect(0, 0, w, h); }), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide });
    apron.map.repeat.set(1, 1);
    for (const k of ['jbs', 'mgbs']) { const m = this.polyMesh([this.meta[k]], 0.032, apron, 0.08); this.scene.add(m); }
  }
  setRadius(r) { this.radius = r; }
  update(x, z, budget = 1) {
    const T = this.T, R = this.radius, need = new Set();
    const x0 = Math.floor((x - R) / T), x1 = Math.floor((x + R) / T), z0 = Math.floor((z - R) / T), z1 = Math.floor((z + R) / T);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const cx = (i + 0.5) * T, cz = (j + 0.5) * T; if (Math.hypot(cx - x, cz - z) > R + T * 0.7) continue;
      const k = i + ',' + j; need.add(k);
      if (!this.tiles.has(k) && this.meta.tileSet.has(k)) { this.tiles.set(k, { state: 'q', d: Math.hypot(cx - x, cz - z) }); }
    }
    // fetch nearest first, at most 3 in flight
    const pend = [...this.tiles.entries()].filter(([, t]) => t.state === 'q').sort((a, b) => a[1].d - b[1].d);
    for (const [k, t] of pend) { if (this.loading >= 3) break; this.fetchTile(k, t); }
    // build at most `budget` downloaded tiles per frame
    let n = 0; for (const [k, t] of this.tiles) { if (t.state === 'got' && n < budget) { this.buildTile(k, t); n++; } }
    // unload far tiles
    for (const [k, t] of this.tiles) {
      const [i, j] = k.split(',').map(Number), cx = (i + 0.5) * T, cz = (j + 0.5) * T;
      if (Math.hypot(cx - x, cz - z) > R + T * 2.2) { this.unload(k, t); }
    }
  }
  pending() { let p = 0; for (const t of this.tiles.values()) if (t.state !== 'ok') p++; return p; }
  fetchTile(k, t) {
    t.state = 'f'; this.loading++;
    const [i, j] = k.split(',');
    fetch(this.base + 't_' + i + '_' + j + '.json').then(r => r.json()).then(d => { t.data = d; t.state = 'got'; this.bytes = (this.bytes || 0) + 1; })
      .catch(() => { t.state = 'q'; t.d += 1e6; }).finally(() => this.loading--);
  }
  unload(k, t) {
    if (t.group) { this.group.remove(t.group); t.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    if (t.cells) for (const c of t.cells) { const arr = this.grid.get(c); if (arr) { const f = arr.filter(e => e.tile !== k); if (f.length) this.grid.set(c, f); else this.grid.delete(c); } }
    this.tiles.delete(k);
  }
  buildTile(k, t) {
    const [ti, tj] = k.split(',').map(Number), ox = ti * this.T, oz = tj * this.T, d = t.data, g = new THREE.Group();
    const dec = (arr) => { const o = []; for (let i = 0; i < arr.length; i += 2) o.push([ox + arr[i] / 10, oz + arr[i + 1] / 10]); return o; };
    // roads grouped by material
    const groups = {};
    d.r.forEach((r, n) => {
      const [c, lanes, ow, w, enc] = r, pts = dec(enc); const mk = (ow ? 'o' : 't') + Math.max(1, Math.min(ow ? 4 : 6, lanes));
      const G = groups[mk] || (groups[mk] = { lanes, ow, pos: [], uv: [], idx: [] });
      this.ribbon(G, pts, w, ROAD_Y[c] + (n % 4) * 0.0015);
    });
    for (const G of Object.values(groups)) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2)); geo.setIndex(G.idx);
      const nrm = new Float32Array(G.pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const m = new THREE.Mesh(geo, this.roadMat(G.lanes, G.ow)); m.receiveShadow = true; g.add(m);
    }
    // rail
    if (d.rl.length) { const G = { pos: [], uv: [], idx: [] }; d.rl.forEach(e => this.ribbon(G, dec(e), 3.2, 0.03)); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv.map((v, i) => i % 2 ? v * 4 : v), 2)); geo.setIndex(G.idx); geo.computeVertexNormals(); this.railMat.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo, this.railMat)); }
    if (d.p.length) g.add(this.polyMesh(d.p.map(dec), 0.025, this.parkMat));
    // buildings: walls + roofs merged per tile; collision cells
    const wp = [], wn = [], wc = [], wu = [], rp = [], rc = [], ri = [], tanks = [];
    t.cells = new Set();
    for (const [h, col, enc] of d.b) {
      const p = dec(enc); const c = PALETTE[col % PALETTE.length], shade = 0.85 + (col % 7) * 0.025;
      const n = p.length;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
        const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; // outward for ccw (x,z) polygons
        const u1 = L / 4, v1 = h / 3.2;
        wp.push(a[0], 0, a[1], b[0], h, b[1], b[0], 0, b[1], a[0], 0, a[1], a[0], h, a[1], b[0], h, b[1]);
        wu.push(0, 0, u1, v1, u1, 0, 0, 0, 0, v1, u1, v1);
        for (let q = 0; q < 6; q++) { wn.push(nx, 0, nz); wc.push(c.r * shade, c.g * shade, c.b * shade); }
      }
      const v2 = p.map(q => new THREE.Vector2(q[0], q[1])); const tri = THREE.ShapeUtils.triangulateShape(v2, []); const o = rp.length / 3;
      const rcol = 0.62 + (col % 5) * 0.05;
      for (const q of p) { rp.push(q[0], h, q[1]); rc.push(rcol, rcol * 0.97, rcol * 0.93); }
      for (const tr of tri) ri.push(o + tr[0], o + tr[2], o + tr[1]);
      if (col % 3 === 0 && h > 5) { let cx = 0, cz = 0; p.forEach(q => { cx += q[0]; cz += q[1]; }); tanks.push([cx / n, h, cz / n]); }
      // collision cells (25 m)
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (const q of p) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mnz = Math.min(mnz, q[1]); mxz = Math.max(mxz, q[1]); }
      const e = { poly: p, tile: k, box: [mnx, mnz, mxx, mxz] };
      for (let cx = Math.floor(mnx / 25); cx <= Math.floor(mxx / 25); cx++) for (let cz = Math.floor(mnz / 25); cz <= Math.floor(mxz / 25); cz++) {
        const ck = cx + ',' + cz; t.cells.add(ck); const arr = this.grid.get(ck); if (arr) arr.push(e); else this.grid.set(ck, [e]);
      }
    }
    if (wp.length) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
      const m = new THREE.Mesh(geo, this.bldMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri);
      const nr = new Float32Array(rp.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; rg.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
      const rm = new THREE.Mesh(rg, this.roofMat); rm.receiveShadow = true; rm.castShadow = true; g.add(rm);
    }
    if (tanks.length) { // black rooftop water tanks, a Hyderabad skyline signature
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 0.7, 1.3, 8), this.tankMat, tanks.length); const M = new THREE.Matrix4();
      tanks.forEach((q, i) => { M.makeTranslation(q[0], q[1] + 0.65, q[2]); im.setMatrixAt(i, M); }); g.add(im);
    }
    t.group = g; t.state = 'ok'; t.data = null; this.group.add(g);
  }
  ribbon(G, pts, w, y) {
    const hw = w / 2, o = G.pos.length / 3; let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      let nx = -dz, nz = dx, k = 1;
      if (i > 0 && i < pts.length - 1) { // miter, limited
        const d1x = p[0] - a[0], d1z = p[1] - a[1], l1 = Math.hypot(d1x, d1z) || 1; const cos = (-d1z / l1) * nx + (d1x / l1) * nz; k = Math.min(2, 1 / Math.max(0.5, cos));
      }
      if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      G.pos.push(p[0] - nx * hw * k, y, p[1] - nz * hw * k, p[0] + nx * hw * k, y, p[1] + nz * hw * k);
      G.uv.push(0, acc / 10, 1, acc / 10);
      if (i > 0) { const q = o + (i - 1) * 2; G.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  // building collision: returns true if any test point is inside a loaded building
  hit(points) {
    for (const [x, z] of points) {
      const arr = this.grid.get(Math.floor(x / 25) + ',' + Math.floor(z / 25)); if (!arr) continue;
      for (const e of arr) { const b = e.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; if (inPoly(x, z, e.poly)) return true; }
    }
    return false;
  }
  // building penetration: for each test point inside a building, the vector to the nearest wall (out of the building).
  // returns { d: summed depth, nx, nz: unit push-out direction } or null when clear
  penetration(points) {
    let sum = 0, vx = 0, vz = 0;
    for (const [x, z] of points) {
      const arr = this.grid.get(Math.floor(x / 25) + ',' + Math.floor(z / 25)); if (!arr) continue;
      for (const e of arr) {
        const b = e.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; if (!inPoly(x, z, e.poly)) continue;
        let bd = 1e9, ox = 0, oz = 0; const P = e.poly;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const ax = P[j][0], az = P[j][1], ex = P[i][0] - ax, ez = P[i][1] - az, L2 = ex * ex + ez * ez || 1e-9;
          const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t - x, qz = az + ez * t - z, d = Math.hypot(qx, qz);
          if (d < bd) { bd = d; ox = qx; oz = qz; }
        }
        sum += bd; vx += ox; vz += oz; break;
      }
    }
    if (sum <= 0) return null;
    const n = Math.hypot(vx, vz) || 1; return { d: sum, nx: vx / n, nz: vz / n };
  }
  setNight(n) { this.bldMat.emissiveIntensity = n * 0.9; }
}
export function inPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi) c = !c;
  }
  return c;
}
export { canvasTex };
