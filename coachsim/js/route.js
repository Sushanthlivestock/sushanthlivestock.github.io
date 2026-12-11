// Route polyline helpers: distance along route, projection, lane offsets, turn list.
export class Route {
  constructor(pts, rinfo) {
    this.p = pts; this.info = rinfo; this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1]; this.hint = 0;
    this.turns = this.findTurns();
  }
  seg(s) { // binary search segment index for distance s
    let lo = 0, hi = this.cum.length - 2; s = Math.max(0, Math.min(this.len, s));
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.cum[m] <= s) lo = m; else hi = m - 1; }
    return lo;
  }
  at(s) { // {x,z, dx,dz (unit dir), i}
    const i = this.seg(s), a = this.p[i], b = this.p[i + 1] || a, L = (this.cum[i + 1] - this.cum[i]) || 1, t = Math.max(0, Math.min(1, (s - this.cum[i]) / L));
    let dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    // smooth direction near vertices so vehicles turn gradually
    const rem = this.cum[i + 1] - s, into = s - this.cum[i], R = 6;
    if (rem < R && this.p[i + 2]) { const c = this.p[i + 2], L2 = (this.cum[i + 2] - this.cum[i + 1]) || 1, w = 0.5 * (1 - rem / R); dx = dx * (1 - w) + (c[0] - b[0]) / L2 * w; dz = dz * (1 - w) + (c[1] - b[1]) / L2 * w; }
    else if (into < R && i > 0) { const z = this.p[i - 1], L0 = (this.cum[i] - this.cum[i - 1]) || 1, w = 0.5 * (1 - into / R); dx = dx * (1 - w) + (a[0] - z[0]) / L0 * w; dz = dz * (1 - w) + (a[1] - z[1]) / L0 * w; }
    const n = Math.hypot(dx, dz) || 1;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: dx / n, dz: dz / n, i };
  }
  heading(s) { const a = this.at(s); return Math.atan2(a.dx, -a.dz); }
  // info for a segment: [lanes, oneway, width]
  road(s) { const r = this.info[this.seg(s)] || [2, 0, 7]; return { lanes: r[0], ow: !!r[1], w: r[2] }; }
  // lateral offset (left = negative x-right) of lane k for our direction (left-hand traffic)
  laneOffset(s, k, dir = 1) {
    const r = this.road(s);
    if (r.ow) { const n = r.lanes, lw = r.w / n; return -(r.w / 2) + (Math.min(k, n - 1) + 0.5) * lw; }
    const per = Math.max(1, Math.floor(r.lanes / 2)), lw = r.w / 2 / per;
    return -(Math.min(k, per - 1) + 0.5) * lw * (dir > 0 ? 1 : 1);
  }
  // world point at distance s with lateral offset (positive = right of travel direction)
  point(s, off) { const a = this.at(s); return [a.x - a.dz * off, a.z + a.dx * off, a]; }
  project(x, z, near) { // returns {s, d (signed lateral, + right), dist}
    let i0 = 0, i1 = this.p.length - 1;
    if (near !== undefined) { const c = this.seg(near); i0 = Math.max(0, c - 25); i1 = Math.min(this.p.length - 1, c + 25); }
    let best = null;
    for (let i = i0; i < i1; i++) {
      const a = this.p[i], b = this.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const px = a[0] + dx * t, pz = a[1] + dz * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (!best || d2 < best.d2) { const L = Math.sqrt(L2); best = { d2, s: this.cum[i] + t * L, d: ((x - px) * (-dz) + (z - pz) * dx) / L }; }
    }
    best.dist = Math.sqrt(best.d2); return best;
  }
  findTurns() {
    const out = []; let last = -1e9;
    for (let s = 20; s < this.len - 20; s += 5) {
      const h1 = this.heading(s - 15), h2 = this.heading(s + 15); let d = h2 - h1;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) > 0.6 && s - last > 60) { out.push({ s, dir: d > 0 ? 'right' : 'left', ang: d }); last = s; }
    }
    return out;
  }
}
// right-of-travel unit vector for direction (dx,dz) in x-east / z-south space: (−dz, dx)
export const rightX = a => -a.dz, rightZ = a => a.dx;
