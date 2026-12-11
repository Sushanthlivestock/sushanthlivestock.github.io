import * as THREE from 'three';
import { Sky } from './vendor/jsm/objects/Sky.js';
import { Coach, SPEC } from './physics.js';
import { buildCoach, COACH_DIMS } from './coach.js';
import { World } from './world.js';
import { Route } from './route.js';
import { Traffic, satMTV } from './traffic.js';
import { Sound } from './audio.js';
import { Controls } from './controls.js';
import { Hud } from './hud.js';
import { Cloud, checkName, errText, cleanName } from './cloud.js';
import * as LM from './landmarks.js';

const $ = s => document.querySelector(s);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const isPhone = isTouch && Math.min(screen.width, screen.height) < 820;
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const boot = p => { const b = $('#bootBar'); if (b) b.style.width = Math.round(p * 100) + '%'; };

// ---------- save data ----------
const DEFAULT = () => ({ v: 1, money: 0, trips: 0, km: 0, bestComfort: 0, unlocked: ['jbs-mgbs'], settings: { quality: 'auto', time: 'live', weather: 'clear', limiter: true, volume: 0.8, guide: true, tilt: false, steerInput: 'wheel' } });
let SAVE = DEFAULT();
function loadSave() { const d = Cloud.load(); SAVE = Object.assign(DEFAULT(), d || {}); SAVE.settings = Object.assign(DEFAULT().settings, (d && d.settings) || {}); }
function persist(force) { return Cloud.save(SAVE, force); }

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: !isPhone, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#gl').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.25, 2600);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x8a7a5c, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90; sun.shadow.camera.far = 600; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog(0xcfd8e0, 300, 1400);
const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky);
const SU = sky.material.uniforms; SU.turbidity.value = 6; SU.rayleigh.value = 1.6; SU.mieCoefficient.value = 0.006; SU.mieDirectionalG.value = 0.8;

// quality
const Q = {
  low: { pr: Math.min(devicePixelRatio, 1) * 0.85, shadows: false, radius: 750, traffic: 16, mirrorEvery: 3, mirrorRes: 128, sky: false, bloom: false, rainGlass: false, fog: 0.85 },
  medium: { pr: Math.min(devicePixelRatio, 1.25), shadows: true, shadowRes: 1024, radius: 1100, traffic: 26, mirrorEvery: 2, mirrorRes: 192, sky: true, bloom: false, rainGlass: true, fog: 0.9 },
  high: { pr: Math.min(devicePixelRatio, 2), shadows: true, shadowRes: 2048, radius: 1500, traffic: 36, mirrorEvery: 1, mirrorRes: 256, sky: true, bloom: true, rainGlass: true, fog: 0.92 },
};
let qName = 'medium', QC = Q.medium, composer = null, bloomPass = null;
async function setQuality(name, reason) {
  qName = name; QC = Q[name];
  renderer.setPixelRatio(QC.pr); renderer.shadowMap.enabled = QC.shadows; sun.castShadow = QC.shadows;
  if (QC.shadows) { sun.shadow.mapSize.set(QC.shadowRes, QC.shadowRes); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } });
  sky.visible = QC.sky;
  if (world) world.setRadius(QC.radius);
  if (traffic) traffic.setMax(QC.traffic);
  makeMirrors();
  if (QC.bloom && !composer) {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([import('./vendor/jsm/postprocessing/EffectComposer.js'), import('./vendor/jsm/postprocessing/RenderPass.js'), import('./vendor/jsm/postprocessing/UnrealBloomPass.js'), import('./vendor/jsm/postprocessing/OutputPass.js')]);
      composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.5, 0.85); composer.addPass(bloomPass); composer.addPass(new OutputPass());
    } catch (e) { composer = null; }
  }
  resize();
  if (reason) hud.toast(reason, '', 'info', 3);
}

// ---------- world data ----------
let meta, route, world, traffic, coach, bus, cab, hudScene, hudCam, mirrorRT = [], mirrorCams = [], insetMeshes = [];
const sound = new Sound();
const hud = new Hud($('#hud'));
const controls = new Controls($('#touch'), a => action(a));
controls.bindTouch($('#touch'));
if (!isTouch) $('#touch').classList.add('kbd');

const G = { state: 'menu', cam: 'cab', look: { yaw: 0, pitch: 0 }, chase: { yaw: 0, pitch: 0.28, dist: 24 }, ind: 0, hazard: false, lights: false, high: false, wipers: 0, wiperT: 0, wiperA: 0,
  comfort: 100, fines: 0, time: 0, signals: [], bumps: [], nextBump: 0, s: 0, lat: 0, pax: 0, paxTarget: 0, blinkT: 0, blink: false, crashCd: 0, timeScale: 1, mirrors: true, rain: false, night: 0 };

