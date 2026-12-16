// All sound is synthesised live with Web Audio (original, no samples).
let C, master, musicG, sfxG, noiseBuf, mode = 'quiet', clackT = 0, timers = [], started = false;
const st = { music: true, sfx: true };
let rumble, crowd, drone;

function nbuf() {
  const len = C.sampleRate * 2, b = C.createBuffer(1, len, C.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  return b;
}
function wbuf() {
  const len = C.sampleRate, b = C.createBuffer(1, len, C.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b;
}
let white;
function loopNoise(buf, type, freq, q, gain, dest) {
  const s = C.createBufferSource(); s.buffer = buf; s.loop = true;
  const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = C.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(dest); s.start();
  return { s, f, g, target: gain };
}
function fade(node, v, t = 1.5) { if (!node) return; const g = node.g.gain; g.cancelScheduledValues(C.currentTime); g.setValueAtTime(g.value, C.currentTime); g.linearRampToValueAtTime(v, C.currentTime + t); }

export const Audio = {
  st,
  unlock() {
    if (started) { if (C.state === 'suspended') C.resume(); return; }
    try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    started = true;
    master = C.createGain(); master.gain.value = 0.9; master.connect(C.destination);
    musicG = C.createGain(); musicG.gain.value = st.music ? 0.32 : 0; musicG.connect(master);
    sfxG = C.createGain(); sfxG.gain.value = st.sfx ? 1 : 0; sfxG.connect(master);
    noiseBuf = nbuf(); white = wbuf();
    rumble = loopNoise(noiseBuf, 'lowpass', 160, 0.7, 0.55, sfxG);
    crowd = loopNoise(white, 'bandpass', 700, 0.6, 0.05, sfxG);
    // tanpura-like drone on Sa and Pa
    drone = C.createGain(); drone.gain.value = 0.0; drone.connect(musicG);
    [130.81, 196.0, 261.63].forEach((f, i) => {
      const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (i - 1) * 4;
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const g = C.createGain(); g.gain.value = 0.05;
      o.connect(lp); lp.connect(g); g.connect(drone); o.start();
    });
    this.delay = C.createDelay(); this.delay.delayTime.value = 0.38; const fb = C.createGain(); fb.gain.value = 0.35;
    this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(musicG);
    setInterval(() => this.tick(), 100);
    this.setMode(mode, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) C.suspend(); else C.resume(); });
  },
  setMusic(v) { st.music = v; if (musicG) musicG.gain.setTargetAtTime(v ? 0.32 : 0, C.currentTime, 0.3); },
  setSfx(v) { st.sfx = v; if (sfxG) sfxG.gain.setTargetAtTime(v ? 1 : 0, C.currentTime, 0.3); },
  setMode(m, force) {
    if (m === mode && !force) return; mode = m; if (!started) return;
    if (m === 'train') { fade(rumble, 0.55); fade(crowd, 0.0); rumble.f.frequency.setTargetAtTime(170, C.currentTime, 1); }
    else if (m === 'station') { fade(rumble, 0.08); fade(crowd, 0.07); }
    else { fade(rumble, 0); fade(crowd, 0); }
    drone.gain.setTargetAtTime(m === 'quiet' ? 0.9 : 0.55, C.currentTime, 1.5);
  },
  clack(t, v = 1) {
    const s = C.createBufferSource(); s.buffer = white;
    const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 300; f.Q.value = 1.2;
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t, Math.random() * 0.5, 0.12);
    const o = C.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    const og = C.createGain(); og.gain.setValueAtTime(0.4 * v, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(og); og.connect(sfxG); o.start(t); o.stop(t + 0.15);
  },
  pluck(freq, t, vol = 0.22) {
    const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const o2 = C.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.01;
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    const g2 = C.createGain(); g2.gain.value = 0.3;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicG); g.connect(this.delay);
    // gentle pitch slide (gamaka) on some notes
    if (Math.random() < 0.25) { o.frequency.setValueAtTime(freq * 0.944, t); o.frequency.linearRampToValueAtTime(freq, t + 0.12); }
    o.start(t); o2.start(t); o.stop(t + 2); o2.stop(t + 2);
  },
  nextNote: 0, phrase: [],
  tick() {
    if (!started || C.state !== 'running') return;
    const now = C.currentTime;
    if (mode === 'train' && st.sfx) {
      if (clackT < now) clackT = now + 0.05;
      while (clackT < now + 0.3) { this.clack(clackT, 1); this.clack(clackT + 0.13, 0.8); clackT += this.fastClack ? 0.42 : 1.05 + Math.random() * 0.06; }
    }
    if (st.music && this.nextNote < now + 0.3) {
      // Mohanam scale (C D E G A) across two octaves, wandering melody
      const sc = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      if (!this.phrase.length) {
        let i = Math.floor(Math.random() * 5) + 1; const n = 4 + Math.floor(Math.random() * 4);
        for (let k = 0; k < n; k++) { i = Math.max(0, Math.min(sc.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); this.phrase.push(sc[i]); }
        this.phrase.push(0);
      }
      const f = this.phrase.shift();
      const gap = f === 0 ? 2.5 + Math.random() * 3 : [0.45, 0.45, 0.9, 0.9, 1.35][Math.floor(Math.random() * 5)];
      if (f) this.pluck(f * (mode === 'quiet' ? 1 : 0.5) * (Math.random() < 0.2 ? 2 : 1), Math.max(now, this.nextNote), mode === 'train' ? 0.14 : 0.2);
      this.nextNote = Math.max(now, this.nextNote) + gap;
    }
  },
  bridge(on) { if (!started) return; rumble.f.frequency.setTargetAtTime(on ? 420 : 170, C.currentTime, 0.4); rumble.g.gain.setTargetAtTime(on ? 0.8 : 0.55, C.currentTime, 0.4); this.fastClack = on; },
  whoosh() {
    if (!started || !st.sfx) return; const t = C.currentTime;
    const s = C.createBufferSource(); s.buffer = noiseBuf; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + 0.6); f.frequency.linearRampToValueAtTime(250, t + 2.8);
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.3); g.gain.setValueAtTime(0.9, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 2.9);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); s.stop(t + 3);
    for (let k = 0; k < 14; k++) this.clack(t + 0.2 + k * 0.18, 0.6);
    this.horn();
  },
  horn() {
    if (!started || !st.sfx) return; const t = C.currentTime;
    [311, 370, 466].forEach(f => {
      const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.08); g.gain.setValueAtTime(0.08, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.5);
      o.connect(lp); lp.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 1.6);
    });
  },
  chime() {
    if (!started || !st.sfx) return; const t = C.currentTime;
    [[659.25, 0], [523.25, 0.35], [587.33, 0.7], [392, 1.05]].forEach(([f, d]) => {
      const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = C.createGain();
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d + 1.2);
      o.connect(g); g.connect(sfxG); o.start(t + d); o.stop(t + d + 1.3);
    });
  },
  blip(kind) {
    if (!started || !st.sfx) return; const t = C.currentTime;
    const seq = kind === 'good' ? [[660, 0], [880, 0.08]] : kind === 'bad' ? [[220, 0], [180, 0.1]] : kind === 'win' ? [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.3]] : [[700, 0]];
    seq.forEach(([f, d]) => {
      const o = C.createOscillator(); o.type = kind === 'bad' ? 'square' : 'triangle'; o.frequency.value = f; const g = C.createGain();
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(kind === 'bad' ? 0.05 : 0.14, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.25);
      o.connect(g); g.connect(sfxG); o.start(t + d); o.stop(t + d + 0.3);
    });
  },
  flower(i) { if (started && st.sfx) this.pluck([392, 440, 523.25, 587.33][i], C.currentTime, 0.3); },
};
