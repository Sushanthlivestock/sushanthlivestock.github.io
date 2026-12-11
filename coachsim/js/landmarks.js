// Stylised landmarks and the two bus terminals (JBS start, MGBS finish bay).
import * as THREE from 'three';
import { canvasTex } from './world.js';
const M = (c, r = 0.8, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, extra));
function box(g, w, h, d, m, x, y, z, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; }
function cyl(g, r1, r2, h, m, x, y, z, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }
function sph(g, r, m, x, y, z, half) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }
export function signBoard(lines, w = 1024, h = 256, bg = '#0b5a2a', fg = '#fff') {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.font = (i === 0 ? 'bold ' : '') + Math.round(h / (lines.length + 0.9)) + 'px "ATS Telugu", sans-serif'; g.fillText(l, w / 2, h * (i + 0.75) / (lines.length + 0.5)); });
  }, false);
}

export function charminar(scene, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const st = M(0xd8c6a0, 0.9), dk = M(0x6b5a44, 0.9);
  const S = 20;
  // four great arches: corner piers + upper storeys
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(g, 5, 20, 5, st, px * (S / 2 - 2.5), 10, pz * (S / 2 - 2.5));
  for (const r of [0, Math.PI / 2]) { box(g, S, 4, 1.2, st, 0, 22, 0, r).position.set(...(r ? [S / 2 - 0.6, 22, 0] : [0, 22, S / 2 - 0.6])); box(g, S, 4, 1.2, st, 0, 22, 0, r).position.set(...(r ? [-S / 2 + 0.6, 22, 0] : [0, 22, -S / 2 + 0.6])); }
  box(g, S, 1.2, S, st, 0, 24.6, 0); box(g, S - 2, 6, S - 2, st, 0, 27.8, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const o = box(g, 9, 11, 0.4, dk, Math.sin(a) * (S / 2 + 0.01), 10, Math.cos(a) * (S / 2 + 0.01), a); o.castShadow = false; } // dark arch openings
  box(g, S - 1, 0.6, S - 1, st, 0, 31, 0); box(g, 8, 4, 8, st, 0, 33, 0); sph(g, 3, st, 0, 35, 0, true);
  // minarets with balconies and small domes
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const cx = px * (S / 2), cz = pz * (S / 2);
    cyl(g, 1.6, 1.9, 30, st, cx, 15, cz, 10); cyl(g, 1.35, 1.6, 18, st, cx, 39, cz, 10);
    for (const y of [30.5, 40, 47.5]) cyl(g, 2.3, 2.3, 0.6, st, cx, y, cz, 12);
    cyl(g, 1.0, 1.2, 4, st, cx, 50, cz, 10); sph(g, 1.4, st, cx, 52, cz, true); cyl(g, 0.08, 0.08, 2.5, dk, cx, 54.5, cz, 6);
  }
  return g;
}
export function station(scene, [x, z], name) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const cream = M(0xe9dcc0, 0.85), red = M(0x9a3b2a, 0.8), roof = M(0x7a7b7d, 0.9);
  box(g, 150, 10, 18, cream, 0, 5, 0); box(g, 150.5, 0.8, 18.5, red, 0, 10.2, 0); box(g, 150, 0.6, 22, roof, 0, 6.5, 13);
  for (let i = -7; i <= 7; i++) box(g, 3, 6, 0.3, red, i * 10, 3.5, -9.05); // arched windows suggestion
  box(g, 16, 24, 16, cream, 0, 12, 0); box(g, 16.4, 1, 16.4, red, 0, 24.4, 0);
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cyl(g, 1.2, 1.2, 3, cream, px * 6.5, 26.4, pz * 6.5, 8); sph(g, 1.6, cream, px * 6.5, 27.9, pz * 6.5, true); }
  sph(g, 5, cream, 0, 25, 0, true);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), new THREE.MeshBasicMaterial({ map: signBoard([name, 'సికింద్రాబాద్ జంక్షన్'], 1024, 160, '#f1e7cf', '#7a1b10') }));
  sign.position.set(0, 18, -8.1); sign.rotation.y = Math.PI; g.add(sign);
  return g;
}
export function paradise(scene, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const pole = M(0x333333);
  cyl(g, 0.25, 0.3, 12, pole, -6, 6, 0, 8); cyl(g, 0.25, 0.3, 12, pole, 6, 6, 0, 8);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), new THREE.MeshBasicMaterial({ map: signBoard(['PARADISE JUNCTION', 'ప్యారడైజ్ జంక్షన్'], 1024, 256, '#0b5a2a'), side: THREE.DoubleSide }));
  b.position.set(0, 11, 0); g.add(b);
  return g;
}
export function buddha(scene, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const rock = M(0x6f665c, 1), wht = M(0xe9e6df, 0.5);
  const r = new THREE.Mesh(new THREE.DodecahedronGeometry(16, 1), rock); r.scale.set(1.4, 0.35, 1); r.position.y = 0; r.castShadow = true; g.add(r);
  cyl(g, 3.6, 4.2, 4, wht, 0, 7, 0, 16); cyl(g, 4.8, 4.8, 1, wht, 0, 4.8, 0, 16);
  // standing Buddha (monolith look): robe, shoulders, head, ushnisha, raised hand
  cyl(g, 1.9, 2.6, 11, wht, 0, 14.5, 0, 14); cyl(g, 2.2, 1.9, 3, wht, 0, 21.2, 0, 14);
  sph(g, 1.25, wht, 0, 23.9, 0); sph(g, 0.55, wht, 0, 25.2, 0);
  const arm = box(g, 0.6, 2.6, 0.6, wht, 1.9, 20.2, -0.8); arm.rotation.x = -0.5;
  return g;
}
// terminal canopy with platforms and bays; facing = unit vector of bay "nose out" direction
export function terminal(scene, { x, z, fx, fz, name, te, bays = 6, highlight = -1, centre = 2 }) {
  const outer = new THREE.Group(); outer.position.set(x, 0, z); outer.rotation.y = Math.atan2(-fx, -fz); scene.add(outer);
  const g = new THREE.Group(); outer.add(g); g.position.x = -(-(bays * 4.4) / 2 + (centre + 0.5) * 4.4);
  // local frame: bus parked nose toward local -z; bays side by side along local x; platform behind (+z)
  const plat = M(0xb8b2a6, 0.9), roof = M(0xd9dde2, 0.5, { metalness: 0.3 }), col = M(0x8a1b2b, 0.6), yel = new THREE.MeshBasicMaterial({ color: 0xf2c200 });
  const bw = 4.4, span = bays * bw;
  box(g, span + 6, 0.32, 6, plat, 0, 0.16, 10.5);
  box(g, span + 8, 0.35, 12, roof, 0, 5.6, 9.5).castShadow = true;
  for (let i = 0; i <= bays; i++) { cyl(g, 0.18, 0.18, 5.4, col, -span / 2 + i * bw, 2.9, 12.5, 8); cyl(g, 0.18, 0.18, 5.4, col, -span / 2 + i * bw, 2.9, 4.2, 8); }
  for (let i = 0; i <= bays; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 15), yel); l.rotation.x = -Math.PI / 2; l.position.set(-span / 2 + i * bw, 0.06, 0); g.add(l); }
  const bayCentres = [];
  for (let i = 0; i < bays; i++) {
    const cx = -span / 2 + (i + 0.5) * bw; bayCentres.push(cx);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: signBoard(['BAY ' + (i + 1)], 256, 128, '#163a7a') }));
    n.position.set(cx, 4.6, 4.3); n.rotation.y = Math.PI; g.add(n); box(g, 2.4, 1.2, 0.05, M(0x163a7a), cx, 4.6, 4.33);
  }
  let hl = null;
  if (highlight >= 0) {
    hl = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.5, 14.5), new THREE.MeshBasicMaterial({ color: 0x22dd66, transparent: true, opacity: 0.28, depthWrite: false }));
    hl.rotation.x = -Math.PI / 2; hl.position.set(bayCentres[highlight], 0.07, 0); g.add(hl);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.7, 2.4), new THREE.MeshBasicMaterial({ map: signBoard([name, te], 1024, 200, '#7a1022') }));
  sign.position.set(0, 7.1, 3.4); sign.rotation.y = Math.PI; g.add(sign); box(g, span * 0.7, 2.4, 0.08, M(0x5a0c18), 0, 7.1, 3.46);
  // waiting passengers (simple figures)
  const people = [];
  const skin = [0x8d5a3b, 0x6e4529, 0xa86f4c], cloth = [0xd23c3c, 0x3c6fd2, 0xe0b33c, 0x5aa05a, 0xffffff, 0x9b59b6, 0xf39c12];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Group(); const c = M(cloth[i % cloth.length]); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.1, 6), c); b.position.y = 0.9; p.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), M(skin[i % 3])); h.position.y = 1.6; p.add(h);
    p.position.set(-span / 2 + 2 + Math.random() * (span - 4), 0.32, 9 + Math.random() * 2.5); g.add(p); people.push(p);
  }
  outer.updateMatrixWorld(true);
  return { group: outer, inner: g, bayCentres, people, highlight: hl, toWorld: (lx, lz) => { const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld); return [v.x, v.z]; } };
}
// traffic signal head on a pole; returns lamp materials for state switching
export function signalPole(scene, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  const pole = M(0x2c2f33); cyl(g, 0.1, 0.12, 5.2, pole, 0, 2.6, 0, 8);
  box(g, 0.45, 1.3, 0.35, M(0x111111), 0, 4.6, 0);
  const lamps = [0xff2a2a, 0xffb000, 0x2aff6a].map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0.05 });
    const o = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), m); o.position.set(0, 5.0 - i * 0.4, -0.18); o.rotation.y = Math.PI; g.add(o); return m;
  });
  return { group: g, lamps };
}

