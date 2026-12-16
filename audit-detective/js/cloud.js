// Accounts shared with the other games (same name + password). Audit Detective progress is stored in the
// player's own managers/{uid} document under a single extra field "audit", written with
// merge so the Sky Hub fields (name, save, updatedAt) are never touched.
// A separate Firebase app instance keeps this game's sign-in independent of Sky Hub's.
const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
const CFG = {
  apiKey: 'AIzaSyBkGmrjd3GtsxwKw-qwiy3J5pHvADs-HLA', authDomain: 'skyhub-game.firebaseapp.com', projectId: 'skyhub-game',
  storageBucket: 'skyhub-game.firebasestorage.app', messagingSenderId: '935075288586', appId: '1:935075288586:web:f8fc513fee8827a707b1f3'
};
const DOMAIN = '@skyhub-game.app', FIELD = 'audit';
const LS = 'auditdet_', GUEST = 'guest';
export function cleanName(n) { return String(n || '').trim().replace(/\s+/g, ' '); }
const slug = n => cleanName(n).toLowerCase().replace(/ /g, '_').replace(/_+/g, '_');
const emailOf = n => slug(n) + DOMAIN;
export function checkName(n) {
  const c = cleanName(n);
  if (!c) return 'Please enter your name.';
  if (!/^[A-Za-z0-9 _]+$/.test(c)) return 'Use only letters, numbers and spaces.';
  if (c.length < 3 || c.length > 16) return 'Name must be 3 to 16 characters.';
  return null;
}
export function errText(e) {
  const c = (e && (e.code || e.message)) || '';
  if (/email-already-in-use/.test(c)) return 'That name is already taken. If it is yours (from another of your games), use Sign in instead.';
  if (/invalid-credential|invalid-login|wrong-password|user-not-found/.test(c)) return 'Name or password is wrong.';
  if (/too-many-requests/.test(c)) return 'Too many tries. Please wait a minute.';
  if (/weak-password/.test(c)) return 'Password needs at least 6 characters.';
  if (/network|offline|unavailable|sdk-load|timeout/.test(c)) return 'No internet right now. You can play as guest; progress stays on this device.';
  return 'Something went wrong. Please try again.';
}
function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(LS + k) || 'null'); if (v === null) localStorage.removeItem(LS + k); else localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { return null; } }
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'network/timeout' })), ms))]);

function firebaseBackend() {
  let A, F, auth, db, readyP;
  function load() {
    if (readyP) return readyP;
    readyP = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]).then(([app, a, f]) => {
      A = a; F = f; const fa = app.initializeApp(CFG, 'auditdet'); auth = a.getAuth(fa); db = f.getFirestore(fa);
      return a.setPersistence(auth, a.browserLocalPersistence).catch(() => {});
    }).catch(() => { readyP = null; throw Object.assign(new Error('sdk-load'), { code: 'network/sdk-load' }); });
    return readyP;
  }
  const u = x => x ? { uid: x.uid, name: x.displayName || '' } : null;
  return {
    init() { return load().then(() => new Promise(res => { const off = A.onAuthStateChanged(auth, x => { off(); res(u(x)); }); })); },
    async signUp(email, pw, name) { await load(); const c = await A.createUserWithEmailAndPassword(auth, email, pw); try { await A.updateProfile(c.user, { displayName: name }); } catch (e) {} return { uid: c.user.uid, name }; },
    async signIn(email, pw) { await load(); return u((await A.signInWithEmailAndPassword(auth, email, pw)).user); },
    async signOut() { await load(); await A.signOut(auth); },
    async get(uid) { await load(); const s = await F.getDoc(F.doc(db, 'managers', uid)); const d = s.exists() ? s.data() : null; return d && d[FIELD] ? JSON.parse(d[FIELD]) : null; },
    async put(uid, save) { await load(); await F.setDoc(F.doc(db, 'managers', uid), { [FIELD]: JSON.stringify(save) }, { merge: true }); },
  };
}

export const Cloud = {
  user: null, online: false, B: null, lastPush: 0, pushing: null, listeners: [],
  backend() { return this.B || (this.B = window.AUDIT_BACKEND || firebaseBackend()); },
  key() { return 'save_' + (this.user ? this.user.uid : GUEST); },
  emit() { this.listeners.forEach(f => { try { f(this); } catch (e) {} }); },
  async init() {
    const sess = ls('session');
    try {
      const x = await withTimeout(this.backend().init(), 8000);
      this.online = true; this.user = x ? { uid: x.uid, name: (sess && sess.uid === x.uid && sess.name) || x.name } : null;
      if (this.user) { ls('session', this.user); await this.pull(); }
    } catch (e) { this.online = false; this.user = sess || null; }
    this.emit(); return this.user;
  },
  async pull() {
    try {
      const c = await withTimeout(this.backend().get(this.user.uid), 9000), l = ls(this.key());
      if (c && (!l || (c.saved || 0) >= (l.saved || 0))) ls(this.key(), c);
      else if (l) this.flush(true);   // cloud copy missing or older (e.g. overwritten): push the local one back
    } catch (e) {}
  },
  async create(name, pw) {
    const n = cleanName(name); const r = await this.backend().signUp(emailOf(n), pw, n);
    this.user = { uid: r.uid, name: n }; this.online = true; ls('session', this.user);
    const g = ls('save_' + GUEST); if (g && !ls(this.key())) ls(this.key(), g);   // carry guest progress into the new account
    await this.flush(true); this.emit(); return this.user;
  },
  async signIn(name, pw) {
    const r = await this.backend().signIn(emailOf(name), pw);
    this.user = { uid: r.uid, name: r.name || cleanName(name) }; this.online = true; ls('session', this.user);
    await this.pull(); this.emit(); return this.user;
  },
  async signOut() { await this.flush(true); try { await withTimeout(this.backend().signOut(), 6000); } catch (e) {} ls('session', null); this.user = null; this.emit(); },
  load() { return ls(this.key()); },
  // local save immediately; cloud push debounced (2.5 s) or immediate when forced (verdict, page hide)
  save(data, force) {
    data.saved = Date.now(); ls(this.key(), data); this.dirty = true;
    clearTimeout(this.tmr);
    if (force) return this.flush();
    this.tmr = setTimeout(() => this.flush(), 2500);
    return Promise.resolve(false);
  },
  flush() {
    if (!this.user || !this.online) return Promise.resolve(false);
    const d = ls(this.key()); if (!d) return Promise.resolve(false);
    if (this.pushing) { this.again = true; return this.pushing; }
    this.lastPush = Date.now(); this.dirty = false;
    this.pushing = withTimeout(this.backend().put(this.user.uid, d), 12000).then(() => { this.status = 'saved'; return true; })
      .catch(() => { this.dirty = true; this.status = 'offline'; return false; })
      .finally(() => { this.pushing = null; this.emit(); if (this.again) { this.again = false; this.flush(); } });
    return this.pushing;
  },
};
