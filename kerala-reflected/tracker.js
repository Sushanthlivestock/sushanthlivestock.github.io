// Live trip tracker. Stops and times come from the page's own trip-data. Ticks are shared through
// Firebase (project skyhub-game): one trip account, its own document managers/{uid}, field "kerala",
// so no game data is touched. Each change writes only its own sub-field, and onSnapshot keeps every
// phone in step within about a second.
const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
const CFG = {
  apiKey: 'AIzaSyBkGmrjd3GtsxwKw-qwiy3J5pHvADs-HLA', authDomain: 'skyhub-game.firebaseapp.com', projectId: 'skyhub-game',
  storageBucket: 'skyhub-game.firebasestorage.app', messagingSenderId: '935075288586', appId: '1:935075288586:web:f8fc513fee8827a707b1f3'
};
const TRIP = { email: 'kerala_trip_2026@skyhub-game.app', pw: 'kt26-27a41d1bb839' };
const FIELD = 'kerala';
const CREW = ['Sushanth', 'Akhila', 'Sudheer', 'Raja Nikhila', 'Allen'];
const HEAD = 'All 5 in the car ✅';
const PAGE = 'https://sushanthlivestock.github.io/kerala-reflected/';
const IST = 330 * 60000;

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = JSON.parse($('trip-data').textContent);
const MOVE = /^(Wake up|Leave|Drive|Backwater boat|Auto |Cab |Water Metro|Check out)/;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);

// the stops, exactly as the day-by-day plan lists them
const DAYS = D.days.map((d, di) => ({
  id: d.id, n: di + 1, date: d.date, title: d.title,
  stops: d.plan.map(p => {
    const q = p.map_link ? new URL(p.map_link).searchParams.get('query') : null;
    return { key: d.id + '_' + slug(p.title), time: p.time, title: p.title, kind: p.kind, move: MOVE.test(p.title), place: q };
  })
}));

