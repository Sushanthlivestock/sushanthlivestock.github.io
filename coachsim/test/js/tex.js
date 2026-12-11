// Procedural canvas textures for the SP Road realism test scene.
import * as THREE from 'three';

export let ANISO = 4;
export function setAniso(a) { ANISO = a; }
let seed = 1234567;
export function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
export function rr(a, b) { return a + (b - a) * rnd(); }
export function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTex(c, { repeat = true, srgb = true, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}
function noise(g, w, h, n, amp, size = 2) {
  for (let i = 0; i < n; i++) {
    const v = (rnd() - 0.5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    const s = size * (0.5 + rnd()); g.fillRect(rnd() * w, rnd() * h, s, s);
  }
}
function blotches(g, w, h, n, col, rmin, rmax, amax) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rr(rmin, rmax);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', (rnd() * amax).toFixed(3))); gr.addColorStop(1, col.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
function crack(g, x, y, len, wdt) {
  g.strokeStyle = 'rgba(15,15,15,0.55)'; g.lineWidth = wdt; g.beginPath(); g.moveTo(x, y);
  let a = rnd() * 6.28; for (let i = 0; i < len; i++) { a += rr(-0.6, 0.6); x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); }
  g.stroke();
}

// ---------- asphalt across a 3-lane carriageway: u = lateral (0 = divider edge .. 1 = kerb edge), v repeats every 12 m ----------
// width 10.5 m -> 512 px, 12 m -> 1024 px
export function carriagewayTextures(markings = true) {
  const W = 512, H = 1024, c = canvas(W, H), g = c.getContext('2d');
  const base = canvas(W, H), bg = base.getContext('2d');
  bg.fillStyle = '#56575a'; bg.fillRect(0, 0, W, H);
  blotches(bg, W, H, 60, 'rgba(30,30,32,A)', 20, 90, 0.25);
  blotches(bg, W, H, 40, 'rgba(140,135,125,A)', 20, 80, 0.12);
  noise(bg, W, H, 26000, 0.35, 1.6); noise(bg, W, H, 5000, 0.25, 3);
  // tyre tracks: two per lane, darker and smoother
  const lanePx = W / 3;
  for (let l = 0; l < 3; l++) for (const f of [0.28, 0.72]) {
    const x = l * lanePx + f * lanePx; const gr = bg.createLinearGradient(x - 18, 0, x + 18, 0);
    gr.addColorStop(0, 'rgba(20,20,22,0)'); gr.addColorStop(0.5, 'rgba(20,20,22,0.28)'); gr.addColorStop(1, 'rgba(20,20,22,0)');
    bg.fillStyle = gr; bg.fillRect(x - 18, 0, 36, H);
  }
  // oil drip lines in lane centres
  for (let l = 0; l < 3; l++) { const x = (l + 0.5) * lanePx; const gr = bg.createLinearGradient(x - 10, 0, x + 10, 0); gr.addColorStop(0, 'rgba(10,10,10,0)'); gr.addColorStop(0.5, 'rgba(10,10,10,0.22)'); gr.addColorStop(1, 'rgba(10,10,10,0)'); bg.fillStyle = gr; bg.fillRect(x - 10, 0, 20, H); }
  for (let i = 0; i < 7; i++) crack(bg, rnd() * W, rnd() * H, 6 + rnd() * 18, 1 + rnd());
  // gutter dust near kerb
  const gd = bg.createLinearGradient(W - 40, 0, W, 0); gd.addColorStop(0, 'rgba(150,135,110,0)'); gd.addColorStop(1, 'rgba(150,135,110,0.55)'); bg.fillStyle = gd; bg.fillRect(W - 40, 0, 40, H);
  g.drawImage(base, 0, 0);
  if (markings) {
    const paint = (x, y, w, h) => {
      g.fillStyle = 'rgba(236,233,222,0.92)'; g.fillRect(x, y, w, h);
      // wear: punch holes
      g.save(); g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < w * h / 7; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.9})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
      g.restore();
    };
    // need to draw paint over a copy so destination-out only affects paint: use layer
    const L = canvas(W, H), lg = L.getContext('2d'); const save = g; // draw markings into layer
    const P = (x, y, w, h) => { lg.fillStyle = 'rgba(238,235,224,0.95)'; lg.fillRect(x, y, w, h); };
    P(6, 0, 7, H); // divider-side edge line (0.15 m)
    P(W - 14, 0, 7, H); // kerb-side edge line
    for (const k of [1, 2]) { const x = Math.round(k * lanePx) - 3; P(x, 40, 6, 256); P(x, 552, 6, 256); }
    lg.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9000; i++) { lg.fillStyle = `rgba(0,0,0,${rnd() * 0.85})`; lg.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.5, 1 + rnd() * 2.5); }
    blotches(lg, W, H, 25, 'rgba(0,0,0,A)', 10, 40, 0.7);
    g.drawImage(L, 0, 0);
  }
  // roughness map: tracks smoother, paint smoother
  const r = canvas(W / 2, H / 2), rg = r.getContext('2d'); rg.drawImage(c, 0, 0, W / 2, H / 2);
  const id = rg.getImageData(0, 0, W / 2, H / 2), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 765; const v = 255 * (0.95 - l * 0.35 + (Math.random() - 0.5) * 0.08); d[i] = d[i + 1] = d[i + 2] = v; }
  rg.putImageData(id, 0, 0);
  const map = toTex(c), rough = toTex(r, { srgb: false }), bump = toTex(base, { srgb: false });
  return { map, rough, bump };
}

