// Allen Travels Simulator — realism test scene: ~1 km of SP Road, Secunderabad.
import * as THREE from 'three';
import { Sky } from '../../js/vendor/jsm/objects/Sky.js';
import { Path } from './geo.js';
import { Street, X } from './street.js';
import { Traffic } from './traffic.js';
import { CoachModel, DIM } from './coach.js';
import { Sound } from '../../js/audio.js';
import * as T from './tex.js';

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const qs = new URLSearchParams(location.search);
const PRESET = {
  low: { pr: 0.75, prCap: 1, shadow: 1024, soft: false, range: 42, mirrors: 0, far: 480, fog: 0.0034, aniso: 2 },
  medium: { pr: 1, prCap: 1.35, shadow: 2048, soft: false, range: 60, mirrors: 3, far: 700, fog: 0.0026, aniso: 4 },
  high: { pr: 1, prCap: 2, shadow: 4096, soft: true, range: 75, mirrors: 2, far: 900, fog: 0.0022, aniso: 8 },
};
let quality = qs.get('q') || localStorage.getItem('ats_test_q') || 'auto';
let level = quality === 'auto' ? (isTouch ? 'medium' : 'high') : quality;

const state = { started: false, cam: 0, paused: false, help: false };
let renderer, scene, camera, sun, hemi, sky, street, traffic, coach, path, data, sound, pmrem, envRT;
const bus = { x: 0, z: 0, yaw: 0, v: 0, steer: 0, steerIn: 0, thr: 0, brk: 0, thrE: 0, brkE: 0, gear: 'D', park: false, lights: false, wipers: false, door: false, ind: 0, hazard: false, horn: false,
  roll: 0, rollV: 0, pitch: 0, pitchV: 0, heave: 0, s: 0, d: 0, lonA: 0, rpm: 650, hitCool: 0 };
const input = { keys: new Set(), wheel: 0, gas: 0, brake: 0, look: 0, lookP: 0 };

boot().catch(e => { console.error(e); $('bootMsg').textContent = 'Could not start: ' + e.message; });

async function boot() {
  try { const ff = new FontFace('ATS Telugu', 'url(../fonts/telugu.woff2)'); await ff.load(); document.fonts.add(ff); } catch (e) { console.warn('telugu font', e); }
  await document.fonts.ready;
  data = await (await fetch('data/sp.json')).json();
  path = new Path(data.centre);
  const P = PRESET[level];
  renderer = new THREE.WebGLRenderer({ antialias: level !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, P.prCap) * P.pr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = P.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  $('gl').appendChild(renderer.domElement);
  T.setAniso(Math.min(P.aniso, renderer.capabilities.getMaxAnisotropy()));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.08, P.far);
  setBoot(0.15, 'Sky and light…');
  buildSky();
  await frame(); setBoot(0.3, 'Laying SP Road…');
  street = new Street(scene, path, data, level);
  await frame(); setBoot(0.6, 'Allen Travels coach…');
  coach = new CoachModel(envRT.texture); scene.add(coach.group);
  await frame(); setBoot(0.8, 'Traffic and people…');
  traffic = new Traffic(scene, path, street, level);
  buildMirrors();
  resetBus();
  applyQuality(level, true);
  setupUI(); setupKeys();
  addEventListener('resize', onResize);
  setBoot(1, 'Ready');
  $('boot').classList.add('hidden'); $('start').classList.remove('hidden');
  window.__ats = { info, busCam: (lx, ly, lz, tx, ty, tz) => { state.cam = 3; camState.free = [lx, ly, lz, tx, ty, tz]; }, orbit: (a) => { camState.orbit = a; input.dragging = true; }, place: (s, d) => { const f = path.at(s); bus.x = f.x + f.nx * d; bus.z = f.z + f.nz * d; bus.yaw = Math.atan2(-f.tz, f.tx); bus.v = 0; camState.init = false; }, scene: () => scene, sun: () => sun, renderer: () => renderer, setCam: (c) => { state.cam = c; }, setLevel: (l) => applyQuality(l), bus, traffic, street, startNow: start, step: (n, dt) => { for (let i = 0; i < n; i++) sim(dt); }, render: () => render(0.016), fps: () => fpsMeter.fps };
  last = performance.now(); requestAnimationFrame(loop);
}
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
function setBoot(p, t) { $('bootBar').style.width = (p * 100) + '%'; $('bootMsg').textContent = t; }

