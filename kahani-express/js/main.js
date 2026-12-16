import { Cloud, checkName, errText } from './cloud.js';
import { UI, WHO } from './i18n.js';
import { INTRO, ST1 } from './story1.js';
import { ST2, ENDINGS } from './story2.js';
import { GAMES } from './games.js';
import { Audio } from './audio.js';

const STATIONS = [...ST1, ...ST2];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app');
const VERSION = 1;
const SET_KEY = 'kahani_settings';
const settings = Object.assign({ lang: 0, music: true, sfx: true }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } })());
const saveSettings = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {} };
let L = settings.lang;
let S = null; // game state

const t = p => (p && (p[L] || p[0])) || '';
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : k === 'name' ? playerName() : m));
const ui = (k, v) => fill(t(UI[k]), v);
const playerName = () => (Cloud.user && Cloud.user.name) || (L ? 'ప్రయాణికుడు' : 'Traveller');
const img = n => `img/${n}.webp`;
const wait = ms => new Promise(r => setTimeout(r, ms));

function newState() {
  return { v: VERSION, phase: 'intro', st: 0, step: 0, kind: 0, flags: {}, stars: {}, cards: [], started: Date.now(), playMs: 0, ending: null, lang: L };
}

/* ---------------- save ---------------- */
let saveTm;
function save(force) {
  if (!S) return;
  S.lang = L;
  Cloud.save(S, force).then(ok => { if (ok) flashSave(true); });
  flashSave(false);
}
function flashSave(cloud) {
  const d = $('#saveDot'); d.textContent = cloud ? ui('saved') : ui('savedLocal'); d.classList.remove('hidden');
  clearTimeout(saveTm); saveTm = setTimeout(() => d.classList.add('hidden'), 1600);
}
let lastTick = Date.now();
setInterval(() => { const n = Date.now(); if (S && !document.hidden && S.phase !== 'title') S.playMs += n - lastTick; lastTick = n; }, 5000);
const hideSave = () => { if (S) { S.playMs += Date.now() - lastTick; lastTick = Date.now(); Cloud.save(S, true); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) hideSave(); else lastTick = Date.now(); });
window.addEventListener('pagehide', hideSave);
window.addEventListener('beforeunload', hideSave);

/* ---------------- i18n paint ---------------- */
function paintLang() {
  document.body.classList.toggle('te', L === 1);
  document.documentElement.lang = L ? 'te' : 'en';
  $$('[data-i]').forEach(e => { e.innerHTML = ui(e.dataset.i); });
  $('#btnLang').textContent = L ? 'English' : 'తెలుగు';
  $('#mLang').textContent = ui('lang');
  $('#mMusic').textContent = ui('music', { v: ui(settings.music ? 'on' : 'off') });
  $('#mSfx').textContent = ui('sfx', { v: ui(settings.sfx ? 'on' : 'off') });
  $('#btnSound').textContent = settings.music || settings.sfx ? '🔊' : '🔇';
  paintAccount(); paintTitle(); paintHud();
}
function setLang(v) { L = v; settings.lang = v; saveSettings(); paintLang(); if (S) { save(); rerenderCurrent(); } }

