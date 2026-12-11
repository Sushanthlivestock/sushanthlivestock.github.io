// Traffic that obeys one signal junction: autos, two-wheelers, cars, a TSRTC bus, a small lorry, pedestrians.
import * as THREE from 'three';
import { bakeByMaterial } from './geo.js';
import { X } from './street.js';
import { canvas, toTex, rnd, rr, pick } from './tex.js';

const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0 }, o));
const MAT = {};
function mats() {
  if (MAT.ok) return MAT; MAT.ok = true;
  MAT.tyre = std({ color: 0x151515, roughness: 0.9 }); MAT.black = std({ color: 0x1a1b1d, roughness: 0.6 });
  MAT.glass = new THREE.MeshPhysicalMaterial({ color: 0x0e161c, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  MAT.chrome = std({ color: 0xcfd3d6, roughness: 0.2, metalness: 1 }); MAT.light = std({ color: 0xfff6e0, emissive: 0xfff2cc, emissiveIntensity: 0.6 });
  MAT.tail = std({ color: 0x8a0d0d, emissive: 0xff1a0a, emissiveIntensity: 0.25 });
  MAT.paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 }); // instance coloured
  MAT.autoG = std({ color: 0x2c8a3c, roughness: 0.45 }); MAT.autoY = std({ color: 0xf2c11a, roughness: 0.7, side: THREE.DoubleSide });
  MAT.skin = std({ color: 0x8d5a3b, roughness: 0.8 }); MAT.cloth = std({ color: 0xffffff, roughness: 0.9 }); MAT.helmet = std({ color: 0x222222, roughness: 0.3 });
  MAT.tsrtcR = new THREE.MeshPhysicalMaterial({ color: 0xc4231f, roughness: 0.4, clearcoat: 0.6 }); MAT.cream = std({ color: 0xf1ead6, roughness: 0.5 });
  MAT.tarp = std({ color: 0x2f5aa8, roughness: 0.9 }); MAT.cab = std({ color: 0xe9e4d8, roughness: 0.45 }); MAT.seat = std({ color: 0x2a2320, roughness: 0.9 });
  MAT.plate = std({ map: (() => { const c = canvas(128, 32), g = c.getContext('2d'); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#111'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('TS 10 E 4821', 64, 23); return toTex(c, { repeat: false }); })() });
  MAT.ylplate = std({ map: (() => { const c = canvas(128, 32), g = c.getContext('2d'); g.fillStyle = '#f4c61f'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#111'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('TS 13 UB 2278', 64, 23); return toTex(c, { repeat: false }); })() });
  MAT.tsDest = std({ map: (() => { const c = canvas(512, 64), g = c.getContext('2d'); g.fillStyle = '#060606'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#ff9d1c'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('49M  SECUNDERABAD  సికింద్రాబాద్', 256, 44); return toTex(c, { repeat: false }); })(), emissive: 0xffffff, emissiveIntensity: 0.6 });
  MAT.tsDest.emissiveMap = MAT.tsDest.map;
  MAT.tsLogo = std({ map: (() => { const c = canvas(512, 128), g = c.getContext('2d'); g.fillStyle = '#c4231f'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('TSRTC', 150, 84); g.font = 'bold 40px "ATS Telugu", sans-serif'; g.fillText('తెలంగాణ ఆర్టీసీ', 380, 82); return toTex(c, { repeat: false }); })(), roughness: 0.4 });
  return MAT;
}
function box(g, m, w, h, d, x, y, z, rz = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.z = rz; g.add(b); return b; }
function cyl(g, m, r, len, x, y, z, axis = 'z', seg = 14) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m); c.position.set(x, y, z); if (axis === 'z') c.rotation.x = Math.PI / 2; else if (axis === 'x') c.rotation.z = Math.PI / 2; g.add(c); return c; }
function wheel(g, r, w, x, z) { cyl(g, MAT.tyre, r, w, x, r, z); cyl(g, MAT.chrome, r * 0.55, w + 0.01, x, r, z); }
function rider(g, x, y, helmet = true) {
  box(g, MAT.cloth, 0.28, 0.55, 0.38, x, y + 0.3, 0, -0.15); // torso (cloth -> instance tinted via separate mat? keep neutral)
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), helmet ? MAT.helmet : MAT.skin); h.position.set(x + 0.05, y + 0.72, 0); g.add(h);
  box(g, MAT.seat, 0.45, 0.14, 0.3, x + 0.15, y + 0.02, 0); // thighs
  for (const z of [-0.12, 0.12]) box(g, MAT.seat, 0.12, 0.45, 0.11, x + 0.36, y - 0.2, z);
  for (const z of [-0.2, 0.2]) box(g, MAT.skin, 0.38, 0.07, 0.07, x + 0.25, y + 0.42, z, -0.4);
}
const MODELS = {
  auto() {
    const g = new THREE.Group();
    box(g, MAT.autoG, 1.9, 0.55, 1.28, -0.15, 0.55, 0); // lower tub
    const nose = box(g, MAT.autoG, 0.5, 0.9, 0.7, 0.95, 0.75, 0); nose.rotation.z = -0.25;
    box(g, MAT.glass, 0.05, 0.5, 0.9, 0.95, 1.35, 0, -0.15); // windscreen
    const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.autoY); roof.scale.set(1.12, 0.22, 0.7); roof.position.set(-0.12, 1.72, 0); g.add(roof);
    box(g, MAT.autoY, 2.0, 0.42, 1.3, -0.15, 1.55, 0);
    box(g, MAT.autoY, 0.3, 0.1, 1.3, 0.95, 1.72, 0);
    box(g, MAT.black, 0.06, 0.9, 1.25, -1.15, 1.25, 0); // back panel
    box(g, MAT.seat, 0.5, 0.25, 1.1, -0.75, 0.95, 0);
    for (const z of [-0.64, 0.64]) box(g, MAT.black, 0.05, 0.9, 0.05, 0.75, 1.3, z);
    rider(g, 0.3, 0.88, false);
    wheel(g, 0.22, 0.14, 1.05, 0); wheel(g, 0.22, 0.14, -0.65, 0.58); wheel(g, 0.22, 0.14, -0.65, -0.58);
    const hl = cyl(g, MAT.light, 0.07, 0.04, 1.2, 1.05, 0, 'x');
    return { g, len: 2.7, w: 1.35, vmax: rr(9, 12), kind: 'auto' };
  },
  bike() {
    const g = new THREE.Group();
    wheel(g, 0.3, 0.09, 0.62, 0); wheel(g, 0.3, 0.1, -0.62, 0);
    box(g, MAT.paint, 0.9, 0.32, 0.32, -0.1, 0.6, 0); // body/tank
    box(g, MAT.seat, 0.6, 0.08, 0.28, -0.25, 0.8, 0);
    box(g, MAT.black, 0.06, 0.6, 0.05, 0.55, 0.75, 0, 0.35); // fork
    box(g, MAT.black, 0.06, 0.05, 0.65, 0.42, 1.05, 0); // handlebar
    cyl(g, MAT.light, 0.07, 0.05, 0.6, 0.98, 0, 'x');
    rider(g, -0.25, 0.85, true);
    return { g, len: 1.9, w: 0.75, vmax: rr(11, 15), kind: 'bike', bodyMat: MAT.paint };
  },
  car() {
    const g = new THREE.Group(), L = 3.95, W = 1.72;
    box(g, MAT.paint, L, 0.62, W, 0, 0.58, 0);
    const hood = box(g, MAT.paint, 0.9, 0.12, W - 0.05, 1.45, 0.92, 0); hood.rotation.z = -0.08;
    box(g, MAT.paint, 2.1, 0.55, W - 0.12, -0.25, 1.17, 0); // cabin
    box(g, MAT.glass, 2.0, 0.42, W - 0.1, -0.25, 1.18, 0);
    const ws = box(g, MAT.glass, 0.04, 0.6, W - 0.2, 0.92, 1.15, 0, 0.75);
    const rs = box(g, MAT.glass, 0.04, 0.5, W - 0.2, -1.38, 1.15, 0, -0.65);
    box(g, MAT.paint, 2.0, 0.05, W - 0.14, -0.3, 1.45, 0);
    box(g, MAT.black, 0.1, 0.2, W, L / 2, 0.42, 0); box(g, MAT.black, 0.1, 0.2, W, -L / 2, 0.42, 0);
    for (const z of [-0.6, 0.6]) { box(g, MAT.light, 0.05, 0.12, 0.3, L / 2 + 0.01, 0.75, z); box(g, MAT.tail, 0.05, 0.12, 0.3, -L / 2 - 0.01, 0.78, z); }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), MAT.plate); pl.rotation.y = -Math.PI / 2; pl.position.set(-L / 2 - 0.06, 0.55, 0); g.add(pl);
    for (const x of [1.25, -1.25]) for (const z of [-0.78, 0.78]) wheel(g, 0.3, 0.2, x, z);
    return { g, len: L, w: W, vmax: rr(12, 16), kind: 'car', bodyMat: MAT.paint };
  },
  tsrtc() {
    const g = new THREE.Group(), L = 11.2, W = 2.5;
    box(g, MAT.tsrtcR, L, 1.25, W, 0, 1.1, 0); // lower red
    box(g, MAT.glass, L - 0.6, 1.0, W + 0.01, -0.1, 2.25, 0);
    for (let x = -5; x < 5; x += 1.25) box(g, MAT.tsrtcR, 0.08, 1.0, W + 0.03, x, 2.25, 0);
    box(g, MAT.tsrtcR, L, 0.45, W, 0, 2.95, 0); box(g, MAT.cream, L, 0.12, W + 0.02, 0, 1.68, 0);
    box(g, MAT.glass, 0.05, 1.3, W - 0.2, L / 2 + 0.01, 2.15, 0); box(g, MAT.tsDest, 0.05, 0.28, W - 0.4, L / 2 + 0.02, 2.95, 0);
    const rd = box(g, MAT.tsDest, 0.05, 0.26, W - 0.6, -L / 2 - 0.02, 2.95, 0);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), MAT.tsLogo); logo.position.set(-1.0, 1.15, W / 2 + 0.01); g.add(logo); const logo2 = logo.clone(); logo2.position.z = -W / 2 - 0.01; logo2.rotation.y = Math.PI; g.add(logo2);
    for (const z of [-0.95, 0.95]) { box(g, MAT.light, 0.05, 0.15, 0.3, L / 2 + 0.02, 0.85, z); box(g, MAT.tail, 0.05, 0.4, 0.15, -L / 2 - 0.02, 1.0, z); }
    for (const x of [3.6, -2.9]) for (const z of [-1.0, 1.0]) wheel(g, 0.5, 0.3, x, z);
    return { g, len: L, w: W, vmax: rr(10, 12), kind: 'tsrtc' };
  },
  lorry() {
    const g = new THREE.Group(), L = 5.6, W = 2.0;
    box(g, MAT.cab, 1.5, 1.45, W, 2.0, 1.35, 0); box(g, MAT.glass, 0.05, 0.6, W - 0.2, 2.76, 1.75, 0); box(g, MAT.black, 0.05, 0.3, W, 2.77, 0.8, 0);
    box(g, MAT.ylplate, 0.02, 0.2, 0.6, 2.79, 0.55, 0);
    box(g, MAT.black, 4.0, 0.2, W - 0.2, -0.6, 0.65, 0);
    box(g, MAT.tarp, 3.7, 1.7, W + 0.05, -0.7, 1.75, 0); box(g, MAT.cab, 3.8, 0.4, W + 0.1, -0.7, 0.9, 0);
    for (const z of [-0.8, 0.8]) { box(g, MAT.light, 0.05, 0.15, 0.25, 2.78, 1.0, z); box(g, MAT.tail, 0.05, 0.15, 0.2, -2.6, 0.9, z); }
    for (const x of [2.0, -1.6]) for (const z of [-0.85, 0.85]) wheel(g, 0.42, 0.25, x, z);
    return { g, len: L, w: W, vmax: rr(9, 11), kind: 'lorry' };
  },
};
const CAR_COLS = [0xf4f4f2, 0xf4f4f2, 0xc8ccd0, 0xa8adb2, 0x2a2d31, 0x8e1b1b, 0x1d3b6e, 0xe9e2cf, 0x5c6066, 0xb0521e];
const BIKE_COLS = [0x111111, 0x8a1010, 0x1a3d8a, 0x9aa0a6, 0x222222, 0xd9d9d9];

export class Signal {
  constructor() { this.t = 0; this.plan = [['main', 'G', 26], ['main', 'A', 3], ['all', 'R', 2], ['side', 'G', 15], ['side', 'A', 3], ['all', 'R', 2]]; this.i = 3; this.left = 9; }
  update(dt) { this.left -= dt; if (this.left <= 0) { this.i = (this.i + 1) % this.plan.length; this.left += this.plan[this.i][2]; } }
  state(group) { const [g, c] = this.plan[this.i]; if (g === group) return c; return 'R'; }
  // time until this group's green ends / red ends (for countdowns)
  countdown(group) {
    const st = this.state(group); if (st !== 'R') return Math.ceil(this.left);
    let t = this.left, k = this.i; for (let n = 0; n < 6; n++) { k = (k + 1) % 6; if (this.plan[k][0] === group && this.plan[k][1] === 'G') return Math.ceil(t); t += this.plan[k][2]; } return 0;
  }
}

export class Traffic {
  constructor(scene, path, street, Q) {
    mats(); this.scene = scene; this.path = path; this.street = street; this.sJ = street.sJ; this.Q = Q;
    this.signal = new Signal(); this.vehicles = []; this.inst = {}; this.f = {};
    const counts = Q === 'low' ? { auto: 14, bike: 20, car: 14, tsrtc: 2, lorry: 2 } : { auto: 22, bike: 34, car: 24, tsrtc: 3, lorry: 4 };
    const sideCounts = Q === 'low' ? { auto: 2, bike: 3, car: 2 } : { auto: 3, bike: 5, car: 3 };
    const tot = {}; for (const k in counts) tot[k] = counts[k] + (sideCounts[k] || 0);
    for (const k in tot) this.makeInstanced(k, tot[k]);
    // spawn main road vehicles
    for (const k in counts) for (let i = 0; i < counts[k]; i++) this.spawn(k, false);
    for (const k in sideCounts) for (let i = 0; i < sideCounts[k]; i++) this.spawn(k, true);
    this.settle();
    this.buildSignals(); this.buildPeds(Q === 'low' ? 30 : 55);
  }
  makeInstanced(kind, n) {
    const m = MODELS[kind](); const parts = bakeByMaterial(m.g);
    const list = parts.map(({ geo, mat }) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(im); return im; });
    this.inst[kind] = { list, n, used: 0, proto: m };
    // tint: paint material per instance; cloth (riders) per instance
    for (const im of list) if (im.material === MAT.paint || im.material === MAT.cloth) { const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.setHex(im.material === MAT.cloth ? pick([0xf2f2f2, 0x3366aa, 0xaa3333, 0x55aa66, 0xdddd88, 0x777777, 0xcc8844]) : pick(kind === 'bike' ? BIKE_COLS : CAR_COLS)); im.setColorAt(i, c); } im.instanceColor.needsUpdate = true; }
  }
  laneD(kind, dir, side) {
    // lateral position (metres from centreline, signed by dir): kerb lane ~9.6, middle 6.1, fast 2.6
    let d;
    if (kind === 'tsrtc' || kind === 'lorry') d = pick([9.4, 6.1]);
    else if (kind === 'auto') d = pick([9.3, 9.6, 6.1]);
    else if (kind === 'bike') d = rr(2.2, 10.2);
    else d = pick([6.1, 2.7, 6.1, 9.4]);
    return d * dir;
  }
  spawn(kind, side, atStart = false) {
    const I = this.inst[kind], m = MODELS[kind] === undefined ? null : I.proto;
    const v = { kind, idx: I.used++, len: I.proto.len, w: I.proto.w, vmax: (I.proto.vmax) * rr(0.85, 1.15), side, v: 0, a: 0, wob: rnd() * 6, stopped: 0 };
    v.dir = rnd() < 0.5 ? 1 : -1;
    if (side) { v.y = rr(-105, 105); v.q = v.dir > 0 ? 3.2 : -3.2; if (kind === 'bike') v.q += rr(-1.5, 1.5) * 0; v.yDir = v.dir > 0 ? -1 : 1; }
    else { v.s = rr(5, this.path.len - 5); v.d = this.laneD(kind, v.dir); }
    v.v = v.vmax * 0.6; this.vehicles.push(v); return v;
  }
  settle() { // push apart overlapping spawns
    for (let it = 0; it < 30; it++) for (const a of this.vehicles) for (const b of this.vehicles) {
      if (a === b || a.side !== b.side || a.dir !== b.dir) continue;
      if (a.side) { if (Math.abs(a.y - b.y) < (a.len + b.len) / 2 + 1.5) a.y += a.y > b.y ? 0.7 : -0.7; continue; }
      if (Math.abs(a.d - b.d) < (a.w + b.w) / 2 + 0.2 && Math.abs(a.s - b.s) < (a.len + b.len) / 2 + 2) a.s += a.s > b.s ? 0.8 : -0.8;
    }
  }
  buildSignals() {
    this.lamp = {};
    for (const grp of ['main', 'side']) for (const c of ['R', 'A', 'G']) this.lamp[grp + c] = std({ color: { R: 0x3a0707, A: 0x3a2a05, G: 0x063a12 }[c], emissive: { R: 0xff2010, A: 0xffa000, G: 0x10ff60 }[c], emissiveIntensity: 0, roughness: 0.3 });
    this.cd = {}; for (const grp of ['main', 'side']) { const c = canvas(128, 64); const t = toTex(c, { repeat: false, mip: false }); this.cd[grp] = { c, t, m: new THREE.MeshBasicMaterial({ map: t }), last: -1 }; }
    const pole = std({ color: 0x5f6468, roughness: 0.5, metalness: 0.5 }), head = std({ color: 0x141516, roughness: 0.6 }), yellow = std({ color: 0xe8b71a, roughness: 0.6 });
    const mkHead = (grp) => {
      const g = new THREE.Group();
      box(g, head, 0.3, 1.0, 0.36, 0, 0, 0); box(g, yellow, 0.02, 1.12, 0.5, -0.16, 0, 0); // backboard
      ['R', 'A', 'G'].forEach((c, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), this.lamp[grp + c]); l.rotation.y = Math.PI / 2; l.position.set(0.155, 0.3 - i * 0.3, 0); g.add(l); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12, 1, true, 0, Math.PI), head); v.rotation.z = Math.PI / 2; v.position.set(0.24, 0.32 - i * 0.3, 0); v.rotation.y = 0; g.add(v); });
      const cdm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), this.cd[grp].m); cdm.rotation.y = Math.PI / 2; cdm.position.set(0.16, -0.68, 0); g.add(cdm);
      box(g, head, 0.28, 0.28, 0.46, 0, -0.68, 0);
      return g;
    };
    const G = new THREE.Group(); this.scene.add(G);
    const place = (x, z, yawFace, grp, h = 4.2, arm = 0, armDir = null) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, h + 0.6, 10), pole); p.position.set(x, (h + 0.6) / 2, z); G.add(p);
      const hd = mkHead(grp); hd.position.set(x, h, z); hd.rotation.y = yawFace; G.add(hd);
      if (arm) { // cantilever over the lanes with an extra head
        const ex = x + armDir[0] * arm, ez = z + armDir[1] * arm; const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, arm, 8), pole); a.position.set((x + ex) / 2, h + 1.9, (z + ez) / 2); a.rotation.set(Math.PI / 2, 0, 0); a.lookAt(ex, h + 1.9, ez); a.rotateX(Math.PI / 2); G.add(a);
        const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.9, 10), pole); p2.position.set(x, h + 1.0, z); G.add(p2);
        const h2 = mkHead(grp); h2.position.set(ex, h + 1.2, ez); h2.rotation.y = yawFace; G.add(h2);
      }
    };
    const P = this.path, sJ = this.sJ, f = {};
    // main approaches: eastbound (+d) faces traffic coming along +s, so the lamps face -s
    for (const dir of [1, -1]) {
      const s = sJ - dir * 16.4; P.at(s, f); const face = Math.atan2(f.tz * dir, -f.tx * dir); // local +x of head -> -dir*t
      const pk = P.pt(s, dir * 12.3), pd = P.pt(s, dir * 0.45);
      place(pk.x, pk.z, face, 'main', 4.0, 6.5, [-f.nx * dir, -f.nz * dir]); place(pd.x, pd.z, face, 'main', 3.6);
    }
    // side arms: incoming traffic approaches along -a; lamps face +a
    for (const { F, side } of this.street.arms) {
      const qIn = side > 0 ? 1 : -1; const p = this.street.AP(F, X.FP + 5.4, qIn * (X.ARM_W + 0.9), 0);
      place(p[0], p[2], Math.atan2(-F.az, F.ax), 'side', 3.8);
      const p2 = this.street.AP(F, X.FP + 5.4, -qIn * (X.ARM_W + 0.9), 0); place(p2[0], p2[2], Math.atan2(-F.az, F.ax), 'side', 3.8);
    }
    G.updateMatrixWorld(true); this.scene.remove(G);
    for (const { geo, mat } of bakeByMaterial(G)) { const mm = new THREE.Mesh(geo, mat); mm.castShadow = !(mat.isMeshBasicMaterial); mm.receiveShadow = true; this.scene.add(mm); }
  }
  buildPeds(n) {
    const torso = new THREE.CylinderGeometry(0.17, 0.15, 0.62, 8); torso.translate(0, 1.18, 0);
    const head = new THREE.SphereGeometry(0.115, 10, 8); head.translate(0, 1.64, 0);
    const arms = new THREE.BoxGeometry(0.09, 0.6, 0.5); arms.translate(0, 1.15, 0);
    const neck = new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6); neck.translate(0, 1.52, 0);
    const skinG = mergeG([head, arms, neck]);
    const hair = new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); hair.translate(0, 1.67, 0);
    const leg = new THREE.CylinderGeometry(0.075, 0.06, 0.86, 6); leg.translate(0, -0.43, 0);
    const saree = new THREE.CylinderGeometry(0.17, 0.3, 0.9, 10, 1, true); saree.translate(0, 0.45, 0);
    const shirtM = std({ color: 0xffffff, roughness: 0.9 }), skinM = std({ color: 0x8a5838, roughness: 0.8 }), hairM = std({ color: 0x111111, roughness: 0.7 }), pantM = std({ color: 0xffffff, roughness: 0.9 }), sareeM = std({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
    const mk = (g, m, k) => { const im = new THREE.InstancedMesh(g, m, k); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(im); return im; };
    this.pedI = { torso: mk(torso, shirtM, n), skin: mk(skinG, skinM, n), hair: mk(hair, hairM, n), legL: mk(leg, pantM, n), legR: mk(leg, pantM, n), saree: mk(saree, sareeM, n) };
    const c = new THREE.Color(); this.peds = [];
    const sh = this.street;
    for (let i = 0; i < n; i++) {
      const woman = rnd() < 0.35;
      c.setHex(woman ? pick([0xc2185b, 0xe65100, 0x6a1b9a, 0x00838f, 0xf9a825, 0x2e7d32]) : pick([0xf5f5f5, 0x90a4ae, 0x1565c0, 0x8d6e63, 0xeeeeee, 0x37474f, 0xad1457]));
      this.pedI.torso.setColorAt(i, c); this.pedI.saree.setColorAt(i, c);
      c.setHex(pick([0x263238, 0x3e2723, 0x1a237e, 0x424242, 0xd7ccc8])); this.pedI.legL.setColorAt(i, c); this.pedI.legR.setColorAt(i, c);
      c.setHSL(0.07, rr(0.35, 0.5), rr(0.25, 0.42)); this.pedI.skin.setColorAt(i, c);
      const p = { woman, side: rnd() < 0.5 ? 1 : -1, s: rr(0, this.path.len), dd: rr(12.3, 14.1), dir: rnd() < 0.5 ? 1 : -1, sp: rr(0.9, 1.5), ph: rnd() * 6, stand: rnd() < 0.15, cross: false };
      if (i < 6) { p.cross = true; p.crossS = this.sJ + (i < 3 ? -11.9 : 11.9) + rr(-0.8, 0.8); p.cd = rr(12.6, 13.5) * (i % 2 ? 1 : -1); p.s = p.crossS; p.stand = false; }
      if (i >= 6 && i < 11) { p.stand = true; p.side = 1; p.s = sh.shelterS + rr(-3, 3); p.dd = rr(12.4, 13.4); }
      this.peds.push(p);
    }
    for (const k in this.pedI) if (this.pedI[k].instanceColor) this.pedI[k].instanceColor.needsUpdate = true;
  }
  // bus: {s, d, v, len, w} in road frame, dirMotion (+1/-1)
  update(dt, bus) {
    this.signal.update(dt);
    const sg = this.signal, P = this.path, sJ = this.sJ, mainSt = sg.state('main'), sideSt = sg.state('side');
    for (const grp of ['main', 'side']) {
      const st = sg.state(grp); for (const c of ['R', 'A', 'G']) this.lamp[grp + c].emissiveIntensity = st === c ? 4 : 0;
      const cd = this.cd[grp], n = sg.countdown(grp), key = n + st;
      if (cd.last !== key) { cd.last = key; const g = cd.c.getContext('2d'); g.fillStyle = '#050505'; g.fillRect(0, 0, 128, 64); g.fillStyle = st === 'G' ? '#25ff6a' : st === 'A' ? '#ffb000' : '#ff2a1a'; g.font = 'bold 52px monospace'; g.textAlign = 'center'; g.fillText(String(Math.min(99, n)).padStart(2, '0'), 64, 52); cd.t.needsUpdate = true; }
    }
    const V = this.vehicles;
    // main road IDM
    for (const v of V) {
      if (v.side) continue;
      const dir = v.dir; let gap = 1e9, lv = v.vmax;
      for (const u of V) {
        if (u === v || u.side || u.dir !== dir) continue;
        if (Math.abs(u.d - v.d) > (u.w + v.w) / 2 + 0.25) continue;
        const ds = (u.s - v.s) * dir; if (ds <= 0) continue; const gg = ds - (u.len + v.len) / 2; if (gg < gap) { gap = gg; lv = u.v; }
      }
      if (bus) { // player coach as obstacle
        const ds = (bus.s - v.s) * dir;
        if (ds > 0 && Math.abs(bus.d - v.d) < (bus.w + v.w) / 2 + 0.3) { const gg = ds - (bus.len + v.len) / 2; if (gg < gap) { gap = gg; lv = Math.max(0, bus.v * dir); } }
        else if (ds > -bus.len && ds <= 0 && Math.abs(bus.d - v.d) < (bus.w + v.w) / 2) { gap = Math.min(gap, 0.5); lv = 0; }
      }
      // signal: stop line
      const stopS = this.street.stopS[dir], toStop = (stopS - v.s) * dir - v.len / 2;
      if (mainSt !== 'G' && toStop > -0.5) { const canStop = toStop > v.v * v.v / (2 * 4.5) || mainSt === 'R'; if (canStop && toStop < gap) { gap = Math.max(0.01, toStop); lv = 0; } }
      // clear the junction box of crossing side traffic
      if (Math.abs(v.s - sJ) < 30 && (v.s - sJ) * dir < -5) for (const u of V) if (u.side && Math.abs(u.y) < X.EDGE + 2 && Math.abs(u.v) > 0.5) { const t = (stopS - v.s) * dir - v.len / 2; if (t > 0 && t < gap) { gap = t; lv = 0; } }
      v.a = idm(v.v, v.vmax, gap, lv); v.v = Math.max(0, v.v + v.a * dt); v.s += v.v * dir * dt;
      if (v.kind === 'bike') { v.wob += dt; v.dOff = Math.sin(v.wob * 0.7) * 0.25; } else v.dOff = 0;
      if (v.s > P.len + 25 || v.s < -25) this.respawn(v);
    }
    // side road (crossing straight over)
    for (const v of V) {
      if (!v.side) continue;
      let gap = 1e9, lv = v.vmax; const yd = v.yDir;
      for (const u of V) { if (u === v || !u.side || u.dir !== v.dir) continue; const ds = (u.y - v.y) * yd; if (ds > 0) { const gg = ds - (u.len + v.len) / 2; if (gg < gap) { gap = gg; lv = u.v; } } }
      const stopY = (X.FP + 4.6) * -yd, toStop = (stopY - v.y) * yd - v.len / 2;
      if (sideSt !== 'G' && toStop > -0.5) { const canStop = toStop > v.v * v.v / 9 || sideSt === 'R'; if (canStop && toStop < gap) { gap = Math.max(0.01, toStop); lv = 0; } }
      if (bus && Math.abs(bus.s - sJ - v.q) < bus.len / 2 + 2) { const ds = (bus.d - v.y) * yd; if (ds > 0 && ds < gap + 3) { gap = Math.min(gap, ds - bus.w / 2 - v.len / 2); lv = 0; } }
      v.a = idm(v.v, v.vmax * 0.8, gap, lv); v.v = Math.max(0, v.v + v.a * dt); v.y += v.v * yd * dt;
      if (Math.abs(v.y) > 112) { v.y = -Math.sign(v.y) * 110; v.v = v.vmax * 0.6; if (V.some(u => u !== v && u.side && u.dir === v.dir && Math.abs(u.y - v.y) < 8)) v.y += -yd * 10; }
    }
    this.writeInstances();
    this.updatePeds(dt, mainSt);
  }
  respawn(v) {
    v.s = v.dir > 0 ? -20 : this.path.len + 20; v.d = this.laneD(v.kind, v.dir); v.v = v.vmax * 0.7;
    for (let k = 0; k < 10; k++) { if (!this.vehicles.some(u => u !== v && !u.side && u.dir === v.dir && Math.abs(u.d - v.d) < 2 && Math.abs(u.s - v.s) < 8)) break; v.s -= v.dir * 9; }
  }
  writeInstances() {
    const o = this._o || (this._o = new THREE.Object3D()), P = this.path, f = this.f, arm = this.street.arms[0].F;
    for (const k in this.inst) this.inst[k].k = 0;
    for (const v of this.vehicles) {
      if (v.side) { // unified crossing line: point = C(sJ) + a_north*y + t*q
        o.position.set(arm.ox + arm.ax * v.y + arm.tx * v.q, 0, arm.oz + arm.az * v.y + arm.tz * v.q);
        const hx = arm.ax * v.yDir, hz = arm.az * v.yDir; o.rotation.set(0, Math.atan2(-hz, hx), 0);
      } else {
        P.at(v.s, f); const d = v.d + (v.dOff || 0); o.position.set(f.x + f.nx * d, 0, f.z + f.nz * d);
        o.rotation.set(0, Math.atan2(-f.tz * v.dir, f.tx * v.dir), 0);
      }
      // brake dive / tiny bounce
      o.rotation.z = THREE.MathUtils.clamp(-v.a * 0.004, -0.02, 0.02);
      o.updateMatrix(); v.x = o.position.x; v.z = o.position.z; v.yaw = o.rotation.y;
      for (const im of this.inst[v.kind].list) im.setMatrixAt(v.idx, o.matrix);
    }
    for (const k in this.inst) for (const im of this.inst[k].list) im.instanceMatrix.needsUpdate = true;
  }
  updatePeds(dt, mainSt) {
    const P = this.path, f = {}, o = this._po || (this._po = new THREE.Object3D()), m = new THREE.Matrix4(), hip = new THREE.Matrix4(), rot = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const I = this.pedI;
    this.peds.forEach((p, i) => {
      let moving = !p.stand, x, z, yaw;
      if (p.cross) {
        // cross on the zebra while the main road is red
        if (mainSt === 'R' && this.signal.state('side') === 'G') { const tgt = -Math.sign(p.cd) * 13.0; const step = Math.sign(tgt - p.cd) * p.sp * dt; if (Math.abs(tgt - p.cd) > 0.2) p.cd += step; else { moving = false; p.wait = true; } }
        else moving = false;
        if (Math.abs(p.cd) > 12.5 && p.wait) { p.cd = Math.sign(p.cd) * 12.9; p.wait = false; }
        P.at(p.crossS, f); x = f.x + f.nx * p.cd; z = f.z + f.nz * p.cd; const hd = moving ? -Math.sign(p.cd) : 0; yaw = Math.atan2(-(f.nz * (hd || 1)), f.nx * (hd || 1));
      } else {
        if (moving) { p.s += p.sp * p.dir * dt; if (p.s > P.len) p.s = 0; if (p.s < 0) p.s = P.len; if (this.street.gaps[p.side].some(([a, b]) => p.s > a && p.s < b)) { p.dir *= -1; p.s += p.dir * 0.5; } }
        P.at(p.s, f); const d = p.dd * p.side; x = f.x + f.nx * d; z = f.z + f.nz * d; yaw = Math.atan2(-f.tz * p.dir, f.tx * p.dir) + (p.stand ? p.ph : 0);
      }
      p.ph += dt * (moving ? p.sp * 5.2 : 0); const sw = moving ? Math.sin(p.ph) * 0.45 : 0, bob = moving ? Math.abs(Math.cos(p.ph)) * 0.03 : 0;
      o.position.set(x, 0.2 + bob, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(p.woman ? 0.94 : 1); o.updateMatrix();
      I.torso.setMatrixAt(i, o.matrix); I.skin.setMatrixAt(i, o.matrix); I.hair.setMatrixAt(i, o.matrix);
      if (p.woman) { I.saree.setMatrixAt(i, o.matrix); I.legL.setMatrixAt(i, zero); I.legR.setMatrixAt(i, zero); }
      else {
        I.saree.setMatrixAt(i, zero);
        for (const [im, sgn, zz] of [[I.legL, 1, -0.09], [I.legR, -1, 0.09]]) { hip.makeTranslation(0, 0.88, zz); rot.makeRotationZ(sw * sgn); m.multiplyMatrices(o.matrix, hip).multiply(rot); im.setMatrixAt(i, m); }
      }
      p.x = x; p.z = z;
    });
    for (const k in I) I[k].instanceMatrix.needsUpdate = true;
  }
}
function idm(v, v0, gap, lv) { const a = 1.6, b = 3.2, s0 = 2.2, T = 1.2; const ss = s0 + Math.max(0, v * T + v * (v - lv) / (2 * Math.sqrt(a * b))); const g = Math.max(0.1, gap); return Math.max(-9, a * (1 - Math.pow(v / v0, 4) - (ss / g) * (ss / g))); }
function mergeG(gs) { const ps = [], ns = []; for (let g of gs) { g = g.index ? g.toNonIndexed() : g; ps.push(...g.attributes.position.array); ns.push(...g.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); return o; }
