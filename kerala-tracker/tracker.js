// Kerala Trip 2026 · standalone live tracker.
// Ticks are shared through Firebase (project skyhub-game): one trip account, document managers/{uid},
// field "kerala". Each change writes only its own sub-field; onSnapshot keeps every phone in step.
//
// No confirm()/prompt()/alert() anywhere: in-app browsers (WhatsApp, Instagram, Facebook webviews)
// silently return false for them, which is why Undo did nothing on the first version. All questions
// use the in-page dialog below.
const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
const CFG = {
  apiKey: 'AIzaSyBkGmrjd3GtsxwKw-qwiy3J5pHvADs-HLA', authDomain: 'skyhub-game.firebaseapp.com', projectId: 'skyhub-game',
  storageBucket: 'skyhub-game.firebasestorage.app', messagingSenderId: '935075288586', appId: '1:935075288586:web:f8fc513fee8827a707b1f3'
};
const TRIP = { email: 'kerala_trip_2026@skyhub-game.app', pw: 'kt26-27a41d1bb839' };
const FIELD = 'kerala';
const CREW = ['Sushanth', 'Akhila', 'Sudheer', 'Raja Nikhila', 'Allen'];
const HEAD = 'All 5 in the car ✅';
const PAGE = 'https://sushanthlivestock.github.io/kerala-tracker/';
const IST = 330 * 60000;

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = JSON.parse($('trip-days').textContent);

// ---- times ----
function istKey(now) { const d = new Date(now + IST); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
function clock(ms) {
  const d = new Date(ms + IST); let h = d.getUTCHours(); const m = d.getUTCMinutes(); const ap = h < 12 ? 'am' : 'pm';
  h = h % 12 || 12; return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
}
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
let S = {};
const todayN = (() => { const k = istKey(Date.now()); return k >= 20261226 && k <= 20261230 ? k - 20261225 : 0; })();
let day = todayN || 1;
let me = localStorage.getItem('kt_who') || '';
let api = null;

function setStatus(cls, txt) { const s = $('t-status'); s.className = 'status ' + cls; s.textContent = txt; }
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }

