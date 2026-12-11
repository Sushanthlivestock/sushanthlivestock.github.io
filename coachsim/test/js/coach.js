// Allen Travels multi-axle coach: procedural body, livery, glass, lights, wipers, door, wheels, driver cabin.
import * as THREE from 'three';
import { canvas, toTex } from './tex.js';

export const DIM = { L: 13.6, W: 2.55, H: 3.78, xF: 4.25, xR1: -2.65, xR2: -4.05, r: 0.53 };
const BLUE = '#1d3f9e', ORANGE = '#f0841a';

function bodyShape() {
  const s = new THREE.Shape(), y0 = 0.42, R = 0.66, yc = 0.53;
  s.moveTo(-6.76, y0); s.lineTo(-4.71, y0); s.lineTo(-4.71, yc);
  s.absarc(-4.05, yc, R, Math.PI, 0, true); s.lineTo(-3.31, yc); s.absarc(-2.65, yc, R, Math.PI, 0, true); s.lineTo(-1.99, y0);
  s.lineTo(3.59, y0); s.lineTo(3.59, yc); s.absarc(4.25, yc, R, Math.PI, 0, true); s.lineTo(4.91, y0);
  s.lineTo(6.62, y0); s.quadraticCurveTo(6.8, y0, 6.8, 0.62); s.lineTo(6.82, 1.3); s.lineTo(6.77, 2.4); s.lineTo(6.6, 3.42);
  s.quadraticCurveTo(6.5, 3.72, 6.05, 3.74); s.lineTo(-6.25, 3.76); s.quadraticCurveTo(-6.74, 3.74, -6.76, 3.35); s.lineTo(-6.78, 0.6); s.lineTo(-6.76, y0);
  return s;
}
// front surface x at a given height (for placing front parts)
export function frontX(y) { const b = 0.036; if (y < 0.62) return 6.8 + b; if (y < 1.3) return 6.8 + (y - 0.62) / 0.68 * 0.02 + b; if (y < 2.4) return 6.82 - (y - 1.3) / 1.1 * 0.05 + b; return 6.77 - (y - 2.4) / 1.02 * 0.17 + b; }

