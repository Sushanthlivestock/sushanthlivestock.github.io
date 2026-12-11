// Input: keyboard, on-screen wheel + pedals (+ optional tilt), USB wheels/pads via the Gamepad API.
import { SPEC } from './physics.js';
const LOCK = SPEC.wheelLock;
export class Controls {
  constructor(root, actions) {
    this.root = root; this.act = actions; // actions: callbacks for discrete inputs
    this.keys = new Set(); this.sw = 0; this.throttle = 0; this.brake = 0;
    this.touch = { sw: null, thr: 0, brk: 0 }; this.tilt = false; this.tiltSw = 0; this.pad = null; this.padMap = load('padmap');
    this.autoDrive = null; this.enabled = false;
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('deviceorientation', e => { if (this.tilt && e.gamma != null) { const land = Math.abs(window.orientation || (screen.orientation && screen.orientation.angle) || 0) === 90; const a = land ? e.beta * Math.sign(window.orientation || screen.orientation.angle || 1) : e.gamma; this.tiltSw = Math.max(-1, Math.min(1, a / 35)) * LOCK; } });
  }
  key(e, down) {
    if (!this.enabled || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'backspace'].includes(k)) e.preventDefault();
    if (down) { if (this.keys.has(k)) return; this.keys.add(k); } else { this.keys.delete(k); if (k === 'h') this.act('hornOff'); return; }
    const map = { q: 'indL', e: 'indR', z: 'hazard', h: 'hornOn', p: 'park', ' ': 'park', o: 'doors', r: 'retUp', f: 'retOff', g: 'gearCycle', '1': 'gearD', '2': 'gearN', '3': 'gearR',
      l: 'lights', k: 'high', v: 'wipers', c: 'camera', t: 'limiter', escape: 'pause', m: 'mirrors', backspace: 'recover' };
    if (map[k]) this.act(map[k]);
  }
  bindTouch(el) {
    // steering wheel: drag rotates it; multi-turn tracking accumulates angle beyond 360°
    const wheel = el.querySelector('.tw-wheel');
    let last = null, id = null;
    const ang = (t) => { const r = wheel.getBoundingClientRect(); return Math.atan2(t.clientX - (r.left + r.width / 2), -(t.clientY - (r.top + r.height / 2))) * 180 / Math.PI; };
    wheel.addEventListener('pointerdown', e => { id = e.pointerId; wheel.setPointerCapture(id); last = ang(e); this.touch.sw = this.sw; this.touch.dragging = true; e.preventDefault(); });
    wheel.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; this.touch.sw = Math.max(-LOCK, Math.min(LOCK, this.touch.sw + d * 1.6)); });
    const up = e => { if (e.pointerId !== id) return; id = null; this.touch.dragging = false; };
    wheel.addEventListener('pointerup', up); wheel.addEventListener('pointercancel', up);
    // pedals: pressure by vertical position on the pedal (press lower = more)
    for (const [cls, prop] of [['.tp-gas', 'thr'], ['.tp-brake', 'brk']]) {
      const p = el.querySelector(cls); let pid = null;
      const val = e => { const r = p.getBoundingClientRect(); return Math.max(0.15, Math.min(1, (e.clientY - r.top) / r.height * 1.15)); };
      p.addEventListener('pointerdown', e => { pid = e.pointerId; p.setPointerCapture(pid); this.touch[prop] = val(e); p.classList.add('on'); e.preventDefault(); });
      p.addEventListener('pointermove', e => { if (e.pointerId === pid) this.touch[prop] = val(e); });
      const rel = e => { if (e.pointerId !== pid) return; pid = null; this.touch[prop] = 0; p.classList.remove('on'); };
      p.addEventListener('pointerup', rel); p.addEventListener('pointercancel', rel);
    }
    el.querySelectorAll('[data-act]').forEach(b => {
      const a = b.dataset.act;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.act(a === 'horn' ? 'hornOn' : a); b.classList.add('on'); });
      const off = () => { b.classList.remove('on'); if (a === 'horn') this.act('hornOff'); };
      b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    });
  }
  readPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads[0]; this.pad = p || null; if (!p) return null;
    const m = this.padMap;
    const btn = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5);
    const out = { sw: 0, thr: 0, brk: 0 };
    if (m && m.id === p.id) { // calibrated wheel/pedals
      const ax = (i, rest, full) => i == null ? 0 : Math.max(0, Math.min(1, (p.axes[i] - rest) / (full - rest)));
      out.sw = (p.axes[m.steer] || 0) * LOCK * (m.inv ? -1 : 1); out.thr = ax(m.thr, m.thrRest, m.thrFull); out.brk = ax(m.brk, m.brkRest, m.brkFull);
    } else {
      const dz = v => Math.abs(v) < 0.06 ? 0 : v;
      out.sw = dz(p.axes[0] || 0) * LOCK; out.thr = p.buttons[7] ? p.buttons[7].value : 0; out.brk = p.buttons[6] ? p.buttons[6].value : 0;
      if (out.thr === 0 && p.axes.length > 3 && /wheel|g29|g920|g923|t300|t150|driving|racing|logitech/i.test(p.id)) { out.thr = Math.max(0, -(p.axes[2] || 0)); out.brk = Math.max(0, -(p.axes[3] || 0)); }
    }
    // buttons (standard mapping): A horn, B doors, X park, Y camera, LB/RB indicators, D-pad retarder/gear, Start pause
    const prev = this._pb || []; const now = p.buttons.map((b, i) => btn(i));
    const edge = i => now[i] && !prev[i];
    if (edge(0)) this.act('hornOn'); if (!now[0] && prev[0]) this.act('hornOff');
    if (edge(1)) this.act('doors'); if (edge(2)) this.act('park'); if (edge(3)) this.act('camera');
    if (edge(4)) this.act('indL'); if (edge(5)) this.act('indR'); if (edge(12)) this.act('retUp'); if (edge(13)) this.act('retOff');
    if (edge(14)) this.act('gearCycle'); if (edge(15)) this.act('lights'); if (edge(9)) this.act('pause'); if (edge(8)) this.act('wipers');
    this._pb = now;
    return out;
  }
  update(dt, v) {
    const K = this.keys, auto = this.autoDrive;
    let thrK = (K.has('w') || K.has('arrowup')) ? 1 : 0, brkK = (K.has('s') || K.has('arrowdown')) ? 1 : 0;
    // keyboard pedals ramp like a foot, not a switch
    this.kThr = approach(this.kThr || 0, thrK, dt * (thrK ? 1.4 : 4));
    this.kBrk = approach(this.kBrk || 0, brkK, dt * (brkK ? (this.kBrk > 0.5 ? 0.6 : 1.8) : 5));
    const left = K.has('a') || K.has('arrowleft'), right = K.has('d') || K.has('arrowright');
    const fast = K.has('shift') ? 2 : 1;
    let sw = this.sw;
    const pad = this.readPad();
    if (auto) { const o = auto(dt); sw = o.sw; this.throttle = o.thr; this.brake = o.brk; this.sw = sw; return; }
    if (left || right) sw += (right ? 1 : -1) * 420 * fast * dt;
    else if (this.touch.dragging) sw = this.touch.sw;
    else if (this.tilt) sw = approach(sw, this.tiltSw, 900 * dt);
    else if (pad && (Math.abs(pad.sw) > 1 || this.padActive)) { sw = pad.sw; this.padActive = true; }
    else sw = approach(sw, 0, (60 + Math.min(Math.abs(v), 15) * 30) * dt); // self-centring through caster, stronger with speed
    this.sw = Math.max(-LOCK, Math.min(LOCK, sw));
    this.throttle = Math.max(this.kThr, this.touch.thr, pad ? pad.thr : 0);
    this.brake = Math.max(this.kBrk, this.touch.brk, pad ? pad.brk : 0);
  }
  // pedal/wheel calibration for USB wheels: call repeatedly while the user presses each control
  async calibrate(step, msg) {
    const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); if (!pads.length) { msg('No wheel or controller found. Plug it in and press any button.'); return false; }
    const p0 = pads[0], rest = [...p0.axes];
    const wait = async (label) => { msg(label); for (let t = 0; t < 400; t++) { await new Promise(r => setTimeout(r, 25)); const p = navigator.getGamepads()[p0.index]; for (let i = 0; i < p.axes.length; i++) if (Math.abs(p.axes[i] - rest[i]) > 0.5) { await new Promise(r => setTimeout(r, 500)); const q = navigator.getGamepads()[p0.index]; return [i, rest[i], q.axes[i]]; } } return null; };
    const st = await wait('Turn the wheel fully RIGHT and hold…'); if (!st) { msg('Nothing detected.'); return false; }
    const th = await wait('Now press the ACCELERATOR pedal fully…');
    const bk = await wait('Now press the BRAKE pedal fully…');
    const m = { id: p0.id, steer: st[0], inv: st[2] < st[1], thr: th && th[0], thrRest: th && th[1], thrFull: th && th[2], brk: bk && bk[0], brkRest: bk && bk[1], brkFull: bk && bk[2] };
    this.padMap = m; save('padmap', m); msg('Saved! Wheel and pedals are ready.'); return true;
  }
}
const approach = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);
function load(k) { try { return JSON.parse(localStorage.getItem('coachsim_' + k) || 'null'); } catch (e) { return null; } }
function save(k, v) { try { localStorage.setItem('coachsim_' + k, JSON.stringify(v)); } catch (e) {} }