// ---- times ----
function istKey(now) { const d = new Date(now + IST); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
function clock(ms) {
  const d = new Date(ms + IST); let h = d.getUTCHours(); const m = d.getUTCMinutes(); const ap = h < 12 ? 'am' : 'pm';
  h = h % 12 || 12; return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
}
// "12:35 – 1:20 pm", "11:45 am – 12:30 pm", "by 6:50 pm" -> shifted by `add` minutes
function shift(str, add) {
  if (!add) return str;
  const m = str.match(/^(by\s+)?(\d{1,2}):(\d{2})\s*(am|pm)?(?:\s*–\s*(\d{1,2}):(\d{2})\s*(am|pm))?$/i);
  if (!m) return str;
  const ap2 = m[7] && m[7].toLowerCase(), ap1 = (m[4] || ap2 || 'am').toLowerCase();
  const toMin = (h, mm, ap) => ((+h % 12) + (ap === 'pm' ? 12 : 0)) * 60 + +mm;
  const fmt = t => { t = ((t % 1440) + 1440) % 1440; let h = Math.floor(t / 60); const mm = t % 60; const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return [h + ':' + (mm < 10 ? '0' : '') + mm, ap]; };
  const a = fmt(toMin(m[2], m[3], ap1) + add);
  if (!m[5]) return (m[1] || '') + a[0] + ' ' + a[1];
  const b = fmt(toMin(m[5], m[6], ap2) + add);
  return (m[1] || '') + (a[1] === b[1] ? a[0] : a[0] + ' ' + a[1]) + ' – ' + b[0] + ' ' + b[1];
}

// ---- state ----
let S = {};               // shared tracker data
let day = (() => { const k = istKey(Date.now()); return k >= 20261226 && k <= 20261230 ? k - 20261225 : 1; })();
let me = localStorage.getItem('kt_who') || '';
let api = null;           // { set(path, value), del(path) }

function setStatus(cls, txt) { const s = $('t-status'); s.className = 't-status ' + cls; s.textContent = txt; }
// headcount before driving on: not for travel steps, flights or the night's stay
function needsHead(s) { return !s.move && s.kind !== 'stay' && s.kind !== 'fly'; }
function late(d) { return +(S['late_' + d.id] || 0); }
function nextIdx(d) { return d.stops.findIndex(s => !S[s.key]); }
function dest(d, from) {
  for (let i = from; i < d.stops.length; i++) if (d.stops[i].place) return d.stops[i].place;
  return d.stops[from].title + ', Kerala';
}
function nav(d, i) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest(d, i)); }
function shareTxt(d, i) {
  const s = d.stops[i], r = S[s.key], nx = d.stops.slice(i + 1).find(x => !S[x.key]);
  return '📍 ' + (s.move ? 'Done: ' : 'Reached ') + s.title + ', ' + clock(r.t) + '.' + (nx ? ' Next: ' + nx.title : '') + '\n' + PAGE + '#tracker';
}
function wa(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

// ---- render ----
function render() {
  const d = DAYS[day - 1], add = late(d), ni = nextIdx(d);
  document.querySelectorAll('#t-days .x-fbtn').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.day === day)));
  document.querySelectorAll('#t-who .x-fbtn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.who === me || (b.dataset.who === '__other' && me && !CREW.includes(me)))));
  const done = d.stops.filter(s => S[s.key]).length;
  $('t-progtxt').innerHTML = 'Day ' + d.n + ': ' + done + ' of ' + d.stops.length + ' stops done <span>' + esc(d.date) + '</span>';
  $('t-bar').style.width = (100 * done / d.stops.length) + '%';

  $('t-latehead').innerHTML = add ? 'We are <em>' + add + ' min behind</em> · times below are shifted' : 'We are on time.';
  document.querySelectorAll('#t-late .x-fbtn').forEach(b => {
    const v = b.dataset.late; b.setAttribute('aria-pressed', String(v === 'custom' ? (add && ![15, 30, 45, 60].includes(add)) : +v === add));
  });

  // up next
  const box = $('t-next');
  if (ni < 0) {
    box.innerHTML = '<span class="t-next__tag">Day ' + d.n + ' complete</span><p class="t-next__t">Every stop ticked. Thank you, Lord.</p>';
  } else {
    const s = d.stops[ni];
    let warn = '';
    for (let j = ni - 1; j >= 0; j--) {
      const p = d.stops[j];
      if (!needsHead(p)) continue;
      if (S[p.key] && !S[p.key].car) warn = '<p class="t-warn">⚠️ No “' + HEAD + '” check at ' + esc(p.title) + ' yet. Count heads before driving on.</p>';
      break;
    }
    box.innerHTML = '<span class="t-next__tag">Up next</span><p class="t-next__t">' + esc(s.title) + '</p>' +
      '<p class="t-next__time">' + esc(shift(s.time, add)) + (add ? ' <small>(planned ' + esc(s.time) + ')</small>' : '') + '</p>' + warn +
      '<div class="t-acts"><button class="x-gbtn" type="button" data-act="reach" data-i="' + ni + '">' + (s.move ? '✓ Done' : '✓ Reached') + '</button>' +
      '<a class="x-fbtn" href="' + esc(nav(d, ni)) + '" target="_blank" rel="noopener">🧭 Navigate</a></div>';
  }

  // the day's list
  $('t-list').innerHTML = d.stops.map((s, i) => {
    const r = S[s.key];
    let h = '<li class="t-stop' + (r ? ' is-done' : '') + (i === ni ? ' is-next' : '') + '">';
    h += '<p class="t-stop__time">' + (r || !add ? esc(s.time) : '<span>' + esc(shift(s.time, add)) + '</span><s>' + esc(s.time) + '</s>') + (i === ni ? '<b>Up next</b>' : '') + '</p>';
    h += '<p class="t-stop__t">' + esc(s.title) + '</p>';
    if (r) {
      h += '<p class="t-stop__done">✅ ' + esc(s.title) + ', ' + (s.move ? 'done ' : 'reached ') + clock(r.t) + (r.by ? ', by ' + esc(r.by) : '') + '</p>';
      if (r.car) h += '<p class="t-stop__car">🚗 ' + HEAD.replace(' ✅', '') + ', ' + clock(r.car) + (r.carBy ? ' · ' + esc(r.carBy) : '') + ' ✅</p>';
      h += '<div class="t-acts">';
      if (needsHead(s) && !r.car) h += '<button class="x-fbtn t-car" type="button" data-act="car" data-i="' + i + '">' + HEAD + '</button>';
      h += '<a class="x-fbtn" href="' + esc(wa(shareTxt(d, i))) + '" target="_blank" rel="noopener">Share on WhatsApp</a>';
      if (r.car) h += '<button class="x-fbtn t-undo" type="button" data-act="uncar" data-i="' + i + '">Undo headcount</button>';
      h += '<button class="x-fbtn t-undo" type="button" data-act="undo" data-i="' + i + '">Undo</button></div>';
    } else {
      h += '<div class="t-acts"><button class="x-fbtn" type="button" data-act="reach" data-i="' + i + '">' + (s.move ? '✓ Done' : '✓ Reached') + '</button></div>';
    }
    return h + '</li>';
  }).join('');
}

