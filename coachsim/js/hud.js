// Dashboard cluster (2D canvas, also used as the 3D cluster texture), minimap, messages.
export class Hud {
  constructor(el) {
    this.el = el; this.cv = el.querySelector('#cluster'); this.g = this.cv.getContext('2d');
    this.map = el.querySelector('#minimap'); this.mg = this.map.getContext('2d');
    this.msgEl = el.querySelector('#msg'); this.navEl = el.querySelector('#nav'); this.topEl = el.querySelector('#top');
    this.msgs = []; this.blink = 0;
  }
  toast(en, te, kind = 'info', dur = 3.5) {
    this.msgs.push({ en, te, kind, t: dur });
    if (this.msgs.length > 3) this.msgs.shift();
    this.renderMsgs();
  }
  renderMsgs() { this.msgEl.innerHTML = this.msgs.map(m => `<div class="toast ${m.kind}"><b>${m.en}</b>${m.te ? `<span>${m.te}</span>` : ''}</div>`).join(''); }
  tick(dt) { let ch = false; this.msgs = this.msgs.filter(m => { m.t -= dt; if (m.t <= 0) ch = true; return m.t > 0; }); if (ch) this.renderMsgs(); }
  drawCluster(s) {
    const c = this.cv, g = this.g, W = c.width, H = c.height; this.blink = s.blink;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(8,10,14,0.92)'; rr(g, 2, 2, W - 4, H - 4, H * 0.18); g.fill();
    g.strokeStyle = '#3a3f47'; g.lineWidth = 2; g.stroke();
    const R = H * 0.4, cy = H * 0.52;
    dial(g, W * 0.2, cy, R, s.kmh, 0, 125, [0, 20, 40, 60, 80, 100, 120], 'km/h', s.kmh > 80 ? '#ff5050' : '#fff', 80);
    dial(g, W * 0.8, cy, R, s.rpm / 100, 0, 25, [0, 5, 10, 15, 20, 25], 'x100 rpm', '#fff', 21, [10, 15]);
    // centre: gear, air, fuel, warnings
    const cx = W / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#9fd4ff'; g.font = `bold ${H * 0.2}px sans-serif`;
    g.fillText(s.gearTxt, cx, H * 0.3);
    g.font = `${H * 0.075}px sans-serif`; g.fillStyle = '#aab';
    g.fillText(s.shifting ? 'SHIFT' : s.sel === 'D' ? 'AUTO' : s.sel === 'R' ? 'REVERSE' : 'NEUTRAL', cx, H * 0.45);
    // bar gauges: air pressure & fuel
    bar(g, cx - W * 0.13, H * 0.52, W * 0.26, H * 0.06, (s.air - 4) / 6, s.air < 6.5 ? '#ff5050' : '#4fc3f7', 'AIR ' + s.air.toFixed(1) + ' bar', H);
    bar(g, cx - W * 0.13, H * 0.66, W * 0.26, H * 0.06, s.fuel, s.fuel < 0.15 ? '#ffb000' : '#7bd88f', 'FUEL', H);
    // tell-tales
    const icons = [];
    if (s.indL && s.blink) icons.push(['◀', '#2ecc71']); if (s.park) icons.push(['(P)', '#ff4040']); if (s.retarder) icons.push(['R' + s.retarder, '#4fc3f7']);
    if (s.high) icons.push(['≡D', '#3d7bff']); else if (s.lights) icons.push(['≡D', '#2ecc71']); if (s.limiter) icons.push(['80', '#ffb000']);
    if (s.doors) icons.push(['DOOR', '#ff4040']); if (s.indR && s.blink) icons.push(['▶', '#2ecc71']);
    g.font = `bold ${H * 0.075}px sans-serif`; const step = W * 0.1; let x0 = cx - (icons.length - 1) * step / 2;
    icons.forEach(([t, col], i) => { g.fillStyle = col; g.fillText(t, x0 + i * step, H * 0.9); });
  }
  drawMap(route, bus, heading, tiles) {
    const c = this.map, g = this.mg, W = c.width, H = c.height, sc = W / 420; // 420 m across
    g.save(); g.clearRect(0, 0, W, H); g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 2, 0, 7); g.clip();
    g.fillStyle = 'rgba(25,30,36,0.85)'; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.rotate(-heading); g.translate(-bus.x * sc, -bus.z * sc);
    if (tiles) { g.strokeStyle = 'rgba(200,200,210,0.35)'; for (const seg of tiles) { g.lineWidth = Math.max(1, seg.w * sc); g.beginPath(); seg.p.forEach((p, i) => i ? g.lineTo(p[0] * sc, p[1] * sc) : g.moveTo(p[0] * sc, p[1] * sc)); g.stroke(); } }
    g.strokeStyle = '#2ee66f'; g.lineWidth = 4; g.beginPath(); route.p.forEach((p, i) => i ? g.lineTo(p[0] * sc, p[1] * sc) : g.moveTo(p[0] * sc, p[1] * sc)); g.stroke();
    g.restore();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(W / 2, H / 2 - 9); g.lineTo(W / 2 + 6, H / 2 + 7); g.lineTo(W / 2 - 6, H / 2 + 7); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('N', W / 2 + Math.sin(-heading) * (W / 2 - 10), H / 2 - Math.cos(-heading) * (H / 2 - 10) + 4);
  }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function dial(g, cx, cy, R, val, mn, mx, ticks, unit, col, red, green) {
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, A = v => a0 + (Math.max(mn, Math.min(mx, v)) - mn) / (mx - mn) * (a1 - a0);
  g.lineWidth = R * 0.07; g.strokeStyle = '#2a2f37'; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
  if (green) { g.strokeStyle = '#2e8b57'; g.beginPath(); g.arc(cx, cy, R, A(green[0]), A(green[1])); g.stroke(); }
  if (red != null) { g.strokeStyle = '#b03030'; g.beginPath(); g.arc(cx, cy, R, A(red), a1); g.stroke(); }
  g.fillStyle = '#cfd6df'; g.font = `${R * 0.2}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const t of ticks) { const a = A(t); g.fillText(t, cx + Math.cos(a) * R * 0.74, cy + Math.sin(a) * R * 0.74); }
  const a = A(val); g.strokeStyle = '#ff6a2a'; g.lineWidth = R * 0.06; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92); g.stroke();
  g.fillStyle = '#444'; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, 7); g.fill();
  g.fillStyle = col; g.font = `bold ${R * (unit === 'km/h' ? 0.34 : 0.26)}px sans-serif`; g.fillText(Math.round(val * (unit === 'km/h' ? 1 : 100)) + '', cx, cy + R * 0.5);
  g.fillStyle = '#8a93a0'; g.font = `${R * 0.15}px sans-serif`; g.fillText(unit, cx, cy + R * 0.75);
}
function bar(g, x, y, w, h, f, col, label, H) {
  g.fillStyle = '#222831'; rr(g, x, y, w, h, h / 2); g.fill(); g.fillStyle = col; rr(g, x, y, Math.max(h, w * Math.max(0, Math.min(1, f))), h, h / 2); g.fill();
  g.fillStyle = '#dfe6ee'; g.font = `${H * 0.06}px sans-serif`; g.textAlign = 'center'; g.fillText(label, x + w / 2, y + h * 1.9);
}
