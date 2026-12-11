// Coach dynamics: single-track model with tyre saturation, rear-engine weight split,
// automated 12-speed gearbox, turbo lag, air brakes, 3-stage retarder, air suspension.
export const SPEC = {
  length: 14.0, width: 2.55, height: 3.75,
  frontOverhang: 2.75, wheelbase: 7.0,          // front axle -> effective rear axle (drive + tag)
  mass: 16800, cgFromFront: 4.45, cgHeight: 1.35, // rear engine: CG nearer the rear axle
  wheelR: 0.52, maxSteer: 40 * Math.PI / 180, wheelLock: 810, // steering wheel degrees each side (4.5 turns lock-to-lock)
  gears: [14.94, 11.73, 9.04, 7.09, 5.54, 4.35, 3.44, 2.70, 2.08, 1.63, 1.27, 1.00], reverse: 13.0, finalDrive: 2.64,
  idle: 600, maxRpm: 2100, eff: 0.9,
};
const G = 9.81;
function torqueAt(rpm) { // Nm, D13-class diesel shape, de-rated for a laden coach feel
  const pts = [[500, 900], [800, 1450], [1000, 1900], [1400, 1900], [1700, 1700], [2000, 1350], [2200, 900]];
  if (rpm <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (rpm <= pts[i][0]) { const [a, ta] = pts[i - 1], [b, tb] = pts[i]; return ta + (tb - ta) * (rpm - a) / (b - a); }
  return 700;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Coach {
  constructor() { this.reset(0, 0, 0); }
  reset(x, z, h) {
    Object.assign(this, {
      x, z, h, v: 0, vy: 0, r: 0, sw: 0, delta: 0,
      rpm: SPEC.idle, gear: 3, sel: 'D', shiftT: 0, shiftTo: 0, clutch: 0, boost: 0,
      throttle: 0, brake: 0, brakeForce: 0, brakeHeldT: 0, retarder: 0, park: true, doorsOpen: false,
      air: 8.6, fuel: 0.82, odo: 0, ax: 0, ay: 0, limiter: true, mu: 0.85,
      pitch: 0, pitchV: 0, roll: 0, rollV: 0, zf: 0, zfV: 0, zr: 0, zrV: 0,
      wheelSpin: 0, events: [], driveF: 0, retF: 0, slip: 0,
    });
  }
  get speedKmh() { return Math.abs(this.v) * 3.6; }
  get a() { return SPEC.cgFromFront; }
  get b() { return SPEC.wheelbase - SPEC.cgFromFront; }
  emit(e) { this.events.push(e); }

  // inputs: throttle 0..1, brake 0..1, steerWheel deg (target, already rate-limited by controls)
  step(dt, inp) {
    const S = SPEC, m = S.mass, L = S.wheelbase, a = this.a, b = this.b;
    this.sw = clamp(inp.sw, -S.wheelLock, S.wheelLock);
    this.delta = this.sw / S.wheelLock * S.maxSteer;
    let thr = clamp(inp.throttle, 0, 1), brk = clamp(inp.brake, 0, 1);
    if (this.doorsOpen) thr = 0;                         // door interlock, like a real coach
    // --- air brakes: pneumatic delay, pressure use, release hiss
    const brakeTarget = brk * m * 5.0;
    const tau = brakeTarget > this.brakeForce ? 0.28 : 0.18;
    this.brakeForce += (brakeTarget - this.brakeForce) * Math.min(1, dt / tau);
    if (brk > 0.05) this.brakeHeldT += dt; else { if (this.brakeHeldT > 0.35) { this.emit('brakeRelease'); this.air -= 0.18 * Math.min(1, this.brakeHeldT); } this.brakeHeldT = 0; }
    this.air = clamp(this.air + (this.air < 9.8 ? 0.22 * dt * (this.rpm / 1000) : 0), 4.5, 10);
    // --- gearbox (automated, I-Shift style)
    const vAbs = Math.abs(this.v), wheelRpm = vAbs / (2 * Math.PI * S.wheelR) * 60;
    const ratioOf = g => g < 0 ? S.reverse * S.finalDrive : g === 0 ? 0 : S.gears[g - 1] * S.finalDrive;
    if (this.sel === 'N') this.gear = 0;
    else if (this.sel === 'R') { if (this.gear >= 0) { if (vAbs < 0.5) this.gear = -1; } }
    else if (this.sel === 'D' && this.gear <= 0 && vAbs < 0.8) this.gear = this.startGear();
    if (this.shiftT > 0) {
      this.shiftT -= dt;
      const tgt = Math.max(S.idle, wheelRpm * ratioOf(this.shiftTo));
      this.rpm += (tgt - this.rpm) * Math.min(1, dt * 6);
      if (this.shiftT <= 0) { this.gear = this.shiftTo; this.emit('shiftDone'); }
    } else if (this.sel === 'D' && this.gear > 0) {
      const up = 1180 + thr * 520, dn = 820 + thr * 260;
      const g = this.gear, rNow = wheelRpm * ratioOf(g);
      if (rNow > up && g < 12 && this.clutch >= 1) {
        let n = g + 1;
        if (thr < 0.55 && g < 10 && wheelRpm * ratioOf(g + 2) > 1000) n = g + 2; // skip-shift when cruising
        this.beginShift(n);
      } else if (rNow < dn && g > this.startGear()) {
        let n = g - 1; while (n > this.startGear() && wheelRpm * ratioOf(n) < 1000 + thr * 300) n--;
        this.beginShift(n);
      }
    }
    // --- engine & clutch
    const ratio = ratioOf(this.gear);
    let driveF = 0;
    this.boost += ((thr > 0.2 ? thr : 0) * clamp(this.rpm / 1300, 0.3, 1) - this.boost) * Math.min(1, dt / (thr > this.boost ? 1.1 : 0.35));
    if (this.gear !== 0 && this.shiftT <= 0 && !this.park) {
      const coupled = wheelRpm * ratio;
      if (coupled < 900 && (thr > 0.02 || this.clutch < 1)) {    // launch: automated clutch slip
        this.clutch = thr > 0.02 ? Math.min(1, this.clutch + dt * 0.55) : Math.max(0, this.clutch - dt * 2);
        const eng = Math.max(S.idle + thr * 550, coupled);
        this.rpm += (eng - this.rpm) * Math.min(1, dt * 4);
        if (coupled > 880) this.clutch = 1;
      } else { this.clutch = 1; this.rpm += (Math.max(S.idle, coupled) - this.rpm) * Math.min(1, dt * 12); }
      const tq = torqueAt(this.rpm) * thr * (0.42 + 0.58 * this.boost) * this.clutch * 0.6;
      driveF = tq * ratio * S.eff / S.wheelR * (this.gear < 0 ? -1 : 1);
      if (this.gear > 0 && this.rpm > S.maxRpm) driveF *= Math.max(0, 1 - (this.rpm - S.maxRpm) / 100);
      // creep at idle in gear (automated clutch bite) for parking manoeuvres
      if (thr < 0.02 && brk < 0.05 && vAbs < 1.6) driveF += (this.gear < 0 ? -1 : 1) * 2600 * this.clutch;
    } else {
      const free = S.idle + thr * 1400;
      this.rpm += (free - this.rpm) * Math.min(1, dt * (this.shiftT > 0 ? 0 : 3));
      if (this.gear === 0 || this.park) this.clutch = 0;
    }
    if (this.limiter && this.v > 80 / 3.6 && driveF > 0) driveF *= Math.max(0, 1 - (this.v - 80 / 3.6) * 2);
    if (this.gear < 0 && this.v < -10 / 3.6) driveF = 0;
    this.rpm = clamp(this.rpm, 450, 2300);
    // --- resistive & braking forces
    const sgn = Math.sign(this.v);
    const roll = 0.0075 * m * G, aero = 0.5 * 1.2 * 0.58 * 8.6 * this.v * this.v;
    const retF = [0, 7500, 15000, 23000][this.retarder] * clamp(vAbs / 5, 0, 1) + (thr < 0.02 && this.gear > 0 && this.clutch >= 1 ? 1800 * (this.rpm / 1500) : 0);
    this.retF = retF;
    let resist = this.brakeForce + retF + roll + aero + (this.park ? m * 7 : 0);
    let Fx = driveF;
    // longitudinal grip limit (rear drive axle)
    const fzR = m * G * a / L + m * this.ax * S.cgHeight / L;
    const maxFx = this.mu * Math.max(0, fzR) * 1.0;
    this.slip = Math.abs(Fx) > maxFx ? 1 : 0; Fx = clamp(Fx, -maxFx, maxFx);
    let accel;
    if (Math.abs(this.v) < 0.02) {
      if (Math.abs(Fx) > resist) { this.v += Math.sign(Fx) * (Math.abs(Fx) - resist) / m * dt; } else this.v = 0;
      accel = this.v / dt;
    } else {
      const sv = Math.sign(this.v), nv = this.v + (Fx - sv * resist) / m * dt;
      const fin = Math.sign(nv) !== sv ? 0 : nv;
      accel = (fin - this.v) / dt; this.v = fin;
    }
    this.driveF = driveF;
    // --- lateral: kinematic at crawl, dynamic with tyre saturation above
    const v = this.v, d = this.delta;
    const fzF = m * G * b / L - m * this.ax * S.cgHeight / L, fzRr = m * G * a / L + m * this.ax * S.cgHeight / L;
    const Cf = 260000, Cr = 520000, muF = this.mu * 0.62, muR = this.mu * 0.72;
    const Iz = m * (S.length * S.length + S.width * S.width) / 12 * 1.05;
    let vy = this.vy, r = this.r;
    if (Math.abs(v) > 0.3) {
      const u = Math.max(Math.abs(v), 1.5), s = Math.sign(v);
      const af = Math.atan2(vy + a * r, u) - d * s, ar = Math.atan2(vy - b * r, u);
      const Ff = -muF * fzF * Math.tanh(Cf * af / (muF * fzF)), Fr = -muR * fzRr * Math.tanh(Cr * ar / (muR * fzRr));
      const dvy = (Ff * Math.cos(d) + Fr) / m - v * r, dr = (a * Ff * Math.cos(d) - b * Fr) / Iz;
      vy += dvy * dt; r += dr * dt;
      this.understeer = Math.abs(Ff) > 0.9 * muF * fzF;
    } else this.understeer = false;
    // kinematic reference (rear axle no-slip)
    const rk = v * Math.tan(d) / L, vyk = rk * b;
    const w = clamp((Math.abs(v) - 2.5) / 4, 0, 1);
    this.vy = vy * w + vyk * (1 - w); this.r = r * w + rk * (1 - w);
    // integrate pose (heading h: 0 = north/-z, clockwise positive)
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    this.x += (sh * this.v + ch * this.vy) * dt;   // right vector = (cos h, sin h)
    this.z += (-ch * this.v + sh * this.vy) * dt;
    this.h += this.r * dt;
    this.ax = this.ax + (accel - this.ax) * Math.min(1, dt * 8);
    this.ay = this.v * this.r + (this.vy - (this._pvy || 0)) / dt * 0.1; this._pvy = this.vy;
    this.odo += Math.abs(this.v) * dt; this.wheelSpin += this.v / S.wheelR * dt;
    this.fuel = Math.max(0.02, this.fuel - (Math.abs(driveF) * Math.abs(v) + 6000) * dt * 2.2e-10);
    // --- air suspension (pitch / roll / axle heave) spring-dampers, ~1 Hz, soft
    const pT = clamp(-this.ax * 0.0065, -0.035, 0.035), rT = clamp(-this.ay * 0.011, -0.05, 0.05);
    const wn = 2 * Math.PI * 0.95, zeta = 0.32;
    this.pitchV += (-(wn * wn) * (this.pitch - pT) - 2 * zeta * wn * this.pitchV) * dt; this.pitch += this.pitchV * dt;
    const wr = 2 * Math.PI * 0.8;
    this.rollV += (-(wr * wr) * (this.roll - rT) - 2 * 0.28 * wr * this.rollV) * dt; this.roll += this.rollV * dt;
    const wz = 2 * Math.PI * 1.25;
    this.zfV += (-(wz * wz) * this.zf - 2 * 0.3 * wz * this.zfV) * dt; this.zf += this.zfV * dt;
    this.zrV += (-(wz * wz) * this.zr - 2 * 0.35 * wz * this.zrV) * dt; this.zr += this.zrV * dt;
  }
  startGear() { return 3; }
  beginShift(n) { this.shiftTo = n; this.shiftT = 0.42 + Math.random() * 0.18; this.emit(n > this.gear ? 'upshift' : 'downshift'); }
  bump(axle, h) { // axle 'f' or 'r', h = bump height (m) * speed factor
    const k = h * Math.min(12, Math.abs(this.v) + 1.5) * 1.6;
    if (axle === 'f') this.zfV += k; else this.zrV += k;
  }
  get heave() { return (this.zf + this.zr) / 2; }
  get bodyPitch() { return this.pitch + (this.zf - this.zr) / SPEC.wheelbase; }
  // body corners in world (x,z): front-left, front-right, rear-right, rear-left
  corners(pad = 0) {
    const S = SPEC, sh = Math.sin(this.h), ch = Math.cos(this.h);
    // reference point = CG; nose is (cgFromFront + frontOverhang) ahead
    const fwd = S.cgFromFront + S.frontOverhang + pad, back = S.length - (S.cgFromFront + S.frontOverhang) + pad, hw = S.width / 2 + pad;
    const P = (f, rgt) => [this.x + sh * f + ch * rgt, this.z - ch * f + sh * rgt];
    return [P(fwd, -hw), P(fwd, hw), P(-back, hw), P(-back, -hw)];
  }
  // world position of a point given forward/right offsets from the CG
  local(f, rgt) { const sh = Math.sin(this.h), ch = Math.cos(this.h); return [this.x + sh * f + ch * rgt, this.z - ch * f + sh * rgt]; }
}
