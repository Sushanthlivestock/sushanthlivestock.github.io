import { Cloud, checkName, cleanName, errText } from './cloud.js?v=4';
import { Sfx } from './audio.js?v=4';
import { CHARS, RANKS, rankOf, nextRank } from './chars.js?v=4';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), bgEl = $('#bg'), modal = $('#modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = n => `img/${n}.webp`;
const pad = n => String(n).padStart(2, '0');
const META = [
  { id: 'c1', no: 1, title: 'The Ghost Login', thumb: 'c1', r: -2 },
  { id: 'c2', no: 2, title: 'The Midnight Deployment', thumb: 'c2', r: 1.5 },
  { id: 'c3', no: 3, title: 'Self-Approved', thumb: 'c3', r: -1 },
  { id: 'c4', no: 4, title: 'The Vanishing Backup', thumb: 'c4', r: 2 },
  { id: 'c5', no: 5, title: 'The Inside Job', thumb: 'c5', r: -1.5 },
];
const CASES = {}, AVAIL = {};
const fresh = () => ({ v: 1, rep: 0, cases: {}, threads: [], cur: null, settings: { sound: true, rain: 0.5, speed: 'normal', rm: false } });
let S = fresh();
let tickT = null;

// ---------------- persistence ----------------
function persist(force) { try { Cloud.save(S, force); } catch (e) {} saveDot(); }
function saveDot() { const d = $('.savep'); if (d) d.textContent = !Cloud.user ? 'Saved on this device' : Cloud.online ? (Cloud.status === 'offline' ? 'Saved locally · will sync' : 'Saved to cloud') : 'Offline · saved locally'; }
function loadSave() { const d = Cloud.load(); S = Object.assign(fresh(), d || {}); S.settings = Object.assign(fresh().settings, S.settings || {}); applySettings(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { persist(true); Sfx.suspend(true); } else Sfx.suspend(false); });
window.addEventListener('pagehide', () => persist(true));
Cloud.listeners.push(saveDot);

function applySettings() { Sfx.set({ sound: S.settings.sound, rain: S.settings.rain }); document.body.classList.toggle('rm', !!S.settings.rm); }
function toast(msg, kind = '') { const t = $('#toast'); t.className = 'toast on ' + kind; t.innerHTML = msg; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = 'toast', 3200); }
function setBg(n, dim) { bgEl.style.backgroundImage = `url(${img(n)})`; bgEl.classList.toggle('dim', !!dim); }

// ---------------- rain ----------------
const rc = $('#rain'), rx = rc.getContext('2d'); let drops = [], rainOn = true, lastR = 0;
function rsz() { const dpr = Math.min(1.5, window.devicePixelRatio || 1); rc.width = innerWidth * dpr; rc.height = innerHeight * dpr; rx.setTransform(dpr, 0, 0, dpr, 0, 0); const n = Math.min(160, Math.round(innerWidth * innerHeight / 9000)); drops = Array.from({ length: n }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, l: 8 + Math.random() * 18, v: 6 + Math.random() * 9, a: .08 + Math.random() * .22 })); }
function rloop(t) {
  requestAnimationFrame(rloop);
  if (!rainOn || S.settings.rm || document.hidden || t - lastR < 33) return; lastR = t;
  rx.clearRect(0, 0, innerWidth, innerHeight); rx.lineWidth = 1;
  for (const d of drops) { rx.strokeStyle = `rgba(190,225,235,${d.a})`; rx.beginPath(); rx.moveTo(d.x, d.y); rx.lineTo(d.x - d.l * .18, d.y + d.l); rx.stroke(); d.y += d.v; d.x -= d.v * .18; if (d.y > innerHeight) { d.y = -20; d.x = Math.random() * innerWidth * 1.1; } }
}
addEventListener('resize', rsz); rsz(); requestAnimationFrame(rloop);
function rain(on) { rainOn = on; if (!on) rx.clearRect(0, 0, innerWidth, innerHeight); }

// ---------------- typewriter ----------------
let twJob = null;
function tw(el, text, done) {
  if (twJob) twJob.finish(false);
  const ms = { slow: 34, normal: 17, fast: 6, instant: 0 }[S.settings.speed] ?? 17;
  el.classList.add('cursor');
  if (!ms) { el.textContent = text; el.classList.remove('cursor'); done && done(); return; }
  let i = 0, alive = true; el.textContent = '';
  const job = { finish(run = true) { if (!alive) return; alive = false; clearInterval(h); el.textContent = text; el.classList.remove('cursor'); twJob = null; run && done && done(); } };
  const h = setInterval(() => { i += 1; el.textContent = text.slice(0, i); if (i % 3 === 0 && text[i] !== ' ') Sfx.key(); if (i >= text.length) job.finish(); }, ms);
  twJob = job; return job;
}
function skipTw() { if (twJob) { twJob.finish(); return true; } return false; }

// ---------------- helpers ----------------
const caseSolved = id => !!(S.cases[id] && S.cases[id].solved);
const solvedCount = () => META.filter(m => caseSolved(m.id)).length;
function unlocked(m) { if (m.no === 1) return true; if (m.no === 5) return ['c1', 'c2', 'c3', 'c4'].every(caseSolved); return caseSolved('c' + (m.no - 1)); }
const userName = () => Cloud.user ? Cloud.user.name : 'Guest';
async function loadCase(id) { if (CASES[id]) return CASES[id]; const m = await import(`./cases/${id}.js?v=4`); CASES[id] = m.default; AVAIL[id] = true; return m.default; }
async function probeCases() { await Promise.all(META.map(m => loadCase(m.id).catch(() => { AVAIL[m.id] = false; }))); }
function hud(extra = '') {
  const r = rankOf(S.rep).name;
  return `<div class="hud"><div class="grp"><button class="back" data-act="home">☰ Menu</button><span>Detective: <b>${esc(userName())}</b></span><span>Rank: <b>${r}</b></span></div><div class="grp">${extra}<button class="back mute" data-act="mute" title="Sound">${S.settings.sound ? '🔊' : '🔇'}</button><span>Cases solved <b>${solvedCount()}/5</b></span><span>Reputation <b>${S.rep}</b></span><span class="savep"></span></div></div>`;
}
function bindActs(root = app) { root.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => { Sfx.click(); ACT[b.dataset.act](b.dataset.arg, e); })); }