async function loadMeta() {
  const r = await fetch('data/meta.json'); meta = await r.json(); meta.tileSet = new Set(meta.tiles.map(t => t[0] + ',' + t[1]));
  route = new Route(meta.route, meta.rinfo);
}
function buildStatic() {
  world = new World(scene, meta); world.setRadius(QC.radius);
  LM.charminar(scene, meta.landmarks.charminar);
  LM.station(scene, meta.landmarks.secStation, 'SECUNDERABAD JUNCTION');
  LM.paradise(scene, meta.landmarks.paradise);
  LM.buddha(scene, meta.landmarks.buddha);
  // JBS terminal: bus starts in the centre bay, nose along the route
  const a0 = route.at(0), r0 = route.road(0), off0 = r0.ow ? -r0.w / 2 + 1.8 : -Math.max(1.9, r0.w / 4);
  const sx = a0.x - a0.dz * off0 - a0.dx * 2, sz = a0.z + a0.dx * off0 - a0.dz * 2;
  G.jbs = LM.kerbTerminal(scene, { x: sx, z: sz, fx: a0.dx, fz: a0.dz, name: 'JUBILEE BUS STATION (JBS)', te: 'జూబ్లీ బస్ స్టేషన్' });
  G.start = { x: sx, z: sz, h: Math.atan2(a0.dx, -a0.dz) };
  // MGBS: reverse into the highlighted bay (nose out)
  const b = meta.bayEnd;
  G.mgbs = LM.terminal(scene, { x: b[0], z: b[1], fx: b[2], fz: b[3], name: 'MAHATMA GANDHI BUS STATION (MGBS)', te: 'మహాత్మా గాంధీ బస్ స్టేషన్', bays: 7, centre: 3, highlight: 3 });
  G.bay = { x: b[0], z: b[1], fx: b[2], fz: b[3] };
  // parked RTC buses in the neighbouring bays (static obstacles)
  G.obst = [];
  const parked = (T, idx, fx, fz) => { const [x, z] = T.toWorld(T.bayCentres[idx], 0); parkedAt(x, z, fx, fz, idx); };
  const parkedAt = (x, z, fx, fz, idx) => { const m = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 11.5), new THREE.MeshStandardMaterial({ color: idx % 2 ? 0xc8202a : 0x1f7a3a, roughness: 0.5 })); body.position.y = 1.9; body.castShadow = true; m.add(body); const gl = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0x1a2530, roughness: 0.1 })); gl.position.y = 2.5; m.add(gl); m.position.set(x, 0, z); m.rotation.y = Math.atan2(-fx, -fz); scene.add(m); const hx = fx, hz = fz, rx = -hz, rz = hx; G.obst.push([[x + hx * 5.75 + rx * 1.25, z + hz * 5.75 + rz * 1.25], [x + hx * 5.75 - rx * 1.25, z + hz * 5.75 - rz * 1.25], [x - hx * 5.75 - rx * 1.25, z - hz * 5.75 - rz * 1.25], [x - hx * 5.75 + rx * 1.25, z - hz * 5.75 + rz * 1.25]]); };
  G.jbs.bayCentres = [0, 0]; [[0, 17], [1, 32]].forEach(([i, back]) => { const [x, z] = G.jbs.toWorld(0, back); G.jbs.bayCentres[i] = 0; parkedAt(x, z, a0.dx, a0.dz, i); }); [0, 1, 5, 6].forEach(i => parked(G.mgbs, i, b[2], b[3]));
  // signals on the route: pole on the left kerb facing oncoming coach
  G.signals = meta.signals.map((s, i) => {
    const r = route.road(s), A = route.at(s), off = -(r.ow ? r.w / 2 : r.w / 2) - 1.2;
    const [x, z] = route.point(s - 3, off);
    const p = LM.signalPole(scene, x, z, Math.atan2(A.dx, A.dz));
    const line = new THREE.Mesh(new THREE.PlaneGeometry(r.ow ? r.w : r.w / 2, 0.45), new THREE.MeshBasicMaterial({ color: 0xeeeeee })); const [lx, lz] = route.point(s - 4, r.ow ? 0 : -r.w / 4);
    line.rotation.x = -Math.PI / 2; const lw = new THREE.Group(); lw.position.set(lx, 0.09, lz); lw.rotation.y = Math.atan2(-A.dx, -A.dz); lw.add(line); scene.add(lw);
    return { s, ...p, offset: (i * 23) % 60, jumped: false };
  });
  // speed breakers (yellow/black) and potholes
  const sbTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#111' : '#f2c200'; g.fillRect(i * 8, 0, 8, 8); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const pot = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  G.bumps = meta.bumps.map(([s, kind]) => {
    const r = route.road(s), A = route.at(s);
    if (kind === 0) {
      const w = r.ow ? r.w : r.w; const tx = sbTex.clone(); tx.needsUpdate = true; tx.repeat.set(w / 1.6, 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.9), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 }));
      const [x, z] = route.point(s, 0); const wrap = new THREE.Group(); wrap.position.set(x, 0.1, z); wrap.rotation.y = Math.atan2(-A.dx, -A.dz); wrap.add(m); scene.add(wrap);
      return { s, kind, h: 0.08 };
    }
    const lo = route.laneOffset(s, 0) + (Math.random() - 0.5); const [x, z] = route.point(s, lo);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.35 + Math.random() * 0.2, 9), pot); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); scene.add(m);
    return { s, kind, h: 0.035, lat: lo };
  });
  // route guide line on the road
  const gp = [], gi = []; let n = 0;
  for (let s = 0; s < route.len; s += 4) { const lo = route.laneOffset(s, 0); const [x, z, A] = route.point(s, lo); const rx = -A.dz, rz = A.dx; gp.push(x - rx * 0.25, 0.1, z - rz * 0.25, x + rx * 0.25, 0.1, z + rz * 0.25); if (n) gi.push((n - 1) * 2, n * 2, (n - 1) * 2 + 1, (n - 1) * 2 + 1, n * 2, n * 2 + 1); n++; }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi);
  G.guide = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: 0x2ee66f, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); scene.add(G.guide);
  // street lights along the route (instanced poles, glowing heads, fake light pools at night)
  const lamps = []; for (let s = 10; s < route.len; s += 38) { const r = route.road(s); const [x, z] = route.point(s, -(r.w / 2) - 0.8); lamps.push([x, z]); }
  const poleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x55595f }), lamps.length);
  const headM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffb35a, emissiveIntensity: 0 });
  const headI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.15, 0.9), headM, lamps.length);
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,170,80,0.55)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const poolI = new THREE.InstancedMesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), lamps.length);
  const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  lamps.forEach(([x, z], i) => { M4.makeTranslation(x, 4, z); poleI.setMatrixAt(i, M4); M4.makeTranslation(x, 8, z); headI.setMatrixAt(i, M4); M4.compose(new THREE.Vector3(x, 0.11, z), Qn, new THREE.Vector3(1, 1, 1)); poolI.setMatrixAt(i, M4); });
  scene.add(poleI, headI, poolI); G.lampHead = headM; G.pools = poolI;
  traffic = new Traffic(scene, route, G.signals); traffic.setMax(QC.traffic);
  // coach
  coach = buildCoach(); scene.add(coach); cab = coach.userData.cab;
  bus = new Coach();
  // headlight beams
  G.beams = [-0.9, 0.9].map(x => { const l = new THREE.SpotLight(0xfff4e0, 0, 90, 0.42, 0.55, 1.2); l.position.set(x, 1.0, -COACH_DIMS.NOSE - 0.2); const t = new THREE.Object3D(); t.position.set(x * 1.2, 0, -COACH_DIMS.NOSE - 35); coach.userData.body.add(l, t); l.target = t; return l; });
  makeRain();
}
function makeMirrors() {
  if (!coach) return;
  mirrorRT.forEach(r => r.dispose()); mirrorRT = []; mirrorCams = [];
  for (const m of coach.userData.mirrors) {
    const rt = new THREE.WebGLRenderTarget(QC.mirrorRes, Math.round(QC.mirrorRes * 1.6)); rt.texture.colorSpace = THREE.SRGBColorSpace;
    rt.texture.repeat.set(-1, 1); rt.texture.offset.set(1, 0); rt.texture.wrapS = THREE.RepeatWrapping;
    mirrorRT.push(rt); const cam = new THREE.PerspectiveCamera(30, 1 / 1.6, 0.5, 600); mirrorCams.push(cam);
    m.plane.material.map = rt.texture; m.plane.material.color.set(0xffffff); m.plane.material.needsUpdate = true;
  }
  if (!hudScene) { hudScene = new THREE.Scene(); hudCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); }
  insetMeshes.forEach(m => hudScene.remove(m)); insetMeshes = mirrorRT.map((rt, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false })); hudScene.add(m); return m; });
  // frames
}
// ---------- rain ----------
function makeRain() {
  const N = 1800, p = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 25, z = (Math.random() - 0.5) * 60; p.set([x, y, z, x + 0.05, y - 0.7, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  G.rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.45 })); G.rainMesh.visible = false; G.rainMesh.frustumCulled = false; scene.add(G.rainMesh);
  // windscreen drops overlay (cab view): procedural drops cleared by the wiper sweep
  G.glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { t: { value: 0 }, wipe: { value: 0 }, wipeOn: { value: 0 }, asp: { value: 1 }, speed: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float t, wipe, wipeOn, asp, speed;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec2 uv = vUv*vec2(asp,1.0)*14.0; uv.y += speed*t*0.02; vec2 id=floor(uv), f=fract(uv)-0.5;
        float r=h(id), born = fract(r*7.3)*3.0;
        vec2 pv = vUv*2.0-1.0; pv.y += 1.1; float ang = atan(pv.x, pv.y);           // angle from the wiper pivot
        float since = mod(t - born, 3.0);
        float cleared = wipeOn>0.5 ? smoothstep(0.0, 1.2, abs(ang - wipe)*2.0 + since*0.0) : 1.0;
        float alive = wipeOn>0.5 ? cleared : 1.0;
        vec2 o = vec2(r-0.5, fract(r*13.1)-0.5)*0.5; float d = length(f-o);
        float rad = 0.06 + 0.1*fract(r*91.7);
        float drop = smoothstep(rad, rad*0.6, d) * step(0.45, r) * alive;
        vec3 col = mix(vec3(0.7,0.8,0.9), vec3(1.0), smoothstep(rad, 0.0, d - 0.03));
        gl_FragColor = vec4(col, drop*0.45);
      }` }));
  G.glass.frustumCulled = false; G.glass.renderOrder = 999; G.glass.visible = false; camera.add(G.glass); scene.add(camera);
}

// ---------- time of day (Hyderabad, IST) ----------
function sunPos(date) {
  const rad = Math.PI / 180, lat = 17.385 * rad, lon = 78.4867;
  const d = date / 86400000 - 10957.5; // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24, lst = (gmst * 15 + lon) * rad, ha = lst - ra;
  const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return { el, az };
}
function istNow() { if (G.timeOverride != null) return G.timeOverride; return Date.now(); }
const PRESET = { morning: 8, noon: 13, evening: 17.2, night: 22 };
function applyTime() {
  const set = SAVE.settings.time; let t = Date.now();
  if (set !== 'live') { const d = new Date(Date.now() + 5.5 * 3600e3); d.setUTCHours(0, 0, 0, 0); t = d.getTime() - 5.5 * 3600e3 + PRESET[set] * 3600e3; }
  G.clockMs = t;
  const { el, az } = sunPos(t);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  SU.sunPosition.value.copy(dir);
  const day = THREE.MathUtils.smoothstep(el, -0.1, 0.15); G.night = 1 - day; G.sunDir = dir;
  sun.intensity = 2.6 * THREE.MathUtils.smoothstep(el, -0.02, 0.3) * (G.rain ? 0.35 : 1);
  sun.color.setHSL(0.09, 0.6, 0.55 + 0.4 * THREE.MathUtils.smoothstep(el, 0, 0.5));
  hemi.intensity = 0.32 + 0.65 * day * (G.rain ? 0.75 : 1); hemi.color.setHex(day > 0.5 ? 0xcfe3ff : 0x7f95c8);
  const fogDay = new THREE.Color(G.rain ? 0x8e979f : 0xc9d3db), fogNight = new THREE.Color(0x0a0f1a), dusk = new THREE.Color(0xd89a6a);
  const fc = fogNight.clone().lerp(fogDay, day); if (el > -0.08 && el < 0.18 && !G.rain) fc.lerp(dusk, 0.35 * (1 - Math.abs(el - 0.05) / 0.13));
  scene.fog.color.copy(fc); renderer.setClearColor(fc);
  if (!QC.sky) scene.background = fc.clone(); else scene.background = null;
  SU.rayleigh.value = G.rain ? 4 : 1.6; SU.turbidity.value = G.rain ? 14 : 6;
  renderer.toneMappingExposure = 0.8 + 0.1 * day;
  const R = QC.radius * QC.fog; scene.fog.near = G.rain ? 80 : R * 0.25; scene.fog.far = G.rain ? Math.min(600, R) : R;
  world && world.setNight(G.night);
  if (G.lampHead) { G.lampHead.emissiveIntensity = G.night > 0.5 ? 2.5 : 0; G.pools.visible = G.night > 0.5; }
  if (traffic) traffic.night = G.night;
  if (bloomPass) bloomPass.strength = 0.25 + G.night * 0.6;
}

// ---------- actions ----------
function action(a) {
  if (G.state !== 'drive' && G.state !== 'board' && G.state !== 'arrive' && G.state !== 'unload') { if (a === 'pause' && G.state === 'pause') resume(); return; }
  sound.start();
  const L = coach.userData.lights;
  switch (a) {
    case 'indL': G.ind = G.ind === -1 ? 0 : -1; G.hazard = false; break;
    case 'indR': G.ind = G.ind === 1 ? 0 : 1; G.hazard = false; break;
    case 'hazard': G.hazard = !G.hazard; break;
    case 'hornOn': sound.hornOn(); G.horn = true; break;
    case 'hornOff': sound.hornOff(); G.horn = false; break;
    case 'park': bus.park = !bus.park; sound.parkBrake(); hud.toast(bus.park ? 'Parking brake ON' : 'Parking brake released', bus.park ? 'పార్కింగ్ బ్రేక్ వేయబడింది' : 'పార్కింగ్ బ్రేక్ తీసివేయబడింది', 'info', 1.6); break;
    case 'doors': toggleDoors(); break;
    case 'retUp': bus.retarder = (bus.retarder + 1) % 4; hud.toast('Retarder ' + (bus.retarder ? 'stage ' + bus.retarder : 'off'), '', 'info', 1.2); break;
    case 'retOff': bus.retarder = 0; break;
    case 'gearCycle': setSel(bus.sel === 'D' ? 'N' : bus.sel === 'N' ? 'R' : 'D'); break;
    case 'gearD': setSel('D'); break; case 'gearN': setSel('N'); break; case 'gearR': setSel('R'); break;
    case 'lights': G.lights = !G.lights; if (!G.lights) G.high = false; break;
    case 'high': if (G.lights) G.high = !G.high; else { G.lights = true; } break;
    case 'wipers': G.wipers = (G.wipers + 1) % 3; hud.toast('Wipers ' + ['off', 'slow', 'fast'][G.wipers], '', 'info', 1.2); break;
    case 'camera': G.cam = G.cam === 'cab' ? 'chase' : 'cab'; G.look.yaw = 0; G.look.pitch = 0; break;
    case 'limiter': bus.limiter = !bus.limiter; SAVE.settings.limiter = bus.limiter; hud.toast('Speed limiter 80 km/h ' + (bus.limiter ? 'ON' : 'OFF'), '', 'info', 1.5); break;
    case 'mirrors': G.mirrors = !G.mirrors; break;
    case 'pause': pause(); break;
    case 'recover': recover(); break;
  }
  void L;
}
// put the coach back on its lane at the nearest route point, facing the route, stopped (small fine)
function recover() {
  if (G.state === 'unload') return;
  const keep = { limiter: bus.limiter, mu: bus.mu, fuel: bus.fuel, odo: bus.odo, air: bus.air };
  const base = Math.max(3, Math.min(route.len - 3, G.s));
  let placed = false;
  for (const ds of [0, 6, -6, 12, -12, 18, 24, -18, 30]) {
    const s = Math.max(3, Math.min(route.len - 3, base + ds)), r = route.road(s), lane = route.laneOffset(s, 0);
    const off = r.ow ? lane + 0.6 : Math.min(-1.5, lane + 0.3);
    const [x, z, A] = route.point(s, off);
    bus.reset(x, z, Math.atan2(A.dx, -A.dz));
    const C = contacts();
    if (C.wall + C.obst > 1e-3) continue;
    for (const k of C.cars) traffic.remove(k.car); // clear any vehicle sitting on the spot
    G.s = s; placed = true; break;
  }
  if (!placed) { const [x, z, A] = route.point(base, route.laneOffset(base, 0)); bus.reset(x, z, Math.atan2(A.dx, -A.dz)); G.s = base; }
  Object.assign(bus, keep); bus.v = 0; bus.park = false; bus.doorsOpen = false; bus.sel = 'D'; bus.retarder = 0;
  controls.sw = 0; if (controls.touch) controls.touch.sw = 0; G.crashCd = 1;
  for (const b of G.bumps) { b.fp = null; b.rp = null; }
  const sFront = G.s + COACH_DIMS.NOSE; for (const sg of G.signals) if (sg.s - 4 < sFront + 1 && sg.s - 4 > sFront - 12) sg.passed = true;
  G.fines += 200; sound.airBrake();
  hud.toast('Coach recovered to the road. Fine ₹200', 'బస్సును రోడ్డు పైకి తెచ్చారు. జరిమానా ₹200', 'warn', 3);
}
function setSel(s) {
  if (s === 'R' && Math.abs(bus.v) > 1) { hud.toast('Stop the coach before selecting reverse', 'రివర్స్ ముందు బస్సు ఆపండి', 'warn', 2); return; }
  bus.sel = s; hud.toast('Gear: ' + { D: 'Drive', N: 'Neutral', R: 'Reverse' }[s], '', 'info', 1.2); sound.shift();
}
function toggleDoors() {
  if (!bus.doorsOpen && Math.abs(bus.v) > 0.3) { hud.toast('Stop fully before opening doors', 'తలుపులు తెరవడానికి ముందు పూర్తిగా ఆపండి', 'warn', 2); return; }
  bus.doorsOpen = !bus.doorsOpen; sound.door();
  if (G.state === 'board' && !bus.doorsOpen && G.pax < G.paxTarget) hud.toast('Passengers are still boarding!', 'ప్రయాణికులు ఇంకా ఎక్కుతున్నారు!', 'warn', 2);
}

// ---------- trip ----------
function startTrip() {
  G.state = 'board'; G.comfort = 100; G.fines = 0; G.time = 0; G.s = 0; G.pax = 0; G.paxTarget = 26 + (Math.random() * 14 | 0); G.events = [];
  G.nextSig = 0; G.nextBump = 0; G.arrived = false; G.parkedT = 0; G.crashes = 0; G.jumps = 0; G.turnIdx = 0;
  bus.reset(G.start.x, G.start.z, G.start.h); bus.limiter = SAVE.settings.limiter; bus.park = true; bus.doorsOpen = true; bus.sel = 'D'; bus.mu = G.rain ? 0.62 : 0.85;
  G.boardPeople = G.jbs.people.map(p => ({ p, done: false, home: p.position.clone() })); G.boardPeople.forEach(b => { b.p.visible = true; b.p.position.copy(b.home); });
  G.boardT = 0; G.annT = 0;
  traffic.clear(); controls.enabled = true; controls.sw = 0;
  $('#hud').classList.remove('hidden'); $('#ui').innerHTML = '';
  sound.start(); sound.chime();
  hud.toast('Allen Travels coach to MGBS is now boarding at Bay 3', 'అల్లెన్ ట్రావెల్స్ బస్సు ఎంజీబీఎస్ కు బే 3 వద్ద ఎక్కుతోంది', 'good', 6);
}
function finishTrip() {
  G.state = 'result'; controls.enabled = false; sound.hornOff();
  const fare = 85, revenue = G.pax * fare;
  const tipPer = G.comfort >= 90 ? 25 : G.comfort >= 75 ? 12 : G.comfort >= 60 ? 5 : 0, tips = G.pax * tipPer;
  const mins = G.time / 60, ontime = mins <= 45 ? 300 : 0, bayBonus = G.bayErr < 0.45 ? 200 : 0;
  const total = Math.max(0, revenue + tips + ontime + bayBonus - G.fines);
  SAVE.money += total; SAVE.trips += 1; SAVE.km += route.len / 1000; SAVE.bestComfort = Math.max(SAVE.bestComfort, Math.round(G.comfort));
  persist(true);
  showResult({ revenue, tips, tipPer, ontime, bayBonus, fines: G.fines, total, mins, comfort: Math.round(G.comfort) });
}

// ---------- main loop ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsWin = [], lastQChange = 0, frame = 0, saveT = 0;
const _v = new THREE.Vector3();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.1, (now - last) / 1000); last = now; frame++;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) { G.fps = fpsN / fpsAcc; fpsWin.push(G.fps); if (fpsWin.length > 5) fpsWin.shift(); fpsAcc = 0; fpsN = 0; autoQuality(); }
  if (!coach) return;
  const playing = G.state === 'drive' || G.state === 'board' || G.state === 'arrive' || G.state === 'unload';
  if (playing) step(dt);
  else if (G.state === 'menu' || G.state === 'result' || G.state === 'pause') idleCam(dt);
  world.update(bus.x, bus.z, G.state === 'loading' ? 4 : (G.timeScale > 1 ? 3 : 1));
  if (frame % 30 === 0) applyTime();
  render();
}
function autoQuality() {
  if (SAVE.settings.quality !== 'auto' || G.state === 'loading' || TEST) return;
  const avg = fpsWin.reduce((a, b) => a + b, 0) / fpsWin.length, target = isPhone ? 30 : 60;
  if (fpsWin.length >= 4 && performance.now() - lastQChange > 8000) {
    if (avg < target * 0.78 && qName !== 'low') { lastQChange = performance.now(); fpsWin = []; setQuality(qName === 'high' ? 'medium' : 'low', 'Graphics lowered for smoother driving'); }
  }
}
function step(dt) {
  const sub = G.timeScale > 1 ? G.timeScale : 1, h = 1 / 120;
  controls.update(dt, bus.v);
  let acc = dt * sub, C0 = null;
  while (acc > 1e-6) {
    const d = Math.min(h, acc); acc -= d;
    // collisions never freeze the coach: a step may stand if it does not deepen the overlap,
    // and a coach that starts a step overlapping is pushed out along the shortest way clear.
    if (!C0) C0 = contacts();
    if (C0.pen > 1e-3) C0 = depenetrate(C0, d);
    const px = bus.x, pz = bus.z, ph = bus.h;
    bus.step(d, { throttle: controls.throttle, brake: controls.brake, sw: controls.sw });
    let C1 = contacts();
    if (C1.pen > C0.pen + 1e-3) {
      const sp = Math.abs(bus.v), fresh = C0.pen <= 1e-3;
      bus.x = px; bus.z = pz; bus.h = ph; bus.v *= fresh ? -0.08 : 0; bus.vy = 0; bus.r = 0;
      // what we ran into: the contact that got deeper (fall back to whatever is touching)
      const deeper = C1.cars.find(k => !C0.cars.some(j => j.car === k.car && j.d >= k.d - 1e-4));
      const car = deeper ? deeper.car : null;
      let finable = true;
      for (const k of C1.cars) { const first = traffic.hitBy(k.car, -k.nx, -k.nz); if (k.car === car && !first) finable = false; }
      if (G.crashCd <= 0 && sp > 0.8 && finable) {
        G.crashCd = 2; sound.thud(Math.min(1, sp / 8)); G.comfort -= Math.min(20, 4 + sp * 2); G.crashes++;
        const fine = car ? 500 : 300; G.fines += fine;
        hud.toast((car ? 'Collision with a ' + ({ auto: 'auto', bike: 'bike', car: 'car', bus: 'bus' }[car.type]) : 'You hit an obstacle') + `! Fine ₹${fine}`, car ? 'ప్రమాదం! జరిమానా ₹' + fine : 'అడ్డంకిని ఢీకొట్టారు! జరిమానా ₹' + fine, 'bad', 3);
      }
      C1 = C0;
    } else if (C1.cars.length) for (const k of C1.cars) traffic.hitBy(k.car, -k.nx, -k.nz);
    C0 = C1;
  }
  G.crashCd -= dt;
  const simDt = dt * sub;
  G.time += G.state === 'board' ? 0 : simDt;
  // events from the coach
  for (const e of bus.events) { if (e === 'brakeRelease') sound.airBrake(); if (e === 'upshift' || e === 'downshift') sound.shift(); }
  bus.events.length = 0;
  // route tracking
  const pr = route.project(bus.x, bus.z, G.s); G.s = pr.s; G.lat = pr.d; G.offDist = pr.dist;
  const sFront = G.s + COACH_DIMS.NOSE * Math.cos(0);
  // signals
  const now = G.time;
  for (const sg of G.signals) {
    const st = sigState(sg); sg.lamps[0].emissiveIntensity = st === 'red' ? 3 : 0.05; sg.lamps[1].emissiveIntensity = st === 'amber' ? 3 : 0.05; sg.lamps[2].emissiveIntensity = st === 'green' ? 3 : 0.05;
    const line = sg.s - 4;
    if (!sg.passed && pr.dist < 15 && sFront > line && sFront < line + 8 && bus.v > 0.5) {
      sg.passed = true;
      if (st === 'red') { G.fines += 1000; G.jumps++; hud.toast('Red signal jumped! Fine ₹1000', 'రెడ్ సిగ్నల్ దాటారు! జరిమానా ₹1000', 'bad', 3.5); }
    }
    if (sFront < line - 20) sg.passed = false;
  }
  void now;
  // bumps (front then rear axle)
  if (pr.dist < 12) for (const b of G.bumps) {
    for (const [ax, off] of [['f', SPEC.cgFromFront], ['r', -(SPEC.wheelbase - SPEC.cgFromFront)]]) {
      const sa = G.s + off, key = ax + 'p';
      if (b.kind === 1 && Math.abs(G.lat - b.lat) > 1.6) continue;
      const prev = b[key] == null ? sa : b[key]; b[key] = sa;
      if ((prev - b.s) * (sa - b.s) < 0) {
        const kmh = bus.speedKmh; bus.bump(ax, b.h); sound.bumpSnd(Math.min(1, 0.3 + kmh / 30));
        if (ax === 'f') {
          const lim = b.kind === 0 ? 15 : 25;
          if (kmh > lim) { const pen = b.kind === 0 ? (kmh - lim) * 0.7 : (kmh - lim) * 0.15; G.comfort -= pen; if (b.kind === 0) hud.toast('Speed breaker taken too fast!', 'స్పీడ్ బ్రేకర్ వద్ద వేగం తగ్గించండి!', 'warn', 2); }
          else if (b.kind === 0) G.comfort = Math.min(100, G.comfort + 0.5);
        }
      }
    }
  }
  // comfort: harsh braking / acceleration / cornering
  const ax = Math.abs(bus.ax), ay = Math.abs(bus.ay);
  if (ax > 2.0) G.comfort -= (ax - 2.0) * 5 * simDt; if (ay > 2.0) G.comfort -= (ay - 2.0) * 5 * simDt;
  if (G.state === 'drive' && ax < 1 && ay < 1) G.comfort = Math.min(100, G.comfort + 0.04 * simDt);
  G.comfort = Math.max(0, G.comfort);
  if (bus.understeer && bus.speedKmh > 25 && !G.usT) { G.usT = 3; hud.toast('Too fast for this turn — the coach is running wide!', 'మలుపులో వేగం ఎక్కువ!', 'warn', 2.5); }
  if (G.usT) G.usT = Math.max(0, G.usT - dt);
  // states
  if (G.state === 'board') boarding(simDt);
  if (G.state === 'drive') {
    if (G.s > route.len - 70 && pr.dist < 40) { G.state = 'arrive'; sound.chime(); hud.toast('Welcome to MGBS! Reverse into the green bay (Bay 4), nose out.', 'ఎంజీబీఎస్ కు స్వాగతం! ఆకుపచ్చ బే 4 లోకి రివర్స్ చేయండి.', 'good', 7); }
    if (pr.dist > 45) { if (!G.offT) hud.toast('You are off the route. Follow the green line.', 'మీరు మార్గం తప్పారు. ఆకుపచ్చ గీతను అనుసరించండి.', 'warn', 3); G.offT = (G.offT || 0) + dt; } else G.offT = 0;
  }
  if (G.state === 'board' && !bus.doorsOpen && G.pax >= G.paxTarget && !bus.park && bus.speedKmh > 2) { G.state = 'drive'; hud.toast('Have a safe journey! Next stop: MGBS', 'శుభ ప్రయాణం! తదుపరి స్టాప్: ఎంజీబీఎస్', 'good', 3); }
  if (G.state === 'arrive' || G.state === 'unload') arriving(simDt);
  // indicators
  G.blinkT += dt; if (G.blinkT > 0.4) { G.blinkT = 0; G.blink = !G.blink; if (G.ind || G.hazard) sound.tick(G.blink); }
  // auto-cancel indicator after the turn
  if (G.ind && Math.abs(bus.sw) > 300) G.indArm = true; if (G.indArm && Math.abs(bus.sw) < 60) { G.ind = 0; G.indArm = false; }
  // wipers
  if (G.wipers) { const per = G.wipers === 1 ? 1.6 : 0.9; G.wiperT += dt; const ph = (G.wiperT % per) / per; G.wiperA = (1 - Math.cos(ph * Math.PI * 2)) / 2; if (Math.abs(ph - 0.5) < dt / per || ph < dt / per) sound.wiper(); } else G.wiperA = Math.max(0, G.wiperA - dt * 2);
  // traffic
  traffic.update(simDt, bus, G.s, G.lat, sigState);
  // audio
  sound.update(dt, { rpm: bus.rpm, load: bus.shiftT > 0 ? 0 : controls.throttle, boost: bus.boost, speed: Math.abs(bus.v), retarder: bus.retarder, reverse: bus.gear < 0 && bus.sel === 'R', rain: G.rain, cab: G.cam === 'cab' });
  // autosave every few seconds (local), cloud throttled
  saveT += dt; if (saveT > 5) { saveT = 0; persist(false); }
  hud.tick(dt);
  updateVisuals(dt);
  updateHud();
}
// everything the coach body currently overlaps, with depths and push-out directions
function contacts() {
  const cs = bus.corners(0), pts = [...cs, ...edgeMid(cs)];
  const out = { pen: 0, wall: 0, obst: 0, cars: [], vx: 0, vz: 0, max: 0 };
  const add = (m, w) => { out.pen += m.d; out.vx += m.nx * m.d; out.vz += m.nz * m.d; out.max = Math.max(out.max, m.d); return m.d * w; };
  const b = world.penetration(pts); if (b) out.wall = add(b, 1);
  for (const o of G.obst) { const m = satMTV(cs, o); if (m) out.obst += add(m, 1); }
  for (const k of traffic.contacts(cs, bus)) { add(k, 1); out.cars.push(k); }
  return out;
}
// push the coach a little way out of whatever it overlaps (about 3 m/s), keeping the move only if it helps
function depenetrate(C, d) {
  const n = Math.hypot(C.vx, C.vz); if (n < 1e-6) return C;
  const step = Math.min(C.max + 0.02, 3 * d + 0.002), ux = C.vx / n, uz = C.vz / n, px = bus.x, pz = bus.z;
  bus.x += ux * step; bus.z += uz * step;
  const C2 = contacts();
  if (C2.pen < C.pen - 1e-5) return C2;
  bus.x = px; bus.z = pz; return C;
}
function edgeMid(c) { const o = []; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; for (const t of [0.25, 0.5, 0.75]) o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return o; }
function sigState(sg) { const t = (G.time + sg.offset) % 60; return t < 26 ? 'green' : t < 30 ? 'amber' : 'red'; }
function boarding(dt) {
  G.boardT += dt;
  const door = bus.local(COACH_DIMS.NOSE - 0.9 - 0.2, -2.0);
  if (bus.doorsOpen) {
    for (const b of G.boardPeople) {
      if (b.done || G.pax >= G.paxTarget) continue;
      const p = b.p.position; const wp = new THREE.Vector3(); b.p.getWorldPosition(wp);
      const dx = door[0] - wp.x, dz = door[1] - wp.z, d = Math.hypot(dx, dz);
      if (d < 0.6) { b.done = true; b.p.visible = false; continue; }
      // move in world space via the parent inverse
      const parent = b.p.parent; const target = new THREE.Vector3(door[0], 0, door[1]); parent.worldToLocal(target);
      p.x += (target.x - p.x) / Math.max(d, 0.01) * 1.4 * dt; p.z += (target.z - p.z) / Math.max(d, 0.01) * 1.4 * dt; p.y = 0.32 * Math.min(1, d / 3);
      break;
    }
    const before = G.pax; G.pax = Math.min(G.paxTarget, Math.floor(G.boardT * 2.6));
    if (G.pax >= G.paxTarget && before < G.paxTarget) { sound.chime(); hud.toast('Boarding complete. Close doors (O), release parking brake (P) and drive.', 'ఎక్కడం పూర్తయింది. తలుపులు మూసి, పార్కింగ్ బ్రేక్ తీసి బయలుదేరండి.', 'good', 6); }
  }
}
function arriving(dt) {
  const c = bus.local(COACH_DIMS.NOSE - SPEC.length / 2, 0), B = G.bay;
  const dx = c[0] - B.x, dz = c[1] - B.z, lon = dx * B.fx + dz * B.fz, lat = dx * -B.fz + dz * B.fx;
  const fh = Math.atan2(B.fx, -B.fz); let dh = bus.h - fh; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  G.bayInfo = { lon, lat, dh };
  const inBay = Math.abs(lat) < 0.9 && Math.abs(lon) < 1.6 && Math.abs(dh) < 0.14;
  const reversed = Math.abs(lat) < 1.2 && Math.abs(lon) < 2 && Math.abs(Math.abs(dh) - Math.PI) < 0.3;
  if (reversed && !G.revWarn) { G.revWarn = true; hud.toast('Please reverse in so the coach is nose-out.', 'బస్సును రివర్స్‌లో పెట్టండి.', 'warn', 3); }
  if (G.state === 'arrive' && inBay && Math.abs(bus.v) < 0.2 && bus.park) {
    G.parkedT += dt;
    if (G.parkedT > 0.6) { G.state = 'unload'; G.bayErr = Math.hypot(lat, lon * 0.4); hud.toast('Perfectly parked! Open the doors (O) to let passengers off.', 'బాగా పార్క్ చేశారు! తలుపులు తెరవండి.', 'good', 5); }
  } else if (G.state === 'arrive') G.parkedT = 0;
  if (G.state === 'unload' && bus.doorsOpen) { G.unloadT = (G.unloadT || 0) + dt; if (G.unloadT > 4) { G.unloadT = 0; finishTrip(); } }
}

// ---------- visuals ----------
function updateVisuals(dt) {
  coach.position.set(bus.x, 0, bus.z); coach.rotation.y = -bus.h;
  const body = coach.userData.body; body.position.y = 0.05 + bus.heave * 0.6; body.rotation.x = bus.bodyPitch; body.rotation.z = -bus.roll;
  for (const w of coach.userData.wheels) { w.spin.rotation.x = -bus.wheelSpin; if (w.steer) w.piv.rotation.y = -bus.delta; }
  const L = coach.userData.lights, nightOn = G.lights || G.night > 0.6;
  L.head.emissiveIntensity = nightOn ? 3 : 0; L.high.emissiveIntensity = G.high ? 4 : 0; L.tail.emissiveIntensity = nightOn ? 1.5 : 0;
  L.brake.emissiveIntensity = (controls.brake > 0.05 || bus.park ? 3 : 0) + (nightOn ? 0.4 : 0); L.rev.emissiveIntensity = bus.gear < 0 ? 3 : 0;
  L.indL.emissiveIntensity = ((G.ind === -1 || G.hazard) && G.blink) ? 4 : 0; L.indR.emissiveIntensity = ((G.ind === 1 || G.hazard) && G.blink) ? 4 : 0; L.marker.emissiveIntensity = nightOn ? 2 : 0;
  G.beams.forEach(b => { b.intensity = nightOn ? (G.high ? 260 : 140) : 0; b.distance = G.high ? 160 : 80; b.angle = G.high ? 0.32 : 0.45; b.visible = nightOn && qName !== 'low'; });
  // door: plug door swings out and forward
  const door = coach.userData.door; door.userData.t = THREE.MathUtils.lerp(door.userData.t || 0, bus.doorsOpen ? 1 : 0, Math.min(1, dt * 3));
  const dt2 = door.userData.t; door.position.x = -SPEC.width / 2 - 0.03 - dt2 * 0.25; door.position.z = -COACH_DIMS.NOSE + 0.12 + 0.75 - dt2 * 0.95;
  coach.userData.wipers.forEach((w, i) => w.rotation.z = -1.35 + G.wiperA * 2.1 * (i ? 1 : 1));
  cab.userData.sw.rotation.z = -bus.sw * Math.PI / 180;
  // rain
  G.rainMesh.visible = G.rain; if (G.rain) { G.rainMesh.position.set(camera.position.x, 0, camera.position.z); const p = G.rainMesh.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { let y = p.getY(i) - dt * 22; if (y < 0) y += 25; p.setY(i, y); p.setY(i + 1, y - 0.7); } p.needsUpdate = true; }
  const gu = G.glass.material.uniforms; gu.t.value += dt; gu.wipeOn.value = G.wipers ? 1 : 0; gu.wipe.value = (G.wiperA * 2.1 - 1.05); gu.asp.value = camera.aspect; gu.speed.value = Math.abs(bus.v);
  G.glass.visible = G.rain && G.cam === 'cab' && QC.rainGlass;
  G.guide.visible = SAVE.settings.guide;
}
function placeCamera(dt) {
  if (G.cam === 'cab') {
    cab.visible = true; coach.userData.ext.visible = true;
    const body = coach.userData.body; body.updateMatrixWorld(true);
    const eye = new THREE.Vector3(0.68, 2.62, -COACH_DIMS.NOSE + 1.62).applyMatrix4(body.matrixWorld);
    camera.position.copy(eye);
    const yaw = -bus.h + G.look.yaw, pitch = -0.15 + G.look.pitch + body.rotation.x * 0.5;
    camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch; camera.rotation.z = body.rotation.z * 0.5;
  } else {
    cab.visible = false;
    const C = G.chase, yaw = bus.h + C.yaw + (bus.v < -0.5 ? Math.PI : 0) * 0, d = C.dist;
    const tx = bus.x - Math.sin(yaw) * d * Math.cos(C.pitch), tz = bus.z + Math.cos(yaw) * d * Math.cos(C.pitch), ty = 2 + d * Math.sin(C.pitch);
    if (!G.chasePos) G.chasePos = new THREE.Vector3(tx, ty, tz);
    G.chasePos.lerp(_v.set(tx, ty, tz), Math.min(1, dt * 3.5));
    camera.position.copy(G.chasePos); camera.lookAt(bus.x, 2.2, bus.z);
  }
}
function idleCam(dt) {
  G.idleA = (G.idleA || 0) + dt * 0.08;
  if (!G.start) return;
  const x = bus.x || G.start.x, z = bus.z || G.start.z;
  cab.visible = false; camera.position.set(x + Math.sin(G.idleA) * 26, 7, z + Math.cos(G.idleA) * 26); camera.lookAt(x, 2, z);
  updateVisuals(dt);
}
function render() {
  if (G.state !== 'menu' && G.state !== 'result' && G.state !== 'pause' && G.state !== 'loading' && G.state !== 'debug') placeCamera(0.016);
  if (G.state === 'debug') cab.visible = false;
  // sun & shadows follow the coach
  const sd = G.sunDir || new THREE.Vector3(0.3, 1, 0.2);
  sun.position.set(bus.x + sd.x * 300, Math.max(30, sd.y * 300), bus.z + sd.z * 300); sun.target.position.set(bus.x, 0, bus.z);
  sky.position.copy(camera.position);
  // live mirrors
  const playing = G.state === 'drive' || G.state === 'board' || G.state === 'arrive' || G.state === 'unload';
  if (playing && G.mirrors && frame % QC.mirrorEvery === 0) {
    const cabVis = cab.visible; cab.visible = false; G.glass.visible = false; coach.userData.mirrors.forEach(m => m.head.visible = false);
    coach.userData.body.updateMatrixWorld(true);
    coach.userData.mirrors.forEach((m, i) => {
      const cam = mirrorCams[i]; m.head.getWorldPosition(cam.position);
      cam.position.x += Math.cos(bus.h) * m.side * 0.35; cam.position.z += Math.sin(bus.h) * m.side * 0.35; cam.position.y -= 0.3;
      cam.rotation.order = 'YXZ'; cam.rotation.set(-0.1, -bus.h + Math.PI - m.side * 0.2, 0);
      renderer.setRenderTarget(mirrorRT[i]); renderer.render(scene, cam);
    });
    renderer.setRenderTarget(null); cab.visible = cabVis; coach.userData.mirrors.forEach(m => m.head.visible = true); G.glass.visible = G.rain && G.cam === 'cab' && QC.rainGlass;
  }
  if (composer) composer.render(); else renderer.render(scene, camera);
  // mirror insets in cab view (top corners), so phones in portrait still see behind
  if (playing && G.mirrors && G.cam === 'cab' && hudScene) {
    const W = innerWidth, H = innerHeight, mw = Math.min(W * 0.16, 120, H * 0.2), mh = mw * 1.6, top = W < H ? 200 : Math.min(H * 0.22, 140);
    hudCam.right = W; hudCam.top = H; hudCam.updateProjectionMatrix();
    insetMeshes.forEach((m, i) => { m.scale.set(mw, mh, 1); m.position.set(i === 0 ? mw / 2 + 8 : W - mw / 2 - 8, H - top - mh / 2, 0); });
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(hudScene, hudCam); renderer.autoClear = true;
  }
}
// ---------- HUD ----------
function updateHud() {
  const gearTxt = bus.sel === 'N' ? 'N' : bus.sel === 'R' ? 'R' : (bus.shiftT > 0 ? bus.shiftTo : bus.gear) + '';
  hud.drawCluster({ kmh: bus.speedKmh, rpm: bus.rpm, gearTxt: (bus.sel === 'D' ? 'D' : '') + (bus.sel === 'D' ? gearTxt : ''), sel: bus.sel, shifting: bus.shiftT > 0, air: bus.air, fuel: bus.fuel,
    indL: G.ind === -1 || G.hazard, indR: G.ind === 1 || G.hazard, blink: G.blink, park: bus.park, retarder: bus.retarder, lights: G.lights || G.night > 0.6, high: G.high, limiter: bus.limiter, doors: bus.doorsOpen });
  if (frame % 4 === 0) {
    if (!G.clusterTex) { G.clusterTex = new THREE.CanvasTexture(hud.cv); G.clusterTex.colorSpace = THREE.SRGBColorSpace; cab.userData.cluster.material.map = G.clusterTex; cab.userData.cluster.material.needsUpdate = true; }
    G.clusterTex.needsUpdate = true;
  }
  const c = Math.round(G.comfort); const ce = $('#comfort'); ce.style.width = c + '%'; ce.style.background = c > 75 ? '#2ecc71' : c > 50 ? '#ffb000' : '#ff4d4d';
  $('#money').textContent = (SAVE.money).toLocaleString('en-IN');
  const d = new Date(G.clockMs + 5.5 * 3600e3); $('#clock').textContent = 'IST ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  // navigation line
  let nav = '';
  if (G.state === 'board') nav = G.pax < G.paxTarget ? `Boarding ${G.pax}/${G.paxTarget} passengers… ఎక్కుతున్నారు` : (bus.doorsOpen ? 'Close doors: O / 🚪' : bus.park ? 'Release parking brake: P' : 'Drive out of the bay →');
  else if (G.state === 'drive') {
    const t = route.turns.find(t => t.s > G.s + 5); const rem = ((route.len - G.s) / 1000).toFixed(1);
    nav = t && t.s - G.s < 400 ? `${t.dir === 'left' ? '↰ Turn left' : '↱ Turn right'} in ${Math.round((t.s - G.s) / 10) * 10} m · MGBS ${rem} km` : `↑ ${currentName()} · MGBS ${rem} km`;
  } else if (G.state === 'arrive') { const b = G.bayInfo; nav = b ? `Bay 4: ${Math.abs(b.lat) < 0.9 ? '✓' : (b.lat > 0 ? '◀' : '▶')} side ${b.lat.toFixed(1)} m · depth ${b.lon.toFixed(1)} m · then P` : 'Reverse into the green bay'; }
  else if (G.state === 'unload') nav = 'Open doors to let passengers off: O / 🚪';
  if (hud.navEl.textContent !== nav) hud.navEl.textContent = nav;
  if (frame % 3 === 0) hud.drawMap(route, bus, bus.h, null);
  $('#retBtn').textContent = 'R' + bus.retarder; $('#gearBtn').textContent = bus.sel;
  const deg = $('.tw-deg'); deg.textContent = Math.round(bus.sw) + '°'; $('.tw-wheel svg').style.transform = `rotate(${bus.sw}deg)`;
}
function currentName() { const i = route.seg(G.s); return (meta.names && meta.names[Math.min(meta.names.length - 1, Math.floor(i / route.p.length * meta.names.length))]) || 'Follow the route'; }

// ---------- camera look (drag) ----------
(() => {
  const el = renderer.domElement; let id = null, lx = 0, ly = 0;
  el.addEventListener('pointerdown', e => { id = e.pointerId; lx = e.clientX; ly = e.clientY; });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = (e.clientX - lx) / innerWidth, dy = (e.clientY - ly) / innerHeight; lx = e.clientX; ly = e.clientY;
    if (G.cam === 'cab') { G.look.yaw = THREE.MathUtils.clamp(G.look.yaw - dx * 3, -1.9, 1.9); G.look.pitch = THREE.MathUtils.clamp(G.look.pitch - dy * 2, -0.6, 0.5); } else { G.chase.yaw -= dx * 4; G.chase.pitch = THREE.MathUtils.clamp(G.chase.pitch + dy * 2, 0.05, 1.2); } });
  el.addEventListener('pointerup', () => id = null); el.addEventListener('dblclick', () => { G.look.yaw = 0; G.look.pitch = 0; G.chase.yaw = 0; });
  el.addEventListener('wheel', e => { if (G.cam === 'chase') G.chase.dist = THREE.MathUtils.clamp(G.chase.dist + e.deltaY * 0.02, 12, 45); }, { passive: true });
})();
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h;
  camera.fov = w < h ? 78 : 58; camera.updateProjectionMatrix();
  if (composer) { composer.setSize(w, h); composer.setPixelRatio(QC.pr); }
}
addEventListener('resize', resize);

// ---------- screens ----------
const COACH_SVG = `<svg class="coach-art" viewBox="0 0 400 130"><defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient></defs>
<path d="M18 104 L18 30 Q20 16 36 14 L350 14 Q370 15 376 30 L384 80 Q386 100 378 104 Z" fill="url(#gw)"/><path d="M30 30 L346 30 Q360 31 364 44 L366 64 L30 64 Z" fill="#141b24"/>
<path d="M18 104 L18 74 C120 70 160 92 250 82 C300 76 340 66 384 70 L384 104 Z" fill="#7a1022"/><path d="M18 72 C120 68 160 90 250 80 C300 74 340 64 384 68" stroke="#d8b24a" stroke-width="3" fill="none"/>
<text x="190" y="26" font-family="Georgia" font-style="italic" font-weight="bold" font-size="13" fill="#7a1022" text-anchor="middle">ALLEN TRAVELS</text>
<circle cx="80" cy="106" r="15" fill="#15171a"/><circle cx="80" cy="106" r="7" fill="#c9ced4"/><circle cx="292" cy="106" r="15" fill="#15171a"/><circle cx="292" cy="106" r="7" fill="#c9ced4"/><circle cx="328" cy="106" r="15" fill="#15171a"/><circle cx="328" cy="106" r="7" fill="#c9ced4"/></svg>`;
function show(html, cls = '') { $('#ui').innerHTML = `<div class="scr ${cls}">${html}</div>`; return $('#ui .scr'); }
function titleScreen() {
  G.state = 'menu'; controls.enabled = false; $('#hud').classList.add('hidden');
  const u = Cloud.user;
  const s = show(`<div class="card"><h1>Allen Travels Simulator<small>JBS → MGBS · HYDERABAD</small></h1>${COACH_SVG}
    ${u ? `<p class="sub">Welcome back, <b>${esc(u.name)}</b> · ₹${SAVE.money.toLocaleString('en-IN')} · ${SAVE.trips} trips</p>` : `<p class="sub">Drive a luxury coach through real Hyderabad streets.</p>`}
    <button class="btn gold" id="play">▶ Start Trip: JBS → MGBS</button>
    <div class="row"><button class="btn" id="routes">Routes</button><button class="btn" id="settings">Settings</button></div>
    ${u ? `<button class="btn" id="out">Sign out (${esc(u.name)})</button>` : `<div class="row"><button class="btn maroon" id="login">Sign in</button><button class="btn" id="create">Create account</button></div><p class="foot">Playing as guest · progress saved on this device. Your Sky Hub name and password also work here.</p>`}
    <div class="row"><button class="btn small" id="help">How to drive</button><button class="btn small" id="about">About & credits</button></div>
    <div class="credit">Created by Akhila Sushanth</div></div>`, 'title');
  s.querySelector('#play').onclick = () => { sound.start(); beginTrip(); };
  s.querySelector('#routes').onclick = routesScreen; s.querySelector('#settings').onclick = () => settingsScreen(titleScreen);
  s.querySelector('#help').onclick = () => helpScreen(titleScreen); s.querySelector('#about').onclick = aboutScreen;
  if (u) s.querySelector('#out').onclick = async () => { await Cloud.signOut(); loadSave(); titleScreen(); };
  else { s.querySelector('#login').onclick = () => loginScreen(false); s.querySelector('#create').onclick = () => loginScreen(true); }
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function loginScreen(create) {
  const s = show(`<div class="card"><h2>${create ? 'Create account' : 'Sign in'}</h2>
    <p class="sub" style="text-align:left">${create ? 'Pick a name and password. The same account works in Sky Hub.' : 'Use your name and password (the same as Sky Hub).'}</p>
    <input id="nm" placeholder="Name" autocomplete="username" maxlength="16"><input id="pw" type="password" placeholder="Password (6+ characters)" autocomplete="${create ? 'new-password' : 'current-password'}">
    ${create ? '<input id="pw2" type="password" placeholder="Repeat password" autocomplete="new-password">' : ''}
    <div class="err" id="err"></div><button class="btn gold" id="go">${create ? 'Create & play' : 'Sign in'}</button><button class="btn" id="back">Back</button></div>`);
  const err = s.querySelector('#err');
  s.querySelector('#back').onclick = titleScreen;
  s.querySelector('#go').onclick = async () => {
    const n = s.querySelector('#nm').value, p = s.querySelector('#pw').value;
    const bad = checkName(n) || (p.length < 6 ? 'Password needs at least 6 characters.' : null) || (create && p !== s.querySelector('#pw2').value ? 'Passwords do not match.' : null);
    if (bad) { err.textContent = bad; return; }
    err.textContent = 'Please wait…';
    try { if (create) await Cloud.create(cleanName(n), p); else await Cloud.signIn(n, p); loadSave(); applySettings(); titleScreen(); }
    catch (e) { err.textContent = errText(e); }
  };
}
function routesScreen() {
  const soon = [['MGBS → Vijayawada (NH-65)', 'Highway'], ['JBS → Warangal', 'Highway'], ['Airport Run: MGBS → RGIA', 'Airport'], ['Full Hyderabad city', 'Open map'], ['Sankranti / Dasara festival rush', 'Event'], ['Night sleeper with dhaba stop', 'Night'], ['Fleet & depot management', 'Business']];
  const s = show(`<div class="card wide"><h2>Routes</h2><ul class="list"><li><span>🚌 JBS → MGBS (city, ${(route.len / 1000).toFixed(1)} km)</span><span class="tag go">Available</span></li>
    ${soon.map(r => `<li><span>${r[0]} <small style="color:#8a93a0">· ${r[1]}</small></span><span class="tag">Coming soon</span></li>`).join('')}</ul><button class="btn" id="back">Back</button></div>`);
  s.querySelector('#back').onclick = titleScreen;
}
function seg(name, opts, cur) { return `<div class="seg" data-k="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function settingsScreen(back) {
  const S = SAVE.settings;
  const s = show(`<div class="card wide"><h2>Settings</h2>
    <div class="set"><span>Graphics</span>${seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], S.quality)}</div>
    <div class="set"><span>Time of day</span>${seg('time', [['live', 'Live IST'], ['morning', 'Morning'], ['noon', 'Noon'], ['evening', 'Evening'], ['night', 'Night']], S.time)}</div>
    <div class="set"><span>Weather</span>${seg('weather', [['clear', 'Clear'], ['rain', 'Rain']], S.weather)}</div>
    <div class="set"><span>Speed limiter 80 km/h</span>${seg('limiter', [[true, 'On'], [false, 'Off']], S.limiter)}</div>
    <div class="set"><span>Route guide line</span>${seg('guide', [[true, 'On'], [false, 'Off']], S.guide)}</div>
    <div class="set"><span>Phone steering</span>${seg('tilt', [[false, 'Wheel'], [true, 'Tilt']], S.tilt)}</div>
    <div class="set"><span>Sound</span>${seg('volume', [[0, 'Off'], [0.4, 'Low'], [0.8, 'Normal'], [1, 'Loud']], S.volume)}</div>
    <div class="set"><span>USB steering wheel</span><button class="btn small" id="cal">Set up wheel & pedals</button></div>
    <div class="err" id="calmsg" style="color:#cfe"></div>
    <button class="btn gold" id="back">Done</button></div>`);
  s.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = g.dataset.k; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v) && k === 'volume') v = +v;
    S[k] = v; g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); applySettings(); persist(false);
    if (k === 'tilt' && v && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {});
  }));
  s.querySelector('#cal').onclick = () => controls.calibrate(0, m => s.querySelector('#calmsg').textContent = m);
  s.querySelector('#back').onclick = back;
}
function applySettings() {
  const S = SAVE.settings;
  const want = S.quality === 'auto' ? (isPhone ? 'low' : 'medium') : S.quality;
  if (want !== qName || !G.qInit) { G.qInit = true; setQuality(want); }
  G.rain = S.weather === 'rain'; if (bus) { bus.limiter = S.limiter; bus.mu = G.rain ? 0.62 : 0.85; }
  if (G.rain && G.state !== 'menu' && !G.wipers) G.wipers = 1;
  sound.setVolume(S.volume); controls.tilt = !!S.tilt; applyTime();
}
function helpScreen(back) {
  const s = show(`<div class="card wide"><h2>How to drive the coach</h2>
    <p class="sub" style="text-align:left">It is heavy: ~17 tonnes and 14 m long. Brake early, take turns wide (watch the tail swing), and keep passengers comfortable. Board at JBS, drive to MGBS, then reverse into the green bay and open the doors.</p>
    <div class="keys"><div><b>W / ↑</b> Accelerate</div><div><b>S / ↓</b> Brake</div><div><b>A D / ← →</b> Steer (Shift = faster)</div><div><b>P / Space</b> Parking brake</div><div><b>O</b> Doors</div><div><b>R / F</b> Retarder up / off</div>
    <div><b>1 2 3 / G</b> Drive / Neutral / Reverse</div><div><b>Q / E</b> Indicators</div><div><b>Z</b> Hazards</div><div><b>H</b> Horn (hold for tune)</div><div><b>L / K</b> Lights / high beam</div><div><b>V</b> Wipers</div><div><b>C</b> Camera</div><div><b>T</b> Speed limiter</div><div><b>M</b> Mirrors</div><div><b>Esc</b> Pause</div><div><b>Backspace</b> Recover to the road (₹200)</div></div>
    <p class="sub" style="text-align:left">Phone: turn the on-screen wheel (several turns lock to lock), press the pedals (press lower for more), use the buttons for indicators, horn, doors, parking brake, retarder and gear. Stuck? Press ⟲ (or Recover in the pause menu) to put the coach back on the road for a ₹200 fine. Drag the view to look around. USB wheels and gamepads work too (set up in Settings).</p>
    <button class="btn gold" id="back">OK</button></div>`);
  s.querySelector('#back').onclick = back;
}
function aboutScreen() {
  const s = show(`<div class="card wide"><h2>About & credits</h2>
    <p>Allen Travels Simulator, Stage 1: Jubilee Bus Station to Mahatma Gandhi Bus Station, Hyderabad.</p>
    <p class="credit">Created by Akhila Sushanth</p>
    <p class="foot" style="text-align:left">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, available under the Open Database License (ODbL). Roads, buildings, water and signals are derived from OpenStreetMap; heights are estimated where not mapped.<br>3D engine: three.js (MIT licence). All sounds are generated in the browser. Allen Travels is a fictional livery; the coach is an original design and is not affiliated with any manufacturer.</p>
    <button class="btn gold" id="back">Back</button></div>`);
  s.querySelector('#back').onclick = titleScreen;
}
function pause() {
  if (G.state === 'pause') return resume();
  G.prevState = G.state; G.state = 'pause'; sound.hornOff(); persist(false);
  const s = show(`<div class="card"><h2>Paused</h2><button class="btn gold" id="res">Resume</button><button class="btn" id="set">Settings</button><button class="btn" id="help">Controls</button><button class="btn" id="recover">Recover coach to road (₹200)</button><button class="btn" id="restart">Restart trip</button><button class="btn" id="quit">Exit to menu</button></div>`);
  s.querySelector('#res').onclick = resume; s.querySelector('#set').onclick = () => settingsScreen(() => { G.state = 'pause'; G.state = G.prevState; pause(); });
  s.querySelector('#help').onclick = () => helpScreen(() => { G.state = G.prevState; pause(); });
  const rb = s.querySelector('#recover'); if (G.prevState === 'unload') rb.remove(); else rb.onclick = () => { resume(); action('recover'); };
  s.querySelector('#restart').onclick = () => { $('#ui').innerHTML = ''; beginTrip(); };
  s.querySelector('#quit').onclick = () => { persist(true); titleScreen(); };
}
function resume() { $('#ui').innerHTML = ''; G.state = G.prevState || 'drive'; last = performance.now(); }
$('#pauseBtn').addEventListener('click', () => action('pause'));
function showResult(r) {
  $('#hud').classList.add('hidden');
  const s = show(`<div class="card"><h2>Trip complete · ప్రయాణం పూర్తి</h2><div class="res">
    <div><span>Passengers</span><b>${G.pax}</b></div><div><span>Fares (₹85 each)</span><b>₹${r.revenue}</b></div>
    <div><span>Tips (comfort ${r.comfort}%)</span><b>₹${r.tips}</b></div><div><span>On-time bonus (${r.mins.toFixed(0)} min)</span><b>₹${r.ontime}</b></div>
    <div><span>Bay parking bonus</span><b>₹${r.bayBonus}</b></div><div><span>Fines</span><b style="color:#ff8080">−₹${r.fines}</b></div>
    <div class="tot"><span>Earned</span><span>₹${r.total}</span></div></div>
    <p class="sub">Wallet ₹${SAVE.money.toLocaleString('en-IN')} · ${SAVE.trips} trips · ${Cloud.user ? 'saved to your account' : 'saved on this device'}</p>
    <button class="btn gold" id="again">Drive again</button><button class="btn" id="menu">Menu</button></div>`);
  s.querySelector('#again').onclick = beginTrip; s.querySelector('#menu').onclick = titleScreen;
}
async function beginTrip() {
  G.state = 'loading'; show(`<div class="card"><h2>Loading Hyderabad…</h2><div class="boot-bar" style="width:100%"><i id="lb"></i></div><p class="sub">Streaming nearby streets around JBS</p></div>`);
  bus.reset(G.start.x, G.start.z, G.start.h);
  const t0 = performance.now();
  await new Promise(res => { const tick = () => { world.update(bus.x, bus.z, 4); const p = world.pending(), n = world.tiles.size; const lb = $('#lb'); if (lb) lb.style.width = Math.round(100 * (1 - p / Math.max(1, n))) + '%'; if ((p === 0 && n > 0) || performance.now() - t0 > 20000) res(); else setTimeout(tick, 60); }; tick(); });
  G.loadMs = performance.now() - t0;
  startTrip(); if (G.rain && !G.wipers) G.wipers = 1;
}