function bez(g, a, c1, c2, b) { g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1]); }
function liveryTexture() {
  const W = 2048, H = 1024, cv = canvas(W, H), g = cv.getContext('2d');
  const sx = W / 13.8, sy = 512 / 3.9;
  for (const side of ['R', 'L']) {
    g.save();
    if (side === 'R') g.setTransform(sx, 0, 0, -sy, 6.9 * sx, 512); else g.setTransform(-sx, 0, 0, -sy, 6.9 * sx, 1024);
    // base pearl white with faint vertical gradient
    const gr = g.createLinearGradient(0, 0, 0, 3.9); gr.addColorStop(0, '#dcdedf'); gr.addColorStop(0.25, '#f3f4f4'); gr.addColorStop(1, '#fbfbfb');
    g.fillStyle = gr; g.fillRect(-6.9, 0, 13.8, 3.9);
    // window band (black glass surround)
    g.fillStyle = '#07090b'; rrect(g, -6.45, 2.02, 11.45, 1.46, 0.12); g.fill();
    if (side === 'R') { rrect(g, 5.15, 1.98, 1.4, 1.5, 0.1); g.fill(); } // driver window
    else { g.fillStyle = '#0a0c0e'; g.fillRect(5.0, 0.44, 1.32, 3.06); } // door aperture
    // blue sweep
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(4.55, 0.42); bez(g, 0, [1.2, 0.44], [-3.6, 1.05], [-6.9, 3.42]); g.lineTo(-6.9, 3.9); g.lineTo(-5.85, 3.9);
    bez(g, 0, [-3.3, 1.75], [1.0, 0.95], [4.8, 0.70]); g.closePath(); g.fill();
    // orange sweep above it, tapering at the front
    g.fillStyle = ORANGE; g.beginPath(); g.moveTo(4.95, 0.86); bez(g, 0, [1.2, 1.0], [-3.0, 1.85], [-5.7, 3.9]); g.lineTo(-4.9, 3.9);
    bez(g, 0, [-2.5, 2.3], [1.6, 1.38], [4.95, 0.86]); g.closePath(); g.fill();
    // thin blue flourish above the orange near the rear
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(-0.6, 1.95); bez(g, 0, [-2.2, 2.25], [-3.6, 2.9], [-4.6, 3.9]); g.lineTo(-4.25, 3.9); bez(g, 0, [-3.2, 3.0], [-2.0, 2.3], [-0.6, 1.95]); g.closePath(); g.fill();
    // orange pinstripe inside the blue
    g.strokeStyle = ORANGE; g.lineWidth = 0.05; g.beginPath(); g.moveTo(3.2, 0.62); bez(g, 0, [0.2, 0.75], [-3.6, 1.6], [-6.9, 3.72]); g.stroke();
    // luggage bay panel lines + handles
    g.strokeStyle = 'rgba(40,45,55,0.55)'; g.lineWidth = 0.012;
    for (const x of [-1.85, 0.05, 1.75, 3.35]) { g.beginPath(); g.moveTo(x, 0.46); g.lineTo(x, 1.42); g.stroke(); }
    g.beginPath(); g.moveTo(-1.85, 1.42); g.lineTo(3.35, 1.42); g.stroke();
    g.beginPath(); g.moveTo(-6.6, 1.42); g.lineTo(-4.9, 1.42); g.stroke();
    g.fillStyle = 'rgba(60,60,65,0.85)'; for (const x of [-0.95, 0.9, 2.55]) g.fillRect(x - 0.08, 1.2, 0.16, 0.035);
    // side marker reflectors (amber)
    g.fillStyle = '#f2a20c'; for (const x of [-5.6, -1.2, 2.6]) g.fillRect(x, 0.5, 0.14, 0.06);
    // subtle roofline shadow
    const rg = g.createLinearGradient(0, 3.5, 0, 3.9); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = rg; g.fillRect(-6.9, 3.5, 13.8, 0.4);
    g.restore();
    // text, never mirrored
    const toC = (x, y) => side === 'R' ? [(x + 6.9) * sx, 512 - y * sy] : [(6.9 - x) * sx, 1024 - y * sy];
    const [tx, ty] = toC(1.55, 1.74);
    g.save(); g.translate(tx, ty); g.transform(1, 0, -0.18, 1, 0, 0);
    g.font = `900 ${0.44 * sy}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = BLUE; g.fillText('ALLEN TRAVELS', 0, 0);
    g.restore();
    const [px, py] = toC(-5.9, 1.05); g.font = `bold ${0.12 * sy}px Arial`; g.fillStyle = '#333'; g.textAlign = 'center'; g.fillText('AC MULTI-AXLE', px, py);
  }
  // subtle clearcoat noise / dust at the very bottom
  for (const y0 of [440, 952]) { const dg = g.createLinearGradient(0, y0, 0, y0 + 72); dg.addColorStop(0, 'rgba(120,105,85,0)'); dg.addColorStop(1, 'rgba(120,105,85,0.35)'); g.fillStyle = dg; g.fillRect(0, y0, W, 72); }
  return toTex(cv, { repeat: false });
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }

function plateTex(txt) {
  const cv = canvas(512, 112), g = cv.getContext('2d');
  g.fillStyle = '#f4c61f'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(5, 5, 502, 102);
  g.fillStyle = '#111'; g.font = 'bold 74px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 60);
  g.fillStyle = '#1f3fa0'; g.fillRect(10, 10, 34, 92); g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.fillText('IND', 27, 80);
  return toTex(cv, { repeat: false });
}
function emblemTex() {
  const cv = canvas(256, 256), g = cv.getContext('2d');
  g.translate(128, 136); g.fillStyle = BLUE;
  g.beginPath(); g.moveTo(-86, 80); g.lineTo(-14, -100); g.lineTo(22, -100); g.lineTo(96, 80); g.lineTo(58, 80); g.lineTo(6, -52); g.lineTo(-48, 80); g.closePath(); g.fill();
  g.fillStyle = ORANGE; g.beginPath(); g.moveTo(-110, 30); g.quadraticCurveTo(10, -30, 120, 0); g.quadraticCurveTo(10, -8, -110, 44); g.closePath(); g.fill();
  return toTex(cv, { repeat: false });
}
function rimTex() {
  const cv = canvas(256, 256), g = cv.getContext('2d'); g.translate(128, 128);
  const gr = g.createRadialGradient(0, 0, 10, 0, 0, 128); gr.addColorStop(0, '#d9dcdf'); gr.addColorStop(0.55, '#a8adb2'); gr.addColorStop(0.62, '#e8eaec'); gr.addColorStop(0.9, '#8d9297'); gr.addColorStop(1, '#2a2c2e');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill();
  g.fillStyle = '#1a1b1c'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.ellipse(Math.cos(a) * 78, Math.sin(a) * 78, 14, 9, a, 0, 7); g.fill(); }
  g.fillStyle = '#c9ccd0'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = '#55585c'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.arc(Math.cos(a) * 46, Math.sin(a) * 46, 5, 0, 7); g.fill(); }
  return toTex(cv, { repeat: false });
}
function destTex() {
  const cv = canvas(1024, 160), g = cv.getContext('2d'); g.fillStyle = '#050505'; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#ffb21c'; g.shadowColor = '#ff9a00'; g.shadowBlur = 12; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = 'bold 66px Arial'; g.fillText('HYDERABAD', 300, 82); g.font = 'bold 62px "ATS Telugu", sans-serif'; g.fillText('హైదరాబాద్', 760, 86);
  // LED dot mask
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,0.45)'; for (let y = 0; y < 160; y += 6) g.fillRect(0, y, 1024, 2); for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 2, 160);
  return toTex(cv, { repeat: false });
}
let _grain;
function grainTex() {
  if (_grain) return _grain; const cv = canvas(256, 256), g = cv.getContext('2d'); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${Math.random() * 0.18})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = toTex(cv); t.repeat.set(3, 3); return (_grain = t);
}
function rearTex() {
  const cv = canvas(512, 352), g = cv.getContext('2d');
  g.fillStyle = BLUE; g.beginPath(); g.moveTo(0, 352); g.lineTo(0, 250); g.quadraticCurveTo(250, 290, 512, 170); g.lineTo(512, 352); g.closePath(); g.fill();
  g.fillStyle = ORANGE; g.beginPath(); g.moveTo(0, 230); g.quadraticCurveTo(250, 268, 512, 140); g.lineTo(512, 165); g.quadraticCurveTo(250, 285, 0, 246); g.closePath(); g.fill();
  g.save(); g.translate(256, 92); g.transform(1, 0, -0.18, 1, 0, 0); g.fillStyle = BLUE; g.font = '900 54px "Arial Black", Arial'; g.textAlign = 'center'; g.fillText('ALLEN TRAVELS', 0, 0); g.restore();
  g.fillStyle = '#444'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('HYDERABAD · VIJAYAWADA · BENGALURU', 256, 132);
  g.globalCompositeOperation = 'destination-out'; g.fillRect(0, 0, 0, 0);
  return toTex(cv, { repeat: false });
}
export function clusterCanvas() { return canvas(512, 256); }

export class CoachModel {
  constructor(envMap) {
    this.group = new THREE.Group(); // root at ground, centre of body
    this.body = new THREE.Group(); this.group.add(this.body); // body rolls/pitches
    const M = this.M = {};
    const livery = liveryTexture();
    M.paint = new THREE.MeshPhysicalMaterial({ map: livery, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });
    M.white = new THREE.MeshPhysicalMaterial({ color: 0xf3f4f4, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
    M.glass = new THREE.MeshPhysicalMaterial({ color: 0x06090c, roughness: 0.05, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.05, envMapIntensity: 0.75 });
    M.wind = new THREE.MeshPhysicalMaterial({ color: 0x0d151c, roughness: 0.02, metalness: 0.05, transparent: true, opacity: 0.82, clearcoat: 1, envMapIntensity: 1.6 });
    M.black = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55 });
    M.rubber = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.92 });
    M.chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.12, metalness: 1 });
    M.rim = new THREE.MeshStandardMaterial({ map: rimTex(), roughness: 0.3, metalness: 0.75 });
    M.head = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.1, metalness: 0.6, emissive: 0xfff4dc, emissiveIntensity: 0 });
    M.drl = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 2.2 });
    M.tail = new THREE.MeshStandardMaterial({ color: 0x5a0606, roughness: 0.2, emissive: 0xff1a0a, emissiveIntensity: 0.25 });
    M.indF = new THREE.MeshStandardMaterial({ color: 0x8a5a10, roughness: 0.2, emissive: 0xff9a10, emissiveIntensity: 0 });
    M.indLm = M.indF.clone(); M.indRm = M.indF.clone();
    M.plate = new THREE.MeshStandardMaterial({ map: plateTex('TS 09 AT 1947'), roughness: 0.45 });
    M.emblem = new THREE.MeshStandardMaterial({ map: emblemTex(), transparent: true, roughness: 0.3, metalness: 0.2 });
    M.dest = new THREE.MeshStandardMaterial({ map: destTex(), emissive: 0xffffff, emissiveMap: destTex(), emissiveIntensity: 0.9, roughness: 0.4 });
    M.dash = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.85, map: grainTex() });
    M.dash2 = new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.8, map: grainTex() });
    M.liner = new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.9, side: THREE.DoubleSide });
    M.fabric = new THREE.MeshStandardMaterial({ color: 0x1f3a78, roughness: 0.95 });
    M.floor = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.9 });
    M.curtain = new THREE.MeshStandardMaterial({ color: 0x6e1f2a, roughness: 0.95, side: THREE.DoubleSide });
    for (const k in M) if (M[k].isMaterial && envMap) M[k].envMap = envMap;
    this.buildBody(); this.buildFront(); this.buildRear(); this.buildWheels(); this.buildMirrors(); this.buildDoor(); this.buildCabin(); this.buildRoof();
    this.group.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.noCast; o.receiveShadow = true; } });
    const keep = new Set([this.door, ...this.wipers.map(w => w.parent), this.bodyMesh, ...this.mirrorHeads.map(m => m.glass), this.steerWheel.parent, this.clusterMesh, this.eye]);
    bakeStatic(this.cabin, keep); bakeStatic(this.body, keep, this.cabin);
    this.wiperT = 0; this.doorT = 0; this.blink = 0;
  }
  buildBody() {
    const depth = DIM.W - 0.2;
    const geo = new THREE.ExtrudeGeometry(bodyShape(), { depth, steps: 1, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.035, bevelSegments: 4 });
    geo.translate(0, 0, -depth / 2);
    // UVs: caps (group 0) get the side livery; walls (group 1) plain
    const uv = geo.attributes.uv, p = geo.attributes.position;
    const g0 = geo.groups[0];
    for (let i = g0.start; i < g0.start + g0.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = y / 3.9;
      if (z > 0) uv.setXY(i, (x + 6.9) / 13.8, 0.5 + v * 0.5); else uv.setXY(i, (6.9 - x) / 13.8, v * 0.5);
    }
    geo.computeVertexNormals();
    this.bodyMesh = new THREE.Mesh(geo, [this.M.paint, this.M.white]); this.body.add(this.bodyMesh);
    // side glass band (flush, slightly proud), both sides; door side glass separately
    const hz = DIM.W / 2 + 0.003;
    for (const sg of [1, -1]) {
      const g = new THREE.PlaneGeometry(11.35, 1.38); const m = new THREE.Mesh(g, this.M.glass);
      m.position.set(-0.775, 2.75, sg * hz); if (sg < 0) m.rotation.y = Math.PI; this.body.add(m);
      // window pillars (black, slightly proud)
      for (let x = -5.3; x < 4.8; x += 1.62) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.36, 0.01), this.M.black); pl.position.set(x, 2.75, sg * (hz + 0.004)); this.body.add(pl); }
    }
    // driver's side window (right side)
    const dw = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.44), this.M.glass); dw.position.set(5.83, 2.73, hz); this.body.add(dw); this.driverWin = dw;
    // skirt / bumper strip
    const sk = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.12, DIM.W + 0.02), this.M.black); sk.position.set(0, 0.47, 0); this.body.add(sk);
  }
  buildFront() {
    const b = this.body, fx = frontX;
    // windscreen plane fitted to the front slope
    const y0 = 1.42, y1 = 3.36, x0 = fx(y0) + 0.012, x1 = fx(y1) + 0.012; const len = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(x0 - x1, y1 - y0);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(DIM.W - 0.18, len), this.M.glass); ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-ang); ws.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); ws.userData.noCast = true; b.add(ws); this.windscreen = ws;
    this.wsFrame = { x0, y0, x1, y1, ang };
    // black surround band under the windscreen
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, DIM.W - 0.1), this.M.black); band.position.set(fx(1.3) + 0.012, 1.3, 0); b.add(band);
    // lower grille
    const gr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 1.15), this.M.black); gr.position.set(fx(1.0) + 0.01, 1.0, 0); b.add(gr);
    for (let i = 0; i < 3; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 1.1), this.M.chrome); sl.position.set(fx(1.0) + 0.02, 0.93 + i * 0.07, 0); b.add(sl); }
    // headlight clusters (projector units) + LED DRL strip
    this.headMeshes = [];
    for (const sg of [1, -1]) {
      const hous = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.62), this.M.black); hous.position.set(fx(1.0) + 0.01, 1.0, sg * 0.92); b.add(hous);
      for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), this.M.head); l.rotation.z = Math.PI / 2; l.position.set(fx(1.0) + 0.04, 1.0, sg * (0.72 + k * 0.17)); b.add(l); this.headMeshes.push(l); }
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.56), this.M.drl); drl.position.set(fx(1.0) + 0.045, 1.115, sg * 0.92); drl.userData.noCast = true; b.add(drl);
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.14), sg > 0 ? this.M.indRm : this.M.indLm); ind.position.set(fx(1.0) + 0.03, 0.88, sg * 1.13); b.add(ind); (sg > 0 ? (this.indR = this.indR || []) : (this.indL = this.indL || [])).push(ind);
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), this.M.head); fog.rotation.z = Math.PI / 2; fog.position.set(6.95, 0.6, sg * 0.95); b.add(fog);
    }
    // bumper (black lower)
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, DIM.W - 0.04), this.M.black); bump.position.set(6.86, 0.55, 0); b.add(bump);
    // plate
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.12), this.M.plate); pl.rotation.y = Math.PI / 2; pl.position.set(6.92, 0.72, 0); b.add(pl);
    // emblem
    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), this.M.emblem); em.rotation.y = Math.PI / 2; em.position.set(fx(1.2) + 0.02, 1.22, 0); em.userData.noCast = true; b.add(em);
    // destination display at top of windscreen (inside)
    const dd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.22), this.M.dest); dd.rotation.y = Math.PI / 2; dd.rotateX(-this.wsFrame.ang); dd.position.set(fx(3.22) - 0.02, 3.22, -0.25); b.add(dd);
    // wipers: two arms pivoting at the bottom of the windscreen, lying on the glass
    this.wipers = [];
    const wsN = new THREE.Vector3(Math.cos(this.wsFrame.ang), Math.sin(this.wsFrame.ang), 0); // outward normal of windscreen
    for (const zp of [-1.0, 0.12]) {
      const piv = new THREE.Group(); piv.position.set(fx(1.5) + 0.03, 1.5, zp);
      piv.lookAt(piv.position.clone().add(wsN)); // piv local +z = windscreen normal
      const arm = new THREE.Group(); piv.add(arm);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.025), this.M.black); rod.position.set(0, 0.5, 0.02); arm.add(rod);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.035), this.M.rubber); blade.position.set(0.04, 0.85, 0.03); blade.rotation.z = 0.25; arm.add(blade);
      b.add(piv); this.wipers.push(arm);
    }
    this.setWipers(0);
  }
  buildRear() {
    const b = this.body;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.55), this.M.dest); rw.rotation.y = -Math.PI / 2; rw.position.set(-6.850, 3.2, 0); b.add(rw);
    const rg = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.62), this.M.glass); rg.rotation.y = -Math.PI / 2; rg.position.set(-6.8405, 3.2, 0); b.add(rg); rw.position.x = -6.8505;
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(DIM.W - 0.12, 1.75), new THREE.MeshPhysicalMaterial({ map: rearTex(), roughness: 0.32, clearcoat: 1, transparent: true })); rd.rotation.y = -Math.PI / 2; rd.position.set(-6.832, 1.95, 0); rd.userData.noCast = true; b.add(rd);
    this.tails = [];
    for (const sg of [1, -1]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.16), this.M.tail); t.position.set(-6.840, 1.25, sg * 1.08); b.add(t); this.tails.push(t);
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.16), sg > 0 ? this.M.indRm : this.M.indLm); ind.position.set(-6.840, 0.68, sg * 1.08); b.add(ind); (sg > 0 ? this.indR : this.indL).push(ind);
    }
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 1.3), this.M.black); l.position.set(-6.850, 1.0 + i * 0.09, 0); b.add(l); }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.12), this.M.plate); pl.rotation.y = -Math.PI / 2; pl.position.set(-6.850, 0.62, 0); b.add(pl);
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, DIM.W - 0.04), this.M.black); bump.position.set(-6.820, 0.52, 0); b.add(bump);
    // side indicator repeaters
    for (const sg of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.02), sg > 0 ? this.M.indRm : this.M.indLm); r.position.set(3.6, 1.25, sg * (DIM.W / 2 + 0.01)); b.add(r); (sg > 0 ? this.indR : this.indL).push(r); }
  }
  buildRoof() {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.9), this.M.white); ac.position.set(-1.2, 3.86, 0); this.body.add(ac);
    const ac2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 1.6), this.M.black); ac2.position.set(-1.2, 3.98, 0); this.body.add(ac2);
    for (const x of [2.6, -4.4]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.8), this.M.black); h.position.set(x, 3.79, 0); this.body.add(h); }
  }
  buildWheels() {
    // tyre: lathe profile
    const pr = []; const r = DIM.r, w = 0.3;
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; pr.push(new THREE.Vector2(r - 0.06 + Math.sin(a) * 0.06, -w / 2 + (1 - Math.cos(a)) / 2 * w)); }
    pr.unshift(new THREE.Vector2(0.32, -w / 2 + 0.01)); pr.push(new THREE.Vector2(0.32, w / 2 - 0.01));
    const tyre = new THREE.LatheGeometry(pr, 28); tyre.rotateX(Math.PI / 2);
    const disc = new THREE.CircleGeometry(0.34, 24);
    this.wheels = [];
    const add = (x, z, front, dual) => {
      const steer = new THREE.Group(); steer.position.set(x, r, z); this.group.add(steer);
      const spin = new THREE.Group(); steer.add(spin);
      const t = new THREE.Mesh(tyre, this.M.rubber); spin.add(t);
      if (dual) { const t2 = new THREE.Mesh(tyre, this.M.rubber); t2.position.z = -Math.sign(z) * 0.31; spin.add(t2); }
      const d = new THREE.Mesh(disc, this.M.rim); d.position.z = Math.sign(z) * (w / 2 - 0.04); if (z < 0) d.rotation.y = Math.PI; spin.add(d);
      this.wheels.push({ steer, spin, front });
    };
    const hz = DIM.W / 2 - 0.2;
    for (const sg of [1, -1]) { add(DIM.xF, sg * hz, true, false); add(DIM.xR1, sg * hz, false, true); add(DIM.xR2, sg * hz, false, false); }
    // wheel arch shadows (dark liners)
    for (const x of [DIM.xF, (DIM.xR1 + DIM.xR2) / 2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(x === DIM.xF ? 1.3 : 2.75, 0.55, DIM.W - 0.3), this.M.black); l.position.set(x, 0.95, 0); l.userData.noCast = true; this.body.add(l); }
  }
  buildMirrors() {
    this.mirrorHeads = [];
    for (const sg of [1, -1]) {
      const pts = [new THREE.Vector3(6.35, 3.55, sg * 1.18), new THREE.Vector3(6.95, 3.62, sg * 1.38), new THREE.Vector3(7.28, 3.2, sg * 1.42), new THREE.Vector3(7.3, 2.85, sg * 1.36)];
      const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.035, 8), this.M.white); this.body.add(arm);
      const head = new THREE.Group(); head.position.set(7.28, 2.42, sg * 1.3); head.rotation.y = sg * 0.18; this.body.add(head);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.36), this.M.white); head.add(shell);
      const shell2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), this.M.white); shell2.scale.set(0.5, 1.6, 0.95); shell2.position.x = 0.04; head.add(shell2);
      const glassM = new THREE.MeshBasicMaterial({ color: 0x8090a0 });
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.56), glassM); gl.position.x = -0.085; gl.rotation.y = -Math.PI / 2; gl.userData.noCast = true; head.add(gl);
      this.mirrorHeads.push({ head, glass: gl, mat: glassM, side: sg });
    }
  }
  buildDoor() {
    // front plug door on the left (-z) side, x 5.0..6.32
    const d = new THREE.Group(); d.position.set(5.66, 0, -DIM.W / 2 - 0.004); this.body.add(d); this.door = d;
    const low = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xf3f4f4, roughness: 0.32, clearcoat: 1, side: THREE.DoubleSide })); low.position.set(0, 0.95, 0); low.rotation.y = Math.PI; d.add(low);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.12), new THREE.MeshStandardMaterial({ color: ORANGE })); stripe.position.set(0, 0.86, -0.002); stripe.rotation.y = Math.PI; d.add(stripe);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.95), this.M.glass); gl.position.set(0, 2.45, 0); gl.rotation.y = Math.PI; d.add(gl);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.03), this.M.black); fr.position.set(0, 1.46, 0); d.add(fr);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.5), this.M.floor); step.position.set(5.66, 0.62, -DIM.W / 2 + 0.3); this.body.add(step);
  }
  buildCabin() {
    const b = this.body, M = this.M, hw = DIM.W / 2 - 0.02;
    const cab = new THREE.Group(); b.add(cab); this.cabin = cab;
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.userData.noCast = true; cab.add(m); return m; };
    // floor, roof liner, side panels below windows, header over windscreen
    add(new THREE.PlaneGeometry(3.0, DIM.W - 0.1), M.floor, 5.3, 1.0, 0, -Math.PI / 2);
    add(new THREE.PlaneGeometry(3.4, DIM.W - 0.08), M.liner, 5.0, 3.5, 0, Math.PI / 2);
    for (const sg of [1, -1]) {
      add(new THREE.PlaneGeometry(2.6, 1.15), M.dash2, 5.4, 1.5, sg * hw, 0, sg > 0 ? Math.PI : 0);
      add(new THREE.PlaneGeometry(3.0, 0.32), M.liner, 5.3, 3.62, sg * hw, 0, sg > 0 ? Math.PI : 0);
      // A-pillar
      const p = add(new THREE.BoxGeometry(0.12, 2.05, 0.16), M.dash, frontX(2.4) - 0.1, 2.42, sg * (hw - 0.06)); p.rotation.z = this.wsFrame.ang;
    }
    const hdr = add(new THREE.BoxGeometry(0.3, 0.3, DIM.W - 0.1), M.dash, frontX(3.4) - 0.2, 3.5, 0);
    // dashboard: wide sloped top + binnacle in front of the driver (right side, +z)
    const dx = frontX(1.4) - 0.5;
    add(new THREE.BoxGeometry(0.8, 0.5, DIM.W - 0.12), M.dash, dx + 0.1, 1.2, 0);
    const top = add(new THREE.BoxGeometry(0.95, 0.06, DIM.W - 0.12), M.dash2, dx + 0.12, 1.47, 0); top.rotation.z = -0.12;
    const binn = add(new THREE.BoxGeometry(0.42, 0.36, 0.9), M.dash, dx - 0.4, 1.62, 0.62);
    // instrument cluster face (canvas, updated live)
    this.clusterCv = clusterCanvas(); this.clusterTex = toTex(this.clusterCv, { repeat: false, mip: false });
    const cm = new THREE.MeshBasicMaterial({ map: this.clusterTex });
    const cl = this.clusterMesh = add(new THREE.PlaneGeometry(0.76, 0.38), cm, dx - 0.618, 1.66, 0.62, 0, -Math.PI / 2, 0); cl.rotateX(-0.35);
    // hood over cluster
    add(new THREE.BoxGeometry(0.18, 0.03, 0.92), M.dash, dx - 0.62, 1.84, 0.62, 0, 0, 0.3);
    // centre console with switch panel and a small screen
    const cc = add(new THREE.BoxGeometry(0.5, 0.36, 0.7), M.dash, dx - 0.3, 1.38, -0.15);
    const scr = add(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ color: 0x05080b, emissive: 0x16283c, emissiveIntensity: 0.35, roughness: 0.15 }), dx - 0.56, 1.5, -0.15, 0, -Math.PI / 2, 0); scr.rotateX(-0.4);
    for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.03, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: i % 3 ? 0x444 : 0x3a8f3a, emissive: i % 3 ? 0 : 0x226622 }), dx - 0.56, 1.34, -0.4 + i * 0.07);
    // steering column + wheel (big, tilted near-horizontal like a coach)
    const col = new THREE.Group(); col.position.set(5.62, 1.52, 0.62); col.rotation.z = 0.95; cab.add(col);
    const colM = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 10), M.dash); colM.position.y = -0.2; col.add(colM);
    const wheel = new THREE.Group(); wheel.position.y = 0.25; col.add(wheel); this.steerWheel = wheel;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.024, 10, 40), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5 })); rim.rotation.x = Math.PI / 2; wheel.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 16), M.dash2); wheel.add(hub);
    const embl = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), M.emblem); embl.rotation.x = -Math.PI / 2; embl.position.y = 0.03; wheel.add(embl);
    for (const a of [0, 2.2, -2.2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.035), M.dash2); sp.position.set(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12); sp.rotation.y = -a; wheel.add(sp); }
    rim.userData.noCast = hub.userData.noCast = true;
    // driver seat + cabin partition curtain behind
    add(new THREE.BoxGeometry(0.55, 0.12, 0.55), M.fabric, 4.85, 1.5, 0.62); add(new THREE.BoxGeometry(0.12, 0.85, 0.55), M.fabric, 4.55, 1.95, 0.62);
    add(new THREE.PlaneGeometry(DIM.W - 0.1, 2.5), M.curtain, 4.15, 2.25, 0, 0, Math.PI / 2);
    // sun visor
    add(new THREE.BoxGeometry(0.4, 0.02, 0.9), new THREE.MeshStandardMaterial({ color: 0x2a2d31 }), frontX(3.3) - 0.35, 3.3, 0.62, 0, 0, -0.25);
    // camera anchor at the driver's eyes
    this.eye = new THREE.Object3D(); this.eye.position.set(4.95, 2.32, 0.62); b.add(this.eye);
  }
  setWipers(t) { const a = (1 - Math.cos(t)) / 2; this.wipers.forEach((w, i) => { w.rotation.z = (i === 0 ? 1 : 1) * (1.45 - a * 1.6); }); }
  drawCluster(st) {
    const g = this.clusterCv.getContext('2d'), W = 512, H = 256;
    g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H);
    const dial = (cx, cy, r, v, max, label, unit, step) => {
      g.strokeStyle = '#2a2e35'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, r, 0.75 * Math.PI, 2.25 * Math.PI); g.stroke();
      g.strokeStyle = '#e8eef5'; g.lineWidth = 2; g.fillStyle = '#e8eef5'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k <= max; k += step) { const a = 0.75 * Math.PI + k / max * 1.5 * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); g.lineTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14)); g.stroke(); g.fillText(unit === 'rpm' ? k / 1000 : k, cx + Math.cos(a) * (r - 28), cy + Math.sin(a) * (r - 28)); }
      const a = 0.75 * Math.PI + Math.min(1, v / max) * 1.5 * Math.PI; g.strokeStyle = '#ff5a1f'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10)); g.stroke();
      g.fillStyle = '#333'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillStyle = '#9aa4b0'; g.font = '12px Arial'; g.fillText(label, cx, cy + r * 0.55);
    };
    dial(128, 128, 108, st.kmh, 120, 'km/h', '', 20); dial(384, 128, 108, st.rpm, 3000, 'x1000 rpm', 'rpm', 500);
    g.fillStyle = '#0d1b0d'; g.fillRect(212, 170, 88, 60); g.fillStyle = '#7dff8a'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText(st.gear, 256, 202);
    g.font = 'bold 16px Arial'; g.fillText(Math.round(st.kmh) + ' km/h', 256, 150);
    if (st.blinkOn && st.ind < 0) { g.fillStyle = '#2bd94a'; g.beginPath(); g.moveTo(220, 40); g.lineTo(240, 28); g.lineTo(240, 52); g.fill(); }
    if (st.blinkOn && st.ind > 0) { g.fillStyle = '#2bd94a'; g.beginPath(); g.moveTo(292, 40); g.lineTo(272, 28); g.lineTo(272, 52); g.fill(); }
    if (st.park) { g.fillStyle = '#ff3b2f'; g.font = 'bold 20px Arial'; g.fillText('(P)', 256, 90); }
    if (st.lights) { g.fillStyle = '#3aa0ff'; g.font = 'bold 18px Arial'; g.fillText('≡D', 256, 115); }
    this.clusterTex.needsUpdate = true;
  }
  // per-frame visual state
  update(dt, st) {
    for (const w of this.wheels) { w.spin.rotation.z -= st.speed * dt / DIM.r; if (w.front) w.steer.rotation.y = st.steer; }
    this.body.rotation.x = st.roll; this.body.rotation.z = st.pitch; this.body.position.y = st.heave;
    if (st.wipers || this.wiperT % Math.PI > 0.05) { this.wiperT += dt * 2.6; this.setWipers(this.wiperT); if (!st.wipers && this.wiperT % (2 * Math.PI) < 0.1) this.wiperT = 0; }
    this.doorT += ((st.door ? 1 : 0) - this.doorT) * Math.min(1, dt * 2.2);
    this.door.position.z = -DIM.W / 2 - 0.004 - this.doorT * 0.12; this.door.position.x = 5.66 - this.doorT * 1.15 * Math.min(1, this.doorT * 1.4);
    this.M.head.emissiveIntensity = st.lights ? 3 : 0;
    this.M.tail.emissiveIntensity = st.brake ? 3.2 : (st.lights ? 1.0 : 0.25);
    this.blink = (this.blink + dt) % 0.7; const on = this.blink < 0.38;
    const L = (st.ind < 0 || st.hazard) && on, R = (st.ind > 0 || st.hazard) && on;
    this.M.indLm.emissiveIntensity = L ? 3.5 : 0; this.M.indRm.emissiveIntensity = R ? 3.5 : 0;
    if (this.steerWheel) this.steerWheel.rotation.y = -st.wheelAngle;
    return on;
  }
  indOn() { if (!this._indOn) { this._indOn = this.M.indF.clone(); this._indOn.emissiveIntensity = 3.5; } return this._indOn; }
}

// merge static child meshes of root into one mesh per material (fewer draw calls); keep listed objects (and skip subtree 'skip')
function bakeStatic(root, keep, skip) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4();
  const groups = new Map(), victims = [];
  const visit = (o) => {
    if (o !== root && (keep.has(o) || o === skip)) return;
    if (o.isMesh && !Array.isArray(o.material)) {
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); m.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m);
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      const k = o.material.uuid + (o.castShadow ? 'c' : 'n'); if (!groups.has(k)) groups.set(k, { mat: o.material, cast: o.castShadow, gs: [] }); groups.get(k).gs.push(g); victims.push(o);
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  for (const v of victims) v.parent.remove(v);
  for (const { mat, cast, gs } of groups.values()) {
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = cast; mesh.receiveShadow = true; root.add(mesh);
  }
}
