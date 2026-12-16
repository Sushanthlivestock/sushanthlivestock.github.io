// Mini-games. Each takes ctx = {el, cfg, t(pair), ui(key, vars), status(text), done(stars), A (audio), img}
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

export const GAMES = {
  berth(c) {
    const { el, t, ui } = c; let errors = 0, stage = 0;
    el.append(h('div', 'ticket', 'KAHANI EXPRESS · COACH S7 · BERTH 23 · SL'));
    const coach = h('div', 'coach'); el.append(coach);
    const types = ['LB', 'MB', 'UB', 'LB', 'MB', 'UB', 'SL', 'SU'];
    [9, 17, 25, 33].forEach(s => {
      const bay = h('div', 'bay');
      const order = [0, 3, 1, 4, 2, 5, 6, 7]; // inside pairs, then side
      order.forEach(o => {
        const n = s + o; const b = h('button', 'berth' + (o > 5 ? ' side' : ''), n); b.title = types[o];
        b.onclick = () => {
          if (stage) return;
          if (n === c.cfg.target) { b.classList.add('good'); c.A.blip('good'); stage = 1; c.status(ui('wellDone')); setTimeout(q2, 700); }
          else { errors++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); c.A.blip('bad'); c.status(ui('wrongTap', { n })); }
        };
        bay.append(b);
      });
      coach.append(bay);
    });
    const q2 = () => {
      coach.remove();
      el.append(h('div', 'gs', t(['Each bay: 1 lower, 2 middle, 3 upper, 4 lower, 5 middle, 6 upper, 7 side lower, 8 side upper. So what kind of berth is 23?', 'ప్రతి బేలో: 1 లోయర్, 2 మిడిల్, 3 అప్పర్, 4 లోయర్, 5 మిడిల్, 6 అప్పర్, 7 సైడ్ లోయర్, 8 సైడ్ అప్పర్. మరి 23 ఏ రకం బెర్త్?'])));
      const row = h('div', 'btnrow'); el.append(row);
      [[['Lower', 'లోయర్'], 0], [['Middle', 'మిడిల్'], 0], [['Upper', 'అప్పర్'], 0], [['Side lower', 'సైడ్ లోయర్'], 1]].forEach(([lab, ok]) => {
        const b = h('button', 'opt', t(lab)); row.append(b);
        b.onclick = () => {
          if (ok) { b.classList.add('good'); c.A.blip('win'); el.append(h('div', 'qfact', t(['Right! 23 is the 7th berth of the bay that starts at 17. Side lowers have a window all to themselves.', 'కరెక్ట్! 17 నుండి మొదలయ్యే బేలో 23 ఏడోది. సైడ్ లోయర్‌కి కిటికీ పూర్తిగా మీదే.']))); row.querySelectorAll('button').forEach(x => x.disabled = true); setTimeout(() => c.done(errors === 0 ? 3 : errors < 3 ? 2 : 1), 1600); }
          else { errors++; b.classList.add('bad'); b.disabled = true; c.A.blip('bad'); }
        };
      });
    };
    c.status(t(['Tap berth 23', 'బెర్త్ 23 నొక్కండి']));
  },

  memory(c) {
    const { el, t, ui } = c; let first = null, lock = false, moves = 0, found = 0;
    const cards = shuffle([...c.cfg.cards, ...c.cfg.cards].map((x, i) => ({ k: x[0], x })));
    const grid = h('div', 'mem'); el.append(grid);
    cards.forEach(cd => {
      const b = h('button', 'mc', `<div class="in"><div class="fa">✦</div><div class="ba"><b>${cd.x[0]}</b><small>${t([cd.x[1], cd.x[2]])}</small></div></div>`);
      b.onclick = async () => {
        if (lock || b.classList.contains('f')) return;
        b.classList.add('f'); c.A.blip();
        if (!first) { first = b; first.k = cd.k; return; }
        moves++; c.status(ui('moves', { n: moves }));
        if (first.k === cd.k) { b.classList.add('m'); first.classList.add('m'); first = null; found++; c.A.blip('good'); if (found === c.cfg.cards.length) { c.A.blip('win'); setTimeout(() => c.done(moves <= 14 ? 3 : moves <= 20 ? 2 : 1), 900); } }
        else { lock = true; await wait(800); b.classList.remove('f'); first.classList.remove('f'); first = null; lock = false; }
      };
      grid.append(b);
    });
    c.status(ui('moves', { n: 0 }));
  },

  quiz(c) {
    const { el, t, ui } = c; let i = 0, score = 0;
    const show = () => {
      el.innerHTML = ''; const q = c.cfg.qs[i]; let tried = false;
      c.status(ui('round', { n: i + 1, m: c.cfg.qs.length }));
      el.append(h('div', 'gt', t(q.q)));
      const row = h('div', 'btnrow'); el.append(row);
      shuffle(q.a.map((a, k) => ({ a, ok: k === 0 }))).forEach(o => {
        const b = h('button', 'opt', t(o.a)); row.append(b);
        b.onclick = () => {
          if (o.ok) {
            if (!tried) score++; c.qs = c.cfg.qs.length; b.classList.add('good'); c.A.blip('good'); row.querySelectorAll('button').forEach(x => x.disabled = true);
            el.append(h('div', 'qfact', '💡 ' + t(q.f)));
            const nx = h('button', 'big', t(['Next', 'తర్వాత'])); el.append(nx);
            nx.onclick = () => { i++; if (i < c.cfg.qs.length) show(); else c.done(Math.max(1, Math.round(score * 3 / c.cfg.qs.length))); };
          } else { tried = true; b.classList.add('bad'); b.disabled = true; c.A.blip('bad'); }
        };
      });
    };
    show();
  },

  slide(c) {
    const { el, ui } = c; let moves = 0; const N = 3;
    const box = h('div', 'slide'); el.append(box);
    let pos = [...Array(N * N).keys()]; // pos[tile] = cell; tile 8 is the hole
    let hole = N * N - 1;
    const adj = cell => [cell - N, cell + N, cell % N ? cell - 1 : -1, cell % N < N - 1 ? cell + 1 : -1].filter(x => x >= 0 && x < N * N);
    for (let k = 0, prev = -1; k < 160; k++) { const opts = adj(hole).filter(x => x !== prev); const pick = opts[Math.floor(Math.random() * opts.length)]; const tile = pos.indexOf(pick); pos[tile] = hole; prev = hole; hole = pick; }
    const tiles = [];
    for (let k = 0; k < N * N - 1; k++) {
      const d = h('div', 'tile', `<span>${k + 1}</span>`); d.style.backgroundImage = `url(${c.img})`;
      d.style.backgroundPosition = `${(k % N) * 50}% ${Math.floor(k / N) * 50}%`;
      d.onclick = () => move(k); box.append(d); tiles.push(d);
    }
    const draw = () => tiles.forEach((d, k) => { d.style.left = (pos[k] % N) * 33.333 + '%'; d.style.top = Math.floor(pos[k] / N) * 33.333 + '%'; });
    const move = k => {
      if (!adj(hole).includes(pos[k])) return;
      [pos[k], hole] = [hole, pos[k]]; moves++; c.status(ui('moves', { n: moves })); c.A.blip(); draw();
      if (tiles.every((_, j) => pos[j] === j)) { c.A.blip('win'); const full = h('div', 'tile'); full.style.cssText = `left:66.666%;top:66.666%;background-image:url(${c.img});background-position:100% 100%`; box.append(full); setTimeout(() => c.done(moves <= 60 ? 3 : moves <= 120 ? 2 : 1), 1100); }
    };
    draw(); c.status(ui('moves', { n: 0 }));
  },

  scramble(c) {
    const { el, t } = c; let i = 0, errors = 0;
    const words = c.cfg.words;
    const show = () => {
      el.innerHTML = ''; const w = words[i]; const tiles = t(w.w); const ans = [];
      c.status(t(['Word {n} of {m}', '{m}లో {n}వ పదం']).replace('{n}', i + 1).replace('{m}', words.length));
      el.append(h('div', 'hint', '🔎 ' + t(w.hint)));
      const a = h('div', 'scr-ans'); el.append(a);
      const pool = h('div', 'scr-pool'); el.append(pool);
      const all = shuffle([...tiles.map((x, k) => ({ x, k })), ...(t(w.extra || [[], []]) || []).map(x => ({ x, k: -1 }))]);
      all.forEach(o => {
        const b = h('button', 'lt', o.x); pool.append(b);
        b.onclick = () => {
          b.classList.add('used'); ans.push({ o, b }); const s = h('button', 'lt', o.x); a.append(s);
          s.onclick = () => { const j = ans.findIndex(z => z.o === o); ans.splice(j, 1); s.remove(); b.classList.remove('used'); };
          if (ans.length === tiles.length) {
            if (ans.map(z => z.o.x).join('') === tiles.join('')) { c.A.blip('good'); a.style.borderColor = '#2f6b3a'; setTimeout(() => { i++; if (i < words.length) show(); else { c.A.blip('win'); c.done(errors === 0 ? 3 : errors < 3 ? 2 : 1); } }, 800); }
            else { errors++; c.A.blip('bad'); a.classList.add('bad'); setTimeout(() => { a.innerHTML = ''; ans.length = 0; pool.querySelectorAll('.lt').forEach(x => x.classList.remove('used')); }, 600); }
          }
        };
      });
    };
    show();
  },

  sequence(c) {
    const { el, ui } = c; const FL = [['🤍', '#f4f1e6'], ['🌼', '#f2a33a'], ['🌹', '#c8323a'], ['🪷', '#e88fb4']];
    const grid = h('div', 'seq'); el.append(grid); const btns = [];
    FL.forEach(([e, col], k) => { const b = h('button', 'fl', e); b.style.background = col; grid.append(b); btns.push(b); b.onclick = () => press(k); });
    const lens = [3, 4, 5, 6]; let r = 0, seq = [], inp = [], busy = true, errors = 0;
    const lit = async k => { btns[k].classList.add('lit'); c.A.flower(k); await wait(420); btns[k].classList.remove('lit'); await wait(160); };
    const play = async () => { busy = true; inp = []; c.status(ui('watch')); await wait(600); for (const k of seq) await lit(k); busy = false; c.status(ui('yourTurn') + ' · ' + ui('round', { n: r + 1, m: lens.length })); };
    const round = () => { seq = Array.from({ length: lens[r] }, () => Math.floor(Math.random() * 4)); play(); };
    const press = async k => {
      if (busy) return; lit(k); inp.push(k);
      if (seq[inp.length - 1] !== k) { errors++; c.A.blip('bad'); c.status(ui('tryAgain')); busy = true; await wait(900); play(); return; }
      if (inp.length === seq.length) { busy = true; c.A.blip('good'); await wait(700); r++; if (r < lens.length) round(); else { c.A.blip('win'); c.done(errors === 0 ? 3 : errors <= 2 ? 2 : 1); } }
    };
    round(); c.debugSeq = () => ({ seq, busy });
  },

  timing(c) {
    const { el, ui, t } = c; let r = 0, hits = 0, x = 0, dir = 1, raf, running = true;
    const pour = h('div', 'pour', '<div class="tumbler"><div class="fill"></div></div>'); el.append(pour);
    const m = h('div', 'meter', '<div class="zone"></div><div class="needle"></div>'); el.append(m);
    const zone = m.querySelector('.zone'), nd = m.querySelector('.needle'), fill = pour.querySelector('.fill');
    const btn = h('button', 'big', ui('pourBtn')); btn.style.maxWidth = '260px'; el.append(btn);
    el.append(h('div', 'hint', ui('tapStop')));
    const setup = () => { const w = [22, 16, 11][r]; const s = 15 + Math.random() * (70 - w); zone.style.left = s + '%'; zone.style.width = w + '%'; zone.s = s; zone.w = w; c.status(ui('round', { n: r + 1, m: 3 })); };
    const speed = () => [0.9, 1.3, 1.8][r];
    let last = performance.now();
    const loop = now => { const dt = Math.min(50, now - last) / 16.7; last = now; if (running) { x += dir * speed() * dt; if (x > 100) { x = 100; dir = -1; } if (x < 0) { x = 0; dir = 1; } nd.style.left = x + '%'; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    btn.onclick = async () => {
      if (!running) return; running = false;
      const ok = x >= zone.s && x <= zone.s + zone.w;
      if (ok) { hits++; c.A.blip('good'); fill.style.height = (hits / 3 * 100) + '%'; c.status(t(['Perfect froth!', 'అద్భుతమైన నురుగు!'])); }
      else { c.A.blip('bad'); c.status(t(['Spilled a little!', 'కొంచెం ఒలికింది!'])); }
      await wait(900); r++;
      if (r < 3) { setup(); running = true; } else { cancelAnimationFrame(raf); c.A.blip('win'); c.done(Math.max(1, hits)); }
    };
    setup(); c.cleanup = () => cancelAnimationFrame(raf);
  },

  tracks(c) {
    const { el, t } = c; const N = 5; const N_ = 1, E = 2, S = 4, W = 8;
    const rot = (m, k) => { for (let i = 0; i < k; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
    // build a path: start row r0 from the west, walk each column vertically then east
    const r0 = Math.floor(Math.random() * N), cells = {}; let r = r0, enter = W;
    for (let col = 0; col < N; col++) {
      const target = col === N - 1 ? Math.floor(Math.random() * N) : Math.floor(Math.random() * N);
      const ser = [];
      if (target === r) ser.push([r, enter | E]);
      else {
        const vd = target > r ? S : N_; ser.push([r, enter | vd]);
        for (let rr = r + (target > r ? 1 : -1); rr !== target; rr += (target > r ? 1 : -1)) ser.push([rr, N_ | S]);
        ser.push([target, (target > r ? N_ : S) | E]);
      }
      ser.forEach(([rr, m]) => cells[rr * N + col] = m); r = target; enter = W;
      c.exitRow = target;
    }
    const grid = h('div', 'tracks'); grid.style.gridTemplateColumns = `repeat(${N},1fr)`; el.append(grid);
    el.append(h('div', 'hint', t(['Tap tiles to turn them. Join the green signal on the left to the station on the right.', 'టైల్స్ నొక్కి తిప్పండి. ఎడమ వైపు పచ్చ సిగ్నల్‌ని కుడి వైపు స్టేషన్‌కి కలపండి.'])));
    const tiles = [];
    let taps = 0;
    for (let i = 0; i < N * N; i++) {
      const base = cells[i] != null ? cells[i] : (Math.random() < 0.5 ? (N_ | S) : (N_ | E));
      const k = Math.floor(Math.random() * 4); const tile = { m: rot(base, k), base, onPath: cells[i] != null, ang: 0, el: h('button', 'tk') };
      tile.el.innerHTML = svgFor(tile.m); tiles.push(tile); grid.append(tile.el);
      tile.el.onclick = () => { tile.m = rot(tile.m, 1); tile.ang += 90; tile.el.querySelector('svg').style.transform = `rotate(${tile.ang}deg)`; taps++; c.A.blip(); check(); };
    }
    // markers
    const rowOf = rr => rr * N;
    tiles[rowOf(r0)].el.style.boxShadow = 'inset 6px 0 0 #2f9e44';
    tiles[rowOf(c.exitRow) + N - 1].el.style.boxShadow = 'inset -6px 0 0 #a8342a';
    function svgFor(m) {
      // draw track pieces from centre to each open side; geometry stays fixed and the svg rotates
      const seg = { 1: 'M50 50 L50 0', 2: 'M50 50 L100 50', 4: 'M50 50 L50 100', 8: 'M50 50 L0 50' };
      let p = '';
      [1, 2, 4, 8].forEach(b => { if (m & b) p += `<path d="${seg[b]}" stroke="#6b4a2a" stroke-width="26" stroke-linecap="round"/><path d="${seg[b]}" stroke="#9aa0a6" stroke-width="6" transform="translate(${b & 5 ? -9 : 0},${b & 10 ? -9 : 0})"/><path d="${seg[b]}" stroke="#9aa0a6" stroke-width="6" transform="translate(${b & 5 ? 9 : 0},${b & 10 ? 9 : 0})"/>`; });
      return `<svg viewBox="0 0 100 100">${p}</svg>`;
    }
    let solved = false;
    function check() {
      tiles.forEach(x => x.el.classList.remove('lit'));
      let rr = r0, col = 0, from = W, steps = 0;
      while (steps++ < 40) {
        if (col >= N) { if (rr === c.exitRow && !solved) { solved = true; c.A.blip('win'); c.status(t(['Line clear! Signal green.', 'లైన్ క్లియర్! సిగ్నల్ పచ్చ.'])); setTimeout(() => c.done(taps <= 22 ? 3 : taps <= 40 ? 2 : 1), 1000); } return; }
        if (rr < 0 || rr >= N || col < 0) return;
        const tl = tiles[rr * N + col]; if (!(tl.m & from)) return;
        tl.el.classList.add('lit');
        const out = tl.m & ~from; if (!out) return;
        if (out & E) { col++; from = W; } else if (out & W) { col--; from = E; } else if (out & S) { rr++; from = N_; } else if (out & N_) { rr--; from = S; }
      }
    }
    check(); c.status(t(['Connect the line', 'లైన్ కలపండి']));
    c.debugSolve = () => { tiles.forEach(x => { if (x.onPath) x.m = x.base; }); check(); };
  },

  match(c) {
    const { el, t } = c; let sel = null, errors = 0, done = 0; const P = c.cfg.pairs;
    const g = h('div', 'match'); el.append(g);
    const L = shuffle(P.map((p, i) => ({ i, s: p[0] }))), R = shuffle(P.map((p, i) => ({ i, s: t(p[1]) })));
    const lb = [], rb = [];
    for (let k = 0; k < P.length; k++) {
      const a = h('button', 'mt', L[k].s); a.i = L[k].i; a.side = 0; g.append(a); lb.push(a);
      const b = h('button', 'mt', R[k].s); b.i = R[k].i; b.side = 1; g.append(b); rb.push(b);
    }
    g.querySelectorAll('.mt').forEach(b => b.onclick = () => {
      if (!sel || sel.side === b.side) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); c.A.blip(); return; }
      if (sel.i === b.i) { sel.classList.replace('sel', 'done'); b.classList.add('done'); c.A.blip('good'); done++; sel = null; if (done === P.length) { c.A.blip('win'); setTimeout(() => c.done(errors === 0 ? 3 : errors <= 2 ? 2 : 1), 800); } }
      else { errors++; c.A.blip('bad'); const s = sel; s.classList.remove('sel'); b.classList.add('bad'); s.classList.add('bad'); setTimeout(() => { b.classList.remove('bad'); s.classList.remove('bad'); }, 400); sel = null; }
    });
    c.status(t(['Match each Malayalam word to its meaning', 'ప్రతి మలయాళ పదాన్ని దాని అర్థంతో జత చేయండి']));
  },

  cipher(c) {
    const { el, t } = c; let i = 0, errors = 0; const words = c.cfg.words;
    const enc = w => w.split('').map(ch => /[A-Z]/.test(ch) ? String.fromCharCode((ch.charCodeAt(0) - 65 + 1) % 26 + 65) : ch).join('');
    const show = () => {
      el.innerHTML = ''; const w = words[i];
      c.status(t(['Word {n} of {m}', '{m}లో {n}వ పదం']).replace('{n}', i + 1).replace('{m}', words.length));
      el.append(h('div', 'hint', t(['Thatha\'s guard code: every letter is written one step ahead in the alphabet (A→B, B→C…). Decode it.', 'తాతయ్య గార్డు కోడ్: ప్రతి అక్షరాన్ని ఆల్ఫాబెట్‌లో ఒక అడుగు ముందుది రాశారు (A→B, B→C…). డీకోడ్ చేయండి.'])));
      el.append(h('div', 'enc', enc(w.w)));
      const row = h('div', 'btnrow'); el.append(row);
      shuffle([w.w, ...w.x]).forEach(o => {
        const b = h('button', 'opt', o); row.append(b);
        b.onclick = () => {
          if (o === w.w) { b.classList.add('good'); c.A.blip('good'); row.querySelectorAll('button').forEach(x => x.disabled = true); setTimeout(() => { i++; if (i < words.length) show(); else { c.A.blip('win'); c.done(errors === 0 ? 3 : errors <= 2 ? 2 : 1); } }, 800); }
          else { errors++; b.classList.add('bad'); b.disabled = true; c.A.blip('bad'); }
        };
      });
    };
    show();
  },
};