// ---------------- title ----------------
function title() {
  stopTick(); setBg('bg_title'); rain(true);
  const hasCur = !!S.cur, any = hasCur || solvedCount() > 0;
  app.innerHTML = `<section class="screen title">
    <div class="whoami">${Cloud.user ? `<span class="dot ${Cloud.online ? '' : 'off'}"></span> Signed in as <b>${esc(Cloud.user.name)}</b>` : 'Playing as guest · progress stays on this device'}</div>
    <div class="tbox"><h1 class="logo">AUDIT DETECTIVE</h1><p class="tagline">Every log tells the truth.</p></div>
    <nav class="menu">
      ${any ? `<button class="mi" data-act="cont">CONTINUE<small>${hasCur ? 'Resume ' + esc(META.find(m => m.id === S.cur.id).title) : 'Back to the case board'}</small></button>` : ''}
      ${Cloud.user ? '' : `<button class="mi" data-act="auth">LOGIN<small>Save your career to the cloud</small></button>`}
      <button class="mi" data-act="board">${any ? 'CASE FILES' : 'NEW CASE'}</button>
      <button class="mi" data-act="lb">LEADERBOARD</button>
      <button class="mi" data-act="settings">SETTINGS</button>
      <button class="mi" data-act="credits">CREDITS</button>
      ${Cloud.user ? `<button class="mi" data-act="signout" style="font-size:1.1rem;color:#9aa3a8;text-shadow:none">SIGN OUT</button>` : ''}
    </nav></section><div class="credit">Created by Akhila Sushanth</div>`;
  bindActs();
}

// ---------------- board ----------------
function board() {
  stopTick(); setBg('bg_board'); rain(false);
  const f = META.map(m => {
    const ok = unlocked(m), av = AVAIL[m.id], c = S.cases[m.id] || {}, st = c.stars || 0, inprog = S.cur && S.cur.id === m.id;
    const lock = !ok ? `<div class="lock">🔒<small>${m.no === 5 ? 'Solve cases 1–4' : 'Solve case ' + pad(m.no - 1)}</small></div>` : !av ? `<div class="lock">🗂️<small>Under investigation</small></div>` : '';
    return `<button class="folder ${ok && av ? '' : 'locked'}" style="--r:${m.r}deg" data-act="open" data-arg="${m.id}" ${ok && av ? '' : 'aria-disabled="true"'}>
      <div class="pol"><img src="${img(m.thumb)}" alt="" loading="lazy"></div>
      ${c.solved ? '<div class="stamp">SOLVED</div>' : inprog ? '<div class="stamp" style="color:#a3160d;border-color:#a3160d;background:rgba(255,230,220,.85)">OPEN</div>' : ''}
      <div class="no">Case ${pad(m.no)}</div><div class="nm">${esc(m.title)}</div>
      <div class="stars">${c.solved ? '★'.repeat(st) + '☆'.repeat(3 - st) : ''}</div>${lock}</button>`;
  }).join('');
  const nr = nextRank(S.rep);
  app.innerHTML = `<section class="screen">${hud()}<div class="board"><h2>NOVAPAY · ITGC ENGAGEMENT FY 2026-27</h2><div class="folders">${f}</div>
    ${S.threads.length ? `<div class="threads"><b>Loose threads</b><br>${S.threads.map(esc).join('<br>')}</div>` : ''}
    <div class="boardfoot"><span class="hint">${nr ? `${nr.min - S.rep} reputation to ${nr.name}` : 'You made Partner.'}</span><button class="btn ghost" data-act="lb">Leaderboard</button></div></div></section>`;
  bindActs(); saveDot();
}

// ---------------- case flow ----------------
async function openCase(id) {
  const m = META.find(x => x.id === id); if (!unlocked(m) || !AVAIL[id]) { Sfx.wrong(); return; }
  if (S.cur && S.cur.id !== id) {
    const ok = await confirmBox('Leave current case?', `You have <b>${esc(META.find(x => x.id === S.cur.id).title)}</b> open. Starting another case will discard that progress.`, 'Start new case');
    if (!ok) return;
  }
  if (!S.cur || S.cur.id !== id) {
    S.cur = { id, phase: 'brief', bi: 0, doc: null, flagged: [], marks: {}, wrong: 0, herring: 0, seen: {}, talks: {}, who: null, ans: [], tries: 0, el: 0, tab: 'files', replay: caseSolved(id) };
    persist();
  }
  resume();
}
async function resume() {
  if (!S.cur) return board();
  const C = await loadCase(S.cur.id).catch(() => null); if (!C) { S.cur = null; return board(); }
  ({ brief, desk, talk, report }[S.cur.phase] || desk)(C);
}
function go(phase) { S.cur.phase = phase; persist(); resume(); }
function startTick() { stopTick(); tickT = setInterval(() => { if (!S.cur || document.hidden) return; S.cur.el++; const c = $('.clock'); if (c) c.textContent = fmtT(S.cur.el); if (S.cur.el % 30 === 0) persist(); }, 1000); }
function stopTick() { clearInterval(tickT); tickT = null; }
const fmtT = s => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
const keysOf = C => Object.keys(C.clues).filter(k => C.clues[k].key);
function caseHud(C) {
  const k = keysOf(C), f = S.cur.flagged.filter(x => C.clues[x] && C.clues[x].key).length;
  return `<div class="hud"><div class="grp"><button class="back" data-act="toBoard">◂ Board</button><span>CASE ${pad(C.no)}: <b>${esc(C.title.toUpperCase())}</b></span></div><div class="grp"><button class="back mute" data-act="mute" title="Sound">${S.settings.sound ? '🔊' : '🔇'}</button><span class="clock">${fmtT(S.cur.el)}</span><span>EVIDENCE <b>${pad(f)}/${pad(k.length)}</b></span><span class="savep"></span></div></div>`;
}

