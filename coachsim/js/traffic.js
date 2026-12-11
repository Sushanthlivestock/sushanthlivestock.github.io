// Simple computer-driven traffic along the corridor: autos, bikes, cars, RTC buses with car-following and signals.
import * as THREE from 'three';
const TYPES = {
  auto: { L: 2.7, W: 1.4, v: [8, 11] }, bike: { L: 2.0, W: 0.8, v: [9, 14] }, car: { L: 4.2, W: 1.75, v: [10, 15] }, bus: { L: 11.5, W: 2.5, v: [8, 12] },
};
const mat = (c, r = 0.5, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: e ? 0 : 0.2 });
function mesh(type) {
  const g = new THREE.Group(); const B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const blk = mat(0x111111, 0.8), glass = mat(0x1a2530, 0.1);
  const lights = mat(0xfff2cc); lights.emissive = new THREE.Color(0xfff2cc); lights.emissiveIntensity = 0;
  const tail = mat(0x770000); tail.emissive = new THREE.Color(0xff1a1a); tail.emissiveIntensity = 0.15;
  if (type === 'auto') { // three-wheeler: yellow lower, black canopy
    B(1.3, 0.75, 2.5, mat(0xf2c418), 0, 0.65, 0); B(1.35, 0.85, 1.9, blk, 0, 1.45, 0.2); B(1.2, 0.5, 0.05, glass, 0, 1.45, -0.82);
    B(0.25, 0.1, 0.05, lights, 0, 0.85, -1.26); B(1.2, 0.08, 0.05, tail, 0, 0.6, 1.26);
  } else if (type === 'bike') {
    B(0.25, 0.6, 1.8, blk, 0, 0.45, 0); B(0.35, 0.8, 0.4, mat([0x2255aa, 0xaa2222, 0x333333][Math.random() * 3 | 0]), 0, 1.25, 0.15);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat(0x222222)); h.position.set(0, 1.8, 0.1); g.add(h);
    B(0.12, 0.1, 0.05, lights, 0, 0.8, -0.92); B(0.15, 0.08, 0.05, tail, 0, 0.7, 0.92);
  } else if (type === 'car') {
    const c = [0xffffff, 0xc0c0c0, 0x8a1c1c, 0x1c3d8a, 0x222222, 0xd9d2c0][Math.random() * 6 | 0];
    B(1.75, 0.7, 4.2, mat(c, 0.35), 0, 0.6, 0); B(1.6, 0.6, 2.2, mat(c, 0.35), 0, 1.2, 0.2); B(1.62, 0.45, 2.0, glass, 0, 1.22, 0.2);
    B(1.5, 0.12, 0.05, lights, 0, 0.75, -2.11); B(1.5, 0.12, 0.05, tail, 0, 0.8, 2.11);
  } else { // RTC style city bus (generic red/white)
    B(2.5, 2.6, 11.5, mat(0xc8202a, 0.5), 0, 1.75, 0); B(2.52, 0.9, 10.5, glass, 0, 2.3, 0.2); B(2.52, 0.5, 11.52, mat(0xf2f2f2, 0.5), 0, 3.0, 0);
    B(2.2, 1.1, 0.05, glass, 0, 2.2, -5.76); B(2.0, 0.15, 0.05, lights, 0, 0.9, -5.77); B(2.0, 0.15, 0.05, tail, 0, 0.9, 5.77);
  }
  for (const o of g.children) o.receiveShadow = false;
  g.userData = { lights, tail };
  return g;
}