// in-page dialog: resolves to the typed text / true, or null when cancelled
function ask({ title, msg = '', input = false, value = '', placeholder = '', ok = 'OK', danger = false, mustType = '' }) {
  return new Promise(res => {
    const box = $('dlg'), inp = $('dlg-in'), okb = $('dlg-ok'), nob = $('dlg-no');
    $('dlg-t').textContent = title; $('dlg-m').textContent = msg;
    const useIn = input || !!mustType;
    inp.style.display = useIn ? '' : 'none'; inp.value = value; inp.placeholder = placeholder;
    inp.inputMode = input === 'number' ? 'numeric' : 'text';
    okb.textContent = ok; okb.className = 'btn ' + (danger ? 'btn--danger' : 'btn--gold');
    const check = () => { okb.disabled = !!mustType && inp.value.trim().toUpperCase() !== mustType; };
    check();
    const done = v => { box.classList.remove('on'); okb.onclick = nob.onclick = box.onclick = inp.oninput = inp.onkeydown = null; res(v); };
    okb.onclick = () => { if (!okb.disabled) done(useIn ? inp.value : true); };
    nob.onclick = () => done(null);
    box.onclick = e => { if (e.target === box) done(null); };
    inp.oninput = check;
    inp.onkeydown = e => { if (e.key === 'Enter') okb.onclick(); };
    box.classList.add('on');
    if (useIn) setTimeout(() => inp.focus(), 50); else okb.focus();
  });
}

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
  return '📍 ' + (s.move ? 'Done: ' : 'Reached ') + s.title + ', ' + clock(r.t) + (r.by ? ' (' + r.by + ')' : '') + '.' + (nx ? ' Next: ' + nx.title : '') + '\n' + PAGE;
}
function wa(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

// ---- render ----
function render() {
  const d = DAYS[day - 1], add = late(d), ni = nextIdx(d);
  document.querySelectorAll('#t-days .btn').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.day === day)));
  document.querySelectorAll('#t-whobtns .btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.who === me || (b.dataset.who === '__other' && !!me && !CREW.includes(me)))));
  $('t-whonow').innerHTML = me ? 'Ticks from this phone show <b>' + esc(me) + '</b>.' : 'Pick your name so everyone sees who ticked.';
  $('t-daytitle').innerHTML = 'Day ' + d.n + ' · ' + esc(d.title) + '<small>' + esc(d.date) + '</small>';
  const done = d.stops.filter(s => S[s.key]).length;
  $('t-progtxt').textContent = 'Day ' + d.n + ': ' + done + ' of ' + d.stops.length + ' stops done';
  $('t-bar').style.width = (100 * done / d.stops.length) + '%';

  $('t-latehead').innerHTML = add ? 'We are <em>' + add + ' min behind</em> · times below are shifted' : 'We are on time.';
  document.querySelectorAll('#t-late [data-late]').forEach(b => {
    const v = b.dataset.late; if (v === '0') return;
    b.setAttribute('aria-pressed', String(v === 'custom' ? (!!add && ![15, 30, 45, 60].includes(add)) : +v === add));
  });

  const box = $('t-next');
  if (ni < 0) {
    box.innerHTML = '<span class="tag">Day ' + d.n + ' complete</span><p class="next__t">Every stop ticked. Thank you, Lord.</p>';
  } else {
    const s = d.stops[ni];
    let warn = '';
    for (let j = ni - 1; j >= 0; j--) {
      const p = d.stops[j];
      if (!needsHead(p)) continue;
      if (S[p.key] && !S[p.key].car) warn = '<p class="warn">⚠️ No “' + HEAD + '” check at ' + esc(p.title) + ' yet. Count heads before driving on.</p>';
      break;
    }
    box.innerHTML = '<span class="tag">Up next</span><p class="next__t">' + esc(s.title) + '</p>' +
      '<p class="next__time">' + esc(shift(s.time, add)) + (add ? ' <small>(planned ' + esc(s.time) + ')</small>' : '') + '</p>' + warn +
      '<div class="acts"><button class="btn btn--gold" type="button" data-act="reach" data-i="' + ni + '">' + (s.move ? '✓ Done' : '✓ Reached') + '</button>' +
      '<a class="btn" href="' + esc(nav(d, ni)) + '" target="_blank" rel="noopener">🧭 Navigate</a></div>';
  }

  $('t-list').innerHTML = d.stops.map((s, i) => {
    const r = S[s.key];
    let h = '<li class="stop' + (r ? ' is-done' : '') + (i === ni ? ' is-next' : '') + '" data-key="' + s.key + '"><div class="stop__row">';
    h += r ? '<button class="tick" type="button" data-act="undo" data-i="' + i + '" aria-label="Untick ' + esc(s.title) + '">✓</button>'
           : '<button class="tick" type="button" data-act="reach" data-i="' + i + '" aria-label="Tick ' + esc(s.title) + '"></button>';
    h += '<div class="stop__body"><p class="stop__time">' + (r || !add ? esc(s.time) : '<span>' + esc(shift(s.time, add)) + '</span><s>' + esc(s.time) + '</s>') + (i === ni ? '<b>Up next</b>' : '') + '</p>';
    h += '<p class="stop__t">' + esc(s.title) + '</p>';
    if (r) {
      h += '<p class="stop__done">✅ ' + (s.move ? 'Done ' : 'Reached ') + clock(r.t) + (r.by ? ' · by ' + esc(r.by) : '') + '</p>';
      if (r.car) h += '<p class="stop__car">🚗 All 5 in the car, ' + clock(r.car) + (r.carBy ? ' · ' + esc(r.carBy) : '') + ' ✅</p>';
    }
    h += '</div></div><div class="acts">';
    if (r) {
      h += '<button class="btn btn--undo" type="button" data-act="undo" data-i="' + i + '">↩ Untick</button>';
      if (needsHead(s) && !r.car) h += '<button class="btn btn--green" type="button" data-act="car" data-i="' + i + '">' + HEAD + '</button>';
      if (r.car) h += '<button class="btn btn--undo" type="button" data-act="uncar" data-i="' + i + '">↩ Undo headcount</button>';
      h += '<a class="btn" href="' + esc(wa(shareTxt(d, i))) + '" target="_blank" rel="noopener">Share on WhatsApp</a>';
    } else {
      h += '<button class="btn" type="button" data-act="reach" data-i="' + i + '">' + (s.move ? '✓ Done' : '✓ Reached') + '</button>';
      if (s.place) h += '<a class="btn" href="' + esc(nav(d, i)) + '" target="_blank" rel="noopener">🧭 Navigate</a>';
    }
    return h + '</div></li>';
  }).join('');
}