// briefing
function brief(C) {
  setBg('bg_desk', true); rain(true); startTick();
  const cur = S.cur, last = cur.bi >= C.briefing.length - 1;
  app.innerHTML = `<section class="screen">${caseHud(C)}<div class="brief"><div class="card">
    <div class="pt"><img class="portrait" src="${img('p_meera')}" alt="Meera Iyer"><p class="who">MEERA IYER<small>Engagement Partner · Lantern &amp; Ledger Assurance</small></p></div>
    <div><div class="casehead">CASE ${pad(C.no)} · ${esc(C.area.toUpperCase())}</div><div class="casetitle">${esc(C.title)}</div>
      <div class="tw" id="btw"></div>
      <div id="bobj" class="hidden"><div class="casehead" style="margin-top:.8rem">OBJECTIVES</div><ul class="objs">${C.objectives.map(o => `<li>${esc(o[0])}</li>`).join('')}</ul></div>
      <div class="row" style="margin-top:.6rem"><button class="btn solid" id="bnext">${last ? 'Open the evidence desk ▸' : 'Next ▸'}</button>${!last ? '<button class="link" id="bskip">Skip briefing</button>' : ''}<span class="hint">${cur.bi + 1} / ${C.briefing.length}</span></div>
    </div></div></div></section>`;
  const t = $('#btw');
  tw(t, C.briefing[cur.bi], () => { if (last) $('#bobj').classList.remove('hidden'); });
  t.addEventListener('click', skipTw);
  $('#bnext').onclick = () => { Sfx.click(); if (skipTw()) return; if (last) { cur.tab = 'files'; go('desk'); } else { cur.bi++; persist(); brief(C); } };
  const sk = $('#bskip'); if (sk) sk.onclick = () => { cur.bi = C.briefing.length - 1; persist(); brief(C); };
  bindActs(); saveDot();
}