export class Traffic {
  constructor(scene, route, signals) {
    this.scene = scene; this.route = route; this.signals = signals; this.cars = []; this.max = 36; this.night = 0;
  }
  setMax(n) { this.max = n; while (this.cars.length > n) { const c = this.cars.pop(); this.scene.remove(c.mesh); } }
  pickType() { const r = Math.random(); return r < 0.32 ? 'auto' : r < 0.62 ? 'bike' : r < 0.92 ? 'car' : 'bus'; }
  spawn(sBus, first) {
    const type = this.pickType(), T = TYPES[type], dir = Math.random() < 0.6 ? 1 : -1;
    const far = first ? 30 + Math.random() * 400 : 90 + Math.random() * 260;
    let s = sBus + (Math.random() < 0.5 ? far : -far * 0.6);
    s = Math.max(5, Math.min(this.route.len - 5, s));
    const road = this.route.road(s);
    if (dir < 0 && road.ow) return null;
    if (Math.abs(s - sBus) < 25) return null;
    const per = road.ow ? road.lanes : Math.max(1, Math.floor(road.lanes / 2));
    const lane = type === 'bike' || type === 'auto' ? 0 : Math.min(per - 1, Math.random() * per | 0);
    for (const c of this.cars) if (c.dir === dir && c.lane === lane && Math.abs(c.s - s) < 12) return null;
    const m = mesh(type); this.scene.add(m);
    const v0 = T.v[0] + Math.random() * (T.v[1] - T.v[0]);
    const car = { type, T, dir, s, lane, v: v0 * 0.8, v0, mesh: m, lat: 0, stopped: 0, weave: Math.random() * 6, hit: 0 };
    this.cars.push(car); return car;
  }
  offset(c) { // lateral offset from route centre line (+ right of route direction)
    const road = this.route.road(c.s);
    if (c.dir > 0) {
      if (road.ow) return -road.w / 2 + (Math.min(c.lane, road.lanes - 1) + 0.5) * road.w / road.lanes + (c.type === 'bike' ? -0.6 : 0);
      const per = Math.max(1, Math.floor(road.lanes / 2)), lw = road.w / 2 / per;
      return -(per - Math.min(c.lane, per - 1) - 0.5) * lw * 1 - (c.type === 'bike' ? 0.4 : 0);
    }
    const per = Math.max(1, Math.floor(road.lanes / 2)), lw = road.w / 2 / per;
    return (per - Math.min(c.lane, per - 1) - 0.5) * lw;
  }
  update(dt, bus, sBus, busLat, sigState) {
    // keep population near the bus
    let tries = 0; while (this.cars.length < this.max && tries++ < 4) this.spawn(sBus, this.first !== false);
    this.first = false;
    const byLane = {};
    for (const c of this.cars) { const k = c.dir + ':' + c.lane; (byLane[k] || (byLane[k] = [])).push(c); }
    for (const k in byLane) byLane[k].sort((a, b) => a.dir * (a.s - b.s));
    const bc = bus.corners(0), bvx = Math.sin(bus.h) * bus.v, bvz = -Math.cos(bus.h) * bus.v;
    for (const c of this.cars) {
      if (c.hx == null) { const A0 = this.route.at(c.s); c.hx = A0.dx * c.dir; c.hz = A0.dz * c.dir; const p0 = this.route.point(c.s, this.offset(c)); c.x = p0[0]; c.z = p0[1]; }
      const lst = byLane[c.dir + ':' + c.lane], i = lst.indexOf(c);
      let gap = 1e9, vl = c.v0;
      const lead = lst[i + 1]; // next ahead in travel direction (sorted ascending by dir*s)
      if (lead) { gap = Math.abs(lead.s - c.s) - (lead.T.L + c.T.L) / 2; vl = lead.v; }
      const myOff = this.offset(c);
      // a vehicle the coach hit: stop, slide clear of the coach, fade out and despawn after ~3 s
      if (c.hitT != null) { this.hitMove(c, dt, myOff); continue; }
      // the player's coach as an obstacle: measure it in this vehicle's own frame so traffic stops short of it
      if (Math.abs(c.x - bus.x) < 70 && Math.abs(c.z - bus.z) < 70) {
        const fx = c.hx, fz = c.hz, rx = -fz, rz = fx; let fmin = 1e9, fmax = -1e9, lmin = 1e9, lmax = -1e9;
        for (const [px, pz] of bc) { const f = (px - c.x) * fx + (pz - c.z) * fz, l = (px - c.x) * rx + (pz - c.z) * rz; fmin = Math.min(fmin, f); fmax = Math.max(fmax, f); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); }
        const band = c.T.W / 2 + 0.6;
        if (fmax > 0 && lmax > -band && lmin < band) {
          const g2 = Math.max(0.05, fmin - c.T.L / 2 - 1.5);
          if (g2 < gap) { gap = g2; vl = Math.max(0, bvx * fx + bvz * fz); }
        }
      }
      // signals: stop for red/amber
      for (const sg of this.signals) {
        const d = (sg.s - c.s) * c.dir - 4;
        if (d > -1 && d < gap && sigState(sg) !== 'green') { if (!(sigState(sg) === 'amber' && d < c.v * 1.2)) { gap = d; vl = 0; } }
      }
      // IDM
      const a = 1.4, b = 2.5, s0 = 2.2, Th = 1.2;
      const ss = s0 + Math.max(0, c.v * Th + c.v * (c.v - vl) / (2 * Math.sqrt(a * b)));
      let acc = a * (1 - Math.pow(c.v / c.v0, 4) - Math.pow(ss / Math.max(0.1, gap), 2));
      if (c.hit > 0) { c.hit -= dt; acc = -6; }
      c.v = Math.max(0, Math.min(c.v0, c.v + Math.max(-7, acc) * dt));
      const sOld = c.s;
      c.s += c.v * dt * c.dir;
      // place on road
      let [x, z, A] = this.route.point(c.s, myOff + (c.type === 'bike' ? Math.sin(c.weave + c.s * 0.05) * 0.3 : 0));
      let hx = A.dx * c.dir, hz = A.dz * c.dir;
      // never drive into the coach: if this move would newly overlap it, stay put
      if (c.x != null && c.v > 0 && Math.abs(x - bus.x) < 16 && Math.abs(z - bus.z) < 16 && satOverlap(box(x, z, hx, hz, c.T, 0.3), bc) && !satOverlap(box(c.x, c.z, c.hx, c.hz, c.T, 0.3), bc)) {
        c.s = sOld; c.v = 0; x = c.x; z = c.z; hx = c.hx; hz = c.hz;
      }
      c.mesh.position.set(x, 0, z);
      c.mesh.rotation.y = Math.atan2(-hx, -hz);
      c.x = x; c.z = z; c.hx = hx; c.hz = hz;
      const visible = c.dir > 0 || !this.route.road(c.s).ow; c.mesh.visible = visible; c.active = visible;
      c.mesh.userData.lights.emissiveIntensity = this.night * 2.5; c.mesh.userData.tail.emissiveIntensity = 0.15 + this.night * 1.2 + (acc < -1.5 ? 1 : 0);
    }
    // recycle far vehicles and hit vehicles that have faded out
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (Math.abs(c.s - sBus) > 650 || c.s < 1 || c.s > this.route.len - 1 || c.hitT >= 3) { this.scene.remove(c.mesh); this.cars.splice(i, 1); }
    }
  }
  // mark a vehicle as hit by the coach; (px,pz) = unit direction pointing away from the coach
  hitBy(c, px, pz) {
    if (c.hitT != null) return false;
    c.hitT = 0; c.hit = 3; c.v = 0; c.ox = 0; c.oz = 0; const n = Math.hypot(px, pz) || 1; c.pdx = px / n; c.pdz = pz / n;
    return true;
  }
  hitMove(c, dt, myOff) {
    c.hitT += dt; c.v = 0;
    const sp = Math.max(0, 2.6 - c.hitT * 1.3); // slides ~2.6 m clear over 2 s
    c.ox += c.pdx * sp * dt; c.oz += c.pdz * sp * dt;
    const [x, z, A] = this.route.point(c.s, myOff);
    c.x = x + c.ox; c.z = z + c.oz; c.mesh.position.set(c.x, 0, c.z);
    c.ghost = c.hitT > 1.6; // stops being solid while it fades
    const op = Math.max(0, Math.min(1, (3 - c.hitT) / 1.4));
    if (op < 1) c.mesh.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = op > 0.5; } });
    c.mesh.userData.tail.emissiveIntensity = 0.15 + this.night * 1.2 + (Math.floor(c.hitT * 2.5) % 2 ? 1.2 : 0); // hazards
    void A;
  }
  // oriented-box overlap test against the coach corners; returns the car hit or null
  collide(corners, bus) {
    for (const c of this.cars) {
      if (!c.active || c.ghost || c.x == null) continue;
      if (Math.hypot(c.x - bus.x, c.z - bus.z) > 14) continue;
      if (satOverlap(corners, box(c.x, c.z, c.hx, c.hz, c.T, 0))) return c;
    }
    return null;
  }
  // every solid vehicle overlapping the coach, with the separation (MTV) that pushes the coach out of it
  contacts(corners, bus) {
    const out = [];
    for (const c of this.cars) {
      if (!c.active || c.ghost || c.x == null) continue;
      if (Math.hypot(c.x - bus.x, c.z - bus.z) > 14) continue;
      const m = satMTV(corners, box(c.x, c.z, c.hx, c.hz, c.T, 0));
      if (m) out.push({ car: c, d: m.d, nx: m.nx, nz: m.nz });
    }
    return out;
  }
  remove(c) { const i = this.cars.indexOf(c); if (i >= 0) { this.scene.remove(c.mesh); this.cars.splice(i, 1); } }
  clear() { for (const c of this.cars) this.scene.remove(c.mesh); this.cars = []; this.first = true; }
}
export function satOverlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4], nx = b[1] - a[1], nz = a[0] - b[0];
    let mn1 = 1e9, mx1 = -1e9, mn2 = 1e9, mx2 = -1e9;
    for (const p of A) { const d = p[0] * nx + p[1] * nz; mn1 = Math.min(mn1, d); mx1 = Math.max(mx1, d); }
    for (const p of B) { const d = p[0] * nx + p[1] * nz; mn2 = Math.min(mn2, d); mx2 = Math.max(mx2, d); }
    if (mx1 < mn2 || mx2 < mn1) return false;
  }
  return true;
}
function box(x, z, fx, fz, T, pad) {
  const hl = T.L / 2 + pad, hw = T.W / 2 + pad, rx = -fz, rz = fx;
  return [[x + fx * hl + rx * hw, z + fz * hl + rz * hw], [x + fx * hl - rx * hw, z + fz * hl - rz * hw], [x - fx * hl - rx * hw, z - fz * hl - rz * hw], [x - fx * hl + rx * hw, z - fz * hl + rz * hw]];
}
// minimum translation vector for convex quads A and B: null if separated, else depth d and unit (nx,nz) that moves A out of B
export function satMTV(A, B) {
  let best = 1e9, bx = 0, bz = 0;
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4]; let nx = b[1] - a[1], nz = a[0] - b[0]; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n;
    let mn1 = 1e9, mx1 = -1e9, mn2 = 1e9, mx2 = -1e9;
    for (const p of A) { const d = p[0] * nx + p[1] * nz; mn1 = Math.min(mn1, d); mx1 = Math.max(mx1, d); }
    for (const p of B) { const d = p[0] * nx + p[1] * nz; mn2 = Math.min(mn2, d); mx2 = Math.max(mx2, d); }
    if (mx1 <= mn2 || mx2 <= mn1) return null;
    const o1 = mx1 - mn2, o2 = mx2 - mn1; // push A towards -n by o1, or towards +n by o2
    if (o1 < best) { best = o1; bx = -nx; bz = -nz; }
    if (o2 < best) { best = o2; bx = nx; bz = nz; }
  }
  return { d: best, nx: bx, nz: bz };
}
