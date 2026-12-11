// Allen Travels luxury coach: original model (look-alike of a modern Indian multi-axle coach),
// livery, lights, wheels, door, wipers, rabbit-ear mirrors and the driver's cab interior.
import * as THREE from 'three';
import { SPEC } from './physics.js';
const NOSE = SPEC.cgFromFront + SPEC.frontOverhang;          // 7.2 m ahead of CG
const TAIL = SPEC.length - NOSE;                              // 6.8 m behind
const W = SPEC.width, HW = W / 2;
const FA = -SPEC.cgFromFront, RA1 = SPEC.wheelbase - SPEC.cgFromFront - 0.65, RA2 = RA1 + 1.3;  // axle z (model space, nose at -z)
const ZA = -NOSE + 0.12, ZB = TAIL - 0.1;                     // livery plane span

function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const ARCHES = [[FA, 0.66], [(RA1 + RA2) / 2, 1.32]];
function liveryTex(frontLeft) {
  const Wpx = 2048, Hpx = 512, Lm = ZB - ZA, Hm = 3.66 - 0.42;
  const X = z => { const u = (z - ZA) / Lm * Wpx; return frontLeft ? u : Wpx - u; }, Y = y => Hpx - (y - 0.42) / Hm * Hpx;
  return tex(Wpx, Hpx, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, Hpx); grd.addColorStop(0, '#fbfbf8'); grd.addColorStop(1, '#e9ebee'); g.fillStyle = grd; g.fillRect(0, 0, Wpx, Hpx);
    // window band: dark tinted glass with thin pillars
    g.fillStyle = '#10161d'; g.fillRect(X(frontLeft ? ZA + 0.3 : ZB - 0.25) * 0 + Math.min(X(ZA + 0.3), X(ZB - 0.35)), Y(3.32), Math.abs(X(ZB - 0.35) - X(ZA + 0.3)), Y(1.86) - Y(3.32));
    const glare = g.createLinearGradient(0, Y(3.32), 0, Y(1.86)); glare.addColorStop(0, 'rgba(120,160,200,0.35)'); glare.addColorStop(0.5, 'rgba(255,255,255,0.05)'); glare.addColorStop(1, 'rgba(60,90,120,0.2)');
    g.fillStyle = glare; g.fillRect(0, Y(3.32), Wpx, Y(1.86) - Y(3.32));
    g.fillStyle = '#1b222b'; for (let z = ZA + 2.2; z < ZB - 0.5; z += 1.55) g.fillRect(X(z) - 3, Y(3.32), 6, Y(1.86) - Y(3.32));
    // Allen Travels livery: maroon sweep with gold pinstripe and royal blue base
    const fx = X(ZA), rx = X(ZB), dir = frontLeft ? 1 : -1;
    g.fillStyle = '#7a1022'; g.beginPath();
    g.moveTo(fx, Y(0.42)); g.lineTo(fx, Y(1.55)); g.bezierCurveTo(fx + dir * 500, Y(1.45), fx + dir * 900, Y(0.95), fx + dir * 1500, Y(1.25));
    g.bezierCurveTo(fx + dir * 1800, Y(1.45), rx - dir * 120, Y(1.85), rx, Y(1.86)); g.lineTo(rx, Y(0.42)); g.closePath(); g.fill();
    g.strokeStyle = '#d8b24a'; g.lineWidth = 7; g.beginPath(); g.moveTo(fx, Y(1.62)); g.bezierCurveTo(fx + dir * 500, Y(1.52), fx + dir * 900, Y(1.02), fx + dir * 1500, Y(1.32)); g.bezierCurveTo(fx + dir * 1800, Y(1.52), rx - dir * 120, Y(1.9), rx, Y(1.93)); g.stroke();
    g.fillStyle = '#163a7a'; g.fillRect(0, Y(0.62), Wpx, Y(0.42) - Y(0.62));
    // lettering
    g.fillStyle = '#7a1022'; g.font = 'bold italic 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const mid = (X(-1.2) + X(1.8)) / 2; g.fillText('ALLEN TRAVELS', mid, Y(3.5) + 4);
    g.fillStyle = '#fff'; g.font = 'bold 54px "ATS Telugu", sans-serif'; g.fillText('అల్లెన్ ట్రావెల్స్', X(4.4), Y(1.0));
    g.font = 'italic 40px Georgia, serif'; g.fillStyle = '#f5e2a8'; g.fillText('Luxury Multi-Axle Coach', X(-3.0), Y(0.98));
    g.font = 'bold 30px "ATS Telugu", sans-serif'; g.fillStyle = '#fff'; g.fillText('HYDERABAD • VIJAYAWADA • WARANGAL', X(1.0), Y(0.52));
    // badge
    const bx = X(-4.9), by = Y(2.1) + 0; g.fillStyle = '#d8b24a'; g.beginPath(); g.arc(X(5.9), Y(2.55), 0, 0, 7); g.fill();
    // door (left side only) and service flaps
    if (frontLeft) { g.fillStyle = '#0d1218'; g.fillRect(X(ZA + 0.25), Y(3.3), X(ZA + 1.25) - X(ZA + 0.25), Y(0.55) - Y(3.3)); g.strokeStyle = '#9aa3ad'; g.lineWidth = 4; g.strokeRect(X(ZA + 0.25), Y(3.3), X(ZA + 1.25) - X(ZA + 0.25), Y(0.55) - Y(3.3)); }
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3;
    for (const z of [-2.8, -1.0, 0.8, 4.6, 5.6]) g.strokeRect(Math.min(X(z), X(z + 1.4)), Y(1.3), Math.abs(X(z + 1.4) - X(z)), Y(0.68) - Y(1.3));
    // wheel arches: transparent cut-outs
    g.globalCompositeOperation = 'destination-out';
    for (const [z, half] of ARCHES) { g.beginPath(); const cx = X(z), w = half / Lm * Wpx + 34; g.ellipse(cx, Y(0.52), w, (0.72 / Hm) * Hpx, 0, Math.PI, 0); g.fill(); g.fillRect(cx - w, Y(0.52), 2 * w, Hpx); }
    g.globalCompositeOperation = 'source-over';
    void bx; void by;
  });
}
function frontTex() {
  return tex(512, 256, (g, w, h) => {
    g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a1022'; g.fillRect(0, h * 0.7, w, h * 0.3); g.fillStyle = '#d8b24a'; g.fillRect(0, h * 0.68, w, 5);
    g.fillStyle = '#16181b'; g.beginPath(); g.roundRect(w * 0.27, h * 0.26, w * 0.46, h * 0.3, 12); g.fill();     // grille
    g.strokeStyle = '#555'; g.lineWidth = 2; for (let y = h * 0.3; y < h * 0.55; y += 9) { g.beginPath(); g.moveTo(w * 0.29, y); g.lineTo(w * 0.71, y); g.stroke(); }
    g.fillStyle = '#d8b24a'; g.beginPath(); g.arc(w / 2, h * 0.41, 22, 0, 7); g.fill(); g.fillStyle = '#7a1022'; g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', w / 2, h * 0.42);
    for (const sx of [0.04, 0.72]) { g.fillStyle = '#121418'; g.beginPath(); g.roundRect(w * sx, h * 0.18, w * 0.24, h * 0.22, 14); g.fill(); }
    g.fillStyle = '#fff'; g.fillRect(w * 0.39, h * 0.78, w * 0.22, h * 0.13); g.fillStyle = '#111'; g.font = 'bold 22px "ATS Telugu", sans-serif'; g.fillText('TG 09 AT 0001', w / 2, h * 0.85);
    g.fillStyle = '#fff'; g.font = 'bold italic 30px Georgia'; g.fillText('ALLEN', w / 2, h * 0.08 + 10);
  });
}
function rearTex() {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#10161d'; g.fillRect(w * 0.08, h * 0.04, w * 0.84, h * 0.28);
    g.fillStyle = '#7a1022'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#d8b24a'; g.fillRect(0, h * 0.6, w, 6);
    g.fillStyle = '#2a2d31'; for (let i = 0; i < 9; i++) g.fillRect(w * 0.22, h * (0.66 + i * 0.03), w * 0.56, h * 0.012);
    g.fillStyle = '#7a1022'; g.font = 'bold italic 46px Georgia'; g.textAlign = 'center'; g.fillText('ALLEN TRAVELS', w / 2, h * 0.47);
    g.fillStyle = '#333'; g.font = '22px "ATS Telugu", sans-serif'; g.fillText('Sound Horn • Keep Distance', w / 2, h * 0.54);
    g.fillStyle = '#fff'; g.fillRect(w * 0.36, h * 0.9, w * 0.28, h * 0.06); g.fillStyle = '#111'; g.font = 'bold 22px "ATS Telugu", sans-serif'; g.fillText('TG 09 AT 0001', w / 2, h * 0.945);
  });
}
export function ledTex(text) {
  const t = tex(512, 64, (g, w, h) => { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb21a'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
  return t;
}

export function buildCoach() {
  const root = new THREE.Group();          // follows physics pose (yaw)
  const body = new THREE.Group(); root.add(body);   // pitch/roll/heave on air suspension
  const ext = new THREE.Group(); body.add(ext);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.35, metalness: 0.15 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1118, roughness: 0.05, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd4d9, roughness: 0.2, metalness: 0.9 });
  // shell: extruded side profile (sx = -z model so nose at +sx)
  const s = new THREE.Shape(); const prof = [];
  prof.push([-TAIL + 0.1, 0.42], [NOSE - 0.15, 0.42], [NOSE + 0.02, 0.55], [NOSE + 0.04, 1.18], [NOSE - 0.04, 1.3], [NOSE - 0.42, 3.42], [NOSE - 0.62, 3.66], [NOSE - 0.95, 3.75],
    [-TAIL + 0.45, 3.75], [-TAIL + 0.12, 3.62], [-TAIL, 3.2], [-TAIL - 0.02, 0.9], [-TAIL + 0.03, 0.5]);
  // wheel arches carved into the bottom edge (from rear to front along the bottom)
  const bottom = [[-TAIL + 0.1, 0.42]];
  const arches = ARCHES.map(([z, half]) => [-z, half]).sort((a, b) => a[0] - b[0]);
  for (const [c, half] of arches) { const r = half + 0.08; bottom.push([c - r, 0.42]); for (let i = 0; i <= 10; i++) { const a = Math.PI - i * Math.PI / 10; bottom.push([c + Math.cos(a) * r, 0.52 + Math.sin(a) * 0.72]); } bottom.push([c + r, 0.42]); }
  bottom.push([NOSE - 0.15, 0.42]);
  s.moveTo(...bottom[0]); for (const p of bottom.slice(1)) s.lineTo(...p); for (const p of prof.slice(2)) s.lineTo(...p); s.closePath();
  const sg = new THREE.ExtrudeGeometry(s, { depth: W - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 4 });
  const shell = new THREE.Mesh(sg, white); shell.rotation.y = Math.PI / 2; shell.position.x = -(W - 0.16) / 2; shell.castShadow = true; ext.add(shell);
  // livery side planes
  const Lm = ZB - ZA, Hm = 3.66 - 0.42;
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Lm, Hm), new THREE.MeshStandardMaterial({ map: liveryTex(side < 0), roughness: 0.3, metalness: 0.1, transparent: false, alphaTest: 0.5 }));
    m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(side * (HW + 0.006), 0.42 + Hm / 2, (ZA + ZB) / 2); ext.add(m);
  }
  // windscreen (one huge sloped glass), destination LED, front & rear faces
  const p0 = new THREE.Vector3(0, 1.3, -NOSE + 0.04), p1 = new THREE.Vector3(0, 3.42, -NOSE + 0.42);
  const wsLen = p0.distanceTo(p1), wsAng = Math.atan2(p1.z - p0.z, p1.y - p0.y);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, wsLen), glass); ws.position.copy(p0.clone().add(p1).multiplyScalar(0.5)); ws.position.z -= 0.012;
  ws.rotation.set(0, Math.PI, 0); ws.rotateX(-wsAng); ext.add(ws);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.2), new THREE.MeshBasicMaterial({ map: ledTex('MGBS  ⇄  JBS') }));
  led.position.set(0, 3.3, -NOSE + 0.38); led.rotation.set(0, Math.PI, 0); led.rotateX(-wsAng); led.position.z -= 0.02; ext.add(led); root.userData.led = led;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.05, 0.86), new THREE.MeshStandardMaterial({ map: frontTex(), roughness: 0.4 }));
  front.position.set(0, 0.42 + 0.43, -NOSE - 0.115); front.rotation.y = Math.PI; ext.add(front);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.05, 2.75), new THREE.MeshStandardMaterial({ map: rearTex(), roughness: 0.4 }));
  rear.position.set(0, 0.48 + 1.375, TAIL + 0.1); ext.add(rear);
  // bumper & skirt
  const bump = new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, 0.2), black); bump.position.set(0, 0.5, -NOSE - 0.04); ext.add(bump);
  const rb = bump.clone(); rb.position.z = TAIL + 0.04; ext.add(rb);
  // lights
  const L = root.userData.lights = {};
  const em = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.3 });
  L.head = em(0xfff6e0); L.high = em(0xdfe9ff); L.brake = em(0xff1010); L.tail = em(0x990000); L.rev = em(0xffffff); L.indL = em(0xff9a00); L.indR = em(0xff9a00); L.marker = em(0xffa040);
  const lamp = (mat, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat); m.position.set(x, y, z); m.rotation.y = ry; ext.add(m); return m; };
  for (const sx of [-1, 1]) {
    lamp(L.head, 0.42, 0.08, sx * 0.88, 1.03, -NOSE - 0.13); lamp(L.high, 0.42, 0.06, sx * 0.88, 0.95, -NOSE - 0.13);
    lamp(sx < 0 ? L.indL : L.indR, 0.12, 0.08, sx * 1.15, 1.03, -NOSE - 0.12);
    lamp(L.brake, 0.12, 0.6, sx * 1.14, 1.15, TAIL + 0.13); lamp(L.tail, 0.12, 0.35, sx * 1.14, 1.65, TAIL + 0.13); lamp(L.rev, 0.12, 0.12, sx * 1.14, 0.75, TAIL + 0.13);
    lamp(sx < 0 ? L.indL : L.indR, 0.12, 0.18, sx * 1.14, 2.0, TAIL + 0.13);
    const si = lamp(sx < 0 ? L.indL : L.indR, 0.02, 0.06, sx * (HW + 0.03), 0.75, FA - 1.2); si.scale.z = 3;
    for (let k = 0; k < 3; k++) lamp(L.marker, 0.1, 0.05, (k - 1) * 0.35, 3.72, -NOSE + 0.75);
  }
  // wheels
  const tyreG = new THREE.CylinderGeometry(SPEC.wheelR, SPEC.wheelR, 0.3, 18); tyreG.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(0.3, 0.3, 0.31, 12); rimG.rotateZ(Math.PI / 2);
  const wheels = root.userData.wheels = [];
  for (const [z, steer, dual] of [[FA, true, false], [RA1, false, true], [RA2, false, false]]) for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * (HW - 0.22 - (dual ? 0.1 : 0)), SPEC.wheelR, z); root.add(piv);
    const spin = new THREE.Group(); piv.add(spin);
    const t = new THREE.Mesh(tyreG, black); t.castShadow = true; spin.add(t); const r = new THREE.Mesh(rimG, chrome); r.position.x = sx * 0.01; spin.add(r);
    if (dual) { const t2 = t.clone(); t2.position.x = -sx * 0.31; spin.add(t2); }
    const nut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.5), black); spin.add(nut); nut.visible = false;
    wheels.push({ piv, spin, steer });
  }
  // underbody shadow block
  const under = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, 0.3, SPEC.length - 0.6), black); under.position.set(0, 0.45, (TAIL - NOSE) / 2); ext.add(under);
  // passenger door (left, front overhang): plug door that swings out and forward
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.7, 1.0), glass); door.position.set(-HW - 0.03, 1.9, ZA + 0.75); ext.add(door); root.userData.door = door;
  // wipers on the windscreen (pivot at its base)
  const wipers = root.userData.wipers = [];
  const wiperBase = new THREE.Group(); wiperBase.position.copy(p0); wiperBase.position.z -= 0.04; wiperBase.rotation.set(0, Math.PI, 0); wiperBase.rotateX(-wsAng); ext.add(wiperBase); body.userData.wiperBase = wiperBase;
  for (const x of [-0.55, 0.7]) { const g = new THREE.Group(); g.position.set(x, 0.05, 0.02); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.15, 0.03), black); arm.position.y = 0.57; g.add(arm); g.rotation.z = -1.35; wiperBase.add(g); wipers.push(g); }
  // rabbit-ear mirrors
  const mirrors = root.userData.mirrors = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.75), black); arm.position.set(sx * (HW + 0.05), 3.35, -NOSE - 0.05); arm.rotation.x = -0.6; ext.add(arm);
    const head = new THREE.Group(); head.position.set(sx * (HW + 0.18), 2.55, -NOSE - 0.45); body.add(head);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.52, 0.09), black); head.add(box);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.48), new THREE.MeshBasicMaterial({ color: 0x777777 })); plane.position.z = 0.05; head.add(plane);
    head.rotation.y = -sx * 0.22; mirrors.push({ head, plane, side: sx });
  }
  // headlight beams (created later depending on quality)
  root.userData.ext = ext; root.userData.body = body;
  root.userData.cab = buildCab(body);
  return root;
}