function buildSky() {
  sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
  const u = sky.material.uniforms; u.turbidity.value = 5.5; u.rayleigh.value = 1.9; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.8;
  const el = THREE.MathUtils.degToRad(40), az = THREE.MathUtils.degToRad(212);
  const sd = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); u.sunPosition.value.copy(sd);
  bus.sunDir = sd;
  // environment from the sky for reflections and ambient
  pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(1000); s2.material.uniforms.sunPosition.value.copy(sd); for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = u[k].value;
  envScene.add(s2); const gnd = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: 0x6e6658 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; envScene.add(gnd);
  envRT = pmrem.fromScene(envScene, 0.02); scene.environment = envRT.texture; scene.environmentIntensity = 0.42;
  sun = new THREE.DirectionalLight(0xfff0dc, 3.6); sun.castShadow = true; scene.add(sun); scene.add(sun.target);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  hemi = new THREE.HemisphereLight(0xbcd2ec, 0x7d6e58, 0.32); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xc6d0d8, PRESET[level].fog);
}
function applyQuality(l, first = false) {
  level = l; const P = PRESET[l];
  renderer.setPixelRatio(Math.min(devicePixelRatio, P.prCap) * P.pr * (bus.extraScale || 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.type = P.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  if (sun.shadow.mapSize.x !== P.shadow) { sun.shadow.mapSize.set(P.shadow, P.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  const c = sun.shadow.camera; c.left = c.bottom = -P.range; c.right = c.top = P.range; c.near = 10; c.far = 400; c.updateProjectionMatrix();
  camera.far = P.far; camera.updateProjectionMatrix(); scene.fog.density = P.fog;
  street.trees[2].visible = l !== 'low';
  for (const m of coach.mirrorHeads) m.mat.color.set(P.mirrors ? 0xffffff : 0x7d8a96), m.mat.map = P.mirrors ? m.rt.texture : null, m.mat.needsUpdate = true;
  document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === (quality === 'auto' ? 'auto' : l)));
  $('qLabel').textContent = (quality === 'auto' ? 'Auto · ' : '') + l[0].toUpperCase() + l.slice(1);
}
function buildMirrors() {
  for (const m of coach.mirrorHeads) {
    m.rt = new THREE.WebGLRenderTarget(160, 296, { colorSpace: THREE.SRGBColorSpace }); m.rt.texture.repeat.x = -1; m.rt.texture.offset.x = 1;
    m.cam = new THREE.PerspectiveCamera(30, 160 / 296, 0.5, 300);
  }
}
function resetBus() {
  const s = data.sJ - 125, f = path.at(s), d = 6.1;
  // rear-axle point: model x = -3.35
  bus.x = f.x + f.nx * d - f.tx * 0; bus.z = f.z + f.nz * d; bus.yaw = Math.atan2(-f.tz, f.tx);
  bus.v = 0; bus.steer = 0; bus.steerIn = 0; bus.gear = 'D'; bus.roll = bus.pitch = bus.rollV = bus.pitchV = 0;
}

// ---------------- simulation ----------------
const WB = DIM.xF - (DIM.xR1 + DIM.xR2) / 2; // 7.6 m
function sim(dt) {
  const k = input.keys;
  // throttle / brake (keyboard is digital, ramp it so it feels weighty)
  const kGas = k.has('KeyW') || k.has('ArrowUp') ? 1 : 0, kBrk = k.has('KeyS') || k.has('ArrowDown') || k.has('Space') ? 1 : 0;
  bus.thr = Math.max(kGas, input.gas); bus.brk = Math.max(kBrk, input.brake);
  // steering input
  const kL = k.has('KeyA') || k.has('ArrowLeft'), kR = k.has('KeyD') || k.has('ArrowRight');
  if (kL || kR) bus.steerIn = THREE.MathUtils.clamp(bus.steerIn + (kL ? 1 : -1) * dt * 1.4, -1, 1);
  else if (input.wheelActive) bus.steerIn = input.wheel;
  else bus.steerIn *= Math.max(0, 1 - dt * (Math.abs(bus.v) > 2 ? 2.2 : 1.0));
  const v = bus.v, av = Math.abs(v);
  const maxD = 0.62 / (1 + av / 14);
  const target = bus.steerIn * maxD; bus.steer += THREE.MathUtils.clamp(target - bus.steer, -0.9 * dt, 0.9 * dt);
  // powertrain with lag
  bus.thrE += (bus.thr - bus.thrE) * Math.min(1, dt * 1.8); bus.brkE += (bus.brk - bus.brkE) * Math.min(1, dt * 4);
  let acc = 0;
  if (!bus.park) {
    if (bus.gear === 'D') { acc = bus.thrE * 1.35 * THREE.MathUtils.clamp(1 - av / 24, 0.12, 1); if (bus.thrE < 0.05 && v < 1.4 && bus.brk < 0.1) acc += 0.35; }
    else if (bus.gear === 'R') { acc = -bus.thrE * 0.7 * (av < 3.2 ? 1 : 0); if (bus.thrE < 0.05 && v > -0.8 && bus.brk < 0.1) acc -= 0.25; }
  }
  const resist = 0.11 + 0.0006 * v * v + (bus.park ? 6 : 0);
  const brake = bus.brkE * 6.2 + resist;
  // apply braking against motion
  let nv = v + acc * dt; if (Math.abs(nv) > 0) { const b = brake * dt; nv = Math.abs(nv) <= b ? (Math.abs(acc) > brake ? nv : 0) : nv - Math.sign(nv) * b; }
  if (bus.gear === 'D' && nv < 0 && v >= 0) nv = 0; if (bus.gear === 'R' && nv > 0 && v <= 0) nv = 0; if (bus.gear === 'N' && Math.sign(nv) !== Math.sign(v)) nv = 0;
  bus.lonA = (nv - v) / dt; bus.v = nv;
  // kinematic bicycle with mild understeer
  const yawRate = bus.v * Math.tan(bus.steer) / WB / (1 + (av / 20) * (av / 20) * 0.7);
  bus.yaw += yawRate * dt;
  bus.x += Math.cos(bus.yaw) * bus.v * dt; bus.z += -Math.sin(bus.yaw) * bus.v * dt;
  // body motion: roll & pitch springs
  const lat = bus.v * yawRate;
  const spring = (x, xv, tgt, w, z) => { const a = -w * w * (x - tgt) - 2 * z * w * xv; xv += a * dt; return [x + xv * dt, xv]; };
  [bus.roll, bus.rollV] = spring(bus.roll, bus.rollV, THREE.MathUtils.clamp(lat * 0.017, -0.09, 0.09), 3.0, 0.33);
  [bus.pitch, bus.pitchV] = spring(bus.pitch, bus.pitchV, THREE.MathUtils.clamp(bus.lonA * 0.0085, -0.05, 0.03), 3.6, 0.38);
  bus.heave = Math.sin(performance.now() * 0.006) * 0.004 * Math.min(1, av / 8) + Math.sin(performance.now() * 0.0137) * 0.003 * Math.min(1, av / 8);
  // engine rpm (6-speed auto, for sound + gauges)
  const gears = [0, 4.2, 7.5, 11, 15, 19.5, 30]; let g = 1; while (g < 6 && av > gears[g] * 0.92) g++;
  bus.autoGear = bus.gear === 'D' ? g : 1;
  const lo = gears[bus.autoGear - 1], hi = gears[bus.autoGear];
  const rpmT = bus.gear === 'N' ? 650 + bus.thrE * 1500 : 650 + (av - lo) / (hi - lo + 0.01) * 1200 + bus.thrE * 400;
  bus.rpm += (THREE.MathUtils.clamp(rpmT, 600, 2300) - bus.rpm) * Math.min(1, dt * 4);
  collide(dt);
  traffic.update(dt, { s: bus.s, d: bus.d, v: bus.v * Math.sign(Math.cos(bus.yaw - path.heading(bus.s)) || 1), len: DIM.L, w: DIM.W });
  vehicleCollide();
}
function centre() { const c = Math.cos(bus.yaw), s = Math.sin(bus.yaw), o = -(DIM.xR1 + DIM.xR2) / 2; return { x: bus.x + c * o, z: bus.z - s * o, c, s }; }
function collide(dt) {
  const C = centre(); const pr = path.project(C.x, C.z, bus.s || -1); bus.s = pr.s; bus.d = pr.d;
  bus.hitCool -= dt; let hit = false;
  const f = path.at(pr.s);
  for (const off of [6.2, 3, 0, -3, -6.2]) {
    const px = C.x + C.c * off, pz = C.z - C.s * off; const q = path.project(px, pz, pr.s);
    let push = 0;
    for (const sg of [1, -1]) { // check both body edges
      const ex = px + (-C.s) * 0 , ez = pz;
    }
    // half-width across the road accounting for yaw relative to road
    const rel = bus.yaw - path.heading(q.s), hw = 1.3 * Math.abs(Math.cos(rel)) + 0.5 * Math.abs(Math.sin(rel));
    push = street.hitD(q.s, q.d, 0.6, hw);
    // junction arms: allowed into the arm box only
    if (!push && Math.abs(q.d) > X.EDGE - hw && Math.abs(q.s - data.sJ) < X.JH) {
      const inArm = Math.abs(q.s - data.sJ) < X.ARM_W - 0.6 && Math.abs(q.d) < 105;
      if (!inArm && Math.abs(q.d) > X.EDGE + 0.2) push = -Math.sign(q.d) * 0.3;
      if (Math.abs(q.d) > 105) push = -Math.sign(q.d) * 0.3;
    }
    if (q.s < 2 || q.s > path.len - 2) { hit = 'end'; }
    if (push) { bus.x += f.nx * push; bus.z += f.nz * push; hit = hit || 'kerb'; }
  }
  if (hit === 'kerb') { if (bus.hitCool <= 0 && Math.abs(bus.v) > 2) { sound && sound.bumpSnd(Math.min(1, Math.abs(bus.v) / 10)); toast('Mind the kerb!'); bus.hitCool = 1.5; } bus.v *= 0.97; }
  if (hit === 'end') { bus.v *= 0.9; if (bus.hitCool <= 0) { toast('End of the test stretch — tap Reset'); bus.hitCool = 3; } }
}
function vehicleCollide() {
  const C = centre(); const pts = [-5.6, -2.8, 0, 2.8, 5.6].map(o => [C.x + C.c * o, C.z - C.s * o]);
  for (const v of traffic.vehicles) {
    if (v.x === undefined) continue; const dx = v.x - C.x, dz = v.z - C.z; if (dx * dx + dz * dz > 120) continue;
    const r = Math.max(v.w, Math.min(v.len, 3)) / 2;
    for (const [px, pz] of pts) {
      const ddx = v.x - px, ddz = v.z - pz, dd = Math.hypot(ddx, ddz), min = r + 1.3;
      if (dd < min) {
        const push = (min - dd); bus.x -= ddx / dd * push * 0.8; bus.z -= ddz / dd * push * 0.8;
        if (Math.abs(bus.v) > 1.5 && bus.hitCool <= 0) { sound && sound.thud(Math.min(1, Math.abs(bus.v) / 8)); toast('Collision! Drive gently.'); bus.hitCool = 1.5; }
        bus.v *= 0.5; v.v = 0; break;
      }
    }
  }
  // pedestrians on the zebra
  for (const p of traffic.peds) { if (!p.cross || p.x === undefined) continue; for (const [px, pz] of pts) if (Math.hypot(p.x - px, p.z - pz) < 1.6) { bus.v *= 0.3; if (bus.hitCool <= 0) { toast('Stop! Pedestrian crossing.'); bus.hitCool = 2; } } }
}

// ---------------- rendering ----------------
const camState = { pos: new THREE.Vector3(), look: new THREE.Vector3(), init: false, orbit: 0 };
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), eyeW = new THREE.Vector3();
function placeCoach() {
  const C = centre();
  coach.group.position.set(C.x, 0, C.z); coach.group.rotation.set(0, bus.yaw, 0);
  coach.update(1 / 60, { speed: bus.v, steer: bus.steer, roll: bus.roll, pitch: bus.pitch, heave: bus.heave, wipers: bus.wipers, door: bus.door, lights: bus.lights, brake: bus.brkE > 0.1 || (bus.gear !== 'N' && Math.abs(bus.v) < 0.1 && bus.brk > 0), ind: bus.ind, hazard: bus.hazard, wheelAngle: bus.steer * 15 });
  return C;
}
function updateCamera(dt, C) {
  const fwdX = Math.cos(bus.yaw), fwdZ = -Math.sin(bus.yaw);
  if (state.cam === 0) { // chase
    camera.fov = 55;
    camera.near = 0.2; const back = 16, up = 4.6, ang = camState.orbit + 0.24; const bx = Math.cos(bus.yaw + Math.PI + ang), bz = -Math.sin(bus.yaw + Math.PI + ang);
    const want = tmpV.set(C.x + bx * back, up, C.z + bz * back);
    if (!camState.init) { camState.pos.copy(want); camState.init = true; }
    camState.pos.lerp(want, 1 - Math.exp(-dt * 3.2));
    camera.position.copy(camState.pos);
    camera.lookAt(C.x + fwdX * 5, 2.2, C.z + fwdZ * 5);
    if (!input.dragging) camState.orbit *= Math.exp(-dt * 0.8);
  } else if (state.cam === 1) { // driver cabin
    camera.fov = 70; camera.near = 0.08;
    coach.body.updateMatrixWorld(true); coach.eye.getWorldPosition(eyeW);
    // head sways a little with acceleration
    eyeW.x += fwdX * -bus.lonA * 0.012; eyeW.z += fwdZ * -bus.lonA * 0.012;
    camera.position.copy(eyeW);
    const yaw = bus.yaw + input.look, pitch = -0.24 + input.lookP;
    camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = yaw - Math.PI / 2; camera.rotation.x = pitch; camera.rotation.z = -bus.roll * 0.5;
    if (!input.dragging) { input.look *= Math.exp(-dt * 0.6); input.lookP *= Math.exp(-dt * 0.6); }
  } else if (state.cam === 3) { // debug: camera in the coach's frame
    const [lx, ly, lz, tx, ty, tz] = camState.free; const c = Math.cos(bus.yaw), s = Math.sin(bus.yaw);
    const W = (x, z) => [C.x + x * c + z * s, C.z - x * s + z * c]; const [px, pz] = W(lx, lz), [qx, qz] = W(tx, tz);
    camera.fov = 45; camera.near = 0.2; camera.position.set(px, ly, pz); camera.lookAt(qx, ty, qz);
  } else { // street cam at the junction
    camera.fov = 52; camera.near = 0.3;
    const p = path.pt(data.sJ - 52, -3.5); camera.position.set(p.x, 12.5, p.z);
    const j = path.pt(data.sJ + 2, 1); camera.lookAt(j.x, 0, j.z);
  }
  camera.updateProjectionMatrix();
  // shadow camera follows the view
  const P = PRESET[level], focus = state.cam === 2 ? path.pt(data.sJ, 0) : { x: C.x + fwdX * P.range * 0.45, z: C.z + fwdZ * P.range * 0.45 };
  const texel = (2 * P.range) / P.shadow; const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
  sun.target.position.set(fx, 0, fz); sun.position.set(fx + bus.sunDir.x * 200, bus.sunDir.y * 200, fz + bus.sunDir.z * 200);
}
let mirrorFrame = 0;
function renderMirrors() {
  const P = PRESET[level]; if (!P.mirrors || state.cam !== 1) return;
  if ((mirrorFrame++ % P.mirrors) !== 0) return;
  const old = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  for (const m of coach.mirrorHeads) {
    m.glass.getWorldPosition(m.cam.position); m.cam.position.x += Math.sin(bus.yaw) * m.side * 0.35; m.cam.position.z += Math.cos(bus.yaw) * m.side * 0.35;
    const back = bus.yaw + Math.PI + (m.side > 0 ? -0.1 : 0.1); // look back along the side
    m.cam.rotation.set(0, back - Math.PI / 2, 0); m.cam.rotation.order = 'YXZ'; m.cam.rotation.x = -0.08;
    m.glass.visible = false; renderer.setRenderTarget(m.rt); renderer.render(scene, m.cam); m.glass.visible = true;
  }
  renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = old;
}
function render(dt) {
  const C = placeCoach(); updateCamera(dt, C);
  coach.cabin.visible = state.cam === 1 || camState.near;
  renderMirrors();
  renderer.render(scene, camera);
}

// ---------------- loop + fps / auto quality ----------------
const fpsMeter = { n: 0, t: 0, fps: 0, autoT: 0, lowCount: 0 };
let last = 0, clusterT = 0, hudT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.started && !state.paused) {
    const steps = Math.ceil(dt / 0.02); for (let i = 0; i < steps; i++) sim(dt / steps);
    if (sound) sound.update(dt, { rpm: bus.rpm, load: bus.thrE, boost: bus.thrE * Math.min(1, Math.abs(bus.v) / 8), speed: Math.abs(bus.v), retarder: 0, reverse: bus.gear === 'R' && Math.abs(bus.v) > 0.1, rain: false, cab: state.cam === 1 });
  } else if (!state.started) { traffic.update(dt, null); bus.s = path.project(bus.x, bus.z).s; }
  render(dt);
  clusterT += dt; if (clusterT > 0.1 && state.cam === 1) { clusterT = 0; coach.drawCluster({ kmh: Math.abs(bus.v) * 3.6, rpm: bus.rpm, gear: bus.gear === 'D' ? 'D' + bus.autoGear : bus.gear, ind: bus.ind, blinkOn: coach.blink < 0.38, park: bus.park, lights: bus.lights }); }
  hudT += dt; if (hudT > 0.1) { hudT = 0; updateHud(); }
  fpsMeter.n++; fpsMeter.t += dt; if (fpsMeter.t >= 1) { fpsMeter.fps = fpsMeter.n / fpsMeter.t; fpsMeter.n = 0; fpsMeter.t = 0; $('fps').textContent = Math.round(fpsMeter.fps) + ' fps'; autoQuality(); }
}
function autoQuality() {
  if (quality !== 'auto' || !state.started) return;
  fpsMeter.autoT++; if (fpsMeter.autoT < 3) return;
  if (fpsMeter.fps < 27) fpsMeter.lowCount++; else fpsMeter.lowCount = 0;
  if (fpsMeter.lowCount >= 3) {
    fpsMeter.lowCount = 0; fpsMeter.autoT = 0;
    if (level === 'high') applyQuality('medium'); else if (level === 'medium') applyQuality('low');
    else if ((bus.extraScale || 1) > 0.7) { bus.extraScale = (bus.extraScale || 1) - 0.15; applyQuality('low'); }
  }
}