// evidence desk
const ICON = { memo: '📄', table: '▦', log: '⌨', ticket: '🎫', mail: '✉' };
function lineText(d, it) { return it.c ? it.c.join('  ·  ') : it.t; }
function desk(C) {
  setBg('bg_desk', true); rain(false); startTick();
  const cur = S.cur; if (!cur.doc) cur.doc = C.docs[0].id;
  const isS = cur.doc === '__sample' && C.sample, sm = cur.sample ||= { ans: {}, done: false };
  const d = isS ? null : (C.docs.find(x => x.id === cur.doc) || C.docs[0]); if (d) cur.seen[d.id] = 1;
  const keys = keysOf(C), fk = cur.flagged.filter(x => C.clues[x] && C.clues[x].key).length, pct = Math.round(100 * fk / keys.length);
  const lvl = pct >= 80 ? 'HIGH' : pct >= 40 ? 'MEDIUM' : 'LOW';
  const flagsIn = doc => doc.items ? doc.items.filter((it, i) => cur.marks[doc.id + ':' + i] === 'flag').length : doc.rows.filter((it, i) => cur.marks[doc.id + ':' + i] === 'flag').length;
  const files = C.docs.map(x => `<button class="${d && x.id === d.id ? 'on' : ''}" data-doc="${x.id}"><span class="ic">${ICON[x.icon] || '📄'}</span>${esc(x.title)}${flagsIn(x) ? `<span class="cnt">📌${flagsIn(x)}</span>` : !cur.seen[x.id] ? '<span class="new"></span>' : ''}</button>`).join('');
  const talks = C.talks.map(t => { const ch = CHARS[t.who], st = cur.talks[t.who] || {}, lk = t.req && !t.req.every(r => cur.flagged.includes(r));
    return `<button class="talkbtn ${lk ? 'lk' : ''}" data-talk="${t.who}"><img src="${img('p_' + t.who)}" alt="">${esc(ch.name)}<span class="cnt">${lk ? '🔒' : st.done ? '✓' : st.node && st.node !== 'start' ? '…' : ''}</span></button>`; }).join('');
  const notes = cur.flagged.map((k, i) => { const c = C.clues[k]; if (!c) return ''; return `<div class="note ${c.src === 'talk' || cur.talkClues?.includes(k) ? 'talk' : ''} ${c.thread ? 'thr' : ''}" style="--r:${(i % 2 ? 1 : -1) * (0.6 + (i * 37 % 10) / 10)}deg"><b>${esc(c.t)}</b>${esc(c.n)}</div>`; }).join('');
  const herr = Object.keys(C.clues).filter(k => C.clues[k].herring && cur.herringIds?.includes(k)).map(k => `<div class="note herr"><b>${esc(C.clues[k].t)}</b>${esc(C.clues[k].n)}</div>`).join('');
  const objs = C.objectives.map(o => `<li class="${o[1].every(x => cur.flagged.includes(x)) ? 'ok' : ''}">${esc(o[0])}</li>`).join('');
  const needS = C.sample && !sm.done, canReport = fk >= C.minKeys && !needS;
  const tab = cur.tab || 'files';
  app.innerHTML = `<section class="screen">${caseHud(C)}<div class="desk">
    <div class="pane ${tab === 'files' ? 'show' : ''}" id="pfiles"><h3>CASE FILES <small>${C.docs.length} items</small></h3><div class="scroll files">${files}${C.sample ? `<div class="sect">WORKPAPER</div><button class="${isS ? 'on' : ''}" data-doc="__sample"><span class="ic">🧪</span>${esc(C.sample.title)}<span class="cnt">${sm.done ? '✓' : Object.keys(sm.ans).length + '/' + C.sample.rows.length}</span></button>` : ''}<div class="sect">INTERVIEWS</div>${talks}</div></div>
    <div class="pane ${tab === 'doc' ? 'show' : ''}" id="pdoc">${isS ? renderSample(C, sm) : `<h3>${esc(d.title.toUpperCase())} <small>tap a line to select</small></h3><div class="docsys">${esc(d.sys)}</div><div class="scroll doc" id="docb">${renderDoc(d)}</div>
      <div class="flagbar"><span class="sel-t" id="selt">Select a line that proves something.</span><button class="btn flagb" id="flagb" disabled>FLAG AS EVIDENCE</button></div>`}</div>
    <div class="pane ${tab === 'board' ? 'show' : ''}" id="pboard"><h3>EVIDENCE BOARD <small>${cur.flagged.length} pinned</small></h3>
      <div class="scroll"><div class="evboard">${notes || '<div class="empty">Nothing pinned yet.<br>Open a file, tap the line that proves something, then flag it.</div>'}${herr}</div>
      <div style="padding:0 .85rem"><div class="casehead">OBJECTIVES</div><ul class="objs">${objs}${C.sample ? `<li class="${sm.done ? 'ok' : ''}">Conclude the sample test (${esc(C.sample.id)})</li>` : ''}</ul></div></div>
      <div class="meter"><div class="lab">CASE STRENGTH <span>${lvl}</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div class="deskfoot"><button class="btn ghost" data-act="hint">Ask Meera for a hint (−5)</button><button class="btn gold" id="repb" ${canReport ? '' : 'disabled'}>File findings report ▸</button><span class="hint">${canReport ? 'You can file now — or dig deeper for a better score.' : fk < C.minKeys ? `Pin at least ${C.minKeys} key pieces of evidence (${fk}/${C.minKeys})${needS ? ' and conclude the sample test' : ''}.` : 'Conclude the sample test in your workpaper first.'}</span></div></div>
  </div><nav class="tabs"><button data-tab="files" class="${tab === 'files' ? 'on' : ''}"><i>🗂</i>Files</button><button data-tab="doc" class="${tab === 'doc' ? 'on' : ''}"><i>🔍</i>Document</button><button data-tab="board" class="${tab === 'board' ? 'on' : ''}"><i>📌</i>Board${cur.flagged.length ? `<span class="bdg">${cur.flagged.length}</span>` : ''}</button></nav></section>`;
  let sel = null;
  app.querySelectorAll('[data-doc]').forEach(b => b.onclick = () => { Sfx.paper(); cur.doc = b.dataset.doc; cur.tab = 'doc'; persist(); desk(C); const sc = $('#docb'); if (sc) sc.scrollTop = 0; });
  app.querySelectorAll('[data-talk]').forEach(b => b.onclick = () => { const t = C.talks.find(x => x.who === b.dataset.talk); if (t.req && !t.req.every(r => cur.flagged.includes(r))) { Sfx.wrong(); toast(`🔒 You need stronger evidence before you can approach ${esc(CHARS[t.who].name)}.`, 'bad'); return; } Sfx.click(); cur.who = t.who; go('talk'); });
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Sfx.click(); cur.tab = b.dataset.tab; persist(); app.querySelectorAll('.desk .pane').forEach(p => p.classList.remove('show')); $('#p' + cur.tab).classList.add('show'); app.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelectorAll('[data-sx]').forEach(b => b.onclick = () => { if (sm.done) return; Sfx.click(); sm.ans[b.dataset.sr] = b.dataset.sx === '1'; persist(); const y = $('#docb').scrollTop; desk(C); $('#docb').scrollTop = y; });
  const sc_ = $('#sconc'); if (sc_) sc_.onclick = () => { sm.done = true; const ok = C.sample.rows.filter((r, i) => sm.ans[i] === r.ex).length; ok === C.sample.rows.length ? Sfx.clue() : Sfx.paper(); toast(`Sample test concluded: <b>${ok}/${C.sample.rows.length}</b> conclusions correct.`, ok === C.sample.rows.length ? 'good' : ''); persist(); desk(C); };
  app.querySelectorAll('#docb .ln').forEach(el => el.onclick = () => { app.querySelectorAll('#docb .ln.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); sel = el.dataset.i; Sfx.click(); const it = (d.items || d.rows)[sel]; $('#selt').textContent = '› ' + lineText(d, it); $('#flagb').disabled = false; });
  const fb = $('#flagb'); if (fb) fb.onclick = () => { if (sel == null) return; flag(C, d, +sel); };
  $('#repb').onclick = () => { Sfx.click(); go('report'); };
  bindActs(); saveDot();
  if (!S.help) { S.help = 1; persist(); box(`<h3>THE EVIDENCE DESK</h3><p>1. Open a file from <b>Case Files</b>.<br>2. Tap the single line that <b>proves</b> something, then press <b>Flag as evidence</b>.<br>3. Flagging noise or red herrings costs points — think before you pin.<br>4. Some interview questions only unlock once you've pinned the right evidence. Present it and people talk.<br>5. Every case has a <b>sample test</b> workpaper: mark each item Pass or Exception, then conclude it.<br>6. When the case is strong enough, <b>File findings report</b>: culprit, failed control, root cause, recommendation.</p><p class="hint">Your progress saves automatically, every step.</p><div class="row"><button class="btn solid" data-close>Start investigating</button></div>`); }
}
function hint() {
  const C = CASES[S.cur.id], cur = S.cur; if (!C) return;
  const miss = Object.keys(C.clues).filter(k => C.clues[k].key && !cur.flagged.includes(k));
  let msg;
  if (miss.length) { const k = miss[0], d = C.docs.find(x => (x.items || x.rows).some(it => it.k === k)); msg = d ? `"Look again at the <b>${esc(d.title)}</b>. One line there matters more than you think."` : `"Talk to people. Someone knows more than they've said."`; }
  else if (C.sample && !(cur.sample || {}).done) msg = `"Your evidence is strong. Finish the <b>${esc(C.sample.title)}</b> workpaper before you file."`;
  else { const t = C.talks.find(x => !(cur.talks[x.who] || {}).done); msg = t ? `"Have you finished with <b>${esc(CHARS[t.who].name)}</b>? Present your evidence — that's when people talk."` : `"You have everything. Write it up — and keep the culprit and the control straight."`; }
  cur.hints = (cur.hints || 0) + 1; persist();
  box(`<h3>MEERA</h3><div class="row" style="align-items:flex-start;flex-wrap:nowrap"><img src="${img('p_meera')}" style="width:72px;height:72px;border-radius:50%;object-fit:cover" alt=""><p style="font-family:var(--type);font-size:1rem;margin:0">${msg}</p></div><p class="hint">Hints used this case: ${cur.hints} (−5 each)</p><div class="row"><button class="btn" data-close>Back to the desk</button></div>`);
}
function renderSample(C, sm) {
  const S_ = C.sample, all = S_.rows.every((r, i) => sm.ans[i] != null);
  const rows = S_.rows.map((r, i) => { const a = sm.ans[i], ok = a === r.ex;
    return `<tr><td class="sn">${i + 1}</td>${r.c.map((x, j) => `<td data-l="${esc(S_.cols[j])}">${esc(x)}</td>`).join('')}<td class="sx">${sm.done ? `<b class="${ok ? 'ok' : 'no'}">${a ? 'Exception' : 'Pass'} ${ok ? '✓' : '✗'}</b><div class="why">${esc(r.why)}</div>` : `<button class="sxb ${a === false ? 'on' : ''}" data-sr="${i}" data-sx="0">Pass</button><button class="sxb ex ${a === true ? 'on' : ''}" data-sr="${i}" data-sx="1">Exception</button>`}</td></tr>`; }).join('');
  return `<h3>${esc(S_.title.toUpperCase())} <small>${esc(S_.id)}</small></h3><div class="docsys">Workpaper ${esc(S_.id)} · Prepared by ${esc(userName())} · Reviewer M. Iyer</div>
    <div class="scroll doc" id="docb"><p class="sinstr">${esc(S_.instr)}</p><div class="tbwrap"><table class="tb samp"><thead><tr><th>#</th>${S_.cols.map(c => `<th>${esc(c)}</th>`).join('')}<th>Conclusion</th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <div class="flagbar"><span class="sel-t">${sm.done ? 'Test concluded. Exceptions support your findings.' : `${Object.keys(sm.ans).length}/${S_.rows.length} items concluded. Use the evidence files to decide.`}</span>${sm.done ? '' : `<button class="btn flagb" id="sconc" ${all ? '' : 'disabled'}>CONCLUDE TEST</button>`}</div>`;
}
function renderDoc(d) {
  const cur = S.cur, cls = i => { const m = cur.marks[d.id + ':' + i]; return 'ln' + (m === 'flag' ? ' flag' : m === 'miss' ? ' miss' : ''); };
  if (d.kind === 'table') return `<div class="tbwrap"><table class="tb"><thead><tr>${d.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${d.rows.map((r, i) => `<tr class="${cls(i)}" data-i="${i}">${r.c.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (d.kind === 'log') return `<div class="docbody log">${d.items.map((l, i) => `<div class="${cls(i)}" data-i="${i}">${esc(l.t)}</div>`).join('')}</div>`;
  if (d.kind === 'ticket') return `<div class="paper ticket">${d.items.map((r, i) => `<div class="${cls(i)} kv" data-i="${i}"><span>${esc(r.c[0])}</span><span>${esc(r.c[1])}</span></div>`).join('')}</div>`;
  const h = d.head || {};
  const hd = ['from', 'to', 'date'].filter(k => h[k]).map(k => `<b>${k[0].toUpperCase() + k.slice(1)}:</b><span>${esc(h[k])}</span>`).join('');
  return `<div class="paper ${d.kind === 'email' ? 'email' : ''}">${hd ? `<div class="hd">${hd}</div>` : ''}${h.subj ? `<div class="subj">${esc(h.subj)}</div>` : ''}${d.items.map((p, i) => `<div class="${cls(i)}" data-i="${i}">${esc(p.t)}</div>`).join('')}</div>`;
}
function flag(C, d, i) {
  const cur = S.cur, it = (d.items || d.rows)[i], id = d.id + ':' + i, k = it.k;
  if (!k) {
    if (cur.marks[id]) { toast('You already checked that line.'); return; }
    cur.marks[id] = 'miss'; cur.wrong++; Sfx.wrong(); toast('That line proves nothing on its own. Meera hates noise in a workpaper. <b>−3</b>', 'bad');
  } else {
    const c = C.clues[k];
    if (c.herring) {
      if (cur.marks[id]) { toast('Already noted as a red herring.'); return; }
      cur.marks[id] = 'flag'; cur.herring++; (cur.herringIds ||= []).push(k); Sfx.wrong(); toast(`<b>Red herring.</b> ${esc(c.n)} <b>−2</b>`, 'bad');
    } else if (cur.flagged.includes(k)) { cur.marks[id] = 'flag'; toast('That fact is already on your board.'); }
    else { cur.marks[id] = 'flag'; cur.flagged.push(k); Sfx.flag(); setTimeout(() => Sfx.clue(), 120); toast(`📌 <b>Evidence pinned:</b> ${esc(c.t)}`, 'good'); }
  }
  persist(); const sc = $('#docb').scrollTop; desk(C); $('#docb').scrollTop = sc;
}

// interviews
function talk(C) {
  setBg('bg_interview', true); rain(false); startTick();
  const cur = S.cur, T = C.talks.find(x => x.who === cur.who); if (!T) return go('desk');
  const ch = CHARS[T.who], st = cur.talks[T.who] ||= { node: 'start', done: false, sc: 0, used: [] };
  const node = T.nodes[st.node] || T.nodes.start;
  const pres = Math.max(0, Math.min(100, 30 + st.sc * 14));
  app.innerHTML = `<section class="screen">${caseHud(C)}<div class="iv"><div class="stage"><img src="${img('p_' + T.who)}" alt="${esc(ch.name)}"></div>
    <div class="pbar">PRESSURE<div class="bar"><i style="width:${pres}%"></i></div></div>
    <div class="dlg"><div class="spk">${esc(ch.name)} <small>· ${esc(T.intro)}</small></div><div class="tw" id="ttw"></div><div id="tch" class="choices"></div></div></div></section>`;
  const box = $('#tch');
  tw($('#ttw'), '"' + node.t + '"', () => {
    if (node.gain && !cur.flagged.includes(node.gain)) { cur.flagged.push(node.gain); (cur.talkClues ||= []).push(node.gain); Sfx.clue(); toast(`📌 <b>New lead:</b> ${esc(C.clues[node.gain].t)}`, 'good'); persist(); }
    let h = node.note ? `<div class="aside">${esc(node.note)}</div>` : '';
    if (node.ch) h += node.ch.map((c, i) => { const lk = c.req && !cur.flagged.includes(c.req);
      return `<button class="choice ${c.req ? 'ev' : ''}" data-i="${i}" ${lk ? 'disabled' : ''}><span class="k">${i + 1}</span><span>${esc(c.t)}${c.req ? `<span class="tagev">${lk ? '🔒 Needs evidence you have not pinned yet' : '📌 Present evidence'}</span>` : ''}</span></button>`; }).join('');
    else if (node.end) h += `<button class="btn solid" id="tend">End interview ▸</button>`;
    else h += `<button class="btn" id="tcont">Continue ▸</button>`;
    h += node.end ? '' : `<button class="link" id="tleave" style="align-self:flex-start">Leave for now</button>`;
    box.innerHTML = h;
    box.querySelectorAll('.choice').forEach(b => b.onclick = () => { const c = node.ch[+b.dataset.i], u = st.node + ':' + b.dataset.i; if (!st.used.includes(u)) { st.used.push(u); st.sc += c.sc || 0; } c.sc > 0 ? Sfx.click() : c.sc < 0 ? Sfx.wrong() : Sfx.click(); if (c.req) Sfx.paper(); st.node = c.to; persist(); talk(C); });
    const ce = $('#tcont'); if (ce) ce.onclick = () => { Sfx.click(); st.node = node.to; persist(); talk(C); };
    const en = $('#tend'); if (en) en.onclick = () => { Sfx.click(); st.done = true; cur.tab = 'files'; go('desk'); };
    const lv = $('#tleave'); if (lv) lv.onclick = () => { Sfx.click(); go('desk'); };
  });
  if (node.end) st.done = true;
  $('.dlg').addEventListener('click', e => { if (!e.target.closest('button')) skipTw(); });
  bindActs(); saveDot();
}

// findings report
function report(C) {
  setBg('bg_desk', true); rain(false); startTick();
  const cur = S.cur;
  const qs = C.report.map((q, qi) => `<div class="q"><h4>${qi + 1}. ${esc(q.q)}</h4><div class="opts ${q.kind === 'who' ? 'who' : ''}">${q.opts.map((o, oi) => `<button class="opt ${cur.ans[qi] === oi ? 'on' : ''}" data-q="${qi}" data-o="${oi}">${q.kind === 'who' ? (o.img ? `<img src="${img('p_' + o.img)}" alt="">` : `<div class="noimg">${esc(o.ph || '[ system ]')}</div>`) : ''}${esc(o.t)}</button>`).join('')}</div></div>`).join('');
  const all = C.report.every((q, i) => cur.ans[i] != null);
  app.innerHTML = `<section class="screen">${caseHud(C)}<div class="rep"><div class="repcard"><h2>FINDINGS REPORT</h2>
    <div class="sub">Case ${pad(C.no)} · ${esc(C.title)} · ${esc(C.area)} · Prepared by ${esc(userName())} · Reviewer: M. Iyer</div>${qs}
    <div class="row" style="margin-top:1.2rem"><button class="btn" id="rsub" ${all ? '' : 'disabled'}>Submit to partner ▸</button><button class="btn ghost" style="color:#3b2e14" id="rback">◂ Back to evidence</button>${cur.tries ? `<span class="hint" style="color:#6b5a36">Resubmission ${cur.tries} · −10 each</span>` : ''}</div></div></div></section>`;
  app.querySelectorAll('.opt').forEach(b => b.onclick = () => { Sfx.click(); cur.ans[+b.dataset.q] = +b.dataset.o; persist(); const sy = $('.rep').scrollTop; report(C); $('.rep').scrollTop = sy; });
  $('#rback').onclick = () => { Sfx.click(); cur.tab = 'board'; go('desk'); };
  $('#rsub').onclick = () => { Sfx.stamp(); verdict(C); };
  bindActs(); saveDot();
}
function score(C) {
  const cur = S.cur, keys = keysOf(C), fk = cur.flagged.filter(x => keys.includes(x)).length;
  const correct = C.report.map((q, i) => cur.ans[i] === q.a);
  const nC = correct.filter(Boolean).length, done = C.talks.filter(t => (cur.talks[t.who] || {}).done).length;
  const sOk = C.sample ? C.sample.rows.filter((r, i) => (cur.sample || { ans: {} }).ans[i] === r.ex).length : 0;
  const neg = C.talks.reduce((s, t) => s + Math.min(0, (cur.talks[t.who] || {}).sc || 0), 0);
  const parts = [
    ['Findings correct', nC * 15, `${nC}/4`],
    ['Key evidence pinned', Math.round(25 * fk / keys.length), `${fk}/${keys.length}`],
    ['Sample test', C.sample ? Math.round(10 * sOk / C.sample.rows.length) : 10, C.sample ? `${sOk}/${C.sample.rows.length}` : '—'],
    ['Interviews completed', Math.round(5 * done / C.talks.length), `${done}/${C.talks.length}`],
    ['Irrelevant flags', -3 * cur.wrong, cur.wrong],
    ['Red herrings', -2 * cur.herring, cur.herring],
    ['Hostile questioning', 2 * neg, -neg],
    ['Resubmissions', -10 * cur.tries, cur.tries],
    ['Hints from Meera', -5 * (cur.hints || 0), cur.hints || 0],
  ];
  const total = Math.max(0, Math.min(100, parts.reduce((s, p) => s + p[1], 0)));
  const solved = correct[0] && correct[1];
  const stars = !solved ? 0 : (nC === 4 && fk === keys.length && cur.wrong + cur.herring <= 2 && !cur.tries && (!C.sample || sOk >= C.sample.rows.length - 1)) ? 3 : nC >= 3 ? 2 : 1;
  return { parts, total, solved, stars, correct };
}
function verdict(C) {
  stopTick(); setBg('bg_verdict'); rain(false);
  const cur = S.cur, r = score(C);
  if (!r.solved) {
    Sfx.lose();
    app.innerHTML = `<section class="screen">${caseHud(C)}<div class="ver"><div class="vcard fail"><div class="seal">✕</div><h2>NOT PROVEN</h2><p class="hint">The partner sent your report back.</p>
      <div class="bd"><span>Culprit</span><span class="${r.correct[0] ? 'ok' : 'no'}">${r.correct[0] ? '✓ supported' : '✗ not supported'}</span><span>Failed control</span><span class="${r.correct[1] ? 'ok' : 'no'}">${r.correct[1] ? '✓ supported' : '✗ not supported'}</span></div>
      <div class="say">"${esc(C.debrief.lose)}" — Meera</div><button class="btn gold" id="vback">Review the evidence ▸</button></div></div></section>`;
    $('#vback').onclick = () => { Sfx.click(); cur.tries++; cur.ans = []; cur.tab = 'board'; go('desk'); };
    bindActs(); return;
  }
  Sfx.win();
  const prev = S.cases[C.id] || {}, oldRep = S.rep, oldRank = rankOf(oldRep).name;
  S.cases[C.id] = { solved: true, best: Math.max(prev.best || 0, r.total), stars: Math.max(prev.stars || 0, r.stars), last: r.total, time: cur.el, at: Date.now() };
  S.rep = Object.values(S.cases).reduce((s, c) => s + (c.solved ? c.best : 0), 0);
  for (const k of cur.flagged) { const c = C.clues[k]; if (c && c.thread) { const tx = `Case ${pad(C.no)}: ${c.n}`; if (!S.threads.includes(tx)) S.threads.push(tx); } }
  const newRank = rankOf(S.rep).name; S.cur = null; persist(true); updateLB();
  const nextM = META.find(m => m.no === C.no + 1);
  app.innerHTML = `<section class="screen">${hud()}<div class="ver"><div class="vcard"><div class="seal">⚖</div><h2>CASE SOLVED</h2><p class="hint">Culprit identified · Control: ${esc(C.report[1].opts[C.report[1].a].t.split(/ — |: | \(/)[0])}</p>
    <div class="bigstars">${'★'.repeat(r.stars)}<span class="off">${'★'.repeat(3 - r.stars)}</span></div><div class="hint">${r.stars}/3 · Score ${r.total} · Time ${fmtT(cur.el)}</div>
    <div class="bd">${r.parts.filter(p => p[1] !== 0 || p[0].startsWith('Find')).map(p => `<span>${p[0]} (${p[2]})</span><span class="${p[1] >= 0 ? 'ok' : 'no'}">${p[1] >= 0 ? '+' : ''}${p[1]}</span>`).join('')}</div>
    <div class="hint">Reputation ${oldRep} → <b style="color:var(--teal)">${S.rep}</b>${prev.best ? ` (best on this case: ${S.cases[C.id].best})` : ''}</div>
    ${newRank !== oldRank ? `<div class="rankup">PROMOTED TO ${newRank.toUpperCase()}</div>` : ''}
    <div class="say">"${esc(C.debrief.win)}" — Meera</div>
    <div class="row" style="justify-content:center">${C.no === 5 ? '<button class="btn gold" data-act="epi">Epilogue ▸</button>' : ''}${nextM && AVAIL[nextM.id] && unlocked(nextM) ? `<button class="btn gold" data-act="open" data-arg="${nextM.id}">Next case ▸</button>` : ''}<button class="btn" data-act="toBoard">Case board</button></div></div></div></section>`;
  bindActs(); saveDot();
}

const EPI = [
  "Monday, 15th December. The Audit Committee met at 8 AM behind closed doors. By 9:30, Kiran Varma's access to every NovaPay system had been revoked — within the hour, not within the month.",
  "The forensic team froze KV Holdings' account under a court order. Merchants were refunded every paisa of the rounding skim, with interest. NovaPay reported the incident to its regulator itself, before anyone else could.",
  "Rohit's settlement was cleared properly, through HR. Arjun and Farhan kept their jobs and lost their admin rights. Lakshmi got her forty terabytes of storage — and a working alert mailbox. Sneha's CAB now meets twice a week, and the approval gate can no longer be skipped.",
  "Meera signed the report herself. Under 'Prepared by' she wrote your name. Outside, the rain over HITEC City finally stopped. Every log told the truth. You just had to read them.",
];
function epilogue(i = 0) {
  stopTick(); setBg('bg_title', true); rain(i < EPI.length - 1);
  const last = i >= EPI.length - 1;
  app.innerHTML = `<section class="screen"><div class="brief"><div class="card" style="grid-template-columns:1fr;max-width:760px">
    <div><div class="casehead">EPILOGUE · ${i + 1}/${EPI.length}</div><div class="casetitle">Engagement Closed</div><div class="tw" id="etw"></div>
    <div id="ecr" class="hidden" style="margin-top:1rem;text-align:center"><div class="rankup">${esc(rankOf(S.rep).name.toUpperCase())} · REPUTATION ${S.rep}</div><p class="tagline" style="margin:.8rem 0 .2rem">Created by Akhila Sushanth</p><p class="hint">Thank you for playing Audit Detective.</p></div>
    <div class="row" style="margin-top:.8rem;justify-content:center"><button class="btn solid" id="enext">${last ? 'Case board' : 'Next ▸'}</button>${last ? '<button class="btn ghost" data-act="lb">Leaderboard</button>' : ''}</div></div></div></div></section>`;
  const t = $('#etw'); tw(t, EPI[i], () => { if (last) $('#ecr').classList.remove('hidden'); }); t.addEventListener('click', skipTw);
  $('#enext').onclick = () => { Sfx.click(); if (skipTw()) return; last ? board() : epilogue(i + 1); };
  bindActs();
}

// ---------------- leaderboard (this device) ----------------
function lbGet() { try { return JSON.parse(localStorage.getItem('auditdet_lb') || '{}'); } catch (e) { return {}; } }
function updateLB() {
  const lb = lbGet(), n = userName();
  lb[n.toLowerCase()] = { name: n, rep: S.rep, solved: solvedCount(), stars: Object.values(S.cases).reduce((s, c) => s + (c.stars || 0), 0), rank: rankOf(S.rep).name, at: Date.now() };
  try { localStorage.setItem('auditdet_lb', JSON.stringify(lb)); } catch (e) {}
}
function showLB() {
  if (solvedCount()) updateLB();
  const rows = Object.values(lbGet()).sort((a, b) => b.rep - a.rep || b.stars - a.stars).slice(0, 20);
  const me = userName().toLowerCase();
  box(`<h3>LEADERBOARD</h3><p class="hint" style="margin-top:-.4rem">Best careers played on this device.</p>
    ${rows.length ? `<table class="lb"><tr><th>#</th><th>Detective</th><th>Rank</th><th>Cases</th><th>★</th><th>Rep</th></tr>${rows.map((r, i) => `<tr class="${r.name.toLowerCase() === me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.rank)}</td><td>${r.solved}/5</td><td>${r.stars}</td><td>${r.rep}</td></tr>`).join('')}</table>` : '<p>No cases closed yet. Solve one to make the board.</p>'}
    <div class="row" style="margin-top:1rem"><button class="btn" data-close>Close</button></div>`);
}

// ---------------- modals ----------------
function box(html) { modal.innerHTML = `<div class="mbox">${html}</div>`; modal.classList.remove('hidden'); modal.querySelectorAll('[data-close]').forEach(b => b.onclick = closeBox); }
function closeBox() { modal.classList.add('hidden'); modal.innerHTML = ''; }
modal.addEventListener('click', e => { if (e.target === modal && !modal.dataset.lock) closeBox(); });
function confirmBox(t, msg, yes) { return new Promise(res => { box(`<h3>${t}</h3><p>${msg}</p><div class="row"><button class="btn red" id="cy">${yes}</button><button class="btn ghost" id="cn">Cancel</button></div>`); $('#cy').onclick = () => { closeBox(); res(true); }; $('#cn').onclick = () => { closeBox(); res(false); }; }); }
function authBox(mode = 'create', thenBoard) {
  box(`<div class="mtabs"><button class="${mode === 'create' ? 'on' : ''}" data-m="create">Create account</button><button class="${mode === 'signin' ? 'on' : ''}" data-m="signin">Sign in</button></div>
    <p style="margin-top:0">${mode === 'create' ? 'Pick a detective name and a password. Your career saves to the cloud automatically and follows you to any device. The same name and password also work in your other games.' : 'Welcome back, detective.'}</p>
    <label class="fld"><span>Detective name</span><input id="an" autocomplete="username" maxlength="16" placeholder="3–16 letters or numbers"></label>
    <label class="fld"><span>Password</span><input id="ap" type="password" autocomplete="${mode === 'create' ? 'new-password' : 'current-password'}" placeholder="At least 6 characters"></label>
    ${mode === 'create' ? '<p class="hint" style="margin-top:-.3rem">There is no password recovery, so keep it somewhere safe.</p>' : ''}
    <div class="err" id="ae"></div>
    <div class="row"><button class="btn solid" id="ago">${mode === 'create' ? 'Create & play' : 'Sign in'}</button><button class="link" id="aguest">Play as guest</button></div>`);
  modal.querySelectorAll('[data-m]').forEach(b => b.onclick = () => authBox(b.dataset.m, thenBoard));
  const go_ = async () => {
    const n = cleanName($('#an').value), p = $('#ap').value, e = $('#ae');
    const bad = checkName(n); if (bad) return e.textContent = bad;
    if (p.length < 6) return e.textContent = 'Password needs at least 6 characters.';
    const b = $('#ago'); b.disabled = true; b.textContent = 'Please wait…'; e.textContent = '';
    try {
      persist(true);
      if (mode === 'create') await Cloud.create(n, p); else await Cloud.signIn(n, p);
      loadSave(); closeBox(); toast(`Signed in as <b>${esc(Cloud.user.name)}</b>. Progress saves automatically.`, 'good');
      thenBoard ? board() : title();
    } catch (err) { e.textContent = errText(err); b.disabled = false; b.textContent = mode === 'create' ? 'Create & play' : 'Sign in'; }
  };
  $('#ago').onclick = go_; $('#ap').addEventListener('keydown', e => { if (e.key === 'Enter') go_(); });
  $('#aguest').onclick = () => { closeBox(); S.guestOk = true; persist(); thenBoard ? board() : title(); };
  setTimeout(() => $('#an') && $('#an').focus(), 60);
}
function settingsBox() {
  const st = S.settings;
  box(`<h3>SETTINGS</h3>
    <div class="toggle"><span>Sound</span><input type="checkbox" id="ss" ${st.sound ? 'checked' : ''}></div>
    <div class="toggle"><span>Rain ambience</span><input type="range" id="sr" min="0" max="1" step="0.1" value="${st.rain}"></div>
    <div class="toggle"><span>Text speed</span><select id="sp" style="background:#060a0c;color:#fff;border:1px solid #333;border-radius:5px;padding:.3em">${['slow', 'normal', 'fast', 'instant'].map(x => `<option ${st.speed === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div class="toggle"><span>Reduce motion</span><input type="checkbox" id="sm" ${st.rm ? 'checked' : ''}></div>
    <div class="row" style="margin-top:1rem"><button class="btn" data-close>Done</button>${S.cur ? '<button class="link" id="sab">Abandon open case</button>' : ''}</div>`);
  const up = () => { st.sound = $('#ss').checked; st.rain = +$('#sr').value; st.speed = $('#sp').value; st.rm = $('#sm').checked; applySettings(); persist(); Sfx.unlock(); };
  ['#ss', '#sr', '#sp', '#sm'].forEach(s => $(s).addEventListener('change', up));
  const ab = $('#sab'); if (ab) ab.onclick = async () => { closeBox(); if (await confirmBox('Abandon case?', 'Your progress on the open case will be lost. Solved cases are kept.', 'Abandon')) { S.cur = null; persist(true); title(); } };
}
function creditsBox() {
  box(`<h3>CREDITS</h3><p><b style="font-size:1.1rem;color:#ffd59b">Created by Akhila Sushanth</b></p>
    <p>Audit Detective is a work of fiction. NovaPay, Lantern &amp; Ledger Assurance and every person in this game are invented; any resemblance to real companies or people is coincidence. The audit procedures are modelled on real IT General Controls practice.</p>
    <p class="hint">Sound: every effect, the rain and the thunder are synthesised live in your browser — original, no recorded samples.<br>Fonts: Bebas Neue, Special Elite, IBM Plex Mono and Inter (SIL Open Font License).<br>Cloud save: Google Firebase.</p>
    <div class="row"><button class="btn" data-close>Close</button></div>`);
}

const ACT = {
  home: () => { persist(true); title(); },
  toBoard: () => { persist(true); board(); },
  board: () => { Sfx.unlock(); if (!Cloud.user && !S.guestOk) return authBox('create', true); board(); },
  cont: () => { Sfx.unlock(); S.cur ? resume() : board(); },
  auth: () => { Sfx.unlock(); authBox('create'); },
  open: id => openCase(id),
  epi: () => epilogue(0),
  mute: (a, e) => { S.settings.sound = !S.settings.sound; applySettings(); persist(); if (S.settings.sound) Sfx.unlock(); const b = e && e.currentTarget; if (b) b.textContent = S.settings.sound ? '🔊' : '🔇'; },
  hint: () => hint(),
  lb: showLB, settings: settingsBox, credits: creditsBox,
  signout: async () => { if (!(await confirmBox('Sign out?', 'Your progress is saved to the cloud. Sign back in with the same name and password on any device.', 'Sign out'))) return; await Cloud.signOut(); loadSave(); title(); },
};
document.addEventListener('keydown', e => {
  if (e.key === ' ' && twJob && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); skipTw(); }
  if (/^[1-4]$/.test(e.key) && !modal.innerHTML) { const b = app.querySelector(`.choice[data-i="${+e.key - 1}"]`); if (b && !b.disabled) b.click(); }
});
document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });

// ---------------- boot ----------------
(async function boot() {
  setBg('bg_title');
  app.innerHTML = `<section class="screen title"><h1 class="logo">AUDIT DETECTIVE</h1><p class="tagline">Opening the case files…</p></section><div class="credit">Created by Akhila Sushanth</div>`;
  ['bg_board', 'bg_desk', 'bg_interview', 'bg_verdict', 'p_meera'].forEach(n => { const i = new Image(); i.src = img(n); });
  await Promise.all([Cloud.init().catch(() => null), probeCases()]);
  loadSave(); title();
})();
window.__AD = { get S() { return S; }, Cloud };
