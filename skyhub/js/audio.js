// Sky Hub audio: original procedural music + sound effects (WebAudio)
const SFX = (() => {
  let ctx = null, master, comp, musicBus, sfxBus, ambBus, noiseBuf;
  const st = { music: 0.6, sfx: 0.8, mute: false };
  let curTrack = null, wantTrack = null, trackGain = null, step = 0, nextT = 0, timer = null;
  let rainNode = null, ambNode = null;

  function init() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        master = ctx.createGain(); master.connect(comp); comp.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.connect(master);
        ambBus = ctx.createGain(); ambBus.connect(sfxBus);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        apply();
        timer = setInterval(sched, 25);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }
  function apply() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(st.mute ? 0 : 0.9, t, 0.05);
    musicBus.gain.setTargetAtTime(st.music * 0.55, t, 0.05);
    sfxBus.gain.setTargetAtTime(st.sfx, t, 0.05);
  }
  function set(o) { Object.assign(st, o); apply(); }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- instruments ----------
  function env(g, t, a, peak, dec, sus, rel, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + Math.max(a + dec, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + dec, dur) + rel);
  }
  function osc(type, f, t, end, dest, detune) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    if (detune) o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end + 0.05); return o;
  }
  function noise(t, dur, dest) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05); return s;
  }
  const INST = {
    pluck(m, t, d, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3;
      f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.25);
      f.connect(g); g.connect(out); env(g, t, 0.004, v, 0.18, 0.25, 0.15, d);
      osc('square', mtof(m), t, t + d + 0.3, f); osc('triangle', mtof(m + 12), t, t + d + 0.3, f, 4);
    },
    bell(m, t, d, v, out) {
      const g = ctx.createGain(); g.connect(out); env(g, t, 0.002, v, 0.5, 0.15, 0.6, d);
      const f0 = mtof(m); osc('sine', f0, t, t + d + 1, g);
      const g2 = ctx.createGain(); g2.gain.value = 0.35; g2.connect(g); osc('sine', f0 * 2.76, t, t + d + 1, g2);
      const g3 = ctx.createGain(); g3.gain.value = 0.18; g3.connect(g); osc('sine', f0 * 5.4, t, t + 0.4, g3);
    },
    pad(m, t, d, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300;
      f.connect(g); g.connect(out); env(g, t, 0.35, v, 0.4, 0.8, 0.8, d);
      osc('sawtooth', mtof(m), t, t + d + 1, f, -8); osc('sawtooth', mtof(m), t, t + d + 1, f, 8);
    },
    epiano(m, t, d, v, out) {
      const g = ctx.createGain(); g.connect(out); env(g, t, 0.006, v, 0.6, 0.3, 0.5, d);
      osc('sine', mtof(m), t, t + d + 0.6, g);
      const g2 = ctx.createGain(); g2.gain.value = 0.2; g2.connect(g); osc('sine', mtof(m) * 3, t, t + 0.3, g2);
    },
    bass(m, t, d, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      f.connect(g); g.connect(out); env(g, t, 0.005, v, 0.12, 0.6, 0.08, d);
      osc('triangle', mtof(m), t, t + d + 0.2, f); osc('sine', mtof(m - 12), t, t + d + 0.2, g);
    },
    shehnai(m, t, d, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.5;
      f.connect(g); g.connect(out); env(g, t, 0.04, v, 0.1, 0.8, 0.12, d);
      const o = osc('sawtooth', mtof(m), t, t + d + 0.2, f);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = 9;
      l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + d + 0.2);
    },
    kick(t, v, out) {
      const g = ctx.createGain(); g.connect(out); env(g, t, 0.002, v, 0.2, 0.01, 0.05, 0.05);
      const o = osc('sine', 150, t, t + 0.3, g); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    },
    snare(t, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500;
      f.connect(g); g.connect(out); env(g, t, 0.002, v, 0.12, 0.01, 0.05, 0.05); noise(t, 0.2, f);
      const g2 = ctx.createGain(); g2.connect(out); env(g2, t, 0.002, v * 0.5, 0.08, 0.01, 0.03, 0.03); osc('triangle', 190, t, t + 0.1, g2);
    },
    hat(t, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
      f.connect(g); g.connect(out); env(g, t, 0.001, v, 0.04, 0.01, 0.02, 0.02); noise(t, 0.08, f);
    },
    jingle(t, v, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 9000; f.Q.value = 2;
      f.connect(g); g.connect(out); env(g, t, 0.003, v, 0.12, 0.05, 0.08, 0.05); noise(t, 0.25, f);
      const g2 = ctx.createGain(); g2.connect(out); env(g2, t, 0.002, v * 0.25, 0.1, 0.01, 0.05, 0.05);
      osc('sine', 5200 + Math.random() * 900, t, t + 0.2, g2);
    },
    tabla(t, v, out, hi) {
      const g = ctx.createGain(); g.connect(out); env(g, t, 0.002, v, hi ? 0.12 : 0.25, 0.01, 0.05, 0.05);
      const o = osc('sine', hi ? 520 : 110, t, t + 0.35, g);
      o.frequency.exponentialRampToValueAtTime(hi ? 480 : 80, t + 0.2);
    }
  };

  // ---------- tracks (original compositions) ----------
  // chord = midi root list per bar; mel = [step, midi, len] over loop
  const TRACKS = {
    menu: { bpm: 84, bars: 4, swing: 0,
      chords: [[50, 62, 66, 69, 73], [47, 62, 66, 69, 71], [43, 59, 62, 66, 69], [45, 61, 64, 67, 71]],
      mel: [[0, 78, 6], [8, 76, 4], [12, 74, 4], [16, 73, 6], [24, 71, 8], [32, 74, 6], [40, 76, 2], [42, 78, 2], [44, 81, 4], [48, 79, 6], [56, 76, 8]],
      lead: 'bell', leadV: 0.05, arp: 'epiano', arpV: 0.05, pad: 0.035, bassV: 0.09, drums: 'soft' },
    game: { bpm: 116, bars: 4, swing: 0,
      chords: [[41, 65, 69, 72], [48, 64, 67, 72], [50, 65, 69, 74], [46, 65, 70, 74]],
      mel: [[0, 72, 2], [2, 74, 2], [4, 77, 3], [8, 76, 2], [10, 72, 2], [12, 69, 4],
        [16, 72, 2], [18, 76, 2], [20, 79, 3], [24, 77, 2], [26, 76, 2], [28, 72, 4],
        [32, 74, 2], [34, 77, 2], [36, 81, 3], [40, 79, 2], [42, 77, 2], [44, 74, 4],
        [48, 77, 3], [51, 76, 1], [52, 74, 2], [54, 72, 2], [56, 70, 2], [58, 69, 2], [60, 72, 4]],
      lead: 'pluck', leadV: 0.06, arp: 'pluck', arpV: 0.025, pad: 0.02, bassV: 0.13, drums: 'pop' },
    festive: { bpm: 112, bars: 4, swing: 0,
      chords: [[43, 67, 71, 74], [41, 65, 69, 72], [48, 64, 67, 72], [43, 67, 71, 74]],
      mel: [[0, 79, 3], [3, 81, 1], [4, 83, 4], [8, 81, 2], [10, 79, 2], [12, 77, 4],
        [16, 77, 2], [18, 79, 2], [20, 81, 3], [24, 79, 2], [26, 77, 2], [28, 74, 4],
        [32, 72, 2], [34, 74, 2], [36, 76, 2], [38, 79, 2], [40, 76, 4], [44, 74, 4],
        [48, 79, 2], [50, 77, 2], [52, 74, 2], [54, 72, 2], [56, 74, 4], [60, 67, 4]],
      lead: 'shehnai', leadV: 0.05, arp: 'pluck', arpV: 0.02, pad: 0.02, bassV: 0.12, drums: 'dhol' },
    christmas: { bpm: 132, bars: 4, swing: 0.12,
      chords: [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 65, 67, 71]],
      mel: [[0, 76, 2], [2, 76, 2], [4, 79, 4], [8, 77, 2], [10, 76, 2], [12, 72, 4],
        [16, 76, 2], [18, 81, 2], [20, 79, 2], [22, 76, 2], [24, 72, 6], [30, 74, 2],
        [32, 77, 2], [34, 77, 2], [36, 81, 4], [40, 79, 2], [42, 77, 2], [44, 74, 4],
        [48, 79, 2], [50, 77, 2], [52, 74, 2], [54, 71, 2], [56, 72, 6]],
      lead: 'bell', leadV: 0.075, arp: 'epiano', arpV: 0.03, pad: 0.02, bassV: 0.12, drums: 'jingle' }
  };
  let curMain = null; // track playing

  function playStep(tr, s, t, out) {
    const spb = 60 / tr.bpm / 4; // 16th
    const bar = Math.floor(s / 16) % tr.bars, inBar = s % 16;
    const ch = tr.chords[bar];
    // bass
    if (inBar % 4 === 0 || (tr.drums === 'pop' && inBar % 4 === 3 && inBar !== 15)) INST.bass(ch[0] - (inBar % 8 === 6 ? 0 : 0), t, spb * (inBar % 4 === 0 ? 3 : 1), tr.bassV, out);
    if (tr.drums === 'jingle' && inBar % 4 === 2) INST.bass(ch[0] + 7, t, spb * 1.5, tr.bassV * 0.8, out);
    // pad on bar start
    if (inBar === 0) ch.slice(1).forEach(m => INST.pad(m - 12, t, spb * 15, tr.pad, out));
    // arp
    if (inBar % 2 === 0) { const notes = ch.slice(1); INST[tr.arp](notes[(inBar / 2) % notes.length] + (tr.arp === 'epiano' ? 0 : 0), t, spb * 1.5, tr.arpV, out); }
    // melody
    const ls = s % (tr.bars * 16);
    tr.mel.forEach(n => { if (n[0] === ls) INST[tr.lead](n[1], t, spb * n[2], tr.leadV, out); });
    // drums
    const d = tr.drums;
    if (d === 'soft') { if (inBar === 0 || inBar === 10) INST.kick(t, 0.12, out); if (inBar % 4 === 2) INST.hat(t, 0.02, out); }
    if (d === 'pop') { if (inBar % 4 === 0) INST.kick(t, 0.22, out); if (inBar === 4 || inBar === 12) INST.snare(t, 0.1, out); if (inBar % 2 === 0) INST.hat(t, inBar % 4 === 2 ? 0.05 : 0.025, out); }
    if (d === 'dhol') { if (inBar % 4 === 0 || inBar === 6) INST.tabla(t, 0.22, out, false); if ([2, 3, 10, 11, 14].includes(inBar)) INST.tabla(t, 0.08, out, true); if (inBar === 4 || inBar === 12) INST.snare(t, 0.07, out); INST.hat(t, 0.015, out); }
    if (d === 'jingle') { if (inBar % 4 === 0) INST.kick(t, 0.18, out); if (inBar === 4 || inBar === 12) INST.snare(t, 0.08, out); if (inBar % 2 === 0) INST.jingle(t, inBar % 4 === 2 ? 0.09 : 0.05, out); }
  }
  function sched() {
    if (!ctx) return;
    if (wantTrack !== curMain) {
      // fade out old, start new
      if (trackGain) { const g = trackGain; g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 2000); }
      curMain = wantTrack; trackGain = null;
      if (curMain) { trackGain = ctx.createGain(); trackGain.gain.value = 0.0001; trackGain.gain.setTargetAtTime(1, ctx.currentTime, 0.4); trackGain.connect(musicBus); step = 0; nextT = ctx.currentTime + 0.1; }
    }
    if (!curMain || !trackGain || st.music <= 0.001) { if (curMain) nextT = ctx.currentTime + 0.1; return; }
    const tr = TRACKS[curMain]; const spb = 60 / tr.bpm / 4;
    if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.15) {
      const sw = (step % 2 === 1) ? tr.swing * spb : 0;
      playStep(tr, step, nextT + sw, trackGain);
      nextT += spb; step++;
    }
  }
  function music(name) { wantTrack = name; }

  // ---------- SFX ----------
  function out() { return sfxBus; }
  const fx = {
    click() { if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.connect(out()); env(g, t, 0.001, 0.25, 0.05, 0.01, 0.02, 0.01); const o = osc('triangle', 900, t, t + 0.08, g); o.frequency.exponentialRampToValueAtTime(1500, t + 0.04); },
    pop() { if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.connect(out()); env(g, t, 0.002, 0.25, 0.1, 0.01, 0.03, 0.02); const o = osc('sine', 400, t, t + 0.15, g); o.frequency.exponentialRampToValueAtTime(1100, t + 0.08); },
    select() { if (!ctx) return; const t = ctx.currentTime; [0, 0.06].forEach((d, i) => { const g = ctx.createGain(); g.connect(out()); env(g, t + d, 0.002, 0.18, 0.12, 0.01, 0.05, 0.02); osc('sine', [660, 990][i], t + d, t + d + 0.2, g); }); },
    deny() { if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.connect(out()); env(g, t, 0.002, 0.15, 0.15, 0.01, 0.05, 0.05); osc('square', 180, t, t + 0.25, g); },
    coin() { if (!ctx) return; const t = ctx.currentTime; [0, 0.07].forEach((d, i) => { const g = ctx.createGain(); g.connect(out()); env(g, t + d, 0.001, 0.12, 0.15, 0.01, 0.05, 0.03); osc('square', [1319, 1976][i], t + d, t + d + 0.25, g); }); },
    cash() { if (!ctx) return; const t = ctx.currentTime; INST.bell(96, t + 0.08, 0.3, 0.25, out()); const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3000; f.connect(g); g.connect(out()); env(g, t, 0.003, 0.25, 0.08, 0.01, 0.04, 0.03); noise(t, 0.12, f); },
    success() { if (!ctx) return; const t = ctx.currentTime; [72, 76, 79, 84].forEach((m, i) => INST.bell(m, t + i * 0.08, 0.25, 0.14, out())); },
    fail() { if (!ctx) return; const t = ctx.currentTime; [67, 63, 58].forEach((m, i) => INST.pluck(m - 12, t + i * 0.13, 0.2, 0.12, out())); },
    task() { if (!ctx) return; const t = ctx.currentTime; INST.bell(84, t, 0.1, 0.1, out()); INST.bell(91, t + 0.07, 0.15, 0.08, out()); },
    star() { if (!ctx) return; const t = ctx.currentTime; [84, 88, 91, 96].forEach((m, i) => INST.bell(m, t + i * 0.05, 0.2, 0.08, out())); },
    chime() { // airport PA ding-dong
      if (!ctx) return; const t = ctx.currentTime; INST.bell(76, t, 0.6, 0.18, out()); INST.bell(72, t + 0.45, 0.9, 0.18, out());
    },
    victory() { if (!ctx) return; const t = ctx.currentTime;
      [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36], [76, 0.6], [79, 0.72], [84, 0.9]].forEach(([m, d]) => INST.bell(m, t + d, 0.4, 0.13, out()));
      [48, 55, 64, 67].forEach(m => INST.pad(m, t + 0.9, 1.2, 0.04, out())); INST.kick(t + 0.9, 0.3, out()); },
    jet(big) { // spool / taxi roar
      if (!ctx) return; const t = ctx.currentTime, dur = big ? 3.2 : 2.4;
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(big ? 2600 : 1800, t + dur * 0.7);
      f.connect(g); g.connect(out()); env(g, t, dur * 0.4, big ? 0.22 : 0.14, 0.3, 0.7, dur * 0.4, dur * 0.4); noise(t, dur + 1, f);
      const g2 = ctx.createGain(); g2.connect(out()); env(g2, t, dur * 0.5, 0.03, 0.2, 0.7, dur * 0.4, dur * 0.4);
      const o = osc('sawtooth', 120, t, t + dur + 1, g2); o.frequency.exponentialRampToValueAtTime(big ? 900 : 600, t + dur * 0.8);
    },
    prop() { // turboprop hum
      if (!ctx) return; const t = ctx.currentTime, dur = 2.6;
      const g = ctx.createGain(), am = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      f.connect(am); am.connect(g); g.connect(out()); env(g, t, 0.6, 0.16, 0.3, 0.8, 0.8, 1.2);
      osc('sawtooth', 72, t, t + dur + 1, f); osc('sawtooth', 109, t, t + dur + 1, f, 7);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 24; lg.gain.value = 0.5; am.gain.value = 0.5;
      l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + dur + 1);
    },
    beep(rev) { // tug beeps / reverse beeper
      if (!ctx) return; const t = ctx.currentTime;
      for (let i = 0; i < (rev ? 4 : 2); i++) { const g = ctx.createGain(); g.connect(out()); const s = t + i * (rev ? 0.5 : 0.18); env(g, s, 0.005, 0.08, 0.05, 0.9, 0.02, rev ? 0.25 : 0.09); osc('square', rev ? 1050 : 1400, s, s + 0.35, g); }
    },
    pump() { // fuel pump
      if (!ctx) return; const t = ctx.currentTime, dur = 1.4;
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.connect(g); g.connect(out());
      env(g, t, 0.15, 0.12, 0.2, 0.8, 0.3, dur); noise(t, dur + 0.5, f); const g2 = ctx.createGain(); g2.connect(out()); env(g2, t, 0.15, 0.03, 0.2, 0.8, 0.3, dur); osc('sawtooth', 55, t, t + dur + 0.5, g2);
    },
    conveyor() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 6; i++) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.connect(g); g.connect(out()); const s = t + i * 0.16; env(g, s, 0.002, 0.08, 0.04, 0.01, 0.02, 0.01); noise(s, 0.06, f); }
      const g2 = ctx.createGain(); g2.connect(out()); env(g2, t, 0.1, 0.035, 0.1, 0.8, 0.2, 0.9); osc('square', 82, t, t + 1.3, g2); },
    thud() { if (!ctx) return; const t = ctx.currentTime; INST.kick(t, 0.35, out()); const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; f.connect(g); g.connect(out()); env(g, t, 0.002, 0.2, 0.1, 0.01, 0.05, 0.03); noise(t, 0.15, f); },
    door() { if (!ctx) return; const t = ctx.currentTime; const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2000, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.3); f.connect(g); g.connect(out()); env(g, t, 0.01, 0.12, 0.25, 0.01, 0.05, 0.1); noise(t, 0.35, f); setTimeout(() => fx.thud(), 300); },
    bump() { if (!ctx) return; fx.thud(); const t = ctx.currentTime; const g = ctx.createGain(); g.connect(out()); env(g, t, 0.002, 0.12, 0.2, 0.01, 0.1, 0.1); const o = osc('square', 300, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(80, t + 0.3); },
    siren() { if (!ctx) return; const t = ctx.currentTime; const g = ctx.createGain(); g.connect(out()); env(g, t, 0.05, 0.07, 0.1, 0.9, 0.2, 1.6); const o = osc('triangle', 700, t, t + 2.1, g); for (let i = 0; i < 4; i++) { o.frequency.setValueAtTime(700, t + i * 0.45); o.frequency.linearRampToValueAtTime(1000, t + i * 0.45 + 0.22); } },
    whoosh() { if (!ctx) return; const t = ctx.currentTime; const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.25); f.connect(g); g.connect(out()); env(g, t, 0.05, 0.12, 0.15, 0.01, 0.05, 0.05); noise(t, 0.35, f); },
    review(good) { if (!ctx) return; const t = ctx.currentTime; (good ? [79, 84] : [64, 60]).forEach((m, i) => INST.epiano(m, t + i * 0.09, 0.2, 0.08, out())); }
  };
  function loop(kind, on) { // rain + ambience
    if (!ctx) return;
    if (kind === 'rain') {
      if (on && !rainNode) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(f); f.connect(g); g.connect(ambBus); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.09, ctx.currentTime, 0.8); s.start(); rainNode = { s, g }; }
      if (!on && rainNode) { const r = rainNode; rainNode = null; r.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => { try { r.s.stop(); } catch (e) {} }, 2000); }
    }
    if (kind === 'amb') {
      if (on && !ambNode) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 350; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(f); f.connect(g); g.connect(ambBus); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.05, ctx.currentTime, 1);
        const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 900; f2.Q.value = 0.6; const g2 = ctx.createGain(); g2.gain.value = 0.012; const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf; s2.loop = true; s2.connect(f2); f2.connect(g2); g2.connect(g); s.start(); s2.start(0.7); ambNode = { s, s2, g }; }
      if (!on && ambNode) { const r = ambNode; ambNode = null; r.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => { try { r.s.stop(); r.s2.stop(); } catch (e) {} }, 2000); }
    }
  }
  function play(name, a) { try { if (ctx && fx[name] && !st.mute) fx[name](a); } catch (e) {} }
  return { init, set, st, music, play, loop };
})();