function buildCab(body) {
  const cab = new THREE.Group(); cab.visible = false; body.add(cab);
  const dash = new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x4b4f56, roughness: 0.7 });
  const pillarM = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 });
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); cab.add(o); return o; };
  // dashboard: wraparound top + driver binnacle
  add(new THREE.BoxGeometry(W - 0.2, 0.32, 0.75), dash, 0, 1.85, -NOSE + 0.75);
  add(new THREE.BoxGeometry(0.95, 0.28, 0.5), dash, 0.7, 2.02, -NOSE + 1.0, -0.35);
  // A-pillars following the windscreen slope, plus roof header and side posts
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 2.25, 0.1), pillarM, sx * (HW - 0.02), 2.4, -NOSE + 0.22, 0.19);
    add(new THREE.BoxGeometry(0.1, 1.5, 0.1), pillarM, sx * (HW - 0.06), 2.6, -NOSE + 1.55);
    add(new THREE.BoxGeometry(0.06, 1.45, 3.2), trim, sx * (HW - 0.04), 1.12, -NOSE + 2.2);   // lower side panel
  }
  add(new THREE.BoxGeometry(W, 0.32, 0.9), trim, 0, 3.62, -NOSE + 0.95); // header with sun visor / route board housing
  add(new THREE.BoxGeometry(W, 0.06, 4), trim, 0, 3.75, -NOSE + 2.6);
  // steering wheel (almost horizontal, as in coaches)
  const sw = new THREE.Group(); sw.position.set(0.7, 2.18, -NOSE + 1.38); sw.rotation.x = -1.05; cab.add(sw);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.024, 8, 32), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 })); sw.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 12), dash); hub.rotation.x = Math.PI / 2; sw.add(hub);
  for (const a of [0, 2.1, 4.2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.02), dash); sp.position.set(Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0); sp.rotation.z = -a; sw.add(sp); }
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0xd8b24a })); mark.position.y = 0.25; sw.add(mark);
  const col = add(new THREE.CylinderGeometry(0.045, 0.06, 0.6, 8), dash, 0.7, 1.95, -NOSE + 1.2, -1.05 + Math.PI / 2);
  void col;
  // instrument cluster screen (texture provided by HUD)
  const cl = add(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.7, 2.13, -NOSE + 1.16, -0.55);
  cab.userData = { sw, cluster: cl };
  return cab;
}
export const COACH_DIMS = { NOSE, TAIL, FA, RA1, RA2 };