/* ---------------- screens ---------------- */
function show(id, on = true) { $(id).classList.toggle('hidden', !on); }
function closeModals() { ['#auth', '#game', '#card', '#diary', '#menu'].forEach(m => show(m, false)); }
async function fadeTo(fn) { app.classList.add('fading'); await wait(450); await fn(); await wait(50); app.classList.remove('fading'); }
function toast(msg) { const e = $('#toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(e.tm); e.tm = setTimeout(() => e.classList.remove('on'), 1800); }

function setBg(name) {
  const a = $('#bg'), b = $('#bg2'); const cur = a.classList.contains('on') ? a : b.classList.contains('on') ? b : null;
  const nxt = cur === a ? b : a; const src = img(name);
  if (cur && cur.getAttribute('src') === src) return;
  nxt.onload = () => { nxt.classList.add('on'); if (cur) cur.classList.remove('on'); };
  nxt.src = src; if (nxt.complete && nxt.naturalWidth) nxt.onload();
}
function preload(names) { names.forEach(n => { const i = new Image(); i.src = img(n); }); }

/* ---------------- title ---------------- */
function paintTitle() {
  const has = !!(S && (S.phase !== 'intro' || S.step > 0));
  $('#btnContinue').classList.toggle('hidden', !has);
  $('#btnContinue').textContent = ui('cont');
  $('#btnNew').textContent = has ? ui('newj') : ui('start'); $('#btnNew').classList.toggle('alt', has);
  $('#btnAccount').textContent = Cloud.user ? ui('signOut') : ui('signIn');
}
function paintAccount() {
  const line = Cloud.user ? (Cloud.online ? ui('signedAs', { n: Cloud.user.name }) : ui('offline')) : ui('guestLine');
  $('#acctLine').textContent = line; $('#mAcct').textContent = line;
}
function toTitle() {
  closeModals(); ['#hud', '#dlg', '#window', '#board', '#map', '#ending', '#credits'].forEach(x => show(x, false));
  show('#title'); paintTitle(); Audio.setMode('quiet');
}

/* ---------------- auth ---------------- */
let authMode = 'in';
function openAuth() {
  authMode = 'in'; paintAuth(); $('#aErr').textContent = ''; show('#auth');
  setTimeout(() => $('#aName').focus(), 50);
}
function paintAuth() {
  $('#tabIn').classList.toggle('on', authMode === 'in'); $('#tabUp').classList.toggle('on', authMode === 'up');
  $('#aGo').textContent = authMode === 'in' ? ui('signIn') : ui('create');
  $('#aPw').autocomplete = authMode === 'in' ? 'current-password' : 'new-password';
}
async function doAuth() {
  const n = $('#aName').value, pw = $('#aPw').value, err = $('#aErr');
  const ce = checkName(n); if (ce) { err.textContent = L ? (TE_ERR[ce] || ce) : ce; return; }
  if (pw.length < 6) { err.textContent = ui('pwShort'); return; }
  const btn = $('#aGo'); btn.disabled = true; btn.textContent = ui('wait'); err.textContent = '';
  try {
    if (authMode === 'up') {
      if (S) Cloud.save(S); // carry guest progress
      await Cloud.create(n, pw);
    } else await Cloud.signIn(n, pw);
    S = migrate(Cloud.load()) || S;
    show('#auth', false); paintLang(); toast(ui('signedAs', { n: Cloud.user.name }).split('·')[0]);
  } catch (e) { const m = errText(e); err.textContent = L ? (TE_ERR[m] || m) : m; }
  btn.disabled = false; paintAuth();
}
const TE_ERR = {
  'That name is already taken. If it is yours (from another of our games), use Sign in instead.': 'ఆ పేరు ఇప్పటికే ఉంది. అది మీదే అయితే (మా ఇతర ఆటల నుండి), సైన్ ఇన్ వాడండి.',
  'Name or password is wrong.': 'పేరు లేదా పాస్‌వర్డ్ తప్పు.', 'Too many tries. Please wait a minute.': 'చాలా ప్రయత్నాలు. ఒక నిమిషం ఆగండి.',
  'Password needs at least 6 characters.': 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.',
  'No internet right now. You can play as guest; progress stays on this device.': 'ఇప్పుడు ఇంటర్నెట్ లేదు. గెస్ట్‌గా ఆడొచ్చు; ప్రోగ్రెస్ ఈ పరికరంలోనే ఉంటుంది.',
  'Please enter your name.': 'దయచేసి మీ పేరు రాయండి.', 'Use only letters, numbers and spaces.': 'అక్షరాలు, అంకెలు, స్పేస్ మాత్రమే (ఇంగ్లీష్‌లో).', 'Name must be 3 to 16 characters.': 'పేరు 3 నుండి 16 అక్షరాలు ఉండాలి.',
};
function migrate(d) { if (!d || typeof d !== 'object' || !d.phase) return null; return Object.assign(newState(), d); }

/* ---------------- HUD ---------------- */
function paintHud() {
  if (!S) return; const st = STATIONS[Math.min(S.st, STATIONS.length - 1)];
  $('#hudStation').textContent = S.phase === 'intro' ? 'Kahani Express' : `${S.st + 1}/10 · ${t(st.name)}`;
  $('#hudClock').textContent = '🕰 ' + (S.phase === 'intro' ? '21:30' : st.time);
  $('#hudKind b').textContent = S.kind;
}

/* ---------------- dialogue engine ---------------- */
let dlgState = null;
function nodeOk(n) { if (n && !Array.isArray(n)) { if (n.if && !S.flags[n.if]) return false; if (n.not && S.flags[n.not]) return false; } return true; }
const nodeOf = n => Array.isArray(n) ? n : n.d;
function whoInfo(w) {
  if (w === 'n') return { name: '', p: null, narr: true };
  if (w[0] === '@') { const [en, te] = w.slice(1).split('|'); return { name: L ? te || en : en, p: null }; }
  const o = WHO[w]; return o ? { name: t(o.n), p: o.p } : { name: w, p: null };
}
function runNodes(nodes, startStep, onDone) {
  dlgState = { nodes, i: startStep, onDone, typing: false };
  show('#dlg'); nextNode();
}
function nextNode() {
  const d = dlgState; if (!d) return;
  while (d.i < d.nodes.length && !nodeOk(d.nodes[d.i])) d.i++;
  S.step = d.i; save();
  if (d.i >= d.nodes.length) { show('#dlg', false); const f = d.onDone; dlgState = null; f(); return; }
  const n = nodeOf(d.nodes[d.i]);
  if (n[0] === '?') showChoices(n); else showLine(n[0], n[1 + L] || n[1]);
}
function showLine(who, text, after) {
  const box = $('#dlg'), info = whoInfo(who);
  box.classList.toggle('narr', !!info.narr); box.classList.toggle('nop', !info.p); box.classList.remove('choosing');
  box.querySelector('.who').textContent = info.name;
  if (info.p) box.querySelector('.pt img').src = img(info.p);
  box.querySelector('.choices').innerHTML = '';
  const el = box.querySelector('.txt'); const full = fill(text);
  box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  let i = 0; box.classList.add('typing'); dlgState.typing = true; dlgState.after = after || null;
  clearInterval(dlgState.tm);
  const chars = [...full];
  dlgState.finish = () => { clearInterval(dlgState.tm); el.textContent = full; box.classList.remove('typing'); dlgState.typing = false; };
  dlgState.tm = setInterval(() => { i += 2; el.textContent = chars.slice(0, i).join(''); if (i >= chars.length) dlgState.finish(); }, 22);
}
function advance() {
  const d = dlgState; if (!d || $('#dlg').classList.contains('choosing')) return;
  if (d.typing) { d.finish(); return; }
  Audio.blip();
  if (d.after) { const f = d.after; d.after = null; f(); return; }
  d.i++; nextNode();
}
function showChoices(n) {
  const box = $('#dlg'); box.classList.add('choosing'); box.classList.add('nop'); box.classList.remove('narr');
  box.querySelector('.who').textContent = L ? 'మీరు ఏం చేస్తారు?' : 'What do you do?';
  box.querySelector('.txt').textContent = '';
  const wrap = box.querySelector('.choices'); wrap.innerHTML = '';
  n.slice(1).forEach((o, k) => {
    const b = document.createElement('button'); b.className = 'ch'; b.innerHTML = `<span class="tag">${k + 1}</span>`; b.append(fill(o[L] || o[0]));
    b.onclick = e => { e.stopPropagation(); pick(o); }; wrap.append(b);
  });
}
function pick(o) {
  const d = dlgState; const [, , k, flag, rw, ren, rte] = o;
  if (flag) S.flags[flag] = 1;
  if (k) { S.kind += k; toast(ui('kindUp', { n: k })); Audio.blip('good'); paintHud(); }
  d.i++; S.step = d.i; save();
  $('#dlg').classList.remove('choosing');
  showLine(rw, L ? rte || ren : ren, () => nextNode());
}
$('#dlg .box').addEventListener('click', advance);
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') doAuth(); return; }
  if (!$('#dlg').classList.contains('hidden') && $('#game').classList.contains('hidden') && $('#menu').classList.contains('hidden') && $('#diary').classList.contains('hidden')) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); }
    const n = parseInt(e.key); if (n >= 1 && n <= 3) { const b = $$('#dlg .ch')[n - 1]; if (b) b.click(); }
  }
  if (e.key === 'Escape') closeModals();
});