// ---------------- UI ----------------
function info() {
  return { started: state.started, cam: state.cam, level, fps: fpsMeter.fps, kmh: bus.v * 3.6, s: bus.s, d: bus.d, gear: bus.gear, signal: traffic.signal.state('main'), draw: renderer.info.render.calls, tris: renderer.info.render.triangles, vehicles: traffic.vehicles.length };
}
function updateHud() {
  $('spd').textContent = Math.round(Math.abs(bus.v) * 3.6);
  $('gearShow').textContent = bus.park ? 'P' : bus.gear;
  document.querySelectorAll('[data-gear]').forEach(b => b.classList.toggle('on', b.dataset.gear === bus.gear));
  const st = traffic.signal.state('main'), ahead = (street.stopS[1] - bus.s);
  const sigEl = $('sig'); sigEl.className = 'sig ' + st; sigEl.style.display = ahead > -2 && ahead < 140 && bus.d > 0 ? 'flex' : 'none';
  $('sigT').textContent = traffic.signal.countdown('main');
  ['indL', 'indR', 'lights', 'wipers', 'door'].forEach(k => { const el = document.querySelector(`[data-act="${k}"]`); if (el) el.classList.toggle('on', k === 'indL' ? bus.ind < 0 : k === 'indR' ? bus.ind > 0 : !!bus[k]); });
}
let toastT;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
function act(a, down = true) {
  switch (a) {
    case 'horn': bus.horn = down; if (sound) down ? sound.hornOn() : sound.hornOff(); break;
    case 'camera': if (down) { state.cam = (state.cam + 1) % 3; camState.init = false; toast(['Chase camera', 'Driver cabin', 'Junction camera'][state.cam]); } break;
    case 'D': case 'N': case 'R':
      if (!down) break;
      if (a !== bus.gear && a !== 'N' && bus.gear !== 'N' && Math.abs(bus.v) > 0.6) { toast('Stop fully before changing direction'); break; }
      bus.gear = a; bus.park = false; sound && sound.shift(); break;
    case 'lights': if (down) bus.lights = !bus.lights; break;
    case 'wipers': if (down) bus.wipers = !bus.wipers; break;
    case 'door': if (down) { if (Math.abs(bus.v) > 1) { toast('Stop the coach to open the door'); break; } bus.door = !bus.door; sound && sound.door(); } break;
    case 'indL': if (down) { bus.ind = bus.ind < 0 ? 0 : -1; sound && sound.tick(true); } break;
    case 'indR': if (down) { bus.ind = bus.ind > 0 ? 0 : 1; sound && sound.tick(true); } break;
    case 'park': if (down) { bus.park = !bus.park; sound && sound.parkBrake(); } break;
    case 'reset': if (down) { resetBus(); camState.init = false; toast('Back at the start'); } break;
    case 'help': if (down) toggleHelp(); break;
  }
}
function toggleHelp(force) { state.help = force !== undefined ? force : !state.help; $('help').classList.toggle('hidden', !state.help); state.paused = state.help && state.started; }
function start() {
  if (state.started) return; state.started = true;
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden'); document.body.classList.toggle('touch', isTouch);
  try { sound = new Sound(); sound.start(); } catch (e) { sound = null; }
  fpsMeter.autoT = 0;
  toast(isTouch ? 'Hold ACCEL to drive · drag the wheel to steer' : 'W/↑ accelerate · S/↓ brake · A/D steer · C camera');
}
function setupUI() {
  $('startBtn').onclick = start;
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = (e) => { e.stopPropagation(); quality = b.dataset.q; localStorage.setItem('ats_test_q', quality); applyQuality(quality === 'auto' ? (isTouch ? 'medium' : 'high') : quality); });
  $('qBtn').onclick = () => $('qMenu').classList.toggle('hidden');
  document.querySelectorAll('[data-act],[data-gear]').forEach(b => {
    const a = b.dataset.act || b.dataset.gear;
    const dn = (e) => { e.preventDefault(); act(a, true); b.classList.add('press'); };
    const up = (e) => { e.preventDefault(); if (a === 'horn') act(a, false); b.classList.remove('press'); };
    b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
  // pedals (multi-touch: each control tracks its own pointer)
  const cap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (_) { } };
  for (const [id, key] of [['gas', 'gas'], ['brake', 'brake']]) {
    const el = $(id); let pid = null;
    const set = (e) => { const r = el.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; input[key] = THREE.MathUtils.clamp(1.25 - y * 0.6, 0.45, 1); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; cap(el, e); set(e); el.classList.add('press'); });
    addEventListener('pointermove', (e) => { if (e.pointerId === pid) set(e); });
    const off = (e) => { if (e.pointerId !== pid) return; pid = null; input[key] = 0; el.classList.remove('press'); };
    addEventListener('pointerup', off); addEventListener('pointercancel', off);
  }
  // steering wheel: drag left/right; centres itself when released
  const w = $('wheel'); let sx = 0, base = 0, wid = null;
  w.addEventListener('pointerdown', (e) => { e.preventDefault(); wid = e.pointerId; cap(w, e); sx = e.clientX; base = bus.steerIn; input.wheelActive = true; input.wheel = base; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== wid) return; input.wheel = THREE.MathUtils.clamp(base - (e.clientX - sx) / (w.clientWidth * 0.9), -1, 1); });
  const wOff = (e) => { if (e.pointerId !== wid) return; wid = null; input.wheelActive = false; }; addEventListener('pointerup', wOff); addEventListener('pointercancel', wOff);
  // look-around drag on the 3D view
  const cv = renderer.domElement; let lx = 0, ly = 0;
  cv.addEventListener('pointerdown', (e) => { input.dragging = true; lx = e.clientX; ly = e.clientY; cap(cv, e); });
  cv.addEventListener('pointermove', (e) => { if (!input.dragging) return; const dx = (e.clientX - lx) / innerWidth, dy = (e.clientY - ly) / innerHeight; lx = e.clientX; ly = e.clientY; if (state.cam === 1) { input.look = THREE.MathUtils.clamp(input.look - dx * 3, -1.6, 1.6); input.lookP = THREE.MathUtils.clamp(input.lookP - dy * 1.5, -0.5, 0.4); } else camState.orbit -= dx * 4; });
  const cOff = () => { input.dragging = false; }; cv.addEventListener('pointerup', cOff); cv.addEventListener('pointercancel', cOff);
  $('helpClose').onclick = () => toggleHelp(false);
  // keep the wheel graphic in sync
  setInterval(() => { $('wheelImg').style.transform = `rotate(${-bus.steerIn * 270}deg)`; }, 50);
}
function setupKeys() {
  addEventListener('keydown', (e) => {
    if (e.repeat) return; input.keys.add(e.code);
    const map = { KeyH: 'horn', KeyC: 'camera', KeyE: 'D', KeyR: 'R', KeyN: 'N', KeyL: 'lights', KeyV: 'wipers', KeyF: 'door', KeyQ: 'indL', KeyZ: 'indL', KeyX: 'indR', KeyP: 'park', Backspace: 'reset', Escape: 'help', F1: 'help' };
    if (e.code === 'Enter' && !state.started) start();
    if (map[e.code]) { act(map[e.code], true); e.preventDefault(); }
    if (e.code === 'KeyG') act(bus.gear === 'D' ? 'N' : bus.gear === 'N' ? 'R' : 'D', true);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { input.keys.delete(e.code); if (e.code === 'KeyH') act('horn', false); });
  addEventListener('blur', () => input.keys.clear());
}
function onResize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