// ---------- test hooks (used by automated checks) ----------
window.__cs = {
  G, cam: camera, scene, get bus() { return bus; }, get route() { return route; }, get world() { return world; }, get traffic() { return traffic; }, controls, setQuality, applySettings, SAVE: () => SAVE, Cloud,
  set(k, v) { SAVE.settings[k] = v; applySettings(); },
  autopilot(on, opts = {}) {
    if (!on) { controls.autoDrive = null; return; }
    controls.autoDrive = (dt) => {
      const s = G.s, v = bus.v, look = 9 + Math.abs(v) * 0.9;
      const lane = route.laneOffset(s + look, 0), r = route.road(s + look);
      const off = r.ow ? lane + 0.6 : Math.min(-1.5, lane + 0.3);
      const [tx, tz] = route.point(s + look, off);
      // pure pursuit from rear axle
      const rx = bus.x - Math.sin(bus.h) * (SPEC.wheelbase - SPEC.cgFromFront), rz = bus.z + Math.cos(bus.h) * (SPEC.wheelbase - SPEC.cgFromFront);
      const dx = tx - rx, dz = tz - rz, fwdx = Math.sin(bus.h), fwdz = -Math.cos(bus.h);
      const alpha = Math.atan2(dx * Math.cos(bus.h) + dz * Math.sin(bus.h), dx * fwdx + dz * fwdz), ld = Math.hypot(dx, dz);
      const delta = Math.atan(2 * SPEC.wheelbase * Math.sin(alpha) / ld);
      const sw = THREE.MathUtils.clamp(delta / SPEC.maxSteer * SPEC.wheelLock, -SPEC.wheelLock, SPEC.wheelLock);
      // speed: curvature ahead, signals, traffic, end of route
      let vt = (opts.vmax || 42) / 3.6;
      for (let k = 10; k < 70; k += 10) { const h1 = route.heading(s + k), h2 = route.heading(s + k + 10); let d = Math.abs(h2 - h1); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.05) vt = Math.min(vt, Math.sqrt(2.0 * 10 / d) * (0.8 + k / 120)); }
      if (opts.signals !== false) for (const sg of G.signals) { const d = sg.s - 4 - (s + COACH_DIMS.NOSE); if (d > 0 && d < 60 && sigState(sg) !== 'green') vt = Math.min(vt, Math.max(0, (d - 3) * 0.25)); }
      for (const c of traffic.cars) { if (!c.active || c.dir < 0) continue; const ds = c.s - s - COACH_DIMS.NOSE; const lat = Math.abs(route.project(c.x, c.z, c.s).d - G.lat); if (ds > 0 && ds < 35 && lat < 2.6) vt = Math.min(vt, Math.max(0, (ds - 5) * 0.3)); }
      const endD = route.len - 25 - s; vt = Math.min(vt, Math.max(0, endD * 0.2));
      let thr = 0, brk = 0; const e = vt - v;
      if (e > 0.3) thr = Math.min(1, e * 0.5); else if (e < -0.5) brk = Math.min(1, -e * 0.25);
      if (vt < 0.1 && v < 0.5) brk = 0.4;
      return { sw, thr, brk };
    };
  },
  teleport(s, lat = 0) { const [x, z, A] = route.point(s, lat); bus.reset(x, z, Math.atan2(A.dx, -A.dz)); bus.park = false; bus.doorsOpen = false; G.s = s; },
  park() { const B = G.bay; const h = Math.atan2(B.fx, -B.fz); bus.reset(0, 0, h); const off = COACH_DIMS.NOSE - SPEC.length / 2; bus.x = B.x - Math.sin(h) * off; bus.z = B.z + Math.cos(h) * off; bus.park = true; bus.doorsOpen = false; G.state = 'arrive'; G.s = route.len - 1; },
  startDrive() { G.pax = G.paxTarget; bus.doorsOpen = false; bus.park = false; G.state = 'drive'; },
  timeScale(n) { G.timeScale = n; },
  contacts() { return contacts(); }, recover() { action('recover'); },
  info() { return { state: G.state, s: G.s, len: route.len, x: bus.x, z: bus.z, kmh: bus.speedKmh, gear: bus.gear, rpm: bus.rpm, comfort: G.comfort, fines: G.fines, off: G.offDist, fps: G.fps, tiles: world.tiles.size, pending: world.pending(), crashes: G.crashes, jumps: G.jumps, q: qName, loadMs: G.loadMs, y: coach.position.y, money: SAVE.money }; },
};

// ---------- boot ----------
(async () => {
  try {
    boot(0.15);
    const cloudP = Cloud.init().catch(() => null);
    await Promise.race([document.fonts.load('20px "ATS Telugu"', 'అ'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
    await loadMeta(); boot(0.5);
    buildStatic(); boot(0.7);
    await Promise.race([cloudP, new Promise(r => setTimeout(r, TEST ? 200 : 4000))]);
    loadSave(); applySettings(); boot(0.9);
    bus.reset(G.start.x, G.start.z, G.start.h); updateVisuals(0);
    for (let i = 0; i < 6; i++) world.update(bus.x, bus.z, 0);
    resize(); requestAnimationFrame(loop);
    titleScreen();
    $('#boot').style.opacity = 0; setTimeout(() => $('#boot').remove(), 450);
    addEventListener('pagehide', () => persist(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(true); if (G.state === 'drive' || G.state === 'arrive') pause(); } });
    cloudP.then(() => { if (G.state === 'menu') { loadSave(); titleScreen(); } });
  } catch (e) { console.error(e); $('#boot').innerHTML = '<div class="boot-t">Could not start. Please reload.</div><div style="color:#aaa;font-size:12px">' + esc(e.message) + '</div>'; }
})();