// kerbside departure platform (JBS): bus stands at the origin facing local -z, platform on its left (local -x)
export function kerbTerminal(scene, { x, z, fx, fz, name, te }) {
  const outer = new THREE.Group(); outer.position.set(x, 0, z); outer.rotation.y = Math.atan2(-fx, -fz); scene.add(outer);
  const plat = M(0xb8b2a6, 0.9), roof = M(0xd9dde2, 0.5, { metalness: 0.3 }), col = M(0x8a1b2b, 0.6), edge = new THREE.MeshBasicMaterial({ color: 0xf2c200 });
  const L = 56, zc = 14, px = -4.4, pw = 5.2;
  box(outer, pw, 0.3, L, plat, px, 0.15, zc);
  const e = new THREE.Mesh(new THREE.PlaneGeometry(0.25, L), edge); e.rotation.x = -Math.PI / 2; e.position.set(px + pw / 2 - 0.15, 0.31, zc); outer.add(e);
  box(outer, pw + 3.5, 0.3, L + 2, roof, px - 0.4, 5.4, zc).castShadow = true;
  for (let i = 0; i <= 7; i++) cyl(outer, 0.16, 0.16, 5.2, col, px - pw / 2 + 0.5, 2.8, zc - L / 2 + i * L / 7, 8);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2), new THREE.MeshBasicMaterial({ map: signBoard([name, te], 1024, 160, '#7a1022') }));
  sign.position.set(px + pw / 2 + 0.6, 6.6, zc - 6); sign.rotation.y = Math.PI / 2; outer.add(sign);
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.0), new THREE.MeshBasicMaterial({ map: signBoard(['BAY 3 · MGBS'], 512, 160, '#163a7a') }));
  bay.position.set(px + pw / 2 - 0.3, 4.4, -2); bay.rotation.y = Math.PI / 2; outer.add(bay);
  const people = [];
  const skin = [0x8d5a3b, 0x6e4529, 0xa86f4c], cloth = [0xd23c3c, 0x3c6fd2, 0xe0b33c, 0x5aa05a, 0xffffff, 0x9b59b6, 0xf39c12];
  for (let i = 0; i < 16; i++) {
    const p = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.1, 6), M(cloth[i % cloth.length])); b.position.y = 0.85; p.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), M(skin[i % 3])); h.position.y = 1.55; p.add(h);
    p.position.set(px - 1.5 + Math.random() * 3, 0.3, -6 + Math.random() * 14); outer.add(p); people.push(p);
  }
  outer.updateMatrixWorld(true);
  return { group: outer, inner: outer, people, bayCentres: [], toWorld: (lx, lz) => { const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(outer.matrixWorld); return [v.x, v.z]; } };
}
