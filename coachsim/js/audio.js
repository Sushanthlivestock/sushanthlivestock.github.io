// Procedural sound: diesel engine, turbo, air system, horn, indicators, rain. No samples.
export class Sound {
  constructor() { this.ctx = null; this.vol = 0.8; this.on = false; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.on = true;
    this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(c.destination);
    // shared noise buffer
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    // engine: firing-frequency saws + sub square, soft-clipped and low-passed
    this.eng = c.createGain(); this.eng.gain.value = 0;
    const shaper = c.createWaveShaper(); const cur = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cur[i] = Math.tanh(x * 2.4); } shaper.curve = cur;
    this.engLP = c.createBiquadFilter(); this.engLP.type = 'lowpass'; this.engLP.Q.value = 2.2;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = c.createOscillator(); this.o2.type = 'square';
    this.o3 = c.createOscillator(); this.o3.type = 'sawtooth';
    const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain(); g1.gain.value = 0.5; g2.gain.value = 0.35; g3.gain.value = 0.12;
    this.o1.connect(g1); this.o2.connect(g2); this.o3.connect(g3);
    // lumpy diesel: amplitude modulation at half the firing rate
    this.am = c.createGain(); this.am.gain.value = 0.7; this.lfo = c.createOscillator(); this.lfo.type = 'triangle';
    const lfoG = c.createGain(); lfoG.gain.value = 0.3; this.lfo.connect(lfoG); lfoG.connect(this.am.gain);
    [g1, g2, g3].forEach(g => g.connect(this.am)); this.am.connect(shaper); shaper.connect(this.engLP);
    // combustion noise
    this.cn = this.noise(); this.cnBP = c.createBiquadFilter(); this.cnBP.type = 'bandpass'; this.cnBP.Q.value = 1.2;
    this.cnG = c.createGain(); this.cnG.gain.value = 0.15; this.cn.connect(this.cnBP); this.cnBP.connect(this.cnG); this.cnG.connect(this.engLP);
    this.engLP.connect(this.eng); this.eng.connect(this.master);
    [this.o1, this.o2, this.o3, this.lfo].forEach(o => o.start());
    // turbo whistle
    this.turbo = c.createOscillator(); this.turbo.type = 'sine'; this.turboG = c.createGain(); this.turboG.gain.value = 0;
    this.turbo.connect(this.turboG); this.turboG.connect(this.master); this.turbo.start();
    // retarder whine
    this.ret = c.createOscillator(); this.ret.type = 'triangle'; this.retG = c.createGain(); this.retG.gain.value = 0;
    this.ret.connect(this.retG); this.retG.connect(this.master); this.ret.start();
    // road / tyre noise
    this.road = this.noise(); this.roadLP = c.createBiquadFilter(); this.roadLP.type = 'lowpass'; this.roadLP.frequency.value = 400;
    this.roadG = c.createGain(); this.roadG.gain.value = 0; this.road.connect(this.roadLP); this.roadLP.connect(this.roadG); this.roadG.connect(this.master);
    // rain
    this.rain = this.noise(); const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1200;
    this.rainG = c.createGain(); this.rainG.gain.value = 0; this.rain.connect(rf); rf.connect(this.rainG); this.rainG.connect(this.master);
    this.horn = null; this.revT = 0;
  }
  noise() { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.start(); return s; }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  burst(dur, f, type = 'highpass', gain = 0.3, q = 0.7, attack = 0.01) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone(f, dur, type = 'sine', gain = 0.2, when = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(); o.type = type; o.frequency.value = f; const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  airBrake() { this.burst(0.7, 2500, 'highpass', 0.22, 0.5, 0.005); }
  parkBrake() { this.burst(0.9, 1800, 'highpass', 0.35, 0.6, 0.003); this.tone(90, 0.2, 'square', 0.12); }
  door() { this.burst(1.1, 1400, 'bandpass', 0.3, 0.8, 0.02); setTimeout(() => this.tone(70, 0.25, 'sine', 0.35), 900); }
  shift() { this.burst(0.25, 3000, 'highpass', 0.06, 0.5, 0.005); this.tone(110, 0.08, 'square', 0.05); }
  tick(on) { this.burst(0.03, on ? 3200 : 2400, 'bandpass', 0.35, 4, 0.001); }
  thud(k = 1) { this.tone(55, 0.5, 'sine', 0.6 * k); this.burst(0.35, 300, 'lowpass', 0.5 * k, 0.7, 0.003); }
  bumpSnd(k = 1) { this.tone(65, 0.25, 'sine', 0.35 * k); this.burst(0.15, 500, 'lowpass', 0.2 * k); }
  chime() { this.tone(784, 0.9, 'sine', 0.18); this.tone(659, 1.2, 'sine', 0.18, 0.45); this.tone(523, 1.4, 'sine', 0.16, 0.9); }
  wiper() { this.burst(0.12, 700, 'bandpass', 0.08, 2); }
  hornOn() {
    if (!this.ctx || this.horn) return; const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.03);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
    const sh = c.createWaveShaper(); const cur = new Float32Array(256); for (let i = 0; i < 256; i++) cur[i] = Math.tanh((i / 128 - 1) * 3); sh.curve = cur;
    const os = [415, 523, 622].map(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(sh); o.start(); return o; });
    sh.connect(bp); bp.connect(g); g.connect(this.master);
    // held horn turns into the classic Indian multi-tone tune
    const tune = [[523, 659, 784], [587, 740, 880], [659, 784, 988], [587, 740, 880]]; let k = 0;
    const iv = setTimeout(function step() { k++; const ch = tune[k % 4]; os.forEach((o, i) => o.frequency.setTargetAtTime(ch[i], c.currentTime, 0.01)); h.tm = setTimeout(step, 210); }, 650);
    const h = this.horn = { os, g, tm: iv };
  }
  hornOff() { if (!this.horn) return; const h = this.horn, t = this.ctx.currentTime; clearTimeout(h.tm); h.g.gain.setTargetAtTime(0, t, 0.03); h.os.forEach(o => o.stop(t + 0.2)); this.horn = null; }
  update(dt, s) { // s: {rpm, load, boost, speed, retarder, reverse, rain, cab}
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const f0 = s.rpm / 20; // 6-cyl four-stroke firing frequency
    this.o1.frequency.setTargetAtTime(f0, t, 0.03); this.o2.frequency.setTargetAtTime(f0 / 2, t, 0.03); this.o3.frequency.setTargetAtTime(f0 * 1.5, t, 0.03);
    this.lfo.frequency.setTargetAtTime(f0 / 3, t, 0.05);
    this.engLP.frequency.setTargetAtTime(160 + s.rpm * 0.18 + s.load * 700, t, 0.05);
    this.cnBP.frequency.setTargetAtTime(f0 * 6, t, 0.05);
    const ev = s.cab ? 0.26 : 0.34;
    this.eng.gain.setTargetAtTime(ev * (0.45 + 0.35 * s.load + 0.2 * (s.rpm - 600) / 1500), t, 0.06);
    this.turbo.frequency.setTargetAtTime(1500 + s.boost * 3800 * (s.rpm / 1800), t, 0.1);
    this.turboG.gain.setTargetAtTime(s.boost * 0.018, t, 0.1);
    if (s.boost > 0.55 && s.load < 0.05 && !this._bov) { this._bov = true; this.burst(0.45, 2200, 'bandpass', 0.07, 1.4); }
    if (s.load > 0.3) this._bov = false;
    this.ret.frequency.setTargetAtTime(180 + s.speed * 9, t, 0.1); this.retG.gain.setTargetAtTime(s.retarder > 0 && s.speed > 3 ? 0.012 * s.retarder : 0, t, 0.15);
    this.roadLP.frequency.setTargetAtTime(250 + s.speed * 25, t, 0.2); this.roadG.gain.setTargetAtTime(Math.min(0.22, s.speed * 0.008), t, 0.2);
    this.rainG.gain.setTargetAtTime(s.rain ? 0.06 : 0, t, 0.5);
    if (s.reverse) { this.revT -= dt; if (this.revT <= 0) { this.tone(1050, 0.35, 'square', 0.06); this.revT = 0.9; } } else this.revT = 0;
  }
}