// ---- actions ----
function act(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const d = DAYS[day - 1], s = d.stops[+b.dataset.i], a = b.dataset.act;
  if (!api) { alert('Still connecting. Try again in a moment.'); return; }
  if (a === 'reach') { const v = { t: Date.now() }; if (me) v.by = me; api.set(s.key, v); }
  else if (a === 'car') { const r = Object.assign({}, S[s.key], { car: Date.now() }); if (me) r.carBy = me; api.set(s.key, r); }
  else if (a === 'uncar') { const r = Object.assign({}, S[s.key]); delete r.car; delete r.carBy; api.set(s.key, r); }
  else if (a === 'undo') { if (confirm('Undo “' + s.title + '”?')) api.del(s.key); }
}
function setLate(v) {
  const d = DAYS[day - 1];
  if (v === 'custom') { const x = prompt('Running late by how many minutes?', String(late(d) || 20)); if (x == null) return; v = Math.max(0, Math.min(600, Math.round(+x) || 0)); }
  v = +v; if (!api) return;
  if (v) api.set('late_' + d.id, v); else api.del('late_' + d.id);
}

function build() {
  $('t-days').innerHTML = DAYS.map(d => '<button class="x-fbtn" type="button" data-day="' + d.n + '">Day ' + d.n + '<small>' + esc(d.date.split(' · ')[1].replace(' 2026', '').replace('December', 'Dec')) + '</small></button>').join('');
  $('t-whobtns').innerHTML = CREW.map(n => '<button class="x-fbtn" type="button" data-who="' + esc(n) + '">' + esc(n) + '</button>').join('') + '<button class="x-fbtn" type="button" data-who="__other">Other…</button>';
  $('t-days').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { day = +b.dataset.day; render(); } });
  $('t-whobtns').addEventListener('click', e => {
    const b = e.target.closest('[data-who]'); if (!b) return;
    let n = b.dataset.who;
    if (n === '__other') { n = (prompt('Your name?', CREW.includes(me) ? '' : me) || '').trim().slice(0, 24); if (!n) return; }
    me = me === n ? '' : n; localStorage.setItem('kt_who', me); render();
  });
  $('t-late').addEventListener('click', e => { const b = e.target.closest('[data-late]'); if (b) setLate(b.dataset.late); });
  $('t-next').addEventListener('click', act);
  $('t-list').addEventListener('click', act);
  render();
}

async function connect() {
  setStatus('is-wait', 'Connecting…');
  try {
    const [app, A, F] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    const fa = app.initializeApp(CFG, 'kerala-tracker');
    const auth = A.getAuth(fa); await A.setPersistence(auth, A.browserLocalPersistence).catch(() => {});
    const db = F.getFirestore(fa);
    let u = auth.currentUser || await new Promise(r => { const off = A.onAuthStateChanged(auth, x => { off(); r(x); }); });
    if (!u || u.email !== TRIP.email) u = (await A.signInWithEmailAndPassword(auth, TRIP.email, TRIP.pw)).user;
    const ref = F.doc(db, 'managers', u.uid);
    api = {
      set: (k, v) => F.setDoc(ref, { [FIELD]: { [k]: v } }, { mergeFields: [new F.FieldPath(FIELD, k)] }).catch(err),
      del: k => F.updateDoc(ref, new F.FieldPath(FIELD, k), F.deleteField()).catch(err),
    };
    F.onSnapshot(ref, { includeMetadataChanges: true }, snap => {
      S = (snap.exists() && snap.data()[FIELD]) || {};
      if (snap.metadata.fromCache) setStatus('is-wait', 'Offline · will sync when signal returns');
      else setStatus('is-live', snap.metadata.hasPendingWrites ? 'Saving…' : 'Live · synced on every phone');
      render();
    }, err);
  } catch (e) { err(e); }
}
function err(e) { console.error('tracker', e); setStatus('is-off', 'Not syncing right now · ' + ((e && e.code) || 'no connection')); }

build();
connect();
window.addEventListener('online', () => { if (!api) connect(); });
