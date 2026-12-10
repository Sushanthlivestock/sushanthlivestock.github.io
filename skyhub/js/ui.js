// Sky Hub UI: screens, HUD, panel, saves, HQ
const UI = (() => {
  const $ = id => document.getElementById(id);
  const scr = $('screen');
  function h(tag, a, ...kids) {
    const e = document.createElement(tag);
    if (a) for (const k in a) {
      const v = a[k]; if (v == null || v === false) continue;
      if (k === 'cls') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), ev => { if (k === 'onclick') { SFX.init(); SFX.play('click'); } v(ev); });
      else e.setAttribute(k, v);
    }
    kids.flat().forEach(c => { if (c == null || c === false) return; e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return e;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- saves ----------
  const PREF = 'skyhub_prefs_v1';
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  let S = null;
  let prefs = Object.assign({ lang: 'en', music: 0.6, sfx: 0.8, mute: false }, ls(PREF) || {});
  LANG = prefs.lang;
  // the save lives online under the signed-in manager, cached on this device
  function save(now) { if (!S || !Cloud.user) return; S.saved = Date.now(); Cloud.persist(S, now === true); }
  function newSave(name, diff) {
    return migrate({
      v: 1, name, diff, cash: 1000000, airport: 0, day: 1, unlocked: 1, rating: 3.2, stars: {}, week: [], album: ['a00'], trophies: {},
      stats: { flights: 0, ontime: 0, streak: 0, bestStreak: 0, cargo: 0, bags: 0, breaks: 0 },
      res: { crew: 4, tug: 1, fuel: 1, catering: 1, belt: 1, van: 1, stairs: 1, gpu: 2 }, stands: 2, wideStand: false, lounge: false,
      fleet: [{ id: 1, type: 'atr', own: 'lease', reg: 'VT-AL1' }], routes: [{ id: 1, from: 'HYD', to: 'VTZ', plane: 1, fare: 0 }], nid: 2,
      fin: [], fuelIndex: 1, livery: { tail: '#1f3fa8', uniform: '#ff7a1a', santa: false },
      settings: { music: prefs.music, sfx: prefs.sfx, mute: prefs.mute, lang: prefs.lang }, tutorialDone: false, xmasDone: false, created: Date.now()
    });
  }
  function migrate(s) { s.stats = Object.assign({ flights: 0, ontime: 0, streak: 0, bestStreak: 0, cargo: 0, bags: 0, breaks: 0 }, s.stats || {}); s.week = s.week || []; s.fin = s.fin || []; s.trophies = s.trophies || {}; s.album = s.album || ['a00']; s.livery = s.livery || { tail: '#1f3fa8', uniform: '#ff7a1a', santa: false }; s.settings = s.settings || {}; return s; }
  const totalStars = s => Object.values(s.stars).reduce((a, b) => a + b, 0);
  function rankOf(s) { const ts = totalStars(s); let r = RANKS[0]; RANKS.forEach(x => { if (ts >= x[0]) r = x; }); return r; }
  const rankName = r => LANG === 'te' ? r[2] : r[1];
  function applySettings() {
    const st = S ? S.settings : prefs;
    LANG = st.lang || 'en'; SFX.set({ music: st.music, sfx: st.sfx, mute: !!st.mute });
    $('bMute').textContent = st.mute ? '🔇' : '🔊';
    document.documentElement.lang = LANG;
  }

  // ---------- screen helpers ----------
  let curScreen = null;
  function show(el, name) { scr.innerHTML = ''; scr.appendChild(el); scr.classList.add('on'); scr.scrollTop = 0; curScreen = name; scr.dataset.name = name || ''; closeKeys(); }
  function hide() { scr.classList.remove('on'); scr.innerHTML = ''; curScreen = null; scr.dataset.name = ''; }
  function toast(t) { const e = h('div', { cls: 'tst' }, t); $('toast').appendChild(e); setTimeout(() => e.remove(), 2700); }
  let bannerT = 0;
  function banner(t) { const b = $('eventBanner'); b.textContent = t; b.classList.add('show'); SFX.play('chime'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 2600); }
  const aq = []; let aBusy = false, lastSaid = {};
  function allen(txt) {
    if (!txt) return; const now = Date.now(); if (lastSaid[txt] && now - lastSaid[txt] < 6000) return; lastSaid[txt] = now;
    if (aq.length > 2) aq.shift(); aq.push(txt); if (!aBusy) nextAllen();
  }
  function nextAllen() { const el = $('allen'); if (!aq.length) { aBusy = false; el.classList.remove('talk'); return; } aBusy = true; el.classList.remove('talk'); void el.offsetWidth; $('allenTxt').textContent = aq.shift(); el.classList.add('talk'); setTimeout(nextAllen, 3300); }
  function review(r) {
    const box = $('reviews'); while (box.children.length > 2) box.firstChild.remove();
    const e = h('div', { cls: 'rev' }, h('div', { cls: 's' }, '★'.repeat(r.s) + '☆'.repeat(5 - r.s)), h('div', null, '"' + r.txt + '"'), h('div', { cls: 'n' }, '— ' + r.who + ', ' + r.route));
    box.appendChild(e); setTimeout(() => e.remove(), 4300); SFX.play('review', r.s >= 4); bounce('hRate');
  }
  function bounce(id) { const e = $(id) && $(id).parentElement; if (!e) return; e.classList.remove('bounce'); void e.offsetWidth; e.classList.add('bounce'); }
  function cashPos() { const r = $('hCashBox').getBoundingClientRect(), a = $('app').getBoundingClientRect(); return [r.left - a.left + 20, r.top - a.top + r.height / 2]; }
  function confetti(n = 120) {
    const c = h('canvas', { cls: 'confetti' }); document.body.appendChild(c); const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const ps = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, c: ['#ffd23a', '#ff4d6d', '#4dd2ff', '#7dffb0', '#fff'][Math.floor(Math.random() * 5)] }));
    let t = 0; (function f() { t++; x.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += 0.1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-4, -2, 8, 4); x.restore(); }); if (t < 200) requestAnimationFrame(f); else c.remove(); })();
  }

  // ---------- trophies / photos ----------
  const pending = [];
  function trophy(id) { if (!S || S.trophies[id]) return; S.trophies[id] = Date.now(); const t = TROPHIES.find(x => x.id === id); if (t) { toast('🏆 ' + t.ic + ' ' + t.en); SFX.play('star'); pending.push({ kind: 'trophy', t }); } }
  function photo(id) { if (!S || S.album.includes(id)) return; S.album.push(id); toast('📸 ' + T('unlocked')); SFX.play('star'); pending.push({ kind: 'photo', id }); }
  function checkTrophies() {
    if (!S) return;
    if (S.fleet.length >= 5) trophy('fleet5'); if (S.routes.length >= 5) trophy('routes5'); if (S.cash >= 1e7) trophy('crore');
    if (S.unlocked >= 7) trophy('dubai'); if ((S.stats.breaks || 0) >= 10) trophy('care');
    const r = rankOf(S); if (r === RANKS[RANKS.length - 1]) trophy('director'); if (totalStars(S) >= RANKS[2][0]) photo('a13');
  }

  // ---------- airline economics ----------
  function refFare(d) { return d > 2000 ? Math.round((2.6 * d + 4000) / 50) * 50 : Math.round((3.2 * d + 1800) / 50) * 50; }
  function routeCalc(r, s = S) {
    const pl = s.fleet.find(p => p.id === r.plane); if (!pl) return null;
    const P = PLANES[pl.type], d = distKm(r.from, r.to), ref = refFare(d), fare = r.fare || ref;
    const flights = Math.max(1, Math.min(P.perDay, Math.round(P.perDay * 700 / Math.max(d, 350))));
    const rm = 0.7 + 0.12 * s.rating;
    const lf = Math.max(0.15, Math.min(1, 0.92 * Math.pow(ref / fare, 1.5) * rm));
    const rev = P.seats * lf * fare * flights, fuel = d * P.fuelKm * flights * (s.fuelIndex || 1), fees = P.fee * flights;
    return { d, ref, fare, flights, lf, rev, fuel, fees, profit: rev - fuel - fees, pax: Math.round(P.seats * lf * flights) };
  }
  function airlineDay() {
    let rev = 0, fuel = 0, fees = 0, crew = 0, lease = 0;
    S.routes.forEach(r => { const c = routeCalc(r); if (c) { rev += c.rev; fuel += c.fuel; fees += c.fees; } });
    S.fleet.forEach(p => { crew += PLANES[p.type].crewDay; if (p.own === 'lease') lease += PLANES[p.type].leaseDay; });
    const o = { rev: Math.round(rev), fuel: Math.round(fuel), fees: Math.round(fees), crew, lease }; o.profit = o.rev - o.fuel - o.fees - o.crew - o.lease; return o;
  }

  // ---------- title / managers ----------
  function busyBtn(b, on) { if (on) { b.dataset.l = b.textContent; b.textContent = '⏳ ' + T('working'); b.setAttribute('disabled', 'true'); } else { b.removeAttribute('disabled'); if (b.dataset.l) b.textContent = b.dataset.l; } }
  function errBox() { return h('div', { cls: 'err', role: 'alert' }); }
  function sayErr(box, key) { box.textContent = key ? '⚠️ ' + T(key) : ''; if (key) { SFX.play('deny'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); } }
  function pwField(ph, auto) {
    const inp = h('input', { type: 'password', maxlength: '64', placeholder: ph, autocomplete: auto, autocapitalize: 'off', spellcheck: 'false' });
    const eye = h('button', { cls: 'eye', type: 'button', 'aria-label': T('showPw'), onclick: () => { const sh = inp.type === 'password'; inp.type = sh ? 'text' : 'password'; eye.textContent = sh ? '🙈' : '👁️'; inp.focus(); } }, '👁️');
    const w = h('div', { cls: 'pwrap' }, inp, eye); w.input = inp; return w;
  }
  function nameField(val) { return h('input', { type: 'text', maxlength: '16', placeholder: T('mgrName'), autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false', value: val || null }); }
  function title() {
    G.stop(); hudOff(); SFX.music('menu'); SFX.loop('amb', false); S = null; G.S = null; applySettings();
    const u = Cloud.user, olds = Cloud.oldSaves();
    const acct = u ? [
      h('div', { cls: 'card signed' }, h('div', { cls: 'muted' }, T('signedAs')), h('div', { cls: 'nm' }, '👤 ' + u.name),
        !Cloud.online ? h('div', { cls: 'muted' }, '📴 ' + T('offline')) : null,
        h('button', { cls: 'btn gold', onclick: openMine }, '▶ ' + T('cont')),
        h('div', { cls: 'row' }, h('button', { cls: 'btn ghost sm', onclick: () => doSignOut(title) }, '🚪 ' + T('signOut')), h('button', { cls: 'btn blue sm', onclick: () => doSignOut(signInScr) }, '🔄 ' + T('switchMgr'))))
    ] : [
      h('button', { cls: 'btn gold', onclick: () => signInScr() }, '🔑 ' + T('signIn')),
      h('button', { cls: 'btn', onclick: () => newMgr() }, '＋ ' + T('newMgr')),
      h('div', { cls: 'muted', style: 'text-align:center;margin:4px 0 12px' }, '🔒 ' + T('privateTxt'))
    ];
    show(h('div', { cls: 'scr' },
      h('div', { cls: 'logo' }, h('div', { cls: 't1' }, 'SKY HUB'), h('div', { cls: 't2' }, T('sub'))),
      h('div', { cls: 'hero' }, h('img', { cls: 'ph1', src: 'img/allen/a00.jpg', alt: 'Captain Allen' }), h('img', { cls: 'plane', src: 'img/spr/a320.webp', alt: '' }), h('div', { cls: 'cap' }, '👨‍✈️ ' + T('captain'))),
      ...acct,
      h('div', { cls: 'row' }, h('button', { cls: 'btn blue sm', onclick: () => settings(title) }, '⚙️ ' + T('settings')), h('button', { cls: 'btn blue sm', onclick: () => credits(title) }, 'ℹ️ ' + T('credits'))),
      olds.length ? h('button', { cls: 'linkbtn', onclick: oldList }, '📦 ' + T('oldSaves') + ' (' + olds.length + ')') : null,
      h('div', { cls: 'credit' }, STR.en.created)
    ), 'title');
  }
  async function doSignOut(next) {
    const st = Cloud.status();
    if (st.dirty) { await Cloud.flush(); }
    if (Cloud.status().dirty && !confirm(T('unsynced'))) return;
    await Cloud.signOut(); S = null; G.S = null; const cv = $('cv'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); toast('👋 ' + T('signOut')); next();
  }
  function openMine() {
    const c = Cloud.cached();
    S = migrate(c || newSave(Cloud.user.name, 'normal')); S.name = Cloud.user.name; G.S = S; applySettings();
    if (!c) { save(true); intro(); } else hq();
  }
  function signInScr(pre) {
    const nm = nameField(pre), pw = pwField(T('pw'), 'current-password'), err = errBox();
    const go = h('button', { cls: 'btn gold', onclick: async () => {
      const n = Cloud.cleanName(nm.value), p = pw.input.value;
      const k = n ? null : 'errNameEmpty'; if (k) return sayErr(err, k);
      if (!p) return sayErr(err, 'errPwEmpty');
      if (!navigator.onLine) return sayErr(err, 'errOffline');
      sayErr(err, null); busyBtn(go, true);
      try { const r = await Cloud.signIn(n, p); SFX.play('success'); S = migrate(r.save || newSave(r.user.name, 'normal')); S.name = r.user.name; G.S = S; applySettings(); toast('👋 ' + r.user.name);
        if (!r.save) { save(true); intro(); } else hq(); }
      catch (e) { busyBtn(go, false); sayErr(err, Cloud.errKey(e)); }
    } }, '🔑 ' + T('signIn'));
    [nm, pw.input].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go.click(); }));
    show(h('div', { cls: 'scr' }, h('h2', null, '🔑 ' + T('signIn')),
      h('div', { cls: 'card' }, h('label', null, T('mgrName')), nm, h('label', null, T('pw')), pw, err),
      go,
      h('button', { cls: 'linkbtn', onclick: () => { const box = h('div', { cls: 'card note' }, '🔐 ' + T('forgotTxt'), h('button', { cls: 'btn sm', style: 'margin-top:8px', onclick: () => newMgr() }, '＋ ' + T('newMgr'))); err.after(box); SFX.play('chime'); } }, T('forgot')),
      h('button', { cls: 'btn ghost', onclick: title }, T('back'))), 'signin');
    setTimeout(() => nm.focus(), 300);
  }
  // shared form for a new manager or claiming an old save
  function newMgr(claim) {
    let diff = 'normal';
    const nm = nameField(claim ? Cloud.cleanName(claim.save.name).replace(/[^A-Za-z0-9 _]/g, '').slice(0, 16) : ''), pw = pwField(T('pw'), 'new-password'), pw2 = pwField(T('pw2'), 'new-password'), err = errBox();
    const o1 = h('div', { cls: 'opt', onclick: () => sel('easy') }, h('b', null, '🧸 ' + T('easy')), h('div', null, T('easyD')));
    const o2 = h('div', { cls: 'opt sel', onclick: () => sel('normal') }, h('b', null, '🛫 ' + T('normal')), h('div', null, T('normalD')));
    function sel(d) { diff = d; o1.classList.toggle('sel', d === 'easy'); o2.classList.toggle('sel', d === 'normal'); SFX.play('click'); }
    const go = h('button', { cls: 'btn gold', onclick: async () => {
      const k = Cloud.checkNew(nm.value, pw.input.value, pw2.input.value); if (k) return sayErr(err, k);
      if (!navigator.onLine) return sayErr(err, 'errOffline');
      sayErr(err, null); busyBtn(go, true);
      try {
        if (claim) { await Cloud.claimOld(claim.key, nm.value, pw.input.value); S = migrate(Cloud.cached()); }
        else { const fresh = newSave(Cloud.cleanName(nm.value), diff); await Cloud.create(nm.value, pw.input.value, fresh); S = migrate(Cloud.cached() || fresh); }
        S.name = Cloud.user.name; G.S = S; applySettings(); SFX.play('success'); confetti(60);
        if (claim) { toast('📦 ✅ ' + S.name); hq(); } else intro();
      } catch (e) { busyBtn(go, false); sayErr(err, Cloud.errKey(e)); }
    } }, claim ? '📦 ' + T('claim') : '✈️ ' + T('create'));
    show(h('div', { cls: 'scr' }, h('h2', null, claim ? '📦 ' + T('claim') : '👤 ' + T('newMgr')),
      claim ? h('div', { cls: 'card note' }, T('claimTxt'), h('div', { cls: 'muted', style: 'margin-top:6px' }, `✈️ ${apName(AIRPORTS[claim.save.airport] || AIRPORTS[0])} · ${T('day')} ${claim.save.day} · ⭐ ${totalStars(migrate(claim.save))}`)) : null,
      h('div', { cls: 'card' }, h('label', null, T('mgrName')), nm, h('div', { cls: 'fhint' }, T('nameHint')),
        h('label', null, T('pw')), pw, h('label', null, T('pw2')), pw2, h('div', { cls: 'fhint' }, '🔒 ' + T('pwHint') + ' ' + T('forgotTxt')), err,
        claim ? null : [h('h3', null, T('diff')), o1, o2]),
      go, h('button', { cls: 'btn ghost', onclick: claim ? oldList : title }, T('back'))), 'new');
    setTimeout(() => nm.focus(), 300);
  }
  function oldList() {
    const olds = Cloud.oldSaves();
    show(h('div', { cls: 'scr' }, h('h2', null, '📦 ' + T('oldSaves')),
      h('div', { cls: 'card note' }, T('claimTxt')),
      ...(olds.length ? olds.map(o => { const sv = migrate(o.save), ap = AIRPORTS[sv.airport] || AIRPORTS[0];
        return h('div', { cls: 'card slot' }, h('div', { cls: 'info' }, h('div', { cls: 'nm' }, '👤 ' + sv.name), h('div', { cls: 'meta' }, `✈️ ${apName(ap)} · ${T('day')} ${sv.day} · ⭐ ${totalStars(sv)}`)),
          h('button', { cls: 'btn sm gold', onclick: () => Cloud.user ? doSignOut(() => newMgr(o)) : newMgr(o) }, '📦 ' + T('claim'))); })
        : [h('div', { cls: 'card', style: 'text-align:center;font-weight:800' }, T('noOld'))]),
      h('button', { cls: 'btn ghost', onclick: title }, T('back'))), 'old');
  }
  function delMgrScr(back) {
    const pw = pwField(T('pw'), 'current-password'), err = errBox();
    const go = h('button', { cls: 'btn red', onclick: async () => {
      if (!pw.input.value) return sayErr(err, 'errPwEmpty');
      if (!navigator.onLine || !Cloud.online) return sayErr(err, 'errOffline');
      sayErr(err, null); busyBtn(go, true);
      try { await Cloud.deleteManager(pw.input.value); S = null; G.S = null; SFX.play('success'); toast('🗑 ' + T('delDone')); title(); }
      catch (e) { busyBtn(go, false); const k = Cloud.errKey(e); sayErr(err, k === 'errCred' || k === 'errNoUser' ? 'errWrongPw' : k); }
    } }, '🗑 ' + T('delMgr'));
    show(h('div', { cls: 'scr' }, h('div', { cls: 'card', style: 'margin-top:12vh;text-align:center' }, h('h2', null, '🗑 ' + T('delMgr') + ' "' + (S ? S.name : '') + '"?'), h('div', { cls: 'muted', style: 'font-size:14px;margin-bottom:10px' }, T('delTxt')), pw, err),
      go, h('button', { cls: 'btn ghost', onclick: back }, T('back'))), 'del');
  }
  function intro() {
    show(h('div', { cls: 'scr' }, h('div', { cls: 'card', style: 'margin-top:8vh' },
      h('div', { cls: 'allenrow' }, h('img', { src: 'img/allen/a00.jpg' }), h('div', { cls: 'say' }, (LANG === 'te' ? `హాయ్ ${S.name}! ` : `Hi ${S.name}! `) + allenLine('hello'))),
      h('p', { style: 'font-weight:800;line-height:1.45' }, LANG === 'te' ? 'అలెన్ ఎయిర్ విమానాలు మీ గేట్లకు వస్తాయి. ప్రతి విమానాన్ని సమయానికి పంపండి: దించండి, ఇంధనం నింపండి, శుభ్రం చేయండి, ఎక్కించండి, పుష్‌బ్యాక్!' : 'Allen Air planes land at your gates. Turn each one around before its timer runs out: unload, refuel, clean, load and push back. On-time flights earn ₹ and stars!'),
      h('button', { cls: 'btn gold', onclick: dayIntro }, '👍 ' + (LANG === 'te' ? 'సరే, మొదలుపెడదాం!' : "Let's go!")))), 'intro');
  }

  // ---------- day intro / loading ----------
  function dayIntro() {
    G.stop(); hudOff(); SFX.music('menu');
    const ap = AIRPORTS[S.airport], fest = ap.fest[S.day];
    S.fuelIndex = (S.day > 1 && Math.random() < 0.15) ? 1.35 : 1;
    const ph = S.album[Math.floor(Math.random() * S.album.length)] || 'a00';
    const bar = h('i'); const btn = h('button', { cls: 'btn gold', disabled: 'true', onclick: () => startDay() }, '✈️ ' + T('startDay') + ' ' + S.day);
    const chal = dayChallenge(S.airport, S.day, S.diff);
    const fName = fest ? { xmas: '🎄 ' + T('xmas'), diwali: '🪔 ' + T('diwali'), sankranti: '🪁 ' + T('sankranti') }[fest] : null;
    show(h('div', { cls: 'scr' + (fest === 'xmas' ? ' xmas' : '') },
      h('div', { style: 'text-align:center;margin-top:2vh' }, h('div', { style: 'font-weight:900;color:#ffd23a;letter-spacing:2px' }, apName(ap).toUpperCase() + ' · ' + ap.code), h('h2', { style: 'font-size:34px' }, T('day') + ' ' + S.day + ' / 7')),
      fName ? h('div', { cls: 'card', style: 'text-align:center;background:linear-gradient(#e2324a,#8a1020);font-size:20px;font-weight:900' }, fName, h('div', { style: 'font-size:13px;opacity:.9' }, fest === 'xmas' ? 'Extra flights · Holiday travellers · Gift flights pay more 🎁' : 'Extra flights today · Festival flights pay more')) : null,
      h('div', { cls: 'card unlock rays', style: 'overflow:hidden' }, h('img', { src: 'img/allen/' + ph + '.jpg', style: 'width:52%' })),
      h('div', { cls: 'card' }, h('div', { cls: 'stat' }, h('span', null, '🎯 ' + T('challenge')), h('span', null, (LANG === 'te' ? chal.te : chal.en) + ' · +' + inr(chal.bonus))),
        h('div', { cls: 'stat' }, h('span', null, '⛽ Fuel price'), h('span', null, S.fuelIndex > 1 ? '📈 Spike +35%!' : 'Normal')),
        h('div', { cls: 'stat' }, h('span', null, '🏅 Rank'), h('span', null, rankName(rankOf(S))))),
      h('div', { cls: 'loadbar' }, bar), btn), 'dayintro');
    let p = 0; const done = () => { bar.style.width = '100%'; btn.removeAttribute('disabled'); };
    Promise.all([G.loadCore(v => { p = v; bar.style.width = (v * 85) + '%'; }), G.loadBg(ap)]).then(done, done);
  }
  function startDay() {
    SFX.init(); hide();
    G.S = S; const D = G.makeDay(S); D.speed = 1; $('bSpeed').textContent = '1×';
    hudOn(); G.start(); G.pause(false);
    SFX.music(D.fest === 'xmas' ? 'christmas' : D.fest ? 'festive' : 'game'); SFX.loop('amb', true);
    lastSig = ''; panel();
    if (D.fest) setTimeout(() => { banner({ xmas: '🎄 ' + T('xmas') + '!', diwali: '🪔 ' + T('diwali') + '!', sankranti: '🪁 ' + T('sankranti') + '!' }[D.fest]); allen(allenLine(D.fest)); }, 600);
    if (D.tut) setTimeout(() => allen(LANG === 'te' ? 'మొదటి విమానం వస్తోంది! దాన్ని నొక్కండి.' : 'Here comes your first flight! Tap the plane when it parks.'), 800);
    else if (!D.fest) setTimeout(() => allen(pick2([LANG === 'te' ? 'కొత్త రోజు, కొత్త విమానాలు!' : 'New day, new flights! You got this!', LANG === 'te' ? 'సిద్ధమా? వెళ్దాం!' : 'Ready, boss? Let\'s fly!'])), 700);
    S.settings.lastPlayed = Date.now();
  }
  const pick2 = a => a[Math.floor(Math.random() * a.length)];

  // ---------- HUD ----------
  function hudOn() { ['hud', 'panel', 'allen'].forEach(i => $(i).classList.remove('hidden')); $('hMgr').textContent = T('mgr') + ': ' + S.name; }
  function hudOff() { ['hud', 'panel', 'allen'].forEach(i => $(i).classList.add('hidden')); $('reviews').innerHTML = ''; const ev = document.querySelector('.evcard'); if (ev) ev.remove(); fingerOff(); }
  let shownCash = 0, hudT = 0;
  function tick(dt) {
    const D = G.D; if (!D || !G.running || !S) return;
    hudT += dt;
    shownCash += (S.cash - shownCash) * Math.min(1, dt * 6); if (Math.abs(S.cash - shownCash) < 500) shownCash = S.cash;
    $('hCash').textContent = inr(shownCash);
    $('hRate').textContent = S.rating.toFixed(1);
    if (hudT < 0.2) return; hudT = 0;
    const mins = 360 + Math.min(1, D.t / D.len) * 960; const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
    $('hDay').textContent = AIRPORTS[S.airport].code + ' ' + T('day') + ' ' + S.day; $('hClock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); $('hFF').textContent = D.ff ? ' ⏩' : '';
    const total = D.flights.length, done = D.st.handled, ot = done ? Math.round(D.st.ontime / done * 100) : 100;
    $('hGoal').innerHTML = `🎯 ${T('flights')} <b>${done}/${total}</b> · ⏱ <b>${ot}%</b><br>🏅 ${esc(LANG === 'te' ? D.chal.te : D.chal.en)} <b>+${inr(D.chal.bonus)}</b>`;
    const up = D.queue.map(f => h('div', { cls: 'arr hold' }, '🛬 ' + f.num + ' holding!'))
      .concat(D.flights.filter(f => f.st === 'sched').sort((a, b) => a.arr - b.arr).slice(0, 3).map(f => h('div', { cls: 'arr' }, '✈ ' + f.num + ' · ' + Math.max(0, Math.ceil(f.arr - D.t)) + 's')));
    const ar = $('hArr'); ar.innerHTML = ''; up.slice(0, 3).forEach(e => ar.appendChild(e));
    panel(true);
  }

  // ---------- bottom panel ----------
  let lastSig = '';
  function panel(soft) {
    const D = G.D; if (!D) return; const p = $('panel');
    const f = D.sel && D.planes.includes(D.sel) ? D.sel : null;
    const crewSig = D.crew.map(c => c.st.slice(0, 2) + (c.en < 30 ? 't' : '')).join('');
    const sig = f ? f.id + f.st + f.ph + (f.tasks ? Object.values(f.tasks).map(t => t.st.slice(0, 2)).join('') : '') + crewSig : 'none' + crewSig + D.planes.length;
    if (soft && sig === lastSig) { updDyn(f); return; }
    lastSig = sig; p.innerHTML = '';
    if (f && f.st === 'park') {
      const P = PLANES[f.type];
      const badges = [];
      if (f.kind === 'vip') badges.push(h('span', { cls: 'badge' }, '👑 VIP')); if (f.kind === 'cargo') badges.push(h('span', { cls: 'badge cargo' }, '📦 CARGO'));
      if (f.kind === 'med') badges.push(h('span', { cls: 'badge med' }, '🚑 PRIORITY')); if (f.kind === 'fest') badges.push(h('span', { cls: 'badge fest' }, D.fest === 'xmas' ? '🎁 HOLIDAY' : '🎉 FESTIVAL'));
      if (f.type === 'wide') badges.push(h('span', { cls: 'badge wide' }, 'WIDEBODY'));
      p.appendChild(h('div', { cls: 'pc-head' }, h('div', null, h('div', { cls: 'fno' }, '✈️ ' + f.num, ...badges), h('div', { cls: 'route' }, `${f.from} → ${f.to} · ${P.name} · ${G.STANDS[f.stand] ? (S.wideStand && f.stand === 1 ? 'W' : 'G') + (f.stand + 1) : ''}`)), h('div', { cls: 'tleft', id: 'pTime' }, '')));
      const ph = h('div', { cls: 'phases' }); for (let i = 0; i < 5; i++) ph.appendChild(h('div', { cls: 'ph' + (i < f.ph ? ' done' : i === f.ph ? ' cur' : '') }, (i < f.ph ? '✓ ' : '') + T('ph' + i))); p.appendChild(ph);
      const acts = h('div', { cls: 'acts' });
      Object.values(f.tasks).filter(t => TASKS[t.k].ph === Math.min(4, f.ph)).forEach(t => {
        const st = t.st; const cls = 'abtn ' + (st === 'ready' ? '' : st === 'queued' ? 'queued' : st === 'go' || st === 'run' ? 'run' : st === 'done' ? 'done' : 'lock');
        const kk = KEYOF[t.k]; const b = h('button', { cls: cls, 'data-k': t.k, title: G.taskLabel(f, t.k) + (kk ? ' (key ' + kk + ')' : '') }, kk ? h('span', { cls: 'kb' }, kk) : null, h('span', { cls: 'ic' }, st === 'done' ? '✅' : TASKS[t.k].ic), h('span', null, G.taskLabel(f, t.k)), h('span', { cls: 'cnt' }, st === 'queued' ? T('queued') : st === 'go' ? '🚚…' : ''), h('span', { cls: 'bar' }, h('i', { style: 'width:' + Math.round(t.p * 100) + '%' })));
        b.addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); if (t.st === 'ready') { const r = G.request(f, t.k); b.style.transform = 'scale(.92)'; panel(); } else if (t.st === 'locked') { SFX.play('deny'); toast('🔒 ' + (LANG === 'te' ? 'ముందు పని పూర్తి చేయండి' : 'Finish the earlier step first')); } else SFX.play('click'); });
        acts.appendChild(b);
      });
      if (f.ph > 4) acts.appendChild(h('div', { cls: 'idle-msg' }, '🛫 ...'));
      p.appendChild(acts);
      p.appendChild(h('div', { cls: 'pkeys' }, '⌨ 1 Fuel · 2 Bags · 3 Catering · 4 Cleaning · 5 Tug · Enter next job · Tab next plane'));
    } else if (f && f.st === 'in') {
      p.appendChild(h('div', { cls: 'idle-msg' }, `🛬 ${f.num} ${LANG === 'te' ? 'గేట్‌కు వస్తోంది…' : 'is taxiing to the gate…'}`));
    } else {
      p.appendChild(h('div', { cls: 'idle-msg' }, '👆 ' + T('tapPlane')));
      const vr = h('div', { cls: 'vehrow' }); [['🚜', 'tug'], ['⛽', 'fuel'], ['🍱', 'catering'], ['🧳', 'belt'], ['🧽', 'van'], ['🪜', 'stairs']].forEach(([i, k]) => { const n = D.veh.filter(v => v.type === k), fr = n.filter(v => v.st === 'idle').length; vr.appendChild(h('span', null, `${i} ${fr}/${n.length}`)); }); vr.appendChild(h('span', null, `⚡ ${D.gpuFree}/${S.res.gpu}`)); p.appendChild(vr); p.appendChild(h('div', { cls: 'pkeys' }, '⌨ Click a plane · scroll to zoom · drag to move · ? for keys'));
    }
    // crew bar
    const cb = h('div', { cls: 'crewbar' }, h('span', { cls: 'lbl' }, '👷 ' + T('crew')));
    D.crew.forEach(c => {
      const e = h('div', { cls: 'cm' + (c.st === 'break' ? ' brk' : c.en < 30 ? ' tired' : c.st !== 'idle' ? ' busy' : ''), 'data-c': c.id, title: c.st === 'break' ? T('onBreak') : c.en < 30 ? 'Tired: click for a tea break' : c.st !== 'idle' ? 'Busy' : 'Ready' }, c.st === 'break' ? '☕' : c.en < 30 ? '😓' : '👷', h('span', { cls: 'en' }, h('i', { style: 'width:' + c.en + '%' })));
      e.addEventListener('pointerdown', ev => { ev.preventDefault(); SFX.init(); if (c.st === 'break') { toast('☕ ' + T('onBreak')); return; } if (c.st !== 'idle') { SFX.play('deny'); toast(LANG === 'te' ? 'ఈ సిబ్బంది పనిలో ఉన్నారు' : 'This crew member is busy'); return; } if (c.en > 85) { SFX.play('deny'); toast(LANG === 'te' ? 'ఇంకా అలసిపోలేదు!' : 'Still full of energy!'); return; } G.restBreak(c); SFX.play('success'); toast('☕ ' + T('onBreak') + ' 12s'); lastSig = ''; panel(); });
      cb.appendChild(e);
    });
    p.appendChild(cb);
    updDyn(f); hints(f);
  }
  function updDyn(f) {
    const D = G.D;
    if (f && f.st === 'park') {
      const el = $('pTime'); if (el) { const left = f.dead - D.t; if (f.win > 900) { el.textContent = '⏱ ∞'; el.className = 'tleft'; } else { const s = Math.ceil(Math.abs(left)); el.textContent = (left < 0 ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); el.className = 'tleft' + (left < 0 ? ' bad' : left / f.win < 0.25 ? ' warn' : ''); } }
      document.querySelectorAll('.abtn').forEach(b => { const t = f.tasks[b.dataset.k]; if (t) { const i = b.querySelector('.bar i'); if (i) i.style.width = Math.round(t.p * 100) + '%'; } });
    }
    document.querySelectorAll('.cm').forEach(e => { const c = D.crew[+e.dataset.c]; if (c) e.querySelector('.en i').style.width = Math.round(c.en) + '%'; });
    hints(f);
  }
  // tutorial / kid hints
  let finger = null, lastTutPh = -1;
  function fingerOff() { if (finger) { finger.remove(); finger = null; } }
  function hints(f) {
    const D = G.D; if (!D) return;
    const on = D.tut || S.diff === 'easy';
    if (!on) { fingerOff(); return; }
    let target = null;
    if (f && f.st === 'park') {
      const b = document.querySelector('.abtn:not(.done):not(.lock):not(.run):not(.queued)');
      if (b) { const r = b.getBoundingClientRect(), a = $('app').getBoundingClientRect(); target = [r.left - a.left + r.width / 2, r.top - a.top + r.height * 0.55]; b.classList.add('hint'); }
      if (D.tut && f === D.flights[0] && f.ph !== lastTutPh && f.ph <= 4) { lastTutPh = f.ph; tutSay(f.ph, f); }
    } else {
      const needy = D.planes.find(p => p.st === 'park');
      if (needy) { const [w, hh] = G.planeWH(needy); const [x, y] = G.screenOf(needy.x, needy.y); target = [x, y]; if (D.tut && lastTutPh === -1) { lastTutPh = -2; allen(LANG === 'te' ? 'విమానాన్ని నొక్కండి!' : 'It parked! Tap the plane to select it.'); } }
    }
    if (target) { if (!finger) { finger = h('div', { cls: 'finger' }, '👆'); $('app').appendChild(finger); } finger.style.left = (target[0] - 10) + 'px'; finger.style.top = (target[1]) + 'px'; } else fingerOff();
  }
  function tutSay(ph, f) {
    const en = ['Step 1: tap CHOCKS, ' + G.taskLabel(f, 'bridge') + ' and POWER. Your crew runs to the plane!', 'Now DEBOARD the passengers and UNLOAD the BAGS.', 'Service time! FUEL, CATERING and CLEANING.', 'LOAD the BAGS and BOARD the new passengers.', 'Close the DOORS, call the PUSHBACK TUG, then HAND TO TOWER!'];
    const te = ['మొదట: చాక్స్, బ్రిడ్జ్, పవర్ నొక్కండి!', 'ఇప్పుడు ప్రయాణికులను దింపండి, బ్యాగులు దించండి.', 'ఇంధనం, క్యాటరింగ్, శుభ్రత!', 'బ్యాగులు ఎక్కించండి, ప్రయాణికులను ఎక్కించండి.', 'తలుపులు మూయండి, పుష్‌బ్యాక్, తర్వాత టవర్!'];
    allen((LANG === 'te' ? te : en)[ph]);
  }
  function tutDone() { allen(LANG === 'te' ? 'అద్భుతం! మీ మొదటి విమానం ఎగిరింది! 🎉' : 'Amazing! Your first flight is in the air! 🎉'); confetti(80); lastTutPh = -1; }
  function latePax(f) {
    allen(allenLine('late_pax'));
    const card = h('div', { cls: 'evcard' }, h('b', null, '🏃 ' + (LANG === 'te' ? 'ఆలస్య ప్రయాణికుడు' : 'Late passenger for ') + f.num + '!'), h('div', { style: 'font-size:13px' }, LANG === 'te' ? 'వేచి ఉండాలా?' : 'Mr. Rao is running to the gate. Wait for him?'),
      h('div', { cls: 'row' }, h('button', { cls: 'btn sm', onclick: () => pickc('wait') }, '⏳ Wait (+review)'), h('button', { cls: 'btn sm red', onclick: () => pickc('go') }, '🚪 Close boarding')));
    $('app').appendChild(card); let done = false;
    function pickc(c) { if (done) return; done = true; G.latePaxChoice(f, c); card.remove(); }
    setTimeout(() => pickc('wait'), 7000);
  }

  // HUD buttons
  $('bPause').addEventListener('click', () => { SFX.init(); SFX.play('click'); pauseMenu(); });
  $('bSpeed').addEventListener('click', () => { SFX.init(); SFX.play('click'); const D = G.D; if (!D) return; D.speed = D.speed === 1 ? 2 : 1; $('bSpeed').textContent = D.speed + '×'; });
  $('bMute').addEventListener('click', () => { SFX.init(); const st = S ? S.settings : prefs; st.mute = !st.mute; applySettings(); save(); ls(PREF, prefs); if (!st.mute) SFX.play('click'); });
  document.addEventListener('pointerdown', () => SFX.init(), { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.running && !G.paused && G.D && !G.D.ended) pauseMenu(); });


  // ---------- big screens: keyboard, fullscreen, shortcuts help ----------
  const KEYOF = { fuel: '1', unload: '2', load: '2', catering: '3', clean: '4', push: '5' };
  const KEYTASKS = { '1': ['fuel'], '2': ['unload', 'load'], '3': ['catering'], '4': ['clean'], '5': ['push'] };
  [['bSpeed', 'Game speed'], ['bMute', 'Sound on/off (M)'], ['bPause', 'Pause (Space)']].forEach(([id, t]) => $(id).title = t);
  const fsEl = document.documentElement;
  const fsOk = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function toggleFS() {
    if (!fsOk) return;
    try { if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
  }
  function fsBtn() { $('bFull').textContent = fsOn() ? '🗗' : '⛶'; $('bFull').title = (fsOn() ? 'Exit fullscreen' : 'Fullscreen') + ' (F)'; }
  if (!fsOk) $('bFull').style.display = 'none';
  $('bFull').addEventListener('click', () => { SFX.init(); SFX.play('click'); toggleFS(); });
  document.addEventListener('fullscreenchange', fsBtn); document.addEventListener('webkitfullscreenchange', fsBtn);
  $('bKeys').addEventListener('click', () => { SFX.init(); SFX.play('click'); toggleKeys(); });
  let keysEl = null;
  function closeKeys() { if (keysEl) { keysEl.remove(); keysEl = null; } }
  function toggleKeys() {
    if (keysEl) { closeKeys(); return; }
    const k = (key, what) => h('div', { cls: 'k' }, h('kbd', null, key), h('span', null, what));
    keysEl = h('div', { cls: 'keys', onclick: e => { if (e.target === keysEl) closeKeys(); } }, h('div', { cls: 'box' }, h('h3', null, '⌨ Keyboard shortcuts'),
      k('1', '⛽ Fuel'), k('2', '🧳 Bags (unload or load)'), k('3', '🍱 Catering'), k('4', '🧽 Cleaning'), k('5', '🚜 Pushback tug'),
      k('Enter', '👉 Next ready job for the selected plane'), k('Tab', '✈️ Select the next plane'), k('Space', '⏸ Pause / resume'),
      k('F', '⛶ Fullscreen'), k('M', '🔊 Sound on/off'), k('+  −  0', '🔍 Zoom in, out, reset'), k('Esc', '✖ Close menus'), k('?', '⌨ This help'),
      h('div', { cls: 'muted' }, 'Mouse: click a plane to manage it, scroll to zoom, drag the apron to look around, double-click to reset.')));
    $('app').appendChild(keysEl);
  }
  function inPlay() { const D = G.D; return !!(D && G.running && !D.ended && !curScreen); }
  function taskKey(key) {
    const D = G.D; if (!inPlay() || G.paused) return;
    const f = D.sel && D.planes.includes(D.sel) ? D.sel : null;
    if (!f || f.st !== 'park') { SFX.play('deny'); toast('👆 ' + (LANG === 'te' ? 'ముందు విమానాన్ని ఎంచుకోండి' : 'Select a plane first')); return; }
    const ks = KEYTASKS[key].filter(k => f.tasks[k]);
    if (!ks.length) { SFX.play('deny'); toast(LANG === 'te' ? 'ఈ విమానానికి ఈ పని లేదు' : 'Not needed for this flight'); return; }
    const k = ks.find(k => f.tasks[k].st === 'ready') || ks.find(k => f.tasks[k].st !== 'done') || ks[0];
    const b = document.querySelector('#panel .abtn[data-k="' + k + '"]');
    if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return; }
    if (f.tasks[k].st === 'done') { SFX.play('click'); return; }
    SFX.play('deny'); toast('🔒 ' + (LANG === 'te' ? 'ముందు పని పూర్తి చేయండి' : 'Finish the earlier step first'));
  }
  function nextPlane() {
    const D = G.D; if (!inPlay()) return;
    const ps = D.planes.filter(f => f.st === 'park' || f.st === 'in').sort((a, b) => a.stand - b.stand); if (!ps.length) return;
    const i = ps.indexOf(D.sel), f = ps[(i + 1) % ps.length]; D.sel = f; f.bounce = 1; SFX.play('select'); panel();
  }
  function escape() {
    const v = document.querySelector('.viewer'); if (v) { v.remove(); return true; }
    if (keysEl) { closeKeys(); return true; }
    if (curScreen === 'pause') { hide(); G.pause(false); return true; }
    if (curScreen) {
      const back = [...scr.querySelectorAll('button')].reverse().find(b => b.textContent.trim() === T('back'));
      if (back) { back.click(); return true; }
      return false;
    }
    if (inPlay() && G.D.sel) { G.D.sel = null; panel(); return true; }
    return false;
  }
  document.addEventListener('keydown', e => {
    const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (typing) tg.blur(); if (escape()) e.preventDefault(); return; }
    if (typing) return;
    SFX.init();
    const k = e.key;
    if (KEYTASKS[k] && inPlay()) { e.preventDefault(); if (!e.repeat) taskKey(k); return; }
    if (k === ' ' || k === 'Spacebar') {
      if (curScreen !== 'pause' && !inPlay()) return;
      e.preventDefault(); spaceEat = true; if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (curScreen === 'pause') { SFX.play('click'); hide(); G.pause(false); } else if (inPlay()) { SFX.play('click'); closeKeys(); pauseMenu(); }
      return;
    }
    if (k === 'f' || k === 'F') { e.preventDefault(); toggleFS(); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); $('bMute').click(); return; }
    if (k === '?' || (k === '/' && e.shiftKey)) { e.preventDefault(); toggleKeys(); return; }
    if (k === 'Enter' && inPlay() && !G.paused) {
      const b = document.querySelector('#panel .abtn:not(.done):not(.lock):not(.run):not(.queued)');
      if (b) { e.preventDefault(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }
      return;
    }
    if (k === 'Tab' && inPlay()) { e.preventDefault(); nextPlane(); return; }
    if ((k === '+' || k === '=') && inPlay()) { e.preventDefault(); G.zoom(1.2); return; }
    if ((k === '-' || k === '_') && inPlay()) { e.preventDefault(); G.zoom(1 / 1.2); return; }
    if (k === '0' && inPlay()) { e.preventDefault(); G.resetView(); return; }
  });
  let spaceEat = false;
  document.addEventListener('keyup', e => { if (e.key === ' ' && spaceEat) { e.preventDefault(); spaceEat = false; } });
  window.addEventListener('resize', () => { lastSig = ''; fingerOff(); if (G.D && G.running) panel(); });

  function pauseMenu() {
    if (!G.D || G.D.ended) return; G.pause(true);
    show(h('div', { cls: 'scr glass' }, h('div', { style: 'margin-top:14vh' }, h('h2', { style: 'text-align:center;font-size:32px' }, '⏸ ' + T('pause')),
      h('button', { cls: 'btn', onclick: () => { hide(); G.pause(false); } }, '▶ ' + T('resume')),
      h('button', { cls: 'btn blue', onclick: () => settings(pauseMenu) }, '⚙️ ' + T('settings')),
      h('button', { cls: 'btn blue', onclick: () => { G.D.ended = true; G.stop(); dayIntro(); } }, '🔁 ' + T('tryAgain')),
      h('button', { cls: 'btn red', onclick: () => { G.D.ended = true; save(true); title(); } }, '🏠 ' + T('quit')),
      h('div', { cls: 'muted', style: 'text-align:center' }, LANG === 'te' ? 'బయటకు వెళ్తే ఈ రోజు మళ్ళీ మొదలవుతుంది.' : 'Quitting restarts today next time. Money and upgrades are saved.'))), 'pause');
  }

  // ---------- settings / credits ----------
  function settings(back) {
    const st = S ? S.settings : prefs;
    const mk = (k, lbl) => { const r = h('input', { type: 'range', min: '0', max: '1', step: '0.05', cls: 'slider', value: String(st[k] == null ? 0.7 : st[k]) }); r.addEventListener('input', () => { st[k] = +r.value; applySettings(); }); r.addEventListener('change', () => { SFX.play('coin'); persist(); }); return h('div', null, h('b', null, lbl), r); };
    function persist() { if (S) save(); else ls(PREF, prefs); if (S) { prefs = Object.assign(prefs, { lang: st.lang }); ls(PREF, prefs); } }
    const muteB = h('button', { cls: 'btn sm ' + (st.mute ? 'red' : 'blue'), onclick: () => { st.mute = !st.mute; applySettings(); persist(); settings(back); } }, st.mute ? '🔇 ON' : '🔊 OFF');
    const lang = (l, n) => h('button', { cls: 'btn sm ' + (st.lang === l || (!st.lang && l === 'en') ? 'gold' : 'ghost'), onclick: () => { st.lang = l; prefs.lang = l; applySettings(); persist(); if (S && G.D) { $('hMgr').textContent = T('mgr') + ': ' + S.name; lastSig = ''; } settings(back); } }, n);
    show(h('div', { cls: 'scr' }, h('h2', null, '⚙️ ' + T('settings')),
      h('div', { cls: 'card' }, mk('music', '🎵 ' + T('music')), mk('sfx', '🔔 ' + T('sfx')), h('div', { cls: 'row', style: 'margin-top:8px' }, h('b', null, '🔇 ' + T('mute')), muteB)),
      h('div', { cls: 'card' }, h('b', null, '🌐 ' + T('lang')), h('div', { cls: 'row', style: 'margin-top:8px' }, lang('en', 'English'), lang('te', 'తెలుగు'))),
      S ? h('div', { cls: 'muted', style: 'text-align:center' }, (LANG === 'te' ? 'ఈ సెట్టింగ్స్ ఈ మేనేజర్ కోసం సేవ్ అవుతాయి: ' : 'Saved for manager: ') + S.name) : null,
      h('button', { cls: 'btn', onclick: () => back() }, T('back')),
      S && Cloud.user && !(G.D && !G.D.ended) ? h('div', { cls: 'card danger' }, h('b', null, '🗑 ' + T('delMgr')), h('div', { cls: 'muted' }, T('delTxt').split('. ')[0] + '.'), h('button', { cls: 'btn red sm', style: 'margin-top:8px', onclick: () => delMgrScr(() => settings(back)) }, T('delMgr'))) : null), 'settings');
  }
  function credits(back) {
    show(h('div', { cls: 'scr' }, h('div', { cls: 'logo' }, h('div', { cls: 't1' }, 'SKY HUB'), h('div', { cls: 't2' }, T('sub'))),
      h('div', { cls: 'card', style: 'text-align:center' }, h('h2', null, STR.en.created), h('div', { style: 'font-weight:800;margin:6px 0' }, '👨‍✈️ Starring Captain Allen'),
        h('img', { src: 'img/allen/a00.jpg', style: 'width:120px;border-radius:14px;border:3px solid #fff;margin:8px auto;display:block' }),
        h('p', { cls: 'muted' }, 'Allen Air is a fictional airline. Airports are inspired by real cities; no real airline or airport logos are used.'),
        h('p', { cls: 'muted' }, 'Original music and sound effects made for this game.'), h('p', { cls: 'muted' }, 'Version 1.0 · Dec 2026')),
      h('button', { cls: 'btn', onclick: () => back() }, T('back'))), 'credits');
  }

  // ---------- day end ----------
  function dayEnd(D) {
    G.pause(true);
    setTimeout(() => finishDay(D), 1400);
  }
  function finishDay(D) {
    G.stop(); hudOff(); SFX.loop('amb', false); SFX.loop('rain', false);
    const st = D.st, easy = S.diff === 'easy';
    const total = D.flights.length, ot = total ? st.ontime / total : 1;
    const avgRev = st.reviews.length ? st.reviews.reduce((a, b) => a + b, 0) / st.reviews.length : 3;
    const score = ot * 0.7 + (avgRev / 5) * 0.3;
    const th = easy ? [0.72, 0.5, 0.2] : [0.88, 0.68, 0.42];
    const stars = score >= th[0] ? 3 : score >= th[1] ? 2 : score >= th[2] ? 1 : 0;
    // challenge
    const ch = D.chal; let chOk = false;
    if (ch.id === 'ontime') chOk = st.late === 0 && st.handled > 0; if (ch.id === 'fast') chOk = st.fastest < 45; if (ch.id === 'five') chOk = st.five >= 3;
    if (ch.id === 'nobump') chOk = st.bumps === 0 && st.handled > 0; if (ch.id === 'rest') chOk = st.rested > 0; if (ch.id === 'bags') chOk = st.bagsFound > 0;
    if (chOk) S.cash += ch.bonus;
    const air = airlineDay(); S.cash += air.profit; S.fin.push(Object.assign({ day: S.day, ap: S.airport, ground: st.earned + (chOk ? ch.bonus : 0) }, air)); if (S.fin.length > 21) S.fin.shift();
    // trophies & photos
    if (stars === 3) { trophy('perfect'); photo('a03'); }
    if (D.fest && stars >= 1) { trophy('fest'); S.stats.fest = (S.stats.fest || 0) + 1; }
    if (D.fest === 'xmas' && stars >= 1) { S.xmasDone = true; photo('a12'); if (stars >= 2) trophy('xmas'); }
    if (!easy && st.bumps === 0 && st.handled >= 3) trophy('safe');
    const passed = stars > 0 || easy;
    const key = S.airport + '-' + S.day;
    if (passed) { S.stars[key] = Math.max(S.stars[key] || 0, stars); }
    checkTrophies();
    const dayWas = S.day; let weekEnd = false;
    if (passed) { S.day++; if (S.day > 7) weekEnd = true; }
    const bankrupt = S.cash < -5000000;
    save(true);
    // report
    SFX.music(null); setTimeout(() => SFX.play('victory'), 300); setTimeout(() => SFX.music('menu'), 3800);
    if (stars >= 2) setTimeout(() => confetti(), 500);
    const starEl = h('div', { cls: 'bigstars' }, ...[0, 1, 2].map(i => h('span', { cls: i < stars ? 'on' : '', style: `animation-delay:${0.4 + i * 0.35}s` }, '★')));
    [0, 1, 2].forEach(i => { if (i < stars) setTimeout(() => SFX.play('star'), 400 + i * 350); });
    const ph = S.album[Math.floor(Math.random() * S.album.length)] || 'a00';
    const say = stars >= 2 ? T('wellDone') : stars === 1 ? (LANG === 'te' ? 'కెప్టెన్ అలెన్: బాగుంది! రేపు ఇంకా బాగా!' : 'Captain Allen says: Good job! Even better tomorrow!') : (LANG === 'te' ? 'పర్వాలేదు! మళ్ళీ ప్రయత్నిద్దాం!' : "Don't worry! Let's try again together!");
    const row = (a, b) => h('div', { cls: 'stat' }, h('span', null, a), h('span', null, b));
    show(h('div', { cls: 'scr' }, h('h2', { style: 'text-align:center' }, '📋 ' + T('report') + ' · ' + T('day') + ' ' + dayWas), starEl,
      h('div', { cls: 'card allenrow' }, h('img', { src: 'img/allen/' + ph + '.jpg' }), h('div', { cls: 'say' }, say)),
      h('div', { cls: 'card' }, row('✈️ ' + T('flights'), st.handled + ' / ' + total), row('⏱ ' + T('ontime'), Math.round(ot * 100) + '%'), row('⭐ ' + T('reviews'), avgRev.toFixed(1) + ' / 5 (' + st.reviews.length + ')'),
        row('💰 ' + T('earned') + ' (ground)', inr(st.earned)), row('🎯 ' + (LANG === 'te' ? ch.te : ch.en), chOk ? '✅ +' + inr(ch.bonus) : '❌'),
        S.diff !== 'easy' ? row('💥 Vehicle bumps', String(st.bumps)) : null, st.bagsFound ? row('🧳 Lost bags found', String(st.bagsFound)) : null),
      h('div', { cls: 'card' }, h('b', null, '🛩️ Allen Air today'), row('Ticket revenue', inr(air.rev)), row('Fuel' + (S.fuelIndex > 1 ? ' 📈' : ''), '−' + inr(air.fuel)), row('Crew salaries', '−' + inr(air.crew)), row('Airport fees', '−' + inr(air.fees)), row('Leases', '−' + inr(air.lease)), row('Airline profit', inr(air.profit)), row('💼 Cash now', inr(S.cash))),
      bankrupt ? h('button', { cls: 'btn red', onclick: gameOver }, T('gameOver') + ' →') :
        passed ? h('button', { cls: 'btn gold', onclick: () => afterReport(weekEnd) }, T('nextDay') + ' →') : h('button', { cls: 'btn gold', onclick: () => dayIntro() }, '🔁 ' + T('tryAgain'))
    ), 'report');
  }
  function showPending(then) {
    const p = pending.shift(); if (!p) return then();
    SFX.play('success'); confetti(60);
    if (p.kind === 'photo') { const a = ALBUM.find(x => x.id === p.id);
      show(h('div', { cls: 'scr' }, h('div', { cls: 'unlock rays', style: 'margin-top:8vh' }, h('h2', null, '📸 ' + T('unlocked')), h('img', { src: 'img/allen/' + p.id + '.jpg' }), h('h3', null, a ? a.en : ''), h('div', { cls: 'muted' }, T('album'))), h('button', { cls: 'btn gold', style: 'margin-top:20px', onclick: () => showPending(then) }, '👍')), 'unlock');
    } else {
      show(h('div', { cls: 'scr' }, h('div', { cls: 'unlock rays', style: 'margin-top:14vh' }, h('div', { style: 'font-size:90px;animation:pop .6s' }, p.t.ic), h('h2', null, '🏆 ' + p.t.en), h('div', { cls: 'muted' }, p.t.d)), h('button', { cls: 'btn gold', style: 'margin-top:20px', onclick: () => showPending(then) }, '👍')), 'unlock');
    }
  }
  function afterReport(weekEnd) {
    showPending(() => { if (weekEnd) weekReport(); else hq(); });
  }
  function weekStars() { let s = 0; for (let d = 1; d <= 7; d++) s += S.stars[S.airport + '-' + d] || 0; return s; }
  function weekReport() {
    const ws = weekStars(), next = AIRPORTS[S.airport + 1], need = next ? Math.ceil(next.need * (S.diff === 'easy' ? 0.6 : 1)) : 0;
    const ok = ws >= need;
    const cv = h('canvas', { cls: 'chart', width: '660', height: '340' });
    const days = S.fin.filter(f => f.ap === S.airport).slice(-7);
    setTimeout(() => drawChart(cv, days), 50);
    let msg, btn;
    const ap = AIRPORTS[S.airport];
    photo(WEEK_PHOTO[S.airport]);
    if (!next) { msg = '🏆 You finished all 8 airports! Allen Air is a world-class airline!'; btn = () => { S.day = 1; save(); showPending(hq); }; confetti(200); }
    else if (ok) { msg = '🎉 ' + T('newAirport') + ' ' + apName(next) + '!'; btn = () => { S.airport++; S.unlocked = Math.max(S.unlocked, S.airport + 1); S.day = 1; checkTrophies(); save(); showPending(hq); }; }
    else { msg = (LANG === 'te' ? 'తదుపరి ఎయిర్‌పోర్ట్ కోసం ' : 'You need ') + need + ' ★ ' + (LANG === 'te' ? 'కావాలి. ఈ వారం మళ్ళీ ఆడండి!' : 'this week to unlock ' + apName(next) + '. Let\'s replay the week and shine!'); btn = () => { for (let d = 1; d <= 7; d++) delete S.stars[S.airport + '-' + d]; S.day = 1; save(); showPending(hq); }; }
    const tot = days.reduce((a, f) => ({ ground: a.ground + f.ground, rev: a.rev + f.rev, profit: a.profit + f.profit + f.ground }), { ground: 0, rev: 0, profit: 0 });
    save();
    show(h('div', { cls: 'scr' }, h('h2', { style: 'text-align:center' }, '📊 Quarterly Report · ' + apName(ap)),
      h('div', { cls: 'bigstars', style: 'font-size:28px' }, '★ ' + ws + ' / 21'),
      h('div', { cls: 'card' }, cv, h('div', { cls: 'muted', style: 'margin-top:6px' }, '🟩 Ground ops  🟦 Airline revenue  🟥 Airline costs'),
        h('div', { cls: 'stat' }, h('span', null, 'Ground ops earned'), h('span', null, inr(tot.ground))), h('div', { cls: 'stat' }, h('span', null, 'Ticket revenue'), h('span', null, inr(tot.rev))), h('div', { cls: 'stat' }, h('span', null, 'Total profit'), h('span', null, inr(tot.profit)))),
      h('div', { cls: 'card', style: 'font-weight:900;font-size:16px;text-align:center' }, msg),
      h('button', { cls: 'btn gold', onclick: btn }, (ok || !next ? '✈️ ' : '🔁 ') + 'Continue')), 'week');
    if (ok) SFX.play('victory');
  }
  function drawChart(cv, days) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
    if (!days.length) return;
    const vals = days.flatMap(d => [d.ground, d.rev, d.fuel + d.crew + d.fees + d.lease]); const mx = Math.max(1, ...vals);
    const bw = (W - 40) / days.length;
    x.fillStyle = '#ffffff55'; x.font = 'bold 18px system-ui';
    days.forEach((d, i) => {
      const bx = 30 + i * bw; const bars = [[d.ground, '#2fbf71'], [d.rev, '#3c7cf0'], [d.fuel + d.crew + d.fees + d.lease, '#e5484d']];
      bars.forEach(([v, c], j) => { const hh = (H - 50) * v / mx; x.fillStyle = c; x.fillRect(bx + j * (bw / 3.6) + 4, H - 30 - hh, bw / 4, hh); });
      x.fillStyle = '#fff'; x.fillText('D' + d.day, bx + bw / 3, H - 6);
    });
  }
  function gameOver() {
    SFX.play('fail');
    show(h('div', { cls: 'scr' }, h('div', { style: 'margin-top:12vh;text-align:center' }, h('div', { style: 'font-size:80px' }, '💸'), h('h2', { style: 'font-size:34px' }, T('gameOver')),
      h('p', { style: 'font-weight:800' }, LANG === 'te' ? 'డబ్బు అయిపోయింది. కానీ కెప్టెన్ అలెన్ మీపై నమ్మకం ఉంచారు!' : 'Allen Air ran out of money. But Captain Allen still believes in you!'),
      h('img', { src: 'img/allen/a00.jpg', style: 'width:130px;border-radius:14px;border:4px solid #fff' }),
      h('button', { cls: 'btn gold', onclick: () => { S.cash = 1500000; S.rating = 3; S.fleet = [{ id: S.nid++, type: 'atr', own: 'lease', reg: 'VT-AL' + S.nid }]; S.routes = [{ id: S.nid++, from: AIRPORTS[S.airport].code, to: S.airport === 0 ? 'VTZ' : 'HYD', plane: S.fleet[0].id, fare: 0 }]; for (let d = 1; d <= 7; d++) delete S.stars[S.airport + '-' + d]; S.day = 1; save(); hq(); } }, '🔁 ' + T('playAgain')),
      h('button', { cls: 'btn red', onclick: () => { const n = S.name, d = S.diff; S = newSave(n, d); S.tutorialDone = true; save(); G.S = S; hq(); } }, T('startOver')),
      h('button', { cls: 'btn ghost', onclick: title }, '🏠'))), 'over');
  }

  // ---------- HQ ----------
  let hqTab = 'home';
  function hq(tab) {
    if (tab) hqTab = tab; G.stop(); hudOff(); SFX.music('menu'); SFX.loop('amb', false); checkTrophies(); save();
    const tabs = [['home', '🏢 HQ'], ['fleet', '🛩️ ' + T('fleet')], ['routes', '🗺️ ' + T('routes')], ['finance', '📊 ' + T('finance')], ['shop', '🛒 ' + T('shop')], ['livery', '🎨 ' + T('livery')], ['album', '📸 ' + T('album')], ['trophies', '🏆 ' + T('trophies')]];
    const body = { home: hqHome, fleet: hqFleet, routes: hqRoutes, finance: hqFinance, shop: hqShop, livery: hqLivery, album: hqAlbum, trophies: hqTrophies }[hqTab]();
    const ap = AIRPORTS[S.airport];
    show(h('div', { cls: 'scr', style: 'padding-bottom:110px' },
      h('div', { cls: 'row' }, h('div', null, h('div', { style: 'font-weight:900;font-size:20px' }, '🏢 ' + T('hq')), h('div', { cls: 'muted' }, T('mgr') + ': ' + S.name + ' · ' + rankName(rankOf(S)))), h('div', { style: 'text-align:right;font-weight:900;flex:none' }, h('div', { style: 'color:#ffd23a;font-size:18px' }, inr(S.cash)), h('div', null, '★ ' + S.rating.toFixed(1) + ' · ⭐' + totalStars(S)))),
      h('div', { cls: 'tabs' }, ...tabs.map(([k, l]) => h('button', { cls: 'tab' + (k === hqTab ? ' on' : ''), onclick: () => hq(k) }, l))),
      body,
      h('div', { cls: 'hqfoot', style: 'position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:100%;max-width:480px;padding:10px 14px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,#061633 40%)' },
        h('div', { cls: 'row' }, h('button', { cls: 'btn ghost sm', style: 'flex:.35', onclick: title }, '🏠'), h('button', { cls: 'btn gold', style: 'margin:0', onclick: dayIntro }, '✈️ ' + T('startDay') + ' ' + S.day + ' · ' + ap.code)))
    ), 'hq');
  }
  function hqHome() {
    const ts = totalStars(S), r = rankOf(S), ri = RANKS.indexOf(r), nx = RANKS[ri + 1];
    const ap = AIRPORTS[S.airport];
    return h('div', null,
      h('div', { cls: 'card allenrow' }, h('img', { src: 'img/allen/' + (S.album[S.album.length - 1] || 'a00') + '.jpg' }), h('div', { cls: 'say' }, LANG === 'te' ? `${apName(ap)}లో రోజు ${S.day}. సిద్ధమా, ${S.name}?` : `Day ${S.day} at ${apName(ap)}. Ready, ${S.name}? Check the shop if planes keep waiting!`)),
      h('div', { cls: 'card' }, h('b', null, '🏅 ' + rankName(r)), h('div', { cls: 'loadbar', style: 'margin:8px 0' }, h('i', { style: 'width:' + (nx ? Math.round((ts - r[0]) / (nx[0] - r[0]) * 100) : 100) + '%' })), h('div', { cls: 'muted' }, nx ? `⭐ ${ts} / ${nx[0]} → ${rankName(nx)}` : '⭐ ' + ts + ' · Top rank!')),
      h('div', { cls: 'card' }, h('b', null, '🌏 Airports'), h('div', { cls: 'mapl', style: 'margin-top:8px' }, ...AIRPORTS.map((a, i) => { let ws = 0; for (let d = 1; d <= 7; d++) ws += S.stars[i + '-' + d] || 0; return h('div', { cls: 'ap' + (i === S.airport ? ' cur' : i >= S.unlocked ? ' lock' : '') }, (i >= S.unlocked ? '🔒 ' : '✈️ ') + apName(a), h('div', { style: 'font-size:11px' }, i < S.unlocked ? '★ ' + ws + '/21' : 'Need ' + Math.ceil(a.need * (S.diff === 'easy' ? 0.6 : 1)) + '★')); }))),
      S.unlocked > 1 ? h('div', { cls: 'card' }, h('b', null, '🧭 Choose airport'), h('div', { cls: 'muted' }, 'Replay any unlocked airport. Each airport keeps its own week progress.'), h('div', { cls: 'row', style: 'flex-wrap:wrap;margin-top:8px' }, ...AIRPORTS.slice(0, S.unlocked).map((a, i) => h('button', { cls: 'btn sm ' + (i === S.airport ? 'gold' : 'ghost'), style: 'flex:1 1 30%', onclick: () => { if (i !== S.airport) { S.airport = i; let d = 1; while (d <= 7 && S.stars[i + '-' + d] != null) d++; S.day = Math.min(7, d); save(); hq(); } } }, a.code)))) : null,
      h('div', { cls: 'card' }, h('b', null, '📈 Today\'s airline outlook'), (() => { const a = airlineDay(); return h('div', null, h('div', { cls: 'stat' }, h('span', null, 'Expected daily profit'), h('span', null, inr(a.profit))), h('div', { cls: 'stat' }, h('span', null, 'Routes / planes'), h('span', null, S.routes.length + ' / ' + S.fleet.length))); })()),
      h('div', { cls: 'row' }, h('button', { cls: 'btn blue sm', onclick: () => settings(() => hq()) }, '⚙️ ' + T('settings')), h('button', { cls: 'btn blue sm', onclick: () => credits(() => hq()) }, 'ℹ️ ' + T('credits'))));
  }
  function hqFleet() {
    const list = S.fleet.map(p => { const P = PLANES[p.type], r = S.routes.find(r => r.plane === p.id);
      return h('div', { cls: 'li' }, h('img', { src: 'img/spr/' + P.img + '.webp', style: 'width:70px' }), h('div', { cls: 'tx' }, h('b', null, p.reg + ' · ' + P.name), h('div', { cls: 'muted' }, (p.own === 'lease' ? `${T('lease')}: ${inr(P.leaseDay * 30)}/month` : T('owned')) + ' · ' + (r ? r.from + '–' + r.to : 'No route'))),
        h('button', { cls: 'btn sm ' + (p.own === 'lease' ? 'ghost' : 'red'), onclick: () => { if (S.fleet.length <= 1) { SFX.play('deny'); toast('Keep at least one plane'); return; } if (p.own === 'own') S.cash += Math.round(P.buy * 0.7); S.routes = S.routes.filter(x => x.plane !== p.id); S.fleet = S.fleet.filter(x => x !== p); SFX.play('cash'); hq(); } }, p.own === 'lease' ? 'Return' : 'Sell ' + inr(P.buy * 0.7))); });
    const offers = Object.keys(PLANES).map(k => { const P = PLANES[k];
      return h('div', { cls: 'li' }, h('img', { src: 'img/spr/' + P.img + '.webp', style: 'width:70px' }), h('div', { cls: 'tx' }, h('b', null, P.name), h('div', { cls: 'muted' }, `${P.seats} seats · ${inr(P.leaseDay * 30)}/month lease · ${inr(P.buy)} buy`)),
        h('div', { style: 'display:flex;flex-direction:column;gap:5px' }, h('button', { cls: 'btn sm blue', onclick: () => addPlane(k, 'lease') }, T('lease')), h('button', { cls: 'btn sm', onclick: () => addPlane(k, 'own') }, T('buy')))); });
    return h('div', null, h('div', { cls: 'card' }, h('b', null, '🛩️ Allen Air fleet (' + S.fleet.length + '/10)'), ...list), h('div', { cls: 'card' }, h('b', null, '➕ Get a plane'), h('div', { cls: 'muted' }, 'Leasing costs every day. Buying costs more now but no lease later.'), ...offers));
  }
  function addPlane(k, how) {
    const P = PLANES[k]; if (S.fleet.length >= 10) { SFX.play('deny'); toast('Fleet is full (10)'); return; }
    if (how === 'own') { if (S.cash < P.buy) { SFX.play('deny'); toast('Need ' + inr(P.buy)); return; } S.cash -= P.buy; }
    else { const dep = P.leaseDay * 3; if (S.cash < dep) { SFX.play('deny'); toast('Need ' + inr(dep) + ' deposit'); return; } S.cash -= dep; }
    const id = S.nid++; S.fleet.push({ id, type: k, own: how, reg: 'VT-AL' + id }); SFX.play('cash'); toast('🛩️ ' + P.name + ' joined Allen Air!'); checkTrophies(); save(); hq();
  }
  function hqRoutes() {
    const codes = AIRPORTS.slice(0, S.unlocked).map(a => a.code), tos = codes.concat(REGIONAL);
    const list = S.routes.map(r => { const c = routeCalc(r); const pl = S.fleet.find(p => p.id === r.plane);
      if (!c) return null;
      const fareEl = h('b', null, inr(c.fare));
      const step = Math.round(c.ref * 0.05 / 50) * 50 || 100;
      const adj = d => { r.fare = Math.max(Math.round(c.ref * 0.5), Math.min(c.ref * 2, (r.fare || c.ref) + d)); save(); hq(); };
      return h('div', { cls: 'card' }, h('div', { cls: 'row' }, h('b', { style: 'font-size:16px' }, `${r.from} ⇄ ${r.to}`), h('span', { cls: 'muted', style: 'text-align:right' }, `${c.d} km · ${pl.reg} ${PLANES[pl.type].name}`)),
        h('div', { cls: 'fare', style: 'margin:8px 0' }, h('span', null, '🎟️ Fare'), h('button', { onclick: () => adj(-step) }, '−'), fareEl, h('button', { onclick: () => adj(step) }, '+'), h('span', { cls: 'muted' }, '(normal ' + inr(c.ref) + ')')),
        h('div', { cls: 'stat' }, h('span', null, '👥 Seats filled'), h('span', null, Math.round(c.lf * 100) + '% · ' + c.pax + ' pax/day')),
        h('div', { cls: 'stat' }, h('span', null, '💰 Route profit/day'), h('span', null, inr(c.profit))),
        h('button', { cls: 'btn sm ghost', style: 'margin-top:6px', onclick: () => { S.routes = S.routes.filter(x => x !== r); save(); hq(); } }, 'Close route'));
    }).filter(Boolean);
    const free = S.fleet.filter(p => !S.routes.some(r => r.plane === p.id));
    const sf = h('select', { style: 'width:100%;padding:10px;border-radius:10px;font-weight:800' }, ...codes.map(c => h('option', { value: c }, CITIES[c][2])));
    const stt = h('select', { style: 'width:100%;padding:10px;border-radius:10px;font-weight:800' }, ...tos.map(c => h('option', { value: c }, CITIES[c][2])));
    if (tos.length > 1) stt.value = tos.find(c => c !== codes[0]);
    const sp = h('select', { style: 'width:100%;padding:10px;border-radius:10px;font-weight:800' }, ...free.map(p => h('option', { value: p.id }, p.reg + ' ' + PLANES[p.type].name)));
    const open = h('div', { cls: 'card' }, h('b', null, '➕ Open a route'), h('div', { cls: 'muted' }, 'Routes connect your unlocked airports and nearby cities. Higher fares fill fewer seats.'),
      free.length ? h('div', null, h('div', { cls: 'row', style: 'margin-top:8px' }, sf, stt), h('div', { style: 'margin:8px 0' }, sp), h('button', { cls: 'btn', onclick: () => {
        const from = sf.value, to = stt.value, pid = +sp.value, pl = S.fleet.find(p => p.id === pid);
        if (from === to) { SFX.play('deny'); toast('Pick two different cities'); return; }
        if (distKm(from, to) > PLANES[pl.type].range) { SFX.play('deny'); toast('Too far for this plane'); return; }
        if (S.routes.some(r => (r.from === from && r.to === to) || (r.from === to && r.to === from))) { SFX.play('deny'); toast('Route already open'); return; }
        S.routes.push({ id: S.nid++, from, to, plane: pid, fare: 0 }); SFX.play('success'); photo('a08'); checkTrophies(); save(); hq();
      } }, '🗺️ Open route')) : h('div', { style: 'margin-top:8px;font-weight:800' }, 'All planes are busy. Lease a plane in Fleet first!'));
    return h('div', null, open, ...list);
  }
  function hqFinance() {
    const days = S.fin.slice(-7); const cv = h('canvas', { cls: 'chart', width: '660', height: '340' }); setTimeout(() => drawChart(cv, days), 50);
    const a = airlineDay();
    const row = (x, y) => h('div', { cls: 'stat' }, h('span', null, x), h('span', null, y));
    return h('div', null, h('div', { cls: 'card' }, h('b', null, '📊 Last 7 days'), cv, h('div', { cls: 'muted', style: 'margin-top:6px' }, '🟩 Ground ops  🟦 Ticket revenue  🟥 Airline costs')),
      h('div', { cls: 'card' }, h('b', null, '🧾 Expected per day'), row('Ticket revenue', inr(a.rev)), row('Fuel' + (S.fuelIndex > 1 ? ' (spike!)' : ''), '−' + inr(a.fuel)), row('Crew salaries', '−' + inr(a.crew)), row('Airport fees', '−' + inr(a.fees)), row('Leases', '−' + inr(a.lease)), row('Airline profit', inr(a.profit))),
      h('div', { cls: 'card muted' }, '💡 On-time ground work raises your ★ rating, and a higher rating fills more seats on every route.'));
  }
  function hqShop() {
    const items = SHOP.map(it => {
      let have = it.id === 'stand' ? S.stands : it.id === 'wide' ? (S.wideStand ? 1 : 0) : it.id === 'lounge' ? (S.lounge ? 1 : 0) : S.res[it.id];
      const maxed = have >= it.max; const cost = it.id === 'stand' ? it.cost * (S.stands - 1) : it.cost;
      return h('div', { cls: 'li' }, h('div', { cls: 'ic' }, it.ic), h('div', { cls: 'tx' }, h('b', null, LANG === 'te' ? it.te : it.en), h('div', { cls: 'muted' }, (it.max > 1 ? `${have}/${it.max}` : have ? '✅' : '') + (it.id === 'wide' ? ' · Gate 2 takes widebody jets (from Mumbai)' : ''))),
        h('button', { cls: 'btn sm ' + (maxed ? 'ghost' : 'gold'), disabled: maxed || (it.id === 'wide' && S.stands < 2) ? 'true' : null, onclick: () => buy(it, cost) }, maxed ? 'MAX' : inr(cost)));
    });
    return h('div', { cls: 'card' }, h('b', null, '🛒 ' + T('shop')), h('div', { cls: 'muted' }, 'More vehicles and crew mean fewer jobs waiting. More gates mean fewer planes holding in the sky.'), ...items);
  }
  function buy(it, cost) {
    if (S.cash < cost) { SFX.play('deny'); toast('Need ' + inr(cost)); return; }
    S.cash -= cost;
    if (it.id === 'stand') S.stands++; else if (it.id === 'wide') S.wideStand = true; else if (it.id === 'lounge') S.lounge = true; else S.res[it.id]++;
    SFX.play('cash'); toast('✅ ' + (LANG === 'te' ? it.te : it.en)); checkTrophies(); save(); hq();
  }
  function hqLivery() {
    const tails = ['#1f3fa8', '#d62839', '#1b9e5a', '#7b2cbf', '#ff7a00', '#0fa3b1', '#222831', '#c9a227'], vests = ['#ff7a1a', '#ffd000', '#2ecc71', '#ff5fa2', '#3d8bfd', '#e63946'];
    const prev = h('canvas', { width: '600', height: '300', style: 'width:100%;border-radius:14px;background:radial-gradient(#3a4a6a,#1a2238)' });
    const draw = () => { const x = prev.getContext('2d'); x.clearRect(0, 0, 600, 300); const pi = G.tinted('a320', 'tail', S.livery.tail !== '#1f3fa8' ? S.livery.tail : null); if (pi) x.drawImage(pi, 20, 10, 460, 256); const ci = G.tinted('crew2', 'vest', S.livery.uniform !== '#ff7a1a' ? S.livery.uniform : null); if (ci) x.drawImage(ci, 480, 140, 88, 148);
      if (S.livery.santa) { x.fillStyle = '#e0202e'; x.beginPath(); x.moveTo(500, 152); x.lineTo(548, 152); x.lineTo(556, 112); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(496, 148, 56, 9); x.beginPath(); x.arc(556, 112, 7, 0, 7); x.fill(); } };
    Promise.all([G.loadCore()]).then(draw);
    const sw = (arr, key) => h('div', { cls: 'swatches' }, ...arr.map(c => h('div', { cls: 'sw' + (S.livery[key] === c ? ' on' : ''), style: 'background:' + c, onclick: () => { S.livery[key] = c; G.clearImgCache(); save(); hq(); } })));
    const santaOk = S.xmasDone || new Date().getMonth() === 11;
    return h('div', null, h('div', { cls: 'card' }, prev), h('div', { cls: 'card' }, h('b', null, '✈️ Tail colour'), sw(tails, 'tail'), h('b', null, '🦺 Crew uniform'), sw(vests, 'uniform'),
      h('div', { cls: 'row', style: 'margin-top:8px' }, h('b', null, '🎅 Santa hats'), santaOk ? h('button', { cls: 'btn sm ' + (S.livery.santa ? 'gold' : 'ghost'), onclick: () => { S.livery.santa = !S.livery.santa; save(); hq(); } }, S.livery.santa ? 'ON' : 'OFF') : h('span', { cls: 'muted' }, '🔒 Finish a Christmas Rush'))));
  }
  function hqAlbum() {
    return h('div', { cls: 'card' }, h('b', null, '📸 ' + T('album') + ' (' + S.album.length + '/' + ALBUM.length + ')'), h('div', { cls: 'grid', style: 'margin-top:8px' }, ...ALBUM.map(a => S.album.includes(a.id)
      ? h('div', { cls: 'ph-tile', onclick: () => viewPhoto(a) }, h('img', { src: 'img/allen/' + a.id + '.jpg', loading: 'lazy' }), h('div', { cls: 'cap' }, a.en))
      : h('div', { cls: 'ph-tile lock' }, h('div', null, h('div', { cls: 'lk' }, '🔒'), a.how)))));
  }
  function viewPhoto(a) { const v = h('div', { cls: 'viewer', onclick: () => v.remove() }, h('img', { src: 'img/allen/' + a.id + '.jpg' }), h('h3', null, a.en), h('div', { cls: 'muted' }, 'Tap to close')); document.body.appendChild(v); }
  function hqTrophies() {
    return h('div', { cls: 'card' }, h('b', null, '🏆 ' + T('trophies') + ' (' + Object.keys(S.trophies).length + '/' + TROPHIES.length + ')'), ...TROPHIES.map(t => h('div', { cls: 'tro' + (S.trophies[t.id] ? ' got' : '') }, h('div', { cls: 'ic' }, t.ic), h('div', null, h('b', null, t.en), h('div', { cls: 'muted' }, t.d)))));
  }

  // ---------- boot ----------
  function boot() {
    applySettings();
    const bar = h('i');
    show(h('div', { cls: 'scr', style: 'display:flex;flex-direction:column;justify-content:center' }, h('div', { cls: 'logo' }, h('div', { cls: 't1' }, 'SKY HUB'), h('div', { cls: 't2' }, T('sub'))),
      h('div', { cls: 'unlock', style: 'margin:24px 0' }, h('img', { src: 'img/allen/a00.jpg', style: 'width:46%' })), h('div', { style: 'text-align:center;font-weight:900' }, '👨‍✈️ ' + T('captain')), h('div', { cls: 'loadbar' }, bar), h('div', { cls: 'credit' }, STR.en.created)), 'boot');
    const t0 = Date.now();
    Promise.all([G.loadCore(v => bar.style.width = Math.round(v * 100) + '%'), Cloud.init().catch(() => null)]).then(() => setTimeout(title, Math.max(0, 900 - (Date.now() - t0))));
    Cloud.onChange(() => { if (curScreen === 'title') title(); });
  }
  const api = { allen, review, banner, toast, panel: () => panel(false), tick, dayEnd, trophy, photo, save, cashPos, signInScr, newMgr, oldList, cashBounce: () => bounce('hCash'), latePax, tutDone, title, hq };
  window.UI = api;
  boot();
  return api;
})();