// ---------- kerb: black/yellow 1 m blocks; u along kerb (1 tile = 2 m), v across profile ----------
export function kerbTex() {
  const c = canvas(256, 64), g = c.getContext('2d');
  for (let i = 0; i < 2; i++) { g.fillStyle = i ? '#e2b21c' : '#1d1d1d'; g.fillRect(i * 128, 0, 128, 64); }
  // dirty, chipped paint
  noise(g, 256, 64, 2500, 0.35, 2);
  blotches(g, 256, 64, 14, 'rgba(120,105,80,A)', 6, 22, 0.5);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(126, 0, 4, 64); g.fillRect(0, 0, 3, 64);
  g.fillStyle = 'rgba(90,80,65,0.6)'; g.fillRect(0, 56, 256, 8);
  return toTex(c);
}
// ---------- footpath pavers ----------
export function paverTex() {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#8f8a82'; g.fillRect(0, 0, 512, 512);
  const cols = ['#a39b90', '#9c9085', '#b0a59a', '#8e877e', '#a8786a', '#9a6d60'];
  const s = 32; // 0.25 m in a 4 m tile -> 512px/4m = 128 px/m ; pavers 0.25x0.12 approx
  for (let y = 0; y < 512; y += 16) for (let x = -(y / 16 % 2) * 16; x < 512; x += 32) {
    g.fillStyle = (Math.floor(y / 128) % 2 === 0 && rnd() < 0.85) ? cols[Math.floor(rnd() * 4)] : cols[4 + Math.floor(rnd() * 2)];
    g.fillRect(x + 1, y + 1, 30, 14);
  }
  noise(g, 512, 512, 14000, 0.3, 1.5);
  blotches(g, 512, 512, 30, 'rgba(70,60,45,A)', 10, 50, 0.35);
  blotches(g, 512, 512, 12, 'rgba(25,25,25,A)', 6, 20, 0.35);
  return toTex(c);
}
export function soilTex() {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#6b5a43'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 9000, 0.4, 2);
  blotches(g, 256, 256, 30, 'rgba(70,95,40,A)', 8, 30, 0.6);
  return toTex(c);
}
export function groundTex() {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#9d8b6e'; g.fillRect(0, 0, 512, 512);
  blotches(g, 512, 512, 80, 'rgba(95,105,60,A)', 15, 70, 0.45);
  blotches(g, 512, 512, 50, 'rgba(70,62,50,A)', 10, 50, 0.35);
  noise(g, 512, 512, 30000, 0.32, 1.5);
  return toTex(c);
}
// ---------- zebra & stop line (alpha) ----------
export function zebraTex() {
  const c = canvas(512, 128), g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(240,238,228,0.95)'; g.fillRect(i * 64 + 8, 0, 40, 128); }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.8})`; g.fillRect(rnd() * 512, rnd() * 128, 1 + rnd() * 2.5, 1 + rnd() * 2.5); }
  blotches(g, 512, 128, 25, 'rgba(0,0,0,A)', 6, 28, 0.8);
  // tyre grime band across
  return toTex(c);
}
export function stopTex() {
  const c = canvas(256, 32), g = c.getContext('2d'); g.fillStyle = 'rgba(240,238,228,0.95)'; g.fillRect(0, 0, 256, 32);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.8})`; g.fillRect(rnd() * 256, rnd() * 32, 2, 2); }
  return toTex(c);
}
// ---------- asphalt patch decals atlas (4 variants in 2x2) ----------
export function patchTex() {
  const c = canvas(512, 512), g = c.getContext('2d');
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * 256, oy = Math.floor(k / 2) * 256;
    g.save(); g.beginPath();
    const n = 9, cx = ox + 128, cy = oy + 128; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = rr(70, 118); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.closePath(); g.clip();
    g.fillStyle = k === 3 ? 'rgba(30,30,32,0.3)' : (k % 2 ? 'rgba(45,45,47,0.42)' : 'rgba(100,98,94,0.38)'); g.fillRect(ox, oy, 256, 256);
    noise(g, 512, 512, 3000, 0.4, 2);
    g.restore();
  }
  return toTex(c, { repeat: false });
}

// ---------- building facades: 1 tile = 3 bays x 1 floor (9 m x 3.3 m), 512 x 192 ----------
const WALLS = ['#e9dfc9', '#f2ead9', '#dcc9a3', '#efd2b8', '#cfdcdf', '#f0e4b0', '#d8cfc0', '#e8c9c4', '#cfe0c8', '#f6f1e6', '#e2d6c6', '#bfc7c9'];
export function facadeTex(variant) {
  const W = 512, H = 192, c = canvas(W, H), g = c.getContext('2d');
  const wall = WALLS[variant % WALLS.length];
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  noise(g, W, H, 5000, 0.12, 2);
  // rain streaks / grime
  for (let i = 0; i < 40; i++) { const x = rnd() * W; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(60,55,45,0.0)'); gr.addColorStop(rr(0.4, 1), `rgba(60,55,45,${rr(0.05, 0.2)})`); gr.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = gr; g.fillRect(x, 0, rr(3, 14), H); }
  // floor slab band
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, H - 14, W, 14); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, H - 16, W, 2);
  const bay = W / 3;
  for (let b = 0; b < 3; b++) {
    const x0 = b * bay; const type = (variant + b * 7) % 5;
    const ww = type === 2 ? 88 : 62, wh = 78, wx = x0 + (bay - ww) / 2, wy = 46;
    // window recess + shade
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(wx - 6, wy - 8, ww + 12, wh + 16);
    g.fillStyle = '#2c333a'; g.fillRect(wx, wy, ww, wh);
    const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, 'rgba(160,185,200,0.55)'); gr.addColorStop(0.5, 'rgba(60,75,90,0.2)'); gr.addColorStop(1, 'rgba(170,190,205,0.4)'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
    if (rnd() < 0.45) { g.fillStyle = pick(['#c84d3a', '#2f6db0', '#e0c050', '#7a4a8c', '#f2f2f2', '#3b8a5a']); g.globalAlpha = 0.75; g.fillRect(wx + 2, wy + 2, ww * rr(0.3, 0.6), wh - 4); g.globalAlpha = 1; } // curtain
    // grille
    g.strokeStyle = 'rgba(30,30,30,0.85)'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(wx + k * ww / 5, wy); g.lineTo(wx + k * ww / 5, wy + wh); g.stroke(); }
    g.beginPath(); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    // chajja (sunshade) above window
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(wx - 12, wy - 14, ww + 24, 10); g.fillStyle = shade(wall, -18); g.fillRect(wx - 12, wy - 18, ww + 24, 6);
    if (type === 3) { // balcony railing painted
      g.fillStyle = shade(wall, -10); g.fillRect(x0 + 6, wy + wh - 18, bay - 12, 44);
      g.strokeStyle = '#3a3a3a'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(x0 + 8 + k * (bay - 16) / 13, wy + wh - 18); g.lineTo(x0 + 8 + k * (bay - 16) / 13, wy + wh + 26); g.stroke(); }
      g.fillStyle = '#3a3a3a'; g.fillRect(x0 + 6, wy + wh - 20, bay - 12, 4);
    }
    if (type === 1 && rnd() < 0.8) { // AC outdoor unit
      g.fillStyle = '#d9d9d4'; g.fillRect(wx + ww + 6, wy + 40, 34, 28); g.fillStyle = '#666'; g.beginPath(); g.arc(wx + ww + 23, wy + 54, 10, 0, 7); g.fill();
    }
    if (type === 4 && rnd() < 0.6) { // clothes line
      g.strokeStyle = '#444'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 6, wy + wh + 4); g.lineTo(x0 + bay - 6, wy + wh + 4); g.stroke();
      for (let k = 0; k < 4; k++) { g.fillStyle = pick(['#d33', '#36c', '#eee', '#3a3', '#c9c', '#fa0']); g.fillRect(x0 + 14 + k * 36, wy + wh + 4, 16, 22); }
    }
  }
  // pipes
  g.fillStyle = 'rgba(70,70,70,0.6)'; g.fillRect(W - 6, 0, 4, H);
  return toTex(c);
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

// ground-floor shopfronts: 1 tile = one 4.5 m shop x 3.6 m, 256x204
export function shopTex() {
  const W = 1024, H = 204, c = canvas(W, H), g = c.getContext('2d'); // 4 shops in a row
  for (let k = 0; k < 4; k++) {
    const x0 = k * 256; g.fillStyle = shade(pick(WALLS), -15); g.fillRect(x0, 0, 256, H);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0, 0, 8, H);
    const open = rnd(); const sx = x0 + 16, sw = 224, sy = 30, sh = H - 34;
    // interior
    g.fillStyle = '#1c1a17'; g.fillRect(sx, sy, sw, sh);
    // goods shelves
    for (let r = 0; r < 4; r++) for (let i = 0; i < 18; i++) { g.fillStyle = `hsl(${rnd() * 360},${rr(15, 45)}%,${rr(22, 48)}%)`; g.fillRect(sx + 6 + i * 12, sy + 20 + r * 34, 10, rr(10, 26)); }
    g.fillStyle = 'rgba(255,230,170,0.25)'; g.fillRect(sx, sy, sw, 10); // tube light glow
    // counter
    g.fillStyle = '#6d5a45'; g.fillRect(sx + 10, sy + sh - 50, sw * 0.5, 50);
    // rolling shutter partly up / closed
    const sh2 = open < 0.25 ? sh : rr(8, 24);
    for (let y = sy; y < sy + sh2; y += 4) { g.fillStyle = y % 8 ? '#8d9196' : '#73777c'; g.fillRect(sx, y, sw, 4); }
    if (open < 0.25) { g.fillStyle = 'rgba(160,60,40,0.5)'; g.font = 'bold 18px sans-serif'; g.fillText('NO PARKING', sx + 50, sy + 90); }
    noise(g, W, H, 900, 0.2, 2);
  }
  return toTex(c);
}

// ---------- signboards atlas: 2 cols x 8 rows, each 512 x 128 (4.8 m x 1.2 m) ----------
export const SIGNS = [
  ['SRI SAI KIRANA & GENERAL STORES', 'శ్రీ సాయి కిరాణా జనరల్ స్టోర్స్', '#c81f25', '#fff'],
  ['SRI VENKATESWARA MEDICAL HALL', 'శ్రీ వెంకటేశ్వర మెడికల్ హాల్', '#0f7a3a', '#fff'],
  ['NEW DECCAN TIFFIN CENTRE', 'న్యూ దక్కన్ టిఫిన్ సెంటర్', '#f4c20d', '#7a1010'],
  ['LAKSHMI TEXTILES', 'లక్ష్మి వస్త్రాలయం', '#7a1f6e', '#ffe9a8'],
  ['GANESH MOBILE WORLD', 'గణేష్ మొబైల్ వరల్డ్', '#1d4fa8', '#fff'],
  ['HYDERABAD BAKERY & SWEETS', 'హైదరాబాద్ బేకరీ & స్వీట్స్', '#ffffff', '#b3121b'],
  ['ANJANEYA HARDWARE & PAINTS', 'ఆంజనేయ హార్డ్‌వేర్ & పెయింట్స్', '#ff7a00', '#1a1a1a'],
  ['VIJAYA OPTICALS', 'విజయ ఆప్టికల్స్', '#0b3d5c', '#ffd34d'],
  ['SRI RAMA ELECTRICALS', 'శ్రీ రామ ఎలక్ట్రికల్స్', '#fbe14b', '#0b3d8c'],
  ['BALAJI JEWELLERS', 'బాలాజీ జ్యువెలర్స్', '#5a0d12', '#f2c94c'],
  ['MODERN TAILORS', 'మోడర్న్ టైలర్స్', '#e8eef2', '#163a6b'],
  ['KRISHNA FAMILY RESTAURANT', 'కృష్ణ ఫ్యామిలీ రెస్టారెంట్', '#a3171b', '#ffe08a'],
  ['SAI BALAJI XEROX & STATIONERY', 'సాయి బాలాజీ జిరాక్స్ & స్టేషనరీ', '#1b8f8f', '#fff'],
  ['RAJU AUTO SPARES', 'రాజు ఆటో స్పేర్స్', '#222', '#ffcc00'],
  ['SECUNDERABAD TRAVELS', 'సికింద్రాబాద్ ట్రావెల్స్', '#e04e1b', '#fff'],
  ['PADMA FANCY & GIFTS', 'పద్మ ఫ్యాన్సీ & గిఫ్ట్స్', '#e83e8c', '#fff'],
];
export function signAtlas() {
  const W = 1024, H = 1024, c = canvas(W, H), g = c.getContext('2d');
  SIGNS.forEach(([en, te, bg, fg], i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
    const gr = g.createLinearGradient(0, y, 0, y + 128); gr.addColorStop(0, bg); gr.addColorStop(1, shadeAny(bg, -25)); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, 512, 6); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 122, 512, 6);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, te, x + 256, y + 44, 480, 44, '"ATS Telugu", "Noto Sans Telugu", sans-serif', 'bold');
    fit(g, en, x + 256, y + 94, 480, 36, 'Arial Black, Arial, sans-serif', '900');
    // small phone number strip / logo blob
    g.fillStyle = 'rgba(0,0,0,0.07)'; for (let k = 0; k < 80; k++) g.fillRect(x + rnd() * 512, y + rnd() * 128, 3, 3);
    // sun fade
    const f = g.createLinearGradient(x, 0, x + 512, 0); f.addColorStop(0, 'rgba(255,255,255,0.0)'); f.addColorStop(1, `rgba(255,255,255,${rr(0.05, 0.15)})`); g.fillStyle = f; g.fillRect(x, y, 512, 128);
  });
  return toTex(c, { repeat: false });
}
function fit(g, txt, x, y, maxW, size, fam, wt) {
  let s = size; g.font = `${wt} ${s}px ${fam}`; while (g.measureText(txt).width > maxW && s > 10) { s -= 2; g.font = `${wt} ${s}px ${fam}`; }
  g.fillText(txt, x, y);
}
function shadeAny(c, k) { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return shade(c, k); }

export function awningTex() {
  const c = canvas(256, 64), g = c.getContext('2d');
  const cols = [['#1f5fb5', '#e8e8e8'], ['#c0392b', '#f1c40f'], ['#2e8b57', '#f5f5f5'], ['#e67e22', '#fdf2e9']];
  for (let k = 0; k < 4; k++) { const [a, b] = cols[k]; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(k * 64 + i * 8, 0, 8, 64); } }
  noise(g, 256, 64, 1500, 0.3, 2); g.fillStyle = 'rgba(80,70,50,0.25)'; g.fillRect(0, 48, 256, 16);
  return toTex(c, { repeat: false });
}
export function barkTex() {
  const c = canvas(128, 256), g = c.getContext('2d'); g.fillStyle = '#5a4a3a'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '20,15,10' : '140,125,105'},${rr(0.2, 0.6)})`; g.lineWidth = rr(1, 4); g.beginPath(); let x = rnd() * 128; g.moveTo(x, 0); for (let y = 0; y < 256; y += 16) { x += rr(-4, 4); g.lineTo(x, y); } g.stroke(); }
  // whitewash band at bottom (common on Indian roadside trees): v<0.25
  const gr = g.createLinearGradient(0, 192, 0, 256); gr.addColorStop(0, 'rgba(240,238,230,0)'); gr.addColorStop(0.15, 'rgba(240,238,230,0.9)'); gr.addColorStop(1, 'rgba(240,238,230,0.95)'); g.fillStyle = gr; g.fillRect(0, 192, 128, 64);
  g.fillStyle = 'rgba(200,40,30,0.85)'; g.fillRect(0, 196, 128, 6);
  return toTex(c);
}
export function leafTex() {
  const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#3f5e2a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const x = rnd() * 256, y = rnd() * 256; g.fillStyle = `hsl(${rr(75, 110)},${rr(30, 55)}%,${rr(14, 42)}%)`; g.beginPath(); g.ellipse(x, y, rr(2, 6), rr(1, 3), rnd() * 3, 0, 7); g.fill(); }
  return toTex(c);
}
export function concreteTex() {
  const c = canvas(128, 128), g = c.getContext('2d'); g.fillStyle = '#a7a39b'; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, 3000, 0.3, 1.5); blotches(g, 128, 128, 10, 'rgba(70,60,50,A)', 5, 25, 0.3);
  return toTex(c);
}
export function roofTex() {
  const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 8000, 0.3, 2);
  blotches(g, 256, 256, 30, 'rgba(40,40,40,A)', 8, 40, 0.35); blotches(g, 256, 256, 20, 'rgba(160,140,110,A)', 10, 40, 0.3);
  return toTex(c);
}
// posters glued on walls / poles
export function posterTex() {
  const c = canvas(256, 256), g = c.getContext('2d');
  for (let k = 0; k < 4; k++) { const x = (k % 2) * 128, y = Math.floor(k / 2) * 128; g.fillStyle = pick(['#f4d03f', '#e74c3c', '#ecf0f1', '#5dade2', '#58d68d']); g.fillRect(x + 4, y + 4, 120, 120); g.fillStyle = '#222'; g.font = 'bold 20px "ATS Telugu", sans-serif'; g.textAlign = 'center'; g.fillText(pick(['సేల్', 'ఆఫర్', 'ట్యూషన్', 'అద్దెకు']), x + 64, y + 50); g.font = 'bold 16px Arial'; g.fillText(pick(['SALE', 'TUITION', 'TO-LET', 'OFFER']), x + 64, y + 90); noise(g, 256, 256, 400, 0.3, 2); }
  return toTex(c, { repeat: false });
}