/* ---------------- phases ---------------- */
function rerenderCurrent() {
  // re-show the current line in the new language without losing position
  if (dlgState) { const i = dlgState.i; dlgState.i = i; nextNode(); }
  if (!$('#map').classList.contains('hidden')) renderMap();
  if (!$('#card').classList.contains('hidden') && S.phase === 'postcard') openPostcard();
  if (!$('#game').classList.contains('hidden') && S.phase === 'game') openGame();
  if (!$('#ending').classList.contains('hidden')) openEnding();
  paintHud();
}
function enter(phase, step = 0) {
  S.phase = phase; S.step = step; save(); paintHud(); closeModals();
  ['#map', '#ending', '#credits', '#title'].forEach(x => show(x, false));
  const st = STATIONS[S.st];
  app.classList.toggle('night', !!st && st.tod === 'night');
  if (phase === 'intro') {
    show('#window', false); show('#board', false); show('#hud'); setBg('intro_letter'); Audio.setMode('quiet');
    runNodes(INTRO, step, () => fadeTo(() => { S.st = 0; enter('map'); }));
  } else if (phase === 'map') {
    stopSpotter(); show('#motes', false); show('#rain', false); show('#dlg', false); show('#window', false); show('#board', false); show('#hud', false); show('#map'); renderMap(); Audio.setMode('quiet');
    preload([STATIONS[S.st] ? STATIONS[S.st].img : 'end_golden']);
  } else if (phase === 'travel') {
    show('#board', false); show('#hud'); const w = $('#window');
    w.className = 'tod-' + (st.ttod || travelTod(S.st)); show('#window'); startSpotter(travelTod(S.st) === 'night'); startEvents(st); Audio.setMode('train'); if (step === 0) Audio.horn();
    preload([st.img]);
    runNodes(st.travel, step, async () => {
      toast(ui('arriving', { s: t(st.name) })); w.classList.add('slow'); Audio.horn(); await wait(1800);
      fadeTo(() => enter('scene'));
    });
  } else if (phase === 'scene') {
    stopSpotter(); show('#window', false); show('#hud'); setBg(st.img); Audio.setMode('station'); if (step === 0) Audio.chime();
    const b = $('#board'); b.querySelector('.b1').textContent = st.board[0]; b.querySelector('.b2').textContent = st.board[1]; b.querySelector('.b3').textContent = st.board[2];
    show('#board'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(b.tm); b.tm = setTimeout(() => show('#board', false), 6500);
    show('#rain', st.id === 'palakkad'); show('#motes', ['dawn', 'morning', 'night', 'dusk'].includes(st.tod));
    runNodes(st.scene, step, () => enter('game'));
  } else if (phase === 'game') {
    show('#board', false); show('#motes', false); show('#rain', false); openGame();
  } else if (phase === 'postcard') {
    openPostcard();
  } else if (phase === 'ending') {
    openEnding();
  }
}
function travelTod(i) { const prev = STATIONS[i - 1], cur = STATIONS[i]; return prev && prev.tod === 'night' && cur.tod !== 'night' ? 'dawn' : cur.tod === 'noon' ? 'noon' : cur.tod; }

/* ---------------- window spotter ---------------- */
const SPOT = { day: [['🦚', 'peacock', 'నెమలి'], ['🐄', 'cow', 'ఆవు'], ['🐐', 'goats', 'మేకలు'], ['🦜', 'parrot', 'చిలుక'], ['🛕', 'temple', 'గుడి'], ['🦅', 'kite', 'గద్ద'], ['🐃', 'buffalo', 'గేదె'], ['🚜', 'tractor', 'ట్రాక్టర్']], night: [['🏮', 'lamp', 'దీపం'], ['🦉', 'owl', 'గుడ్లగూబ'], ['🔥', 'bonfire', 'చలిమంట'], ['🌠', 'shooting star', 'తోకచుక్క']] };
let spotTm = null;
function startSpotter(night) {
  stopSpotter();
  const w = $('#window'); let first = !S.spots;
  const spawn = () => {
    if ($('#window').classList.contains('hidden')) return;
    const list = night ? SPOT.night : SPOT.day, it = list[Math.floor(Math.random() * list.length)];
    const b = document.createElement('button'); b.className = 'spot'; b.textContent = it[0];
    b.style.top = (night && it[0] === '🌠' ? 18 + Math.random() * 10 : 44 + Math.random() * 18) + '%';
    const dur = 5 + Math.random() * 3; b.style.animationDuration = dur + 's';
    b.onclick = e => {
      e.stopPropagation(); if (b.dataset.got) return; b.dataset.got = 1; S.spots = (S.spots || 0) + 1; save();
      b.classList.add('got'); Audio.blip('good'); toast(`👀 ${L ? it[2] : it[1]} +1 · ${ui('spots')}: ${S.spots}`);
      setTimeout(() => b.remove(), 500);
    };
    w.insertBefore(b, w.querySelector('.frame')); setTimeout(() => b.remove(), dur * 1000 + 200);
    if (first) { first = false; setTimeout(() => toast(ui('spotHint')), 600); }
    spotTm = setTimeout(spawn, 4500 + Math.random() * 5000);
  };
  spotTm = setTimeout(spawn, 2500);
}
function stopSpotter() { clearTimeout(spotTm); evTm.forEach(clearTimeout); evTm = []; $$('#window .spot').forEach(e => e.remove()); $('#window').classList.remove('onbridge', 'pass'); }
let evTm = [];
const BRIDGES = { vijayawada: 1, nellore: 1, ernakulam: 1, renigunta: 0 };
function startEvents(st) {
  const w = $('#window');
  if (BRIDGES[st.id]) evTm.push(setTimeout(() => { w.classList.add('onbridge'); Audio.bridge(true); evTm.push(setTimeout(() => { w.classList.remove('onbridge'); Audio.bridge(false); }, 5200)); }, 6000));
  evTm.push(setTimeout(() => { w.classList.add('pass'); Audio.whoosh(); evTm.push(setTimeout(() => w.classList.remove('pass'), 3000)); }, BRIDGES[st.id] ? 16000 : 9000 + Math.random() * 5000));
}

/* ---------------- mini game ---------------- */
let curGame = null;
function openGame() {
  const st = STATIONS[S.st], g = st.game; show('#game');
  if (curGame && curGame.cleanup) curGame.cleanup();
  $('#gTitle').textContent = t(g.title); $('#gSub').textContent = t(g.sub);
  const body = $('#gBody'); body.innerHTML = ''; $('#gStatus').textContent = '';
  let finished = false;
  curGame = {
    el: body, cfg: g, t, ui, A: Audio, img: img(st.img),
    status: s => $('#gStatus').textContent = s,
    done: stars => { if (finished) return; finished = true; S.stars[st.id] = Math.max(S.stars[st.id] || 0, stars); enter('postcard'); },
  };
  $('#gSkip').onclick = () => curGame.done(0);
  GAMES[g.type](curGame);
}

/* ---------------- postcard ---------------- */
function openPostcard() {
  const st = STATIONS[S.st]; const c = $('#card'); show('#card');
  c.querySelector('.pc-img img').src = img(st.img);
  c.querySelector('.stamp').textContent = st.postcard.stamp;
  c.querySelector('.pc-t').textContent = t(st.postcard.title);
  c.querySelector('.pc-f').textContent = t(st.postcard.fact);
  const s = S.stars[st.id] || 0; c.querySelector('.pc-stars').textContent = '★'.repeat(s) + '☆'.repeat(3 - s);
  if (!S.cards.includes(st.id)) { S.cards.push(st.id); save(); Audio.blip('win'); }
  c.querySelector('.postcard').style.animation = 'none'; void c.offsetWidth; c.querySelector('.postcard').style.animation = '';
  $('#pcGo').onclick = () => fadeTo(() => {
    if (S.st >= 9) enter('ending');
    else { S.st++; enter('map'); }
  });
}

/* ---------------- map ---------------- */
const LL = { secunderabad: [78.50, 17.43, 'l'], kazipet: [79.50, 17.97, 'r'], vijayawada: [80.62, 16.52, 'r'], ongole: [80.05, 15.50, 'r'], nellore: [79.99, 14.44, 'r'], renigunta: [79.51, 13.64, 'l'], katpadi: [79.14, 12.97, 'r'], salem: [78.15, 11.66, 'r'], palakkad: [76.65, 10.78, 'r'], ernakulam: [76.29, 9.98, 'l'] };
const P = (lon, lat) => [((lon - 72.8) * 85).toFixed(1), ((19.95 - lat) * 85).toFixed(1)];
const COAST = [[72.4, 25], [72.8, 19.95], [72.85, 19.0], [73.05, 18.0], [73.3, 17.0], [73.8, 15.5], [74.1, 14.8], [74.5, 13.9], [74.85, 12.9], [75.35, 11.87], [75.78, 11.25], [75.92, 10.78], [76.25, 9.95], [76.33, 9.5], [76.6, 8.9], [76.95, 8.5], [77.54, 8.08], [78.15, 8.8], [78.9, 9.15], [79.3, 9.28], [78.95, 9.6], [79.3, 10.2], [79.85, 10.3], [79.85, 10.77], [79.83, 11.93], [80.15, 12.6], [80.29, 13.08], [80.32, 13.6], [80.15, 14.45], [80.15, 15.2], [80.4, 15.75], [80.65, 15.9], [81.13, 16.17], [81.7, 16.3], [82.25, 16.95], [82.6, 17.2], [83.3, 17.7], [84.1, 18.3], [84.75, 19.1], [85.6, 19.95], [86, 25]];
function renderMap() {
  const svg = $('#mapSvg');
  const done = S.st; // stations before S.st are done
  const pts = STATIONS.map(s => P(LL[s.id][0], LL[s.id][1]));
  const land = 'M' + COAST.map(c => P(...c).join(',')).join(' L') + ' Z';
  const route = 'M' + pts.map(p => p.join(',')).join(' L');
  const doneRoute = done > 0 ? 'M' + pts.slice(0, Math.min(done, pts.length - 1) + 1).map(p => p.join(',')).join(' L') : '';
  let g = `<defs><filter id="sh"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".35"/></filter></defs>
  <path class="land" d="${land}" filter="url(#sh)"/>
  <text class="seatext" x="95" y="760" text-anchor="middle" transform="rotate(-72 95 760)">${L ? 'అరేబియా సముద్రం' : 'ARABIAN SEA'}</text>
  <text class="seatext" x="840" y="720" text-anchor="middle">${L ? 'బంగాళాఖాతం' : 'BAY OF BENGAL'}</text>
  <path class="route" d="${route}"/>${doneRoute ? `<path class="route2" d="${doneRoute}"/>` : ''}`;
  STATIONS.forEach((s, i) => {
    const [x, y] = pts[i]; const side = LL[s.id][2]; const cls = i < done || (S.phase === 'ending') ? 'done' : i === done ? 'cur' : '';
    g += `<g class="stn ${cls}"><circle cx="${x}" cy="${y}" r="12"/><text x="${+x + (side === 'l' ? -20 : 20)}" y="${+y + 7}" text-anchor="${side === 'l' ? 'end' : 'start'}">${i + 1}. ${t(s.name)}${S.cards.includes(s.id) ? ' ✉' : ''}</text></g>`;
  });
  const cur = pts[Math.min(done, pts.length - 1)], prev = pts[Math.max(0, done - 1)];
  g += `<g id="mapTrain" style="transform:translate(${prev[0]}px,${prev[1]}px)"><circle r="22" fill="#3b2414" stroke="#f2c25b" stroke-width="3"/><text y="9" text-anchor="middle" font-size="24">🚆</text></g>`;
  svg.innerHTML = g;
  const bx = svg.parentElement.getBoundingClientRect(), a = (bx.width || 1) / (bx.height || 1);
  let vw = 680, vh = 860; if (a < vw / vh) vh = vw / a; else vw = vh * a;
  svg.setAttribute('viewBox', `${(480 - vw / 2).toFixed(0)} ${(500 - vh / 2).toFixed(0)} ${vw.toFixed(0)} ${vh.toFixed(0)}`);
  requestAnimationFrame(() => setTimeout(() => { const tr = $('#mapTrain'); if (tr) tr.style.transform = `translate(${cur[0]}px,${cur[1]}px)`; }, 300));
  const km = STATIONS[Math.max(0, done - 1)] ? STATIONS[Math.max(0, done - 1)].km : 0;
  $('#mapSub').textContent = ui('mapSub', { d: done, k: done ? km : 0 });
  const btn = $('#btnBoard');
  if (mapViewOnly) { btn.textContent = t(['Back to the journey', 'ప్రయాణానికి తిరిగి']); $('#mapInfo').textContent = ''; return; }
  if (S.st >= STATIONS.length) { btn.textContent = t(['More stations coming soon', 'మరిన్ని స్టేషన్లు త్వరలో']); btn.disabled = true; $('#mapInfo').textContent = ''; return; }
  btn.disabled = false;
  const nx = STATIONS[S.st];
  $('#mapInfo').innerHTML = ui('nextStop', { s: `<b>${t(nx.name)}</b>` }) + ` · ${nx.time}` + (S.st ? ` · ${nx.km - STATIONS[S.st - 1].km} km` : '');
  btn.textContent = S.st === 0 ? ui('board') : ui('depart', { s: t(nx.name) });
}
let mapViewOnly = false;
$('#btnBoard').onclick = () => {
  Audio.unlock();
  if (mapViewOnly) { mapViewOnly = false; show('#map', false); return; }
  fadeTo(() => enter(S.st === 0 || !STATIONS[S.st].travel.length ? 'scene' : 'travel'));
};

/* ---------------- diary ---------------- */
function openDiary() {
  show('#diary');
  const stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
  $('#dStats').innerHTML = `<div>❤ ${ui('kindness')}: ${S.kind}</div><div>★ ${ui('stars')}: ${stars}/30</div><div>✉ ${ui('cards')}: ${S.cards.length}/10</div><div>👀 ${ui('spots')}: ${S.spots || 0}</div>`;
  $('#dGrid').innerHTML = STATIONS.map(s => S.cards.includes(s.id) ? `<div class="dpc"><img src="${img(s.img)}" alt="" loading="lazy">${t(s.postcard.title)}</div>` : `<div class="dpc empty">${t(s.name)}</div>`).join('');
}

/* ---------------- ending ---------------- */
function maxKind() {
  let m = 0; const all = [INTRO, ...STATIONS.flatMap(s => [s.travel, s.scene])];
  all.forEach(ns => ns.forEach(n => { const a = nodeOf(n); if (a && a[0] === '?') m += Math.max(...a.slice(1).map(o => o[2] || 0)); }));
  return m;
}
function pickEnding() {
  const stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
  const kh = S.kind >= Math.round(maxKind() * 0.6), sh = stars >= 20;
  return kh && sh ? 'golden' : kh ? 'friends' : sh ? 'explorer' : 'quiet';
}
function openEnding() {
  if (!S.ending) { S.ending = pickEnding(); save(true); }
  const e = ENDINGS[S.ending]; ['#hud', '#dlg', '#window', '#board', '#map'].forEach(x => show(x, false)); closeModals();
  $('#ending .ebg img').src = img(e.img); show('#ending'); Audio.setMode('quiet');
  $('#ending .et').textContent = t(e.title);
  $('#ending .etxt').innerHTML = e.text.map(p => `<p>${fill(t(p))}</p>`).join('');
  const stars = Object.values(S.stars).reduce((a, b) => a + b, 0), mins = Math.round(S.playMs / 60000);
  $('#ending .estats').innerHTML = `<div>❤ ${ui('kindness')}: ${S.kind}</div><div>★ ${ui('stars')}: ${stars}/30</div><div>✉ ${ui('cards')}: ${S.cards.length}/10</div><div>🕰 ${ui('playtime', { t: mins + ' min' })}</div><div>🏁 ${Object.keys(ENDINGS).indexOf(S.ending) + 1}/4</div>`;
}
$('#eCredits').onclick = () => { show('#ending', false); $('#cText').innerHTML = ui('creditsBody'); show('#credits'); };
$('#cDone').onclick = () => toTitle();

/* ---------------- buttons ---------------- */
$('#btnNew').onclick = () => {
  Audio.unlock();
  const has = S && (S.phase !== 'intro' || S.step > 0);
  if (has && !confirm(ui('newConfirm'))) return;
  S = newState(); save(true); fadeTo(() => enter('intro'));
};
$('#btnContinue').onclick = () => { Audio.unlock(); fadeTo(() => { mapViewOnly = false; enter(S.phase, S.step); }); };
$('#btnLang').onclick = () => setLang(L ? 0 : 1);
$('#mLang').onclick = () => setLang(L ? 0 : 1);
$('#btnSound').onclick = () => { const on = !(settings.music || settings.sfx); settings.music = settings.sfx = on; Audio.setMusic(on); Audio.setSfx(on); saveSettings(); paintLang(); Audio.unlock(); };
$('#mMusic').onclick = () => { settings.music = !settings.music; Audio.setMusic(settings.music); saveSettings(); paintLang(); };
$('#mSfx').onclick = () => { settings.sfx = !settings.sfx; Audio.setSfx(settings.sfx); saveSettings(); paintLang(); };
$('#btnAccount').onclick = async () => {
  if (Cloud.user) { await Cloud.signOut(); S = migrate(Cloud.load()); paintLang(); }
  else openAuth();
};
$('#tabIn').onclick = () => { authMode = 'in'; paintAuth(); };
$('#tabUp').onclick = () => { authMode = 'up'; paintAuth(); };
$('#aGo').onclick = doAuth;
$('#aGuest').onclick = () => show('#auth', false);
$$('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').classList.add('hidden'));
$('#btnDiary').onclick = () => openDiary();
$('#btnMenu').onclick = () => { paintLang(); show('#menu'); };
$('#mMap').onclick = () => { show('#menu', false); mapViewOnly = true; show('#map'); renderMap(); };
$('#mTitle').onclick = () => { save(true); dlgState = null; toTitle(); };
document.addEventListener('pointerdown', () => Audio.unlock(), { once: true });

/* ---------------- boot ---------------- */
(async function boot() {
  Audio.st.music = settings.music; Audio.st.sfx = settings.sfx;
  const bar = $('#boot .bar i'); bar.style.width = '30%';
  const ti = new Image(); ti.src = img('title');
  await Promise.race([new Promise(r => { ti.onload = ti.onerror = r; }), wait(4000)]);
  bar.style.width = '60%';
  await Cloud.init().catch(() => {});
  bar.style.width = '100%';
  S = migrate(Cloud.load());
  if (S && S.lang != null && S.lang !== L) { L = S.lang; settings.lang = L; saveSettings(); }
  paintLang(); show('#title');
  setTimeout(() => $('#boot').classList.add('done'), 250);
  Cloud.listeners.push(() => paintAccount());
  preload(['intro_letter', 'st01_secunderabad']);
})();

window.__ke = { get S() { return S; }, Cloud, enter, STATIONS, get game() { return curGame; } };
window.addEventListener('resize', () => { if (S && !$('#map').classList.contains('hidden')) renderMap(); });