// ---- writes (applied locally at once, then synced) ----
function put(k, v) { if (v == null) delete S[k]; else S[k] = v; render(); return v == null ? api.del(k) : api.set(k, v); }

async function act(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const d = DAYS[day - 1], s = d.stops[+b.dataset.i], a = b.dataset.act;
  if (!api) { toast('Still connecting… try again in a moment'); return; }
  if (a === 'reach') { const v = { t: Date.now() }; if (me) v.by = me; put(s.key, v); toast('✓ ' + s.title); }
  else if (a === 'car') { const r = Object.assign({}, S[s.key], { car: Date.now() }); if (me) r.carBy = me; put(s.key, r); }
  else if (a === 'uncar') { const r = Object.assign({}, S[s.key]); delete r.car; delete r.carBy; put(s.key, r); toast('Headcount removed'); }
  else if (a === 'undo') {
    const ok = await ask({ title: 'Untick this stop?', msg: s.title + ' will show as not reached on every phone.', ok: '↩ Untick', danger: true });
    if (ok) { put(s.key, null); toast('Unticked: ' + s.title); }
  }
}
async function setLate(v) {
  const d = DAYS[day - 1];
  if (!api) { toast('Still connecting… try again in a moment'); return; }
  if (v === 'custom') {
    const x = await ask({ title: 'Running late by how many minutes?', input: 'number', value: String(late(d) || 20), ok: 'Set' });
    if (x == null) return; v = Math.max(0, Math.min(600, Math.round(+x) || 0));
  }
  v = +v;
  if (!v && !late(d)) { toast('Already on time'); return; }
  put('late_' + d.id, v || null);
  toast(v ? 'Times shifted ' + v + ' min' : 'Back on time · times reset');
}
async function resetAll() {
  if (!api) { toast('Still connecting… try again in a moment'); return; }
  const x = await ask({ title: 'Reset the whole trip?', msg: 'This clears every tick, headcount and late shift on all 5 days, for everyone. Type RESET to confirm.', placeholder: 'RESET', mustType: 'RESET', ok: 'Reset everything', danger: true });
  if (x == null) return;
  S = {}; render(); api.clear(); toast('Whole trip reset');
}

function build() {
  $('t-days').innerHTML = DAYS.map(d => '<button class="btn' + (d.n === todayN ? ' is-today' : '') + '" type="button" data-day="' + d.n + '">Day ' + d.n + '<small>' + esc(d.short) + '</small></button>').join('');
  $('t-whobtns').innerHTML = CREW.map(n => '<button class="btn" type="button" data-who="' + esc(n) + '">' + esc(n) + '</button>').join('') + '<button class="btn" type="button" data-who="__other">Other…</button>';
  $('t-days').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { day = +b.dataset.day; render(); } });
  $('t-whobtns').addEventListener('click', async e => {
    const b = e.target.closest('[data-who]'); if (!b) return;
    let n = b.dataset.who;
    if (n === '__other') { n = ((await ask({ title: 'Your name?', input: true, value: CREW.includes(me) ? '' : me, ok: 'Save' })) || '').trim().slice(0, 24); if (!n) return; }
    me = me === n ? '' : n; localStorage.setItem('kt_who', me); render();
  });
  $('t-late').addEventListener('click', e => { const b = e.target.closest('[data-late]'); if (b) setLate(b.dataset.late); });
  $('t-next').addEventListener('click', act);
  $('t-list').addEventListener('click', act);
  $('t-resetall').addEventListener('click', resetAll);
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
      // replace one stop's whole value (so removing .car really removes it)
      set: (k, v) => F.setDoc(ref, { [FIELD]: { [k]: v } }, { mergeFields: [new F.FieldPath(FIELD, k)] }).catch(err),
      // delete one stop's key; merge-set works even if the field is missing
      del: k => F.setDoc(ref, { [FIELD]: { [k]: F.deleteField() } }, { merge: true }).catch(err),
      // wipe every tick, headcount and late shift
      clear: () => F.setDoc(ref, { [FIELD]: {} }, { mergeFields: [FIELD] }).catch(err),
    };
    F.onSnapshot(ref, { includeMetadataChanges: true }, snap => {
      S = Object.assign({}, (snap.exists() && snap.data()[FIELD]) || {});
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
