// Sky Hub online managers: name + password accounts, cloud saves, local cache.
// The backend (Firebase or a test stand-in) sits behind a small interface so the
// logic here can be tested without the network.
const Cloud = (() => {
  const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
  const CFG = {
    apiKey: 'AIzaSyBkGmrjd3GtsxwKw-qwiy3J5pHvADs-HLA', authDomain: 'skyhub-game.firebaseapp.com', projectId: 'skyhub-game',
    storageBucket: 'skyhub-game.firebasestorage.app', messagingSenderId: '935075288586', appId: '1:935075288586:web:f8fc513fee8827a707b1f3'
  };
  const DOMAIN = '@skyhub-game.app';
  const SESSION = 'skyhub_session_v2', CACHE = 'skyhub_cloud_';
  const OLD_IDX = 'skyhub_index_v1', OLD_SAVE = 'skyhub_save_';

  // ---------- names ----------
  function cleanName(n) { return String(n || '').trim().replace(/\s+/g, ' '); }
  function slug(n) { return cleanName(n).toLowerCase().replace(/ /g, '_').replace(/_+/g, '_'); }
  function emailOf(n) { return slug(n) + DOMAIN; }
  function checkName(n) {
    const c = cleanName(n);
    if (!c) return 'errNameEmpty';
    if (!/^[A-Za-z0-9 _]+$/.test(c)) return 'errNameChars';
    if (c.length < 3 || c.length > 16) return 'errNameLen';
    if (!/[a-z0-9]/i.test(c)) return 'errNameChars';
    return null;
  }
  function checkNew(n, pw, pw2) {
    return checkName(n) || (!pw || pw.length < 6 ? 'errPwShort' : null) || (pw !== pw2 ? 'errPwMatch' : null);
  }
  function errKey(e) {
    const c = (e && (e.code || e.message)) || '';
    if (/email-already-in-use|EMAIL_EXISTS/.test(c)) return 'errTaken';
    if (/invalid-credential|invalid-login-credentials|INVALID_LOGIN_CREDENTIALS/.test(c)) return 'errCred';
    if (/wrong-password|INVALID_PASSWORD/.test(c)) return 'errWrongPw';
    if (/user-not-found|EMAIL_NOT_FOUND/.test(c)) return 'errNoUser';
    if (/too-many-requests|TOO_MANY_ATTEMPTS/.test(c)) return 'errTooMany';
    if (/network|offline|unavailable|sdk-load/.test(c)) return 'errOffline';
    if (/weak-password|WEAK_PASSWORD/.test(c)) return 'errPwShort';
    if (/user-disabled/.test(c)) return 'errDisabled';
    return 'errUnknown';
  }

  // ---------- local storage ----------
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  // ---------- Firebase backend ----------
  function firebaseBackend() {
    let A, F, auth, db, readyP;
    function load() {
      if (readyP) return readyP;
      readyP = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]).then(([app, a, f]) => {
        A = a; F = f; const fa = app.initializeApp(CFG); auth = a.getAuth(fa); db = f.getFirestore(fa);
        return a.setPersistence(auth, a.browserLocalPersistence).catch(() => {});
      }).catch(e => { readyP = null; const er = new Error('sdk-load'); er.code = 'network/sdk-load'; throw er; });
      return readyP;
    }
    const u = x => x ? { uid: x.uid, displayName: x.displayName || '' } : null;
    return {
      init() { return load().then(() => new Promise(res => { const off = A.onAuthStateChanged(auth, x => { off(); res(u(x)); }); })); },
      async signUp(email, pw, display) { await load(); const c = await A.createUserWithEmailAndPassword(auth, email, pw); try { await A.updateProfile(c.user, { displayName: display }); } catch (e) {} return { uid: c.user.uid, displayName: display }; },
      async signIn(email, pw) { await load(); const c = await A.signInWithEmailAndPassword(auth, email, pw); return u(c.user); },
      async signOut() { await load(); await A.signOut(auth); },
      async getDoc(uid) { await load(); const s = await F.getDoc(F.doc(db, 'managers', uid)); return s.exists() ? s.data() : null; },
      async setDoc(uid, d) { await load(); await F.setDoc(F.doc(db, 'managers', uid), { name: d.name, save: d.save, updatedAt: F.serverTimestamp() }); },
      async deleteAccount(email, pw) {
        await load(); const x = auth.currentUser; if (!x) { const e = new Error('no user'); e.code = 'auth/no-current-user'; throw e; }
        await A.reauthenticateWithCredential(x, A.EmailAuthProvider.credential(email, pw));
        await F.deleteDoc(F.doc(db, 'managers', x.uid));
        await A.deleteUser(x);
      }
    };
  }

  let B = null;
  function backend() { if (!B) B = window.SKYHUB_BACKEND || firebaseBackend(); return B; }
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => { const e = new Error('timeout'); e.code = 'network/timeout'; rej(e); }, ms))]); }

  // ---------- session ----------
  let user = null;          // { uid, name }
  let online = false;       // backend reachable and signed in as `user`
  let timer = null, pushing = null;
  const listeners = [];
  function emit() { listeners.forEach(f => { try { f(status()); } catch (e) {} }); }
  function status() { const c = user && ls(CACHE + user.uid); return { user, online, dirty: !!(c && c.dirty) }; }

  async function init() {
    const sess = ls(SESSION);
    try {
      const x = await withTimeout(backend().init(), 8000);
      if (x) { user = { uid: x.uid, name: (sess && sess.uid === x.uid && sess.name) || x.displayName || '' }; online = true; ls(SESSION, user); flush(); }
      else { user = null; online = true; if (sess) dropLocal(sess.uid); }
    } catch (e) {
      // offline or SDK blocked: keep the device session so play can continue from the cache
      user = sess || null; online = false;
    }
    emit(); return user;
  }
  function dropLocal(uid) { ls(SESSION, null); if (uid) ls(CACHE + uid, null); }

  function newer(a, b) { if (!a) return b; if (!b) return a; return (a.saved || 0) >= (b.saved || 0) ? a : b; }
  async function create(name, pw, save) {
    const display = cleanName(name);
    const r = await backend().signUp(emailOf(display), pw, display);
    user = { uid: r.uid, name: display }; online = true; ls(SESSION, user);
    save.name = display; save.saved = Date.now();
    ls(CACHE + user.uid, { save, dirty: true });
    await flush(); emit();
    return user;
  }
  async function signIn(name, pw) {
    const r = await backend().signIn(emailOf(name), pw);
    let d = null; try { d = await withTimeout(backend().getDoc(r.uid), 10000); } catch (e) {}
    const cloudSave = d && d.save ? (typeof d.save === 'string' ? JSON.parse(d.save) : d.save) : null;
    const c = ls(CACHE + r.uid);
    const save = newer(c && c.dirty ? c.save : null, cloudSave);
    user = { uid: r.uid, name: (d && d.name) || r.displayName || cleanName(name) }; online = true; ls(SESSION, user);
    if (save) ls(CACHE + r.uid, { save, dirty: save !== cloudSave });
    emit(); flush();
    return { user, save };
  }
  function cached() { if (!user) return null; const c = ls(CACHE + user.uid); return c ? c.save : null; }

  // write locally now, push to the cloud after a short pause
  function persist(save, now) {
    if (!user) return;
    ls(CACHE + user.uid, { save, dirty: true });
    clearTimeout(timer);
    if (now) return flush();
    timer = setTimeout(flush, 3000);
  }
  function flush() {
    clearTimeout(timer);
    if (!user || !online) return Promise.resolve(false);
    if (pushing) return pushing.then(() => flush());
    const uid = user.uid, c = ls(CACHE + uid);
    if (!c || !c.dirty) return Promise.resolve(true);
    const stamp = c.save.saved;
    pushing = withTimeout(backend().setDoc(uid, { name: user.name, save: JSON.stringify(c.save) }), 12000).then(() => {
      const cur = ls(CACHE + uid); if (cur && cur.save.saved === stamp) { cur.dirty = false; ls(CACHE + uid, cur); }
      return true;
    }).catch(() => false).finally(() => { pushing = null; emit(); });
    return pushing;
  }
  async function signOut() {
    const uid = user && user.uid;
    clearTimeout(timer);
    try { await withTimeout(backend().signOut(), 6000); } catch (e) {}
    dropLocal(uid); user = null; emit();
  }
  async function deleteManager(pw) {
    if (!user) throw Object.assign(new Error('no user'), { code: 'auth/no-current-user' });
    if (!online) throw Object.assign(new Error('offline'), { code: 'network/offline' });
    clearTimeout(timer);
    await backend().deleteAccount(emailOf(user.name), pw);
    dropLocal(user.uid); user = null; emit();
  }
  // retry after reconnecting
  async function reconnect() {
    if (online) return flush();
    const was = user;
    try {
      const x = await withTimeout(backend().init(), 8000); online = true;
      if (x && was && x.uid === was.uid) { flush(); }
      else if (!x && was) { /* signed out elsewhere: keep playing locally, sign-in needed to sync */ online = false; }
    } catch (e) {}
    emit();
  }
  window.addEventListener('online', reconnect);

  // ---------- old saves on this device ----------
  function oldSaves() { const ix = ls(OLD_IDX) || []; return ix.map(n => { const s = ls(OLD_SAVE + n); return s ? { key: n, save: s } : null; }).filter(Boolean); }
  async function claimOld(key, name, pw) {
    const old = ls(OLD_SAVE + key); if (!old) throw Object.assign(new Error('gone'), { code: 'local/gone' });
    const r = await create(name, pw, old);
    ls(OLD_SAVE + key, null); ls(OLD_IDX, (ls(OLD_IDX) || []).filter(x => x !== key));
    if (!(ls(OLD_IDX) || []).length) ls(OLD_IDX, null);
    return r;
  }

  return {
    cleanName, slug, emailOf, checkName, checkNew, errKey,
    init, create, signIn, signOut, deleteManager, persist, flush, cached, status, reconnect,
    oldSaves, claimOld, onChange: f => listeners.push(f),
    get user() { return user; }, get online() { return online; }
  };
})();
