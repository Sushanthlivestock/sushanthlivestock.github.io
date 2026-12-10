// Sky Hub: Ground Operations - simulation + renderer
const G = (() => {
  const WW = 720, WH = 1290;
  const cv = document.getElementById('cv'), cx = cv.getContext('2d');
  let dpr = 1, VW = 0, VH = 0, cam = { s: 1, x: 0, y: 0 }, shake = 0;
  const IMG = {};
  const imgCache = {};
  let D = null, S = null, running = false, paused = false, last = 0;
  const parts = [], floaters = [];
  let groundCol = '#3b3e4a';

  // ---------- assets ----------
  function loadImg(key, src) {
    return new Promise(res => {
      if (IMG[key] && IMG[key].complete && IMG[key].naturalWidth) return res(IMG[key]);
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; IMG[key] = im;
    });
  }
  function loadCore(onProg) {
    const list = [['atr', 'img/spr/atr.webp'], ['a320', 'img/spr/a320.webp'], ['a321', 'img/spr/a321.webp'], ['wide', 'img/spr/wide.webp'],
      ['tug', 'img/spr/tug.webp'], ['fuel', 'img/spr/fuel.webp'], ['catering', 'img/spr/catering.webp'], ['belt', 'img/spr/belt.webp'],
      ['van', 'img/spr/van.webp'], ['stairs', 'img/spr/stairs.webp'], ['crew1', 'img/spr/crew1.webp'], ['crew2', 'img/spr/crew2.webp'],
      ['crew3', 'img/spr/crew3.webp'], ['crew4', 'img/spr/crew4.webp'], ['tree', 'img/spr/xmastree.webp']];
    let n = 0;
    return Promise.all(list.map(([k, s]) => loadImg(k, s).then(r => { n++; onProg && onProg(n / list.length); return r; })));
  }
  function loadBg(ap) {
    return loadImg('bg_' + ap.bg, 'img/bg/' + ap.bg + '.jpg').then(im => {
      if (im) {
        try { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.drawImage(im, im.width * 0.4, im.height - 30, 40, 20, 0, 0, 4, 4); const d = x.getImageData(1, 1, 1, 1).data; groundCol = `rgb(${d[0]},${d[1]},${d[2]})`; } catch (e) {}
      }
      return im;
    });
  }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function tinted(key, kind, hex) { // recolour sprite (livery tail / uniform vest)
    const base = IMG[key]; if (!base || !base.naturalWidth) return null;
    if (!hex) return base;
    const ck = key + kind + hex; if (imgCache[ck]) return imgCache[ck];
    const c = document.createElement('canvas'); c.width = base.naturalWidth; c.height = base.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(base, 0, 0);
    try {
      const id = x.getImageData(0, 0, c.width, c.height), d = id.data, [tr, tg, tb] = hexRgb(hex);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (kind === 'tail' && b > r + 40 && b > g + 25) { const l = Math.min(1.6, (r + g + b) / 3 / 90); d[i] = Math.min(255, tr * l); d[i + 1] = Math.min(255, tg * l); d[i + 2] = Math.min(255, tb * l); }
        if (kind === 'vest' && r > 170 && g > 60 && g < 175 && b < 100 && r - b > 110) { const l = r / 245; d[i] = Math.min(255, tr * l); d[i + 1] = Math.min(255, tg * l); d[i + 2] = Math.min(255, tb * l); }
      }
      x.putImageData(id, 0, 0);
    } catch (e) { return base; }
    imgCache[ck] = c; return c;
  }
  const DEF_TAIL = '#1f3fa8', DEF_VEST = '#ff7a1a';
  function planeImg(type) { const t = S && S.livery.tail; return tinted(PLANES[type].img, 'tail', t && t !== DEF_TAIL ? t : null); }
  function crewImg(k) { const v = S && S.livery.uniform; return tinted(k, 'vest', v && v !== DEF_VEST ? v : null); }

  // ---------- view ----------
  // phone portrait keeps the original fixed camera; wide screens (landscape, >= 900px) get a side panel,
  // mouse wheel zoom, drag to pan and sharper canvas scaling
  let wide = false;
  const view = { z: 1, px: 0, py: 0 };
  function isWideNow() { return window.innerWidth >= 900 && window.innerWidth > window.innerHeight; }
  function applyLayout() { const w = isWideNow(); document.documentElement.classList.toggle('wide', w); return w; }
  function panelW() { return Math.max(320, Math.min(420, VW * 0.28)); }
  function resize() {
    const was = wide; wide = applyLayout();
    const r = cv.getBoundingClientRect(), raw = window.devicePixelRatio || 1;
    VW = r.width; VH = r.height;
    if (wide) { dpr = Math.min(3, raw); const maxPx = 8.3e6; if (VW * VH * dpr * dpr > maxPx) dpr = Math.max(1, Math.sqrt(maxPx / (VW * VH))); }
    else dpr = Math.min(2, raw);
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    if (was !== wide) { view.z = 1; view.px = 0; view.py = 0; hideTip(); }
    if (wide) { layoutCam(); return; }
    const top = 112, bottom = 200, avail = Math.max(200, VH - top - bottom);
    const s = Math.min(VW / WW, avail / 860);
    cam.s = s; cam.x = (VW - WW * s) / 2;
    cam.y = top - 330 * s + Math.max(0, (avail - 860 * s) / 2);
  }
  function layoutCam() {
    const x1 = VW - panelW(), y0 = 108, y1 = VH - 8;
    const s0 = Math.max(0.2, Math.min(x1 / 760, (y1 - y0) / 880));
    view.z = clamp(view.z, 0.8, 2.6);
    view.px = clamp(view.px, -380, 380); view.py = clamp(view.py, -460, 460);
    cam.s = s0 * view.z;
    cam.x = x1 / 2 - (360 + view.px) * cam.s;
    cam.y = (y0 + y1) / 2 - (760 + view.py) * cam.s;
  }
  function zoomAt(mx, my, f) {
    const [wx, wy] = s2w(mx, my); view.z = clamp(view.z * f, 0.8, 2.6); layoutCam();
    const [sx, sy] = w2s(wx, wy); view.px += (sx - mx) / cam.s; view.py += (sy - my) / cam.s; layoutCam();
  }
  function resetView() { view.z = 1; view.px = 0; view.py = 0; if (wide) layoutCam(); }
  window.addEventListener('resize', resize);
  // a move between screens with different pixel density changes devicePixelRatio without a resize
  (function watchDpr() { try { const m = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)'); const fn = () => { resize(); watchDpr(); }; m.addEventListener ? m.addEventListener('change', fn, { once: true }) : m.addListener(fn); } catch (e) {} })();
  const w2s = (x, y) => [cam.x + x * cam.s, cam.y + y * cam.s];
  const s2w = (x, y) => [(x - cam.x) / cam.s, (y - cam.y) / cam.s];

  // ---------- layout ----------
  const STANDS = [{ x: 205, y: 560, br: 1 }, { x: 525, y: 600, br: 1 }, { x: 205, y: 830 }, { x: 525, y: 870 }];
  const CREW_HOME = { x: 70, y: 1040 };
  function homeSlot(k) { return { x: 70 + (k % 8) * 82, y: 1100 + Math.floor(k / 8) * 62 }; }

  // ---------- helpers ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hooks() { return window.UI || {}; }
  function say(k, txt) { hooks().allen && hooks().allen(txt || allenLine(k)); }

  // ---------- day setup ----------
  function makeDay(save) {
    S = save; const ap = AIRPORTS[S.airport], a = S.airport, d = S.day, easy = S.diff === 'easy';
    const fest = ap.fest[d] || null;
    const len = 170 + a * 12 + (fest ? 20 : 0);
    let n = 4 + Math.floor(a * 0.9) + Math.floor((d - 1) / 2);
    if (fest) n = Math.round(n * (fest === 'xmas' ? 1.6 : 1.4));
    if (a === 0 && d === 1) n = 4;
    const firstTut = !S.tutorialDone;
    const types = ['atr', 'a320']; if (a >= 1) types.push('a321'); if (a >= 3) types.push('a320', 'a321');
    const canWide = S.wideStand;
    const dests = Object.keys(CITIES).filter(c => c !== ap.code);
    const flights = [];
    const spread = len * 0.72;
    for (let i = 0; i < n; i++) {
      let type = pick(types); if (a >= 4 && canWide && Math.random() < 0.22) type = 'wide';
      let kind = 'pax';
      if (i > 0 && d >= 2 && Math.random() < 0.12 + a * 0.01) kind = 'cargo';
      if (fest && i > 0 && Math.random() < 0.35) kind = 'fest';
      const num = i < 9 ? (i + 1) * 101 : 100 + Math.floor(rnd(10, 899));
      const arr = i === 0 ? 2.5 : 6 + (i / (n - 1 || 1)) * spread + rnd(-4, 4);
      flights.push(mkFlight(num, type, kind, arr, pick(dests)));
    }
    if (d >= 2 && Math.random() < 0.55) { const f = pick(flights.slice(1)); if (f) { f.kind = 'vip'; } }
    const ev = { rain: false, fog: false, rainAt: 0, med: null, bags: [] };
    if (d >= 2 && !firstTut) {
      if (Math.random() < ap.rain) { ev.rain = true; ev.rainAt = rnd(0.1, 0.5) * len; }
      else if (Math.random() < ap.fog) ev.fog = true;
      if (d >= 3 && Math.random() < 0.35) ev.med = rnd(0.25, 0.6) * len;
      const nb = 1 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < nb; i++) ev.bags.push(rnd(0.15, 0.85) * len);
    }
    if (a === 0 && d === 1) ev.bags = [len * 0.6];
    const chal = dayChallenge(a, d, S.diff);
    D = {
      t: 0, len, flights, planes: [], queue: [], jobQ: [], veh: [], crew: [], bags: [], spills: [], ap, fest, ev, chal,
      tut: firstTut, speed: 1, sel: null, ended: false, ff: false, gpuFree: S.res.gpu, rainOn: false, lights: 0,
      st: { handled: 0, ontime: 0, late: 0, earned: 0, reviews: [], five: 0, bumps: 0, fastest: 999, bagsFound: 0, rested: 0, vipOn: 0, medOn: 0, cargo: 0 },
      idleT: 0, nextHint: 0, bumpCd: 0, shiftDone: false
    };
    if (firstTut) { flights[0].win = 999; flights[0].kind = 'pax'; flights[0].type = 'a320'; flights.forEach((f, i) => { if (i) f.arr += 25; }); }
    // vehicles
    let k = 0;
    ['tug', 'fuel', 'catering', 'belt', 'van', 'stairs'].forEach(type => { for (let i = 0; i < S.res[type]; i++) { const h = homeSlot(k++); D.veh.push({ type, x: h.x, y: h.y, home: h, st: 'idle', flip: false, path: null, job: null, stop: 0 }); } });
    for (let i = 0; i < S.res.crew; i++) D.crew.push({ id: i, x: CREW_HOME.x + (i % 4) * 16, y: CREW_HOME.y + Math.floor(i / 4) * 12, en: 100, st: 'idle', path: null, job: null, brk: 0, img: 'crew' + (1 + (i % 3)) });
    flights.forEach(f => f.dead = f.arr + f.win);
    return D;
  }
  function mkFlight(num, type, kind, arr, to) {
    const P = PLANES[type], easy = S.diff === 'easy';
    let win = (easy ? 135 : 92 - S.airport * 3) * (0.75 + P.dur * 0.25);
    if (kind === 'vip') win *= 0.9;
    if (kind === 'cargo') win *= 0.9;
    return { id: Math.random().toString(36).slice(2, 8), num: 'Allen ' + num, type, kind, arr, win, to, from: AIRPORTS[S.airport].code, st: 'sched', stand: -1, x: 0, y: 0, alt: 0, alpha: 1, flip: false, ph: 0, tasks: null, anim: null, parkedAt: 0, pushOff: 0, bird: false, bounce: 0 };
  }
  function taskList(f) {
    let ks = ['chocks', 'bridge', 'power', 'deboard', 'unload', 'fuel', 'catering', 'clean', 'load', 'board', 'doors', 'push', 'tower'];
    if (f.kind === 'cargo') ks = ['chocks', 'power', 'unload', 'fuel', 'load', 'doors', 'push', 'tower'];
    if (f.bird) ks.splice(ks.indexOf('fuel'), 0, 'inspect');
    const o = {}; ks.forEach(k => o[k] = { k, st: 'locked', p: 0, dur: TASKS[k].d * PLANES[f.type].dur, veh: null, crew: null, t0: 0 });
    return o;
  }
  function taskLabel(f, k) {
    if (k === 'bridge') return STANDS[f.stand] && STANDS[f.stand].br ? T('bridge') : T('stairs');
    if (f.kind === 'cargo' && k === 'unload') return T('cargoU');
    if (f.kind === 'cargo' && k === 'load') return T('cargoL');
    return T(k);
  }
  function standsOpen() { return Math.min(4, S.stands); }
  function standFree(i) { return !D.planes.some(p => p.stand === i && p.st !== 'gone'); }

  // ---------- flow ----------
  function refreshPhase(f) {
    const ks = Object.keys(f.tasks);
    while (true) {
      const cur = ks.filter(k => TASKS[k].ph === f.ph);
      if (cur.length && cur.every(k => f.tasks[k].st === 'done')) { f.ph++; if (f.ph > 4) break; continue; }
      if (!cur.length && f.ph <= 4) { f.ph++; continue; }
      break;
    }
    ks.forEach(k => {
      const t = f.tasks[k], def = TASKS[k];
      if (t.st === 'locked' && def.ph === f.ph && (!def.after || !f.tasks[def.after] || f.tasks[def.after].st === 'done')) t.st = 'ready';
    });
  }
  function request(f, k) {
    if (!f || !f.tasks) return 'no';
    const t = f.tasks[k]; if (!t) return 'no';
    if (t.st !== 'ready') return t.st;
    if (k === 'push' && D.spills.some(s => s.f === f)) { say('spill'); SFX.play('deny'); return 'spill'; }
    t.st = 'queued'; D.jobQ.push({ f, k });
    SFX.play('pop');
    dispatch();
    if (t.st === 'queued') { say('queue'); }
    return t.st;
  }
  function needs(k, f) {
    const r = TASKS[k].res.slice();
    if (k === 'bridge' && !(STANDS[f.stand] && STANDS[f.stand].br)) r.push('stairs');
    return r;
  }
  function freeCrew() {
    const c = D.crew.filter(c => c.st === 'idle' || (c.st === 'walk' && c.home)); if (!c.length) return null;
    c.sort((a, b) => b.en - a.en); return c[0];
  }
  function dispatch() {
    for (let i = 0; i < D.jobQ.length; i++) {
      const { f, k } = D.jobQ[i], t = f.tasks[k];
      if (f.st === 'gone' || t.st !== 'queued') { D.jobQ.splice(i--, 1); continue; }
      const rs = needs(k, f);
      const vt = rs.find(r => VEH[r] && r !== 'gpu');
      const v = vt ? (D.veh.find(v => v.type === vt && v.st === 'idle') || D.veh.find(v => v.type === vt && v.st === 'back')) : null;
      const needCrew = rs.includes('crew'), c = needCrew ? freeCrew() : null;
      const needGpu = rs.includes('gpu');
      if ((vt && !v) || (needCrew && !c) || (needGpu && D.gpuFree <= 0)) continue;
      D.jobQ.splice(i--, 1);
      startTask(f, k, v, c, needGpu);
    }
  }
  function svcPoint(f, type) {
    const P = PLANES[f.type], im = IMG[P.img], w = (im ? im.naturalWidth : 500) * P.scale, h = (im ? im.naturalHeight : 280) * P.scale;
    const o = (VEH[type] || VEH.fuel).off; return { x: f.x + o[0] * w, y: f.y + o[1] * h };
  }
  function crewPoint(f, k) {
    const P = PLANES[f.type], im = IMG[P.img], w = (im ? im.naturalWidth : 500) * P.scale, h = (im ? im.naturalHeight : 280) * P.scale;
    const m = { chocks: [0.3, 0.05], power: [0.34, -0.42], inspect: [0.1, 0.18] }[k] || [0, 0.2];
    return { x: f.x + m[0] * w, y: f.y + m[1] * h };
  }
  function mkPath(x0, y0, x1, y1, bend) {
    const cx = bend === 'v' ? x0 : x1, cy = bend === 'v' ? y1 : y0;
    let len = 0, px = x0, py = y0; for (let i = 1; i <= 12; i++) { const q = i / 12, x = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * cx + q * q * x1, y = (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * cy + q * q * y1; len += Math.hypot(x - px, y - py); px = x; py = y; }
    return { x0, y0, cx, cy, x1, y1, len: Math.max(1, len), q: 0 };
  }
  function pathPos(p, q) { return [(1 - q) * (1 - q) * p.x0 + 2 * (1 - q) * q * p.cx + q * q * p.x1, (1 - q) * (1 - q) * p.y0 + 2 * (1 - q) * q * p.cy + q * q * p.y1]; }
  function startTask(f, k, v, c, gpu) {
    const t = f.tasks[k]; t.t0 = D.t;
    t.st = 'go'; t.veh = v; t.crew = c; t.gpu = gpu;
    if (gpu) D.gpuFree--;
    if (c) { c.st = 'busy'; c.job = t; c.home = false; }
    if (v) {
      const rider = D.crew.find(x => x.rideV === v); if (rider) { rider.st = 'idle'; rider.hide = false; rider.rideV = null; rider.x = CREW_HOME.x + (rider.id % 4) * 16; rider.y = CREW_HOME.y + Math.floor(rider.id / 4) * 12; }
      const sp = svcPoint(f, v.type); v.st = 'go'; v.job = { f, k }; v.path = mkPath(v.x, v.y, sp.x, sp.y, 'v'); v.ride = c || null;
      if (c) { c.hide = true; }
      if (v.type === 'tug') SFX.play('beep'); else SFX.play('whoosh');
    } else if (c) {
      const cp = crewPoint(f, k); c.path = mkPath(c.x, c.y, cp.x, cp.y, 'h'); c.st = 'walk'; c.hide = false;
    } else { t.st = 'run'; onRun(f, k); }
  }
  function onRun(f, k) {
    if (k === 'fuel') SFX.play('pump');
    if (k === 'unload' || k === 'load') SFX.play('conveyor');
    if (k === 'doors') SFX.play('door');
    if (k === 'deboard' || k === 'board') SFX.play('chime');
    if (k === 'push') { SFX.play('beep', true); f.pushFrom = { x: f.x, y: f.y }; }
    if (k === 'board' && S.day >= 2 && !f.latePaxDone && Math.random() < 0.22 && !D.tut) { f.latePaxDone = true; hooks().latePax && hooks().latePax(f); }
  }
  function finishTask(f, k) {
    const t = f.tasks[k]; t.st = 'done'; t.p = 1;
    const c = t.crew, v = t.veh;
    const easy = S.diff === 'easy';
    if (c) { c.en = Math.max(0, c.en - (easy ? 4 : 8)); c.job = null; c.hide = false; if (c.en < 30) say('tired'); }
    if (v && !(v.type === 'stairs')) sendHome(v);
    else if (c && !v) walkHome(c);
    if (v && v.type === 'stairs' && c) walkHome(c);
    if (k === 'bridge' && !v) f.bridgeT = 0;
    if (k === 'cargo') {}
    if (k === 'unload' || k === 'load') SFX.play('thud');
    if (k === 'fuel' && !D.tut && Math.random() < (easy ? 0.05 : 0.12) && S.day >= 2) { const sp = svcPoint(f, 'fuel'); D.spills.push({ f, x: sp.x - 20, y: sp.y + 10, t0: D.t, cleaning: false }); say('spill'); hooks().banner && hooks().banner('⛽ Fuel spill!'); }
    if (k === 'doors') { // release stairs, gpu, chocks
      const st = f.tasks.bridge; if (st && st.veh) { sendHome(st.veh); st.veh = null; }
      const pw = f.tasks.power; if (pw && pw.gpu) { pw.gpu = false; D.gpuFree++; }
      f.bridgeOut = true;
    }
    if (k === 'push') { f.x = f.pushFrom.x - 46; f.y = f.pushFrom.y + 26; }
    if (k === 'tower') depart(f);
    SFX.play('task');
    addFloat(f.x, f.y - 70, '✓', '#7dffb0');
    refreshPhase(f);
    hooks().panel && hooks().panel();
  }
  function sendHome(v) { v.st = 'back'; v.path = mkPath(v.x, v.y, v.home.x, v.home.y, 'h'); v.job = null; if (v.ride) { const c = v.ride; v.ride = null; c.hide = true; c.st = 'ride'; c.rideV = v; } }
  function walkHome(c) { c.st = 'walk'; c.job = null; c.hide = false; c.path = mkPath(c.x, c.y, CREW_HOME.x + (c.id % 4) * 16, CREW_HOME.y + Math.floor(c.id / 4) * 12, 'v'); c.home = true; }

  function depart(f) {
    f.st = 'out'; f.outT = 0; f.flip = false;
    const P = PLANES[f.type]; f.type === 'atr' ? SFX.play('prop') : SFX.play('jet', true);
    const late = D.t > f.dead; const st = D.st; st.handled++;
    const ta = D.t - f.parkedAt; if (!late) st.fastest = Math.min(st.fastest, ta);
    let mult = { vip: 2.5, cargo: 1.8, med: 1.6, fest: 1.35, pax: 1 }[f.kind] || 1;
    let pay = 120000 * P.pay * mult * (1 + S.airport * 0.12);
    if (late) { pay *= 0.5; st.late++; S.stats.streak = 0; say('late'); SFX.play('fail'); }
    else {
      st.ontime++; S.stats.ontime++; S.stats.streak++; S.stats.bestStreak = Math.max(S.stats.bestStreak, S.stats.streak);
      const left = (f.dead - D.t) / f.win; if (left > 0.3) pay *= 1.2;
      if (f.kind === 'vip') { st.vipOn++; hooks().trophy && hooks().trophy('vip'); }
      if (f.kind === 'med') { st.medOn++; hooks().trophy && hooks().trophy('medic'); }
      say('good'); SFX.play('success');
      if (!S.album.includes('a01')) hooks().photo && hooks().photo('a01');
    }
    if (f.kind === 'cargo') { st.cargo++; S.stats.cargo++; if (S.stats.cargo >= 10) hooks().trophy && hooks().trophy('cargo'); }
    S.stats.flights++;
    if (S.stats.streak >= 10) hooks().trophy && hooks().trophy('streak10');
    hooks().trophy && hooks().trophy('first');
    pay = Math.round(pay / 1000) * 1000;
    st.earned += pay; S.cash += pay;
    coinBurst(f.x, f.y - 30, late ? 4 : 10);
    addFloat(f.x, f.y - 90, '+' + inr(pay), late ? '#ffb3b3' : '#ffe066', 1.3);
    review(f, late);
    if (D.sel === f) { D.sel = null; autoSelect(); }
    if (f === D.flights[0] && D.tut) { D.tut = false; S.tutorialDone = true; hooks().tutDone && hooks().tutDone(); }
    hooks().save && hooks().save();
    hooks().panel && hooks().panel();
  }
  function review(f, late) {
    let s;
    if (late) s = Math.random() < 0.6 ? 2 : (Math.random() < 0.5 ? 1 : 3);
    else s = Math.random() < (0.55 + (S.lounge ? 0.2 : 0) + (f.kind === 'vip' ? 0.1 : 0)) ? 5 : 4;
    if (f.latePax === 'wait') s = Math.min(5, s + 1);
    if (f.latePax === 'go') s = Math.max(1, s - 1);
    let txt = s >= 4 ? pick(REV_GOOD) : s === 3 ? pick(REV_OK) : pick(REV_BAD);
    if (D.fest && s >= 4 && Math.random() < 0.7) txt = pick(REV_FEST[D.fest]);
    D.st.reviews.push(s); if (s === 5) D.st.five++;
    S.rating = clamp(S.rating * 0.88 + s * 0.12, 0, 5);
    hooks().review && hooks().review({ s, txt, who: pick(NAMES), route: f.from + '→' + f.to });
  }
  function autoSelect() {
    const c = D.planes.filter(p => p.st === 'park').sort((a, b) => (a.dead - D.t) - (b.dead - D.t));
    D.sel = c.find(p => Object.values(p.tasks).some(t => t.st === 'ready')) || c[0] || null;
  }

  // ---------- update ----------
  function update(dt) {
    if (!D || D.ended) return;
    const easy = S.diff === 'easy';
    // fast-forward dead time
    const active = D.planes.some(p => p.st !== 'gone') || D.queue.length;
    const nextArr = D.flights.filter(f => f.st === 'sched').reduce((m, f) => Math.min(m, f.arr), 1e9);
    D.ff = !active && nextArr < 1e9 && nextArr - D.t > 2.5;
    const sdt = D.ff ? dt * 9 : dt;
    D.t += sdt;
    if (D.tut) D.len += sdt;
    if (D.tut) D.flights.forEach((f, i) => { if (i && f.st === 'sched') { f.arr += sdt; f.dead += sdt; } });
    // weather
    if (D.ev.rain && !D.rainOn && D.t >= D.ev.rainAt) { D.rainOn = true; SFX.loop('rain', true); say('rain'); hooks().banner && hooks().banner('🌧️ ' + T('rain')); }
    if (D.ev.fog && !D.fogShown) { D.fogShown = true; say('fog'); hooks().banner && hooks().banner('🌫️ ' + T('fog')); }
    // shift change
    if (!D.shiftDone && D.t > D.len * 0.5) { D.shiftDone = true; D.crew.forEach(c => c.en = Math.min(100, c.en + 35)); hooks().toast && hooks().toast('🔄 Shift change! Crew energy +35'); }
    // medical
    if (D.ev.med && D.t >= D.ev.med) {
      D.ev.med = null; const f = mkFlight(Math.floor(rnd(700, 799)), 'a320', 'med', D.t, pick(Object.keys(CITIES).filter(c => c !== D.ap.code)));
      f.win *= 0.85; f.dead = f.arr + f.win; f.from = f.to; f.to = D.ap.code; D.flights.push(f); SFX.play('siren'); say('medic'); hooks().banner && hooks().banner('🚑 Medical priority!');
    }
    // lost bags
    D.ev.bags = D.ev.bags.filter(bt => { if (D.t >= bt) { D.bags.push({ x: rnd(80, 640), y: rnd(700, 1040), t0: D.t, life: easy ? 22 : 15 }); say('bag'); SFX.play('pop'); return false; } return true; });
    D.bags = D.bags.filter(b => D.t - b.t0 < b.life);
    // spawn arrivals -> hold queue
    D.flights.forEach(f => { if (f.st === 'sched' && D.t >= f.arr) { f.st = 'hold'; D.queue.push(f); if (f.kind === 'vip') say('vip'); } });
    D.queue.sort((a, b) => (b.kind === 'med') - (a.kind === 'med') || a.arr - b.arr);
    for (let i = 0; i < standsOpen() && D.queue.length; i++) {
      if (!standFree(i)) continue;
      const f = D.queue[0]; if (f.type === 'wide' && !(S.wideStand && i === 1)) { const alt = D.queue.find(q => q.type !== 'wide'); if (!alt) continue; D.queue.splice(D.queue.indexOf(alt), 1); land(alt, i); continue; }
      D.queue.shift(); land(f, i);
    }
    if (D.queue.length && D.queue[0].arr < D.t - 6 && !D.holdSaid) { D.holdSaid = true; say('hold'); }
    // planes
    D.planes.forEach(f => {
      f.bounce = Math.max(0, f.bounce - dt * 3);
      if (f.st === 'in') {
        const a = f.anim; a.q = Math.min(1, a.q + sdt / a.d);
        const e = 1 - Math.pow(1 - a.q, 3); const [x, y] = pathPos(a.p, e); f.x = x; f.y = y; f.alt = Math.max(0, (1 - a.q * 1.6)) * 140; f.alpha = Math.min(1, a.q * 3);
        if (a.q >= 1) { f.st = 'park'; f.alt = 0; f.parkedAt = D.t; f.tasks = taskList(f); refreshPhase(f); if (f.bird) { say('bird'); hooks().banner && hooks().banner('🐦 Bird strike check'); } if (!D.sel) { D.sel = f; } f.bounce = 1; hooks().panel && hooks().panel(); }
      } else if (f.st === 'park') {
        Object.values(f.tasks).forEach(t => {
          if (t.st === 'run') {
            let mul = 1; if (t.crew && t.crew.en < 30) mul = 1.5; if (t.crew && t.crew.en <= 0) mul = 2;
            if (t.k === 'board' && f.latePax === 'wait') mul *= 1.5;
            t.p += sdt / (t.dur * mul);
            if (t.k === 'push' && f.pushFrom) { const q = Math.min(1, t.p); f.x = f.pushFrom.x - 46 * q; f.y = f.pushFrom.y + 26 * q; if (t.veh) { const sp = svcPoint(f, 'tug'); t.veh.x = sp.x; t.veh.y = sp.y; } }
            if (t.p >= 1) finishTask(f, t.k);
          }
        });
        if (!f.bridgeOut && f.tasks && f.tasks.bridge && (f.tasks.bridge.st === 'run' || f.tasks.bridge.st === 'done') && STANDS[f.stand].br) f.bridgeExt = Math.min(1, (f.bridgeExt || 0) + sdt * (f.bridgeOut ? -1.2 : 0.6));
        if (f.bridgeOut) f.bridgeExt = Math.max(0, (f.bridgeExt || 0) - sdt * 1.2);
      } else if (f.st === 'out') {
        f.outT += sdt; const q = f.outT / 3.2;
        f.x += sdt * (40 + 260 * q * q) * 1; f.y -= sdt * (22 + 140 * q * q); f.alt = Math.max(0, (q - 0.45)) * 160; f.alpha = clamp(1.6 - q * 1.6, 0, 1);
        if (q > 0.3) f.stand = -1;
        if (q >= 1) f.st = 'gone';
      }
    });
    D.planes = D.planes.filter(f => f.st !== 'gone');
    // vehicles
    const vs = (D.rainOn ? 0.7 : 1) * 230;
    D.veh.forEach(v => {
      if (v.stop > 0) { v.stop -= sdt; return; }
      if ((v.st === 'go' || v.st === 'back') && v.path) {
        const p = v.path; p.q = Math.min(1, p.q + sdt * vs / p.len); const [x, y] = pathPos(p, p.q);
        if (Math.abs(x - v.x) > 0.3) v.flip = x < v.x; v.x = x; v.y = y;
        if (p.q >= 1) {
          v.path = null;
          if (v.st === 'go') { v.st = 'work'; if (v.job && v.job.f) { const { f, k } = v.job; const t = f.tasks && f.tasks[k]; if (t && t.st === 'go') { t.st = 'run'; onRun(f, k); } } }
          else { v.st = 'idle'; v.flip = false; }
        }
      }
    });
    // crew
    D.crew.forEach(c => {
      if (c.st === 'break') { c.brk -= sdt; c.en = Math.min(100, c.en + sdt * 7); if (c.brk <= 0) { c.st = 'idle'; c.en = 100; } return; }
      if (c.st === 'ride') { const v = c.rideV; if (v) { c.x = v.x; c.y = v.y; if (v.st === 'idle') { c.st = 'idle'; c.hide = false; c.rideV = null; c.x = CREW_HOME.x + (c.id % 4) * 16; c.y = CREW_HOME.y + Math.floor(c.id / 4) * 12; } } return; }
      if (c.st === 'busy' && c.hide && c.job && c.job.veh) { c.x = c.job.veh.x; c.y = c.job.veh.y; }
      if (c.st === 'walk' && c.path) {
        const p = c.path; p.q = Math.min(1, p.q + sdt * 120 / p.len); const [x, y] = pathPos(p, p.q); c.flip = x < c.x; c.x = x; c.y = y; c.walkT = (c.walkT || 0) + sdt;
        if (p.q >= 1) {
          c.path = null;
          if (c.home) { c.home = false; c.st = 'idle'; }
          else { c.st = 'busy'; const t = c.job; if (t && t.st === 'go') { t.st = 'run'; const f = D.planes.find(pl => pl.tasks && pl.tasks[t.k] === t); if (f) onRun(f, t.k); } }
        }
      }
    });
    // bumps (normal only)
    D.bumpCd -= sdt;
    if (!easy && D.bumpCd <= 0) {
      const mv = D.veh.filter(v => (v.st === 'go' || v.st === 'back') && v.stop <= 0 && v.path && v.path.q > 0.08 && v.path.q < 0.92);
      for (let i = 0; i < mv.length; i++) for (let j = i + 1; j < mv.length; j++) {
        if (Math.hypot(mv[i].x - mv[j].x, mv[i].y - mv[j].y) < 22) {
          mv[i].stop = mv[j].stop = 1.2; D.bumpCd = 4; D.st.bumps++; S.rating = clamp(S.rating - 0.06, 0, 5); S.cash -= 5000;
          shake = 10; SFX.play('bump'); addFloat(mv[i].x, mv[i].y - 30, 'BUMP! −₹5,000', '#ff8080'); say('bump'); i = mv.length; break;
        }
      }
    }
    // spills cleaning
    D.spills.forEach(s => { if (s.cleaning && s.v && s.v.st === 'work') { s.p = (s.p || 0) + sdt / 3.5; if (s.p >= 1) { s.done = true; sendHome(s.v); SFX.play('task'); addFloat(s.x, s.y - 30, '✓ Clean!', '#7dffb0'); } } });
    D.spills = D.spills.filter(s => !s.done && D.planes.includes(s.f));
    dispatch();
    // idle hint
    const needy = D.planes.find(p => p.st === 'park' && Object.values(p.tasks).some(t => t.st === 'ready'));
    if (needy) { D.idleT += dt; if (D.idleT > (easy ? 6 : 10)) { D.idleT = 0; say('idle'); needy.bounce = 1; } } else D.idleT = 0;
    // end of day
    const allDone = D.flights.every(f => f.st === 'gone' || (f.st === 'out'));
    if ((allDone && D.planes.length === 0) || D.t > D.len + 60) endDay();
  }
  function land(f, i) {
    f.st = 'in'; f.stand = i; const s = STANDS[i];
    if (Math.random() < 0.1 && S.day >= 3 && !D.tut) f.bird = true;
    const sx = -220, sy = s.y + 360;
    f.anim = { q: 0, d: (D.ev.fog ? 5.2 : 3.6), p: mkPath(sx, sy, s.x, s.y, 'h') };
    f.anim.p.cx = (sx + s.x) / 2; f.anim.p.cy = (sy + s.y) / 2 + 10;
    f.x = sx; f.y = sy; D.planes.push(f);
    f.type === 'atr' ? SFX.play('prop') : SFX.play('jet');
  }
  function endDay() {
    if (D.ended) return; D.ended = true;
    D.flights.forEach(f => { if (f.st !== 'gone' && f.st !== 'out') { D.st.late++; } });
    SFX.loop('rain', false);
    say('end');
    hooks().dayEnd && hooks().dayEnd(D);
  }

  // ---------- input ----------
  function planeSize(f) { const P = PLANES[f.type], im = IMG[P.img]; return [(im ? im.naturalWidth : 500) * P.scale, (im ? im.naturalHeight : 280) * P.scale]; }
  function hitPlane(wx, wy) {
    return D.planes.filter(f => f.st === 'park' || f.st === 'in').filter(f => {
      const [w, h] = planeSize(f);
      const dx = (wx - f.x) / (w * 0.48), dy = (wy - f.y) / (h * 0.5); return dx * dx + dy * dy < 1 || (Math.abs(wx - f.x) < 80 && wy < f.y - h * 0.3 && wy > f.y - h * 0.5 - 40);
    }).sort((a, b) => b.y - a.y)[0];
  }
  function onTap(ev) {
    if (!running || paused || !D) return;
    SFX.init();
    const r = cv.getBoundingClientRect(); const [wx, wy] = s2w(ev.clientX - r.left, ev.clientY - r.top);
    // bags
    for (const b of D.bags) if (Math.hypot(wx - b.x, wy - b.y) < 46) {
      D.bags.splice(D.bags.indexOf(b), 1); D.st.bagsFound++; S.stats.bags = (S.stats.bags || 0) + 1; const bonus = 25000; S.cash += bonus; D.st.earned += bonus;
      coinBurst(b.x, b.y, 6); addFloat(b.x, b.y - 30, '🧳 +' + inr(bonus), '#ffe066'); SFX.play('cash'); S.rating = clamp(S.rating + 0.05, 0, 5);
      if (S.stats.bags >= 5) hooks().trophy && hooks().trophy('bags'); hooks().save && hooks().save(); return;
    }
    for (const s of D.spills) if (!s.cleaning && Math.hypot(wx - s.x, wy - s.y) < 50) {
      const v = D.veh.find(v => v.type === 'van' && v.st === 'idle');
      if (!v) { SFX.play('deny'); hooks().toast && hooks().toast('🧽 Cleaning van busy, try again in a moment'); return; }
      s.cleaning = true; s.v = v; v.st = 'go'; v.job = { spill: s }; v.path = mkPath(v.x, v.y, s.x + 10, s.y - 5, 'v'); SFX.play('pop'); return;
    }
    // planes (topmost by y)
    const hit = hitPlane(wx, wy);
    if (hit) { D.sel = hit; hit.bounce = 1; SFX.play('select'); hooks().panel && hooks().panel(); return; }
  }
  // touch and pen: select on touch, exactly as before. Mouse on a wide screen: drag pans, a click (no drag) selects.
  let drag = null;
  cv.addEventListener('pointerdown', ev => {
    if (wide && ev.pointerType === 'mouse') {
      if (ev.button !== 0) return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false };
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      return;
    }
    onTap(ev);
  });
  cv.addEventListener('pointermove', ev => {
    if (!wide || ev.pointerType !== 'mouse') return;
    if (drag && drag.id === ev.pointerId) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { drag.moved = true; cv.classList.add('drag'); hideTip(); }
      view.px -= dx / cam.s; view.py -= dy / cam.s; drag.x = ev.clientX; drag.y = ev.clientY; layoutCam();
      return;
    }
    hover(ev);
  });
  function endDrag(ev, click) {
    if (!drag || drag.id !== ev.pointerId) return;
    const was = drag; drag = null; cv.classList.remove('drag');
    try { cv.releasePointerCapture(ev.pointerId); } catch (e) {}
    if (click && !was.moved) onTap(ev);
  }
  cv.addEventListener('pointerup', ev => endDrag(ev, true));
  cv.addEventListener('pointercancel', ev => endDrag(ev, false));
  cv.addEventListener('pointerleave', () => { lastHover = null; if (!drag) hideTip(); });
  cv.addEventListener('wheel', ev => {
    if (!wide || !running || !D) return;
    ev.preventDefault();
    const r = cv.getBoundingClientRect(), d = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY;
    zoomAt(ev.clientX - r.left, ev.clientY - r.top, Math.exp(-clamp(d, -300, 300) * 0.0015)); hideTip();
  }, { passive: false });
  cv.addEventListener('dblclick', ev => { if (wide) { resetView(); ev.preventDefault(); } });
  // hover tooltip for aircraft, bags and spills
  const tip = document.getElementById('tip');
  function hideTip() { if (tip) tip.classList.add('hidden'); cv.classList.remove('hot'); }
  let lastHover = null, hoverT = 0;
  function hover(ev) {
    lastHover = { clientX: ev.clientX, clientY: ev.clientY };
    if (!tip || !running || !D || paused) { hideTip(); return; }
    const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, [wx, wy] = s2w(mx, my);
    let html = null;
    const bag = D.bags.find(b => Math.hypot(wx - b.x, wy - b.y) < 46);
    const spill = !bag && D.spills.find(s => !s.cleaning && Math.hypot(wx - s.x, wy - s.y) < 50);
    const f = !bag && !spill && hitPlane(wx, wy);
    if (bag) html = '🧳 <b>Lost bag</b><br>Click to return it (+' + inr(25000) + ')';
    else if (spill) html = '🛢️ <b>Spill on the apron</b><br>Click to send the cleaning van';
    else if (f) {
      const P = PLANES[f.type];
      html = '✈️ <b>' + f.num + '</b> → ' + f.to + '<br>' + P.name + (G_kindName(f) ? ' · ' + G_kindName(f) : '');
      if (f.st === 'in') html += '<br>🛬 Taxiing to the gate';
      else if (f.tasks) {
        const left = f.dead - D.t;
        html += '<br>' + T('ph' + Math.min(4, f.ph)) + (f.win > 900 ? '' : ' · ⏱ ' + (left < 0 ? 'late ' : '') + Math.ceil(Math.abs(left)) + 's');
        const ready = Object.values(f.tasks).filter(t => t.st === 'ready').map(t => TASKS[t.k].ic + ' ' + taskLabel(f, t.k));
        if (ready.length) html += '<br>👉 Ready: ' + ready.join(', ');
        if (D.sel !== f) html += '<br><span style="opacity:.75">Click to manage</span>';
      }
    }
    if (!html) { hideTip(); return; }
    tip.innerHTML = html; tip.classList.remove('hidden'); cv.classList.add('hot');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = mx + 16, y = my + 18; if (x + tw > VW - panelW() - 6) x = mx - tw - 12; if (y + th > VH - 6) y = my - th - 12;
    tip.style.left = Math.max(6, x) + 'px'; tip.style.top = Math.max(6, y) + 'px';
  }
  function G_kindName(f) { return { vip: '👑 VIP', cargo: '📦 Cargo', med: '🚑 Priority', fest: D.fest === 'xmas' ? '🎁 Holiday' : '🎉 Festival' }[f.kind] || ''; }

  // vehicle job completion for spills (vehicle arrives -> 'work')
  // ---------- effects ----------
  function coinBurst(wx, wy, n) {
    const [sx, sy] = w2s(wx, wy); const tgt = hooks().cashPos ? hooks().cashPos() : [VW / 2, 20];
    for (let i = 0; i < n; i++) parts.push({ kind: 'coin', x: sx, y: sy, vx: rnd(-160, 160), vy: rnd(-260, -80), t: 0, d: 0.5 + i * 0.05, tx: tgt[0], ty: tgt[1] });
    for (let i = 0; i < 10; i++) parts.push({ kind: 'spark', x: sx, y: sy, vx: rnd(-200, 200), vy: rnd(-200, 200), t: 0, life: 0.6, c: pick(['#ffe066', '#fff', '#7dffb0']) });
    setTimeout(() => { SFX.play('coin'); hooks().cashBounce && hooks().cashBounce(); }, 650);
  }
  function addFloat(wx, wy, txt, col, sc) { const [x, y] = w2s(wx, wy); floaters.push({ x, y, txt, col, t: 0, sc: sc || 1 }); }
  function stepFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.kind === 'coin') {
        if (p.t < p.d) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
        else { const k = Math.min(1, (p.t - p.d) * 2.4); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; if (Math.hypot(p.tx - p.x, p.ty - p.y) < 12 || p.t > p.d + 1.2) parts.splice(i, 1); }
      } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; if (p.t > p.life) parts.splice(i, 1); }
    }
    for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.t += dt; f.y -= 40 * dt; if (f.t > 1.6) floaters.splice(i, 1); }
    shake = Math.max(0, shake - dt * 30);
  }

  // ---------- render ----------
  function drawImg(im, x, y, w, h, flip, alpha) {
    if (!im) return; cx.save(); cx.globalAlpha = alpha == null ? 1 : alpha; cx.translate(x, y); if (flip) cx.scale(-1, 1); cx.drawImage(im, -w / 2, -h / 2, w, h); cx.restore();
  }
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function planeWH(f) { const P = PLANES[f.type], im = IMG[P.img]; return [(im ? im.naturalWidth : 500) * P.scale, (im ? im.naturalHeight : 280) * P.scale]; }
  let time = 0;
  function render() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (wide) { cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; }
    cx.fillStyle = '#0d1a33'; cx.fillRect(0, 0, VW, VH);
    if (!D) return;
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    cx.save(); cx.translate(cam.x + sx, cam.y + sy); cx.scale(cam.s, cam.s);
    // ground
    const bg = IMG['bg_' + D.ap.bg];
    if (wide) {
      cx.fillStyle = groundCol; cx.fillRect(-2400, -1200, WW + 4800, WH + 2600);
      if (bg && bg.naturalWidth) { // mirrored copies either side make a wider terminal and apron; dimmed so the working stands stand out
        cx.save(); cx.scale(-1, 1); cx.drawImage(bg, 0, 0, WW, WH); cx.restore();
        cx.save(); cx.translate(WW * 2, 0); cx.scale(-1, 1); cx.drawImage(bg, 0, 0, WW, WH); cx.restore();
        let g = cx.createLinearGradient(-WW, 0, 0, 0); g.addColorStop(0, 'rgba(6,16,40,0.42)'); g.addColorStop(0.7, 'rgba(6,16,40,0.26)'); g.addColorStop(1, 'rgba(6,16,40,0.06)'); cx.fillStyle = g; cx.fillRect(-WW, 0, WW, WH);
        g = cx.createLinearGradient(WW, 0, WW * 2, 0); g.addColorStop(0, 'rgba(6,16,40,0.06)'); g.addColorStop(0.3, 'rgba(6,16,40,0.26)'); g.addColorStop(1, 'rgba(6,16,40,0.42)'); cx.fillStyle = g; cx.fillRect(WW, 0, WW, WH);
        g = cx.createLinearGradient(0, WH - 60, 0, WH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, groundCol); cx.fillStyle = g; cx.fillRect(-WW, WH - 60, WW * 3, 60);
      }
    } else cx.fillStyle = groundCol, cx.fillRect(-400, -400, WW + 800, WH + 1200);
    if (bg && bg.naturalWidth) cx.drawImage(bg, 0, 0, WW, WH);
    // soft fade between bg and extension
    const gr = cx.createLinearGradient(0, WH - 60, 0, WH); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, groundCol); cx.fillStyle = gr; cx.fillRect(0, WH - 60, WW, 60);
    // service road + depot
    cx.fillStyle = 'rgba(255,255,255,0.05)'; cx.fillRect(0, 1060, WW, 200);
    cx.strokeStyle = 'rgba(255,214,60,0.55)'; cx.lineWidth = 3; cx.setLineDash([18, 14]); cx.beginPath(); cx.moveTo(0, 1066); cx.lineTo(WW, 1066); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = 'rgba(255,255,255,0.75)'; cx.font = '900 16px system-ui'; cx.fillText('GSE DEPOT', 590, 1090);
    // crew room
    rr(22, 1000, 96, 52, 10); cx.fillStyle = '#e8edf5'; cx.fill(); cx.fillStyle = '#ff7a1a'; cx.fillRect(22, 1000, 96, 12); cx.fillStyle = '#123'; cx.font = '900 13px system-ui'; cx.fillText('CREW ☕', 36, 1036);
    // festival decorations (back layer)
    drawFestBack();
    // stands
    for (let i = 0; i < 4; i++) {
      const s = STANDS[i], open = i < standsOpen();
      cx.save(); cx.globalAlpha = open ? 1 : 0.35;
      cx.strokeStyle = '#ffd23a'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(s.x - 150, s.y + 88); cx.lineTo(s.x + 120, s.y - 66); cx.stroke();
      cx.lineWidth = 3; cx.beginPath(); cx.moveTo(s.x + 70, s.y - 80); cx.lineTo(s.x + 150, s.y - 30); cx.stroke();
      const free = open && standFree(i);
      rr(s.x - 150, s.y + 70, 54, 30, 8); cx.fillStyle = free ? `rgba(47,191,113,${0.75 + 0.25 * Math.sin(time * 4)})` : '#1d2a44'; cx.fill();
      cx.fillStyle = '#fff'; cx.font = '900 17px system-ui'; cx.fillText((S.wideStand && i === 1 ? 'W' : 'G') + (i + 1), s.x - 140, s.y + 92);
      if (!open) { cx.font = '900 24px system-ui'; cx.fillText('🔒', s.x - 15, s.y + 10); }
      cx.restore();
    }
    // spills
    D.spills.forEach(s => {
      cx.save(); cx.globalAlpha = 0.85 - (s.p || 0) * 0.8; cx.fillStyle = '#2b1d4d'; cx.beginPath(); cx.ellipse(s.x, s.y, 46, 20, 0, 0, 7); cx.fill();
      const g = cx.createLinearGradient(s.x - 40, s.y, s.x + 40, s.y); ['#ff4df0', '#4dd2ff', '#9dff6b', '#ffd23a'].forEach((c, i) => g.addColorStop(i / 3, c)); cx.globalAlpha *= 0.45; cx.fillStyle = g; cx.beginPath(); cx.ellipse(s.x, s.y, 36, 13, 0, 0, 7); cx.fill(); cx.restore();
      if (!s.cleaning) { cx.strokeStyle = '#ff4d4d'; cx.lineWidth = 4; cx.beginPath(); cx.arc(s.x, s.y, 42 + 6 * Math.sin(time * 6), 0, 7); cx.stroke(); cx.fillStyle = '#fff'; cx.font = '900 16px system-ui'; cx.textAlign = 'center'; cx.fillText('TAP', s.x, s.y + 6); cx.textAlign = 'left'; }
    });
    // build sorted drawables
    const ds = [];
    D.planes.forEach(f => ds.push({ y: f.y, f }));
    D.veh.forEach(v => ds.push({ y: v.y + 6, v }));
    D.crew.forEach(c => { if (!c.hide && c.st !== 'ride' && c.st !== 'break') ds.push({ y: c.y + 8, c }); });
    D.bags.forEach(b => ds.push({ y: b.y, b }));
    ds.sort((a, b) => a.y - b.y);
    // selection ring under selected plane
    if (D.sel && D.planes.includes(D.sel)) { const f = D.sel, [w, h] = planeWH(f); cx.save(); cx.strokeStyle = `rgba(90,220,255,${0.6 + 0.3 * Math.sin(time * 5)})`; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(f.x, f.y + 10, w * 0.5, h * 0.42, -0.5, 0, 7); cx.stroke(); cx.restore(); }
    ds.forEach(d => { if (d.f) drawPlane(d.f); else if (d.v) drawVeh(d.v); else if (d.c) drawCrew(d.c); else if (d.b) drawBag(d.b); });
    // jet bridges
    D.planes.forEach(f => { if (f.st === 'park' && STANDS[f.stand] && STANDS[f.stand].br && f.bridgeExt > 0) drawBridge(f); });
    drawFestFront();
    // labels
    D.planes.forEach(f => drawLabel(f));
    D.veh.forEach(v => { if (v.st === 'work' && v.job && v.job.f) { const t = v.job.f.tasks[v.job.k]; if (t) ring(v.x, v.y - 44, 13, t.p, '#53e08b', TASKS[v.job.k].ic); } if (v.job && v.job.spill && v.st === 'work') ring(v.x, v.y - 44, 13, v.job.spill.p || 0, '#53e08b', '🧽'); });
    D.crew.forEach(c => { if (c.st === 'busy' && !c.hide && c.job && c.job.st === 'run') ring(c.x, c.y - 52, 12, c.job.p, '#53e08b', TASKS[c.job.k].ic); });
    D.planes.forEach(f => { if (f.st === 'park') Object.values(f.tasks).forEach(t => { if (t.st === 'run' && !t.veh && !t.crew) ring(f.x - 30, f.y - 20, 14, t.p, '#4dc3ff', TASKS[t.k].ic); }); });
    cx.restore();
    // weather overlays (screen)
    if (D.rainOn) { cx.strokeStyle = 'rgba(190,215,255,0.45)'; cx.lineWidth = 1.3; cx.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 97 + time * 420) % (VW + 100)) - 50, y = ((i * 173 + time * 900) % (VH + 40)) - 20; cx.moveTo(x, y); cx.lineTo(x - 5, y + 16); } cx.stroke(); cx.fillStyle = 'rgba(20,40,80,0.16)'; cx.fillRect(0, 0, VW, VH); }
    if (D.ev.fog) { const g = cx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, 'rgba(230,235,240,0.55)'); g.addColorStop(0.6, 'rgba(220,225,232,0.25)'); g.addColorStop(1, 'rgba(220,225,232,0.1)'); cx.fillStyle = g; cx.fillRect(0, 0, VW, VH); }
    if (D.fest === 'xmas') drawSnow();
    // particles
    parts.forEach(p => {
      if (p.kind === 'coin') { const r = 9; const g = cx.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, r); g.addColorStop(0, '#fff7b0'); g.addColorStop(0.5, '#ffc61a'); g.addColorStop(1, '#b87500'); cx.fillStyle = g; cx.beginPath(); cx.ellipse(p.x, p.y, r * Math.abs(Math.cos(p.t * 9)) + 2, r, 0, 0, 7); cx.fill(); }
      else { cx.globalAlpha = 1 - p.t / p.life; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, 3, 0, 7); cx.fill(); cx.globalAlpha = 1; }
    });
    floaters.forEach(f => { const a = Math.min(1, 2 - f.t * 1.2); const sc = f.sc * (f.t < 0.15 ? 0.6 + f.t * 2.7 : 1); cx.save(); cx.globalAlpha = Math.max(0, a); cx.font = `900 ${Math.round(20 * sc)}px system-ui`; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = '#0b1530'; cx.strokeText(f.txt, f.x, f.y); cx.fillStyle = f.col; cx.fillText(f.txt, f.x, f.y); cx.restore(); });
    if (D.ff) { cx.fillStyle = 'rgba(0,0,0,0.35)'; rr(VW / 2 - 70, VH * 0.42, 140, 40, 20); cx.fill(); cx.fillStyle = '#fff'; cx.font = '900 18px system-ui'; cx.textAlign = 'center'; cx.fillText('⏩ Next flight…', VW / 2, VH * 0.42 + 27); cx.textAlign = 'left'; }
  }
  function drawPlane(f) {
    const P = PLANES[f.type], im = planeImg(f.type); if (!im) return;
    const [w, h] = planeWH(f); const b = 1 + Math.sin(f.bounce * Math.PI) * 0.06 * f.bounce;
    // shadow
    cx.save(); cx.globalAlpha = 0.28 * f.alpha * (1 - Math.min(0.7, f.alt / 200)); cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(f.x + 8, f.y + 20 + f.alt * 0.1, w * 0.42, h * 0.22, -0.5, 0, 7); cx.fill(); cx.restore();
    const sc = 1 + f.alt / 600;
    drawImg(im, f.x, f.y - f.alt, w * b * sc, h * b * sc, f.flip, f.alpha);
    // chocks / gpu
    if (f.st === 'park' && f.tasks) {
      if (f.tasks.chocks && f.tasks.chocks.st === 'done' && !f.bridgeOut) { cx.fillStyle = '#ffd23a'; const p = crewPoint(f, 'chocks'); cx.fillRect(p.x - 10, p.y - 4, 8, 6); cx.fillRect(p.x + 4, p.y - 4, 8, 6); }
      const pw = f.tasks.power; if (pw && pw.gpu && (pw.st === 'run' || pw.st === 'done')) { const p = crewPoint(f, 'power'); rr(p.x - 14, p.y - 12, 28, 18, 4); cx.fillStyle = '#ffcc00'; cx.fill(); cx.fillStyle = '#333'; cx.fillRect(p.x - 10, p.y - 8, 20, 4); cx.strokeStyle = '#222'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x, p.y - 12); cx.quadraticCurveTo(p.x - 20, p.y - 30, p.x - 30, p.y - 14); cx.stroke(); }
    }
  }
  function drawVeh(v) {
    const im = IMG[VEH[v.type].img]; if (!im || !im.naturalWidth) return;
    const s = VEH[v.type].s * 0.85, w = im.naturalWidth * s, h = im.naturalHeight * s;
    const moving = v.st === 'go' || v.st === 'back';
    cx.save(); cx.globalAlpha = 0.25; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(v.x + 4, v.y + h * 0.3, w * 0.42, h * 0.18, 0, 0, 7); cx.fill(); cx.restore();
    const bob = moving ? Math.sin(time * 22 + v.x) * 1 : 0;
    drawImg(im, v.x, v.y - h * 0.1 + bob, w, h, v.flip);
    if (moving && v.type === 'tug' || (v.st === 'work' && v.type === 'tug')) { cx.fillStyle = `rgba(255,170,0,${0.5 + 0.5 * Math.sin(time * 12)})`; cx.beginPath(); cx.arc(v.x + (v.flip ? 6 : -6), v.y - h * 0.48, 5, 0, 7); cx.fill(); }
    if (v.stop > 0) { cx.font = '900 20px system-ui'; cx.fillText('💥', v.x - 10, v.y - h * 0.5); }
  }
  function drawCrew(c) {
    const im = crewImg(c.img); if (!im) return;
    const s = 0.42, w = (im.width || im.naturalWidth) * s, h = (im.height || im.naturalHeight) * s;
    const walk = c.st === 'walk'; const bob = walk ? Math.abs(Math.sin((c.walkT || 0) * 12)) * 3 : 0;
    cx.save(); cx.globalAlpha = 0.25; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(c.x, c.y + h * 0.45, w * 0.4, 4, 0, 0, 7); cx.fill(); cx.restore();
    drawImg(im, c.x, c.y - bob, w, h, c.flip);
    if (santa()) { const hx = c.x + (c.flip ? 2 : -2), hy = c.y - h * 0.5 - bob + 4; cx.fillStyle = '#e0202e'; cx.beginPath(); cx.moveTo(hx - 9, hy + 3); cx.lineTo(hx + 9, hy + 3); cx.lineTo(hx + 12, hy - 12); cx.closePath(); cx.fill(); cx.fillStyle = '#fff'; cx.fillRect(hx - 10, hy + 1, 20, 4); cx.beginPath(); cx.arc(hx + 12, hy - 12, 3, 0, 7); cx.fill(); }
    if (c.en < 30) { cx.font = '14px system-ui'; cx.fillText('😓', c.x + 6, c.y - h * 0.5); }
  }
  function santa() { return (S && S.livery.santa) || (D && D.fest === 'xmas'); }
  function drawBag(b) {
    const life = 1 - (D.t - b.t0) / b.life; const y = b.y - Math.abs(Math.sin(time * 4)) * 8;
    cx.save(); cx.globalAlpha = 0.6; cx.strokeStyle = '#ffe066'; cx.lineWidth = 3; cx.beginPath(); cx.arc(b.x, b.y, 30 + 4 * Math.sin(time * 6), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life); cx.stroke(); cx.restore();
    cx.font = '34px system-ui'; cx.textAlign = 'center'; cx.fillText('🧳', b.x, y + 12); cx.font = '14px system-ui'; cx.fillText('✨', b.x + 20, y - 14); cx.textAlign = 'left';
  }
  function drawBridge(f) {
    const s = STANDS[f.stand], [w, h] = planeWH(f), door = { x: f.x + 0.2 * w, y: f.y - 0.22 * h };
    const base = { x: s.x + 150, y: s.y - 175 }; const e = f.bridgeExt;
    const ex = base.x + (door.x - base.x) * e, ey = base.y + (door.y - base.y) * e;
    cx.save(); cx.lineCap = 'round';
    cx.strokeStyle = 'rgba(0,0,0,0.25)'; cx.lineWidth = 26; cx.beginPath(); cx.moveTo(base.x + 6, base.y + 14); cx.lineTo(ex + 6, ey + 14); cx.stroke();
    cx.strokeStyle = '#c9d3df'; cx.lineWidth = 22; cx.beginPath(); cx.moveTo(base.x, base.y); cx.lineTo(ex, ey); cx.stroke();
    cx.strokeStyle = '#eef3f8'; cx.lineWidth = 12; cx.beginPath(); cx.moveTo(base.x, base.y - 4); cx.lineTo(ex, ey - 4); cx.stroke();
    cx.fillStyle = '#7d8a99'; cx.fillRect(ex - 6, ey - 2, 12, 22);
    cx.fillStyle = '#e9eef4'; rr(base.x - 16, base.y - 16, 32, 30, 6); cx.fill();
    cx.restore();
  }
  function ring(x, y, r, p, col, ic) {
    cx.save(); cx.fillStyle = 'rgba(10,20,45,0.8)'; cx.beginPath(); cx.arc(x, y, r + 4, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,0.18)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke();
    cx.strokeStyle = col; cx.beginPath(); cx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p, 0, 1)); cx.stroke();
    if (ic) { cx.font = `${Math.round(r * 1.1)}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(ic, x, y + 1); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; }
    cx.restore();
  }
  function drawLabel(f) {
    if (f.st !== 'park' && f.st !== 'in') return;
    const [w, h] = planeWH(f); const x = f.x, y = f.y - h * 0.5 - 18 - f.alt;
    const left = f.dead - D.t, frac = clamp(left / f.win, 0, 1);
    const col = f.win > 900 ? '#53e08b' : frac > 0.5 ? '#53e08b' : frac > 0.22 ? '#ffd23a' : '#ff5a5a';
    const txt = f.num + ' → ' + f.to; cx.font = '900 15px system-ui'; const tw = cx.measureText(txt).width;
    const sel = D.sel === f;
    cx.save(); rr(x - tw / 2 - 12, y - 14, tw + 24 + 30, 28, 14); cx.fillStyle = sel ? '#1f6dff' : 'rgba(8,22,55,0.85)'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = sel ? '#bfe0ff' : 'rgba(255,255,255,0.3)'; cx.stroke();
    cx.fillStyle = '#fff'; cx.fillText(txt, x - tw / 2, y + 5);
    const badge = { vip: '👑', cargo: '📦', med: '🚑', fest: D.fest === 'xmas' ? '🎁' : '🎉' }[f.kind]; if (badge) { cx.font = '16px system-ui'; cx.fillText(badge, x - tw / 2 - 30, y + 6); }
    if (f.win < 900) ring(x + tw / 2 + 18, y, 10, frac, col, '');
    // needs-action marker
    if (f.st === 'park' && Object.values(f.tasks).some(t => t.st === 'ready')) { const by = y - 30 - Math.abs(Math.sin(time * 5)) * 8; cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.arc(x, by, 12, 0, 7); cx.fill(); cx.fillStyle = '#5b2500'; cx.font = '900 17px system-ui'; cx.textAlign = 'center'; cx.fillText('!', x, by + 6); cx.textAlign = 'left'; }
    cx.restore();
  }
  function drawFestBack() {
    if (!D.fest) return;
    const cols = D.fest === 'xmas' ? ['#ff3b3b', '#3bff6b', '#ffd23a', '#4db8ff'] : D.fest === 'diwali' ? ['#ffb300', '#ff7a00', '#ffd23a'] : ['#ff4fa3', '#ffd23a', '#4dd2ff'];
    // string lights over apron edge
    for (let k = 0; k < 2; k++) {
      const y0 = 455 + k * 4; cx.strokeStyle = '#2a2a2a'; cx.lineWidth = 2; cx.beginPath();
      for (let x = 0; x <= WW; x += 10) { const y = y0 + Math.sin(x / 60 * Math.PI) * 14; x ? cx.lineTo(x, y) : cx.moveTo(x, y); } if (k === 0) cx.stroke();
      if (k === 0) for (let i = 0, x = 6; x < WW; x += 24, i++) { const y = y0 + Math.sin(x / 60 * Math.PI) * 14 + 5; const on = Math.sin(time * 4 + i) > -0.3; cx.fillStyle = cols[i % cols.length]; cx.globalAlpha = on ? 1 : 0.35; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); if (on) { cx.globalAlpha = 0.25; cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
    }
    if (D.fest === 'xmas') { // big star in sky
      const x = 600, y = 70, r = 26 + Math.sin(time * 3) * 2; cx.save(); cx.shadowColor = '#ffe066'; cx.shadowBlur = 30; cx.fillStyle = '#ffe066'; cx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; cx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } cx.closePath(); cx.fill(); cx.restore();
    }
    if (D.fest === 'sankranti') { for (let i = 0; i < 5; i++) { const x = (i * 160 + time * 18) % (WW + 80) - 40, y = 60 + i * 28 + Math.sin(time * 2 + i) * 10; cx.save(); cx.translate(x, y); cx.rotate(Math.sin(time + i) * 0.3); cx.fillStyle = cols[i % 3]; cx.beginPath(); cx.moveTo(0, -16); cx.lineTo(12, 0); cx.lineTo(0, 18); cx.lineTo(-12, 0); cx.closePath(); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, 18); cx.quadraticCurveTo(8, 40, -4, 60); cx.stroke(); cx.restore(); } }
  }
  function drawFestFront() {
    if (!D.fest) return;
    if (D.fest === 'xmas') { const im = IMG.tree; if (im && im.naturalWidth) { [[40, 470], [684, 500], [670, 1030]].forEach(([x, y]) => drawImg(im, x, y, 62, 111)); } }
    if (D.fest === 'diwali') { for (let i = 0; i < 9; i++) { const x = 40 + i * 80, y = 1062; cx.fillStyle = '#b5551d'; cx.beginPath(); cx.ellipse(x, y, 10, 5, 0, 0, 7); cx.fill(); cx.fillStyle = `rgba(255,${180 + 40 * Math.sin(time * 9 + i)},40,1)`; cx.beginPath(); cx.ellipse(x, y - 8, 4, 8 + Math.sin(time * 11 + i), 0, 0, 7); cx.fill(); } }
  }
  const snow = Array.from({ length: 40 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.5, v: 0.03 + Math.random() * 0.05 }));
  function drawSnow() { cx.fillStyle = 'rgba(255,255,255,0.85)'; snow.forEach(p => { const y = ((p.y + time * p.v) % 1) * VH, x = (p.x * VW + Math.sin(time + p.y * 10) * 12); cx.beginPath(); cx.arc(x, y, p.s, 0, 7); cx.fill(); }); }

  // ---------- loop ----------
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    time += dt;
    if (running && !paused && D) { const sp = D.speed; for (let i = 0; i < sp; i++) update(dt); }
    stepFx(dt);
    if (wide && lastHover && !drag && (hoverT += dt) > 0.25) { hoverT = 0; hover(lastHover); }
    if (running) render();
    hooks().tick && hooks().tick(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  resize();

  return {
    loadCore, loadBg, makeDay, request, taskLabel, STANDS,
    get D() { return D; }, get S() { return S; }, set S(v) { S = v; },
    start() { running = true; paused = false; resize(); },
    stop() { running = false; },
    pause(p) { paused = p; }, get paused() { return paused; }, get running() { return running; },
    setSpeed(s) { if (D) D.speed = s; },
    restBreak(c) { if (c.st !== 'idle') return false; c.st = 'break'; c.brk = 12; D.st.rested++; S.stats.breaks = (S.stats.breaks || 0) + 1; return true; },
    latePaxChoice(f, ch) { f.latePax = ch; if (ch === 'go' && f.tasks.board && f.tasks.board.st === 'run') f.tasks.board.p = Math.max(f.tasks.board.p, 0.95); },
    screenOf: w2s, planeWH, resize, coinBurstScreen(x, y, n) { const [wx, wy] = s2w(x, y); coinBurst(wx, wy, n); },
    clearImgCache() { for (const k in imgCache) delete imgCache[k]; },
    tinted, IMG,
    get wide() { return wide; }, zoom(f) { if (wide) zoomAt((VW - panelW()) / 2, (108 + VH) / 2, f); }, resetView, hideTip
  };
})();
