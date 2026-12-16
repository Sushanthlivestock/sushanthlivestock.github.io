// All sound is synthesised live with the Web Audio API (original, no recorded samples).
let ctx = null, master = null, rainGain = null, rainNodes = null;
const S = { sound: true, rain: 0.5 };
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = new C(); master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function noiseBuf(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; }
  return b;
}
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function blip(freq, dur, type, vol, when = 0, slide) {
  if (!S.sound || !ac()) return; const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  env(g, t, 0.005, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function burst(dur, freq, q, vol, when = 0) {
  if (!S.sound || !ac()) return; const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(Math.max(0.1, dur + 0.05));
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.002, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.1);
}
export const Sfx = {
  set(o) { Object.assign(S, o); this.rain(); },
  unlock() { ac(); this.rain(); },
  key() { burst(0.03, 2400 + Math.random() * 900, 3, 0.12); },
  click() { burst(0.04, 1500, 2, 0.18); blip(180, 0.05, 'square', 0.03); },
  paper() { burst(0.22, 3200, 0.7, 0.12); },
  flag() { burst(0.09, 400, 1, 0.5); blip(90, 0.18, 'sine', 0.3); },          // pin / stamp thud
  wrong() { blip(220, 0.22, 'sawtooth', 0.05, 0, 140); },
  clue() { blip(660, 0.12, 'triangle', 0.12); blip(990, 0.25, 'triangle', 0.1, 0.09); },
  stamp() { burst(0.15, 300, 0.8, 0.9); blip(70, 0.3, 'sine', 0.5); },
  win() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.5, 'triangle', 0.09, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => blip(f, 0.6, 'sine', 0.1, i * 0.2)); },
  rain() {
    if (!ctx) return;
    const want = S.sound && S.rain > 0;
    if (want && !rainNodes) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf(4); s.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 250;
      rainGain = ctx.createGain(); rainGain.gain.value = 0;
      s.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master); s.start();
      // occasional distant thunder rumble
      const thunder = () => { if (!rainNodes) return; if (S.sound && S.rain > 0 && document.visibilityState === 'visible') {
        const t = ctx.currentTime, b = ctx.createBufferSource(); b.buffer = noiseBuf(4); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * S.rain, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
        b.connect(f); f.connect(g); g.connect(master); b.start(t); b.stop(t + 4); }
        rainNodes.th = setTimeout(thunder, 35000 + Math.random() * 50000); };
      rainNodes = { s, th: setTimeout(thunder, 20000) };
    }
    if (rainGain) rainGain.gain.setTargetAtTime(want ? 0.16 * S.rain : 0, ctx.currentTime, 0.6);
  },
  suspend(hidden) { if (!ctx) return; if (hidden) ctx.suspend().catch(() => {}); else if (S.sound) ctx.resume().catch(() => {}); },
};
