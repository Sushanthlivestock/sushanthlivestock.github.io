// SP Road (Secunderabad) street: carriageways, divider, kerbs, footpaths, junction, buildings, props.
import * as THREE from 'three';
import { Builder } from './geo.js';
import * as T from './tex.js';
const { rnd, rr, pick } = T;

export const X = { DIV: 0.9, EDGE: 11.4, KERB: 11.6, FP: 14.6, FRONT: 15.0, Y_ROAD: 0.02, Y_FP: 0.2, ARM_W: 6.5, JH: 9.7 };

export class Street {
  constructor(scene, path, data, Q) {
    this.scene = scene; this.path = path; this.data = data; this.Q = Q; this.sJ = data.sJ; this.len = path.len;
    this.group = new THREE.Group(); scene.add(this.group);
    this.colliders = []; // {s0,s1,dmin,dmax} boxes in road frame, plus world AABBs
    this.gaps = { 1: [[this.sJ - X.JH, this.sJ + X.JH]], '-1': [[this.sJ - X.JH, this.sJ + X.JH]] };
    for (const st of data.stubs) this.gaps[st.side].push([st.s - st.w / 2 - 1.2, st.s + st.w / 2 + 1.2]);
    this.shelterS = this.sJ + 120;
    this.makeMaterials(); this.buildRoad(); this.buildArms(); this.buildMarkings(); this.buildFrontage(); this.buildBack();
    this.buildTrees(); this.buildDivider(); this.buildLights(); this.buildPoles(); this.buildShelter(); this.buildCarts();
  }
  makeMaterials() {
    const cw = T.carriagewayTextures(true), cj = T.carriagewayTextures(false);
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
    this.M = {
      road: std({ map: cw.map, roughnessMap: cw.rough, bumpMap: cw.bump, bumpScale: 1.2 }),
      roadJ: std({ map: cj.map, roughnessMap: cj.rough, bumpMap: cj.bump, bumpScale: 1.2 }),
      kerb: std({ map: T.kerbTex(), roughness: 0.85 }),
      fp: std({ map: T.paverTex(), roughness: 0.95 }),
      soil: std({ map: T.soilTex(), roughness: 1 }),
      conc: std({ map: T.concreteTex(), roughness: 0.95 }),
      roof: std({ map: T.roofTex(), roughness: 0.95 }),
      shop: std({ map: T.shopTex(), roughness: 0.8 }),
      sign: std({ map: T.signAtlas(), roughness: 0.55, side: THREE.DoubleSide }),
      awn: std({ map: T.awningTex(), roughness: 0.9, side: THREE.DoubleSide }),
      mark: std({ map: T.zebraTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.7 }),
      stop: std({ map: T.stopTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.7 }),
      patch: std({ map: T.patchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, roughness: 0.9 }),
      metal: std({ color: 0x6b6f73, roughness: 0.5, metalness: 0.6 }),
      dark: std({ color: 0x222426, roughness: 0.7 }),
      poster: std({ map: T.posterTex(), roughness: 0.9 }),
    };
    for (const k of ['mark', 'stop', 'patch']) { this.M[k].userData.noCast = true; this.M[k].side = THREE.DoubleSide; }
    for (let i = 0; i < 8; i++) {
      this.M['f' + i] = std({ map: T.facadeTex(i), roughness: 0.92 });
      const col = new THREE.Color(['#e9dfc9', '#f2ead9', '#dcc9a3', '#efd2b8', '#cfdcdf', '#f0e4b0', '#d8cfc0', '#e8c9c4'][i]);
      this.M['p' + i] = std({ map: this.M.conc.map, color: col.multiplyScalar(1.35), roughness: 0.95 });
    }
    const g = T.groundTex(); g.repeat.set(375, 375);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), std({ map: g, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.03, 0); ground.material.polygonOffset = true; ground.material.polygonOffsetFactor = 2; ground.material.polygonOffsetUnits = 8; ground.receiveShadow = true; this.group.add(ground);
  }
  // sweep a cross-section profile along s. prof: [[d,y,u],...]; flip for mirrored side; vS: v per metre; swap: u along s
  sweep(B, k, s0, s1, prof, side, { vS = 1, swap = false, step = 2 } = {}) {
    const P = this.path, f = {}, g = {};
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n;
      P.at(a, f); P.at(b, g);
      for (let j = 0; j < prof.length - 1; j++) {
        const p = prof[j], q = prof[j + 1], dp = p[0] * side, dq = q[0] * side;
        const A = [f.x + f.nx * dp, p[1], f.z + f.nz * dp], Bp = [g.x + g.nx * dp, p[1], g.z + g.nz * dp], C = [g.x + g.nx * dq, q[1], g.z + g.nz * dq], D = [f.x + f.nx * dq, q[1], f.z + f.nz * dq];
        const ua = swap ? [a * vS, p[2]] : [p[2], a * vS], ub = swap ? [b * vS, p[2]] : [p[2], b * vS], uc = swap ? [b * vS, q[2]] : [q[2], b * vS], ud = swap ? [a * vS, q[2]] : [q[2], a * vS];
        if (side > 0) B.quad(k, A, Bp, C, D, [ua, ub, uc, ud]); else B.quad(k, A, D, C, Bp, [ua, ud, uc, ub]);
      }
    }
  }
  spans(gaps, s0, s1) { const g = gaps.slice().sort((a, b) => a[0] - b[0]); const out = []; let c = s0; for (const [a, b] of g) { if (a > c) out.push([c, Math.min(a, s1)]); c = Math.max(c, b); } if (c < s1) out.push([c, s1]); return out.filter(p => p[1] - p[0] > 0.5); }
  buildRoad() {
    const B = new Builder(), L = this.len, sJ = this.sJ, yR = X.Y_ROAD, yF = X.Y_FP;
    const carr = [[X.DIV, yR, 0], [X.EDGE, yR, 1]], carrJ = [[0, yR, -X.DIV / 10.5], [X.EDGE, yR, 1]];
    const kerbP = [[X.EDGE, yR, 0], [X.EDGE, yF, 0.55], [X.KERB, yF + 0.01, 1]];
    const fpP = [[X.KERB, yF + 0.01, X.KERB / 4], [X.FP, yF + 0.01, X.FP / 4], [X.FP, 0, X.FP / 4 + 0.05]];
    const divK = [[X.DIV - 0.15, 0.26, 1], [X.DIV, 0.24, 0.6], [X.DIV, yR, 0]];
    const divS = [[X.DIV - 0.15, 0.26, 0], [0, 0.26, 0.4]];
    const dGap = [sJ - 14.5, sJ + 14.5];
    for (const side of [1, -1]) {
      // carriageway with lane markings away from the junction, plain asphalt in the junction box
      this.sweep(B, 'road', 0, dGap[0], carr, side, { vS: 1 / 12 }); this.sweep(B, 'road', dGap[1], L, carr, side, { vS: 1 / 12 });
      this.sweep(B, 'roadJ', dGap[0], dGap[1], carrJ, side, { vS: 1 / 12 });
      // divider
      for (const [a, b] of [[0, dGap[0]], [dGap[1], L]]) { this.sweep(B, 'kerb', a, b, divK, side, { vS: 0.5, swap: true, step: 2 }); this.sweep(B, 'soil', a, b, divS, side, { vS: 0.5 }); }
      // kerb + footpath around gaps
      for (const [a, b] of this.spans(this.gaps[side], 0, L)) {
        this.sweep(B, 'kerb', a, b, kerbP, side, { vS: 0.5, swap: true }); this.sweep(B, 'fp', a, b, fpP, side, { vS: 0.25 });
        for (const [s, dir] of [[a, -1], [b, 1]]) { if (s < 1 || s > L - 1) continue; this.endCap(B, s, side, dir, X.EDGE, X.FP, yF); }
        this.colliders.push({ s0: a, s1: b, d0: side > 0 ? X.EDGE : -1e3, d1: side > 0 ? 1e3 : -X.EDGE });
      }
    }
    // divider ends
    for (const s of dGap) this.endCap(B, s, 1, s < sJ ? 1 : -1, -X.DIV, X.DIV, 0.26, 'kerb');
    this.colliders.push({ s0: -5, s1: dGap[0], d0: -X.DIV, d1: X.DIV }, { s0: dGap[1], s1: L + 5, d0: -X.DIV, d1: X.DIV });
    // side stubs (lanes) : asphalt and openings
    for (const st of this.data.stubs) this.stub(B, st);
    // random patches on the asphalt
    const f = {};
    for (let i = 0; i < 160; i++) {
      const s = rr(5, L - 5), d = rr(1.5, 10.5) * (rnd() < 0.5 ? 1 : -1), r = rr(0.6, 2.2), k = Math.floor(rnd() * 4), u0 = (k % 2) * 0.5, v0 = Math.floor(k / 2) * 0.5;
      this.path.at(s, f); const cx = f.x + f.nx * d, cz = f.z + f.nz * d, a = rnd() * 6.28, c = Math.cos(a) * r, sn = Math.sin(a) * r, y = yR + 0.004;
      B.quad('patch', [cx - c - sn, y, cz - sn + c], [cx + c - sn, y, cz + sn + c], [cx + c + sn, y, cz + sn - c], [cx - c + sn, y, cz - sn - c], [[u0, v0 + 0.5], [u0 + 0.5, v0 + 0.5], [u0 + 0.5, v0], [u0, v0]]);
    }
    this.group.add(...B.meshes(this.M, { cast: false }));
  }
  endCap(B, s, side, dir, d0, d1, h, k = 'conc') {
    const f = this.path.at(s), a = d0 * side, b = d1 * side;
    const p = (d, y) => [f.x + f.nx * d, y, f.z + f.nz * d];
    B.quad(k, p(a, 0), p(b, 0), p(b, h), p(a, h), [[0, 0], [1, 0], [1, 1], [0, 1]]); B.quad(k, p(b, 0), p(a, 0), p(a, h), p(b, h), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // local frame for an arm/stub: origin on the centreline at s, a = outward direction, t = along road
  armFrame(s, side) { const f = this.path.at(s); return { ox: f.x, oz: f.z, ax: f.nx * side, az: f.nz * side, tx: f.tx, tz: f.tz }; }
  AP(F, r, q, y) { return [F.ox + F.ax * r + F.tx * q, y, F.oz + F.az * r + F.tz * q]; }
  rect(B, k, F, r0, r1, q0, q1, y, uvS = 1 / 10.5, flip = false) {
    const a = this.AP(F, r0, q0, y), b = this.AP(F, r0, q1, y), c = this.AP(F, r1, q1, y), d = this.AP(F, r1, q0, y);
    const uv = [[q0 * uvS, r0 * uvS], [q1 * uvS, r0 * uvS], [q1 * uvS, r1 * uvS], [q0 * uvS, r1 * uvS]];
    // ensure upward normal
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - a[0], vz = d[2] - a[2]; const ny = uz * vx - ux * vz;
    if (ny > 0) B.quad(k, a, b, c, d, uv); else B.quad(k, a, d, c, b, [uv[0], uv[3], uv[2], uv[1]]);
  }
  stub(B, st) {
    const F = this.armFrame(st.s, st.side), hw = st.w / 2;
    this.rect(B, 'roadJ', F, X.EDGE, 60, -hw, hw, X.Y_ROAD);
    this.rect(B, 'fp', F, X.EDGE, 60, hw + 0.2, hw + 1.6, X.Y_FP * 0.5, 0.25); this.rect(B, 'fp', F, X.EDGE, 60, -hw - 1.6, -hw - 0.2, X.Y_FP * 0.5, 0.25);
  }
  buildArms() {
    const B = new Builder(); const W = X.ARM_W, R = 110;
    this.arms = [];
    for (const side of [1, -1]) {
      const F = this.armFrame(this.sJ, side); this.arms.push({ side, F });
      this.rect(B, 'roadJ', F, X.EDGE, R, -W, W, X.Y_ROAD);
      for (const sg of [1, -1]) {
        // kerb face + footpath along the arm
        const q0 = sg * W, q1 = sg * (W + 0.2), q2 = sg * (W + 3.2);
        const k0 = this.AP(F, X.KERB, q0, X.Y_ROAD), k1 = this.AP(F, R, q0, X.Y_ROAD), k2 = this.AP(F, R, q0, X.Y_FP), k3 = this.AP(F, X.KERB, q0, X.Y_FP);
        const kuv = [[0, 0], [R / 2, 0], [R / 2, 0.55], [0, 0.55]];
        // normal should face the arm centre (-sg along t)
        const nx = (k1[1] - k0[1]) * 0; // placeholder
        if (side * sg > 0) B.quad('kerb', k1, k0, k3, k2, kuv); else B.quad('kerb', k0, k1, k2, k3, kuv);
        this.rect(B, 'kerb', F, X.KERB, R, q0, q1, X.Y_FP + 0.01, 0.5);
        this.rect(B, 'fp', F, X.KERB, R, q1, q2, X.Y_FP + 0.01, 0.25);
      }
    }
    this.group.add(...B.meshes(this.M, { cast: false }));
  }
  buildMarkings() {
    const B = new Builder(), sJ = this.sJ, y = X.Y_ROAD + 0.006, f = {};
    const P = (s, d) => { this.path.at(s, f); return [f.x + f.nx * d, y, f.z + f.nz * d]; };
    // zebra across the full main road on both sides of the junction (3 m deep), stripes along the road direction
    for (const [s0, s1] of [[sJ - 13.4, sJ - 10.4], [sJ + 10.4, sJ + 13.4]]) {
      const d0 = -X.EDGE + 0.4, d1 = X.EDGE - 0.4, rep = (d1 - d0) / 4; // 8 stripes per 4 m tile
      const a = P(s0, d1), b = P(s1, d1), c = P(s1, d0), d = P(s0, d0);
      B.quad('mark', a, b, c, d, [[0, 0], [0, 1], [rep, 1], [rep, 0]].map(([u, v]) => [u, v]));
    }
    // stop lines (0.4 m) : eastbound (+d side) before the west zebra, westbound (-d) after the east zebra
    const stopLine = (s, dA, dB) => { const a = P(s, dA), b = P(s + 0.4, dA), c = P(s + 0.4, dB), d = P(s, dB); B.quad('stop', d, c, b, a, [[0, 0], [0, 1], [3, 1], [3, 0]]); };
    stopLine(sJ - 15.4, X.EDGE - 0.2, X.DIV); stopLine(sJ + 15.0, -X.DIV, -X.EDGE + 0.2);
    this.stopS = { 1: sJ - 15.4, '-1': sJ + 15.4 };
    // arms: zebra + stop line + centre line
    for (const { F, side } of this.arms) {
      const W = X.ARM_W; const zq = (r0, r1, q0, q1, k, rep) => { const a = this.AP(F, r0, q0, y), b = this.AP(F, r1, q0, y), c = this.AP(F, r1, q1, y), d = this.AP(F, r0, q1, y); const ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - a[0], vz = d[2] - a[2]; const ny = uz * vx - ux * vz; const uv = [[0, 0], [0, 1], [rep, 1], [rep, 0]]; if (ny > 0) B.quad(k, a, b, c, d, uv); else B.quad(k, a, d, c, b, [uv[0], uv[3], uv[2], uv[1]]); };
      zq(X.FP + 0.6, X.FP + 3.6, -W + 0.3, W - 0.3, 'mark', (2 * W - 0.6) / 4);
      // incoming traffic on the arm drives on its left: heading toward the main road (-a), left is ... compute by sign
      const qIn = side > 0 ? 1 : -1; // see traffic.js armLane
      zq(X.FP + 4.6, X.FP + 5.0, 0, qIn * (W - 0.2), 'stop', 3);
      for (let r = X.FP + 8; r < 105; r += 6) zq(r, r + 3, -0.08, 0.08, 'stop', 1);
    }
    this.group.add(...B.meshes(this.M, { cast: false }));
  }
  // ---- buildings ----
  building(B, ctx, x, z, yaw, w, dpt, floors, v, signs) {
    const c = Math.cos(yaw), s = Math.sin(yaw), Hg = 3.8, Hf = 3.3, H = Hg + floors * Hf;
    const P = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
    const hw = w / 2; // front face at local z = 0, building extends to -dpt
    const fk = 'f' + v, pk = 'p' + v;
    // ground floor shop front
    const so = Math.floor(rnd() * 4) * 0.25;
    B.quad('shop', P(-hw, 0, 0), P(hw, 0, 0), P(hw, Hg, 0), P(-hw, Hg, 0), [[so, 0], [so + w / 12, 0], [so + w / 12, 1], [so, 1]]);
    if (floors > 0) B.quad(fk, P(-hw, Hg, 0), P(hw, Hg, 0), P(hw, H, 0), P(-hw, H, 0), [[0, 0], [w / 9, 0], [w / 9, floors], [0, floors]]);
    // sides & back (plain)
    B.quad(pk, P(hw, 0, 0), P(hw, 0, -dpt), P(hw, H, -dpt), P(hw, H, 0), [[0, 0], [dpt / 3, 0], [dpt / 3, H / 3], [0, H / 3]]);
    B.quad(pk, P(-hw, 0, -dpt), P(-hw, 0, 0), P(-hw, H, 0), P(-hw, H, -dpt), [[0, 0], [dpt / 3, 0], [dpt / 3, H / 3], [0, H / 3]]);
    B.quad(floors > 1 ? fk : pk, P(hw, 0, -dpt), P(-hw, 0, -dpt), P(-hw, H, -dpt), P(hw, H, -dpt), [[0, 0], [w / 9, 0], [w / 9, H / Hf], [0, H / Hf]]);
    B.quad('roof', P(-hw, H, 0), P(hw, H, 0), P(hw, H, -dpt), P(-hw, H, -dpt), [[0, 0], [w / 6, 0], [w / 6, dpt / 6], [0, dpt / 6]]);
    // parapet
    const pp = 0.9, t = 0.15;
    B.box(pk, ...pos(P(0, H, -t / 2)), yaw, w, pp, t, 0.33); B.box(pk, ...pos(P(0, H, -dpt + t / 2)), yaw, w, pp, t, 0.33);
    B.box(pk, ...pos(P(hw - t / 2, H, -dpt / 2)), yaw, t, pp, dpt, 0.33); B.box(pk, ...pos(P(-hw + t / 2, H, -dpt / 2)), yaw, t, pp, dpt, 0.33);
    // chajja slabs above each upper floor window + ground floor canopy slab
    B.box('conc', ...pos(P(0, Hg - 0.12, 0.45)), yaw, w, 0.12, 0.9, 0.5);
    for (let f = 0; f < floors; f++) B.box('conc', ...pos(P(0, Hg + f * Hf + 2.72, 0.28)), yaw, w, 0.1, 0.56, 0.5);
    // balcony projections on some floors
    if (floors > 0 && rnd() < 0.55) for (let f = 0; f < floors; f++) if (rnd() < 0.6) {
      const bw = Math.min(w - 1, 3 + rnd() * 3), bx = rr(-hw + bw / 2 + 0.3, hw - bw / 2 - 0.3), by = Hg + f * Hf;
      B.box('conc', ...pos(P(bx, by - 0.15, 0.6)), yaw, bw, 0.15, 1.2, 0.5);
      B.box(pk, ...pos(P(bx, by, 1.15)), yaw, bw, 1.0, 0.1, 0.5);
    }
    // signboards
    const n = Math.max(1, Math.round(w / 6)), sw = (w - 0.3) / n;
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + 0.15 + sw * (i + 0.5), k = signs(), u = (k % 2) * 0.5, vv = 1 - (Math.floor(k / 2) + 1) / 8, y0 = Hg - 1.05 + rr(-0.05, 0.05);
      B.quad('sign', P(cx - sw / 2 + 0.05, y0, 0.93), P(cx + sw / 2 - 0.05, y0, 0.93), P(cx + sw / 2 - 0.05, y0 + 1.0, 0.93), P(cx - sw / 2 + 0.05, y0 + 1.0, 0.93), [[u + 0.004, vv + 0.002], [u + 0.496, vv + 0.002], [u + 0.496, vv + 0.123], [u + 0.004, vv + 0.123]]);
    }
    if (rnd() < 0.4) { // striped awning below the canopy
      const ak = Math.floor(rnd() * 4) * 0.25, aw = Math.min(w - 0.4, rr(2.5, 5)), ax = rr(-hw + aw / 2, hw - aw / 2);
      B.quad('awn', P(ax - aw / 2, 2.55, 1.0), P(ax + aw / 2, 2.55, 1.0), P(ax + aw / 2, 2.05, 2.2), P(ax - aw / 2, 2.05, 2.2), [[ak, 1], [ak + 0.25, 1], [ak + 0.25, 0], [ak, 0]]);
    }
    if (rnd() < 0.3) { const px = rr(-hw + 0.6, hw - 0.6); B.quad('poster', P(px - 0.5, 0.4, 0.02), P(px + 0.5, 0.4, 0.02), P(px + 0.5, 1.4, 0.02), P(px - 0.5, 1.4, 0.02), [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]].map(([a, b]) => [a + (rnd() < 0.5 ? 0.5 : 0), b])); }
    // roof clutter
    const tanks = rnd() < 0.85 ? 1 + Math.floor(rnd() * 2.2) : 0;
    for (let i = 0; i < tanks; i++) { const p = P(rr(-hw + 1, hw - 1), H, rr(-dpt + 1.2, -1.2)); ctx.tanks.push([p[0], H + (rnd() < 0.5 ? 0 : 1.6), p[2], rr(0.8, 1.15)]); if (ctx.tanks[ctx.tanks.length - 1][1] > H) ctx.stands.push([p[0], H, p[2]]); }
    if (floors > 0 && rnd() < 0.5) { const p = P(rr(-hw + 1.6, hw - 1.6), H, -dpt + 1.7); B.box(pk, p[0], H, p[2], yaw, 3, 2.6, 3, 0.33); }
    ctx.boxes.push({ x, z, yaw, w, dpt, H });
  }
  buildFrontage() {
    const B = new Builder(), ctx = { tanks: [], stands: [], boxes: [] }; this.bctx = ctx;
    let signI = 0; const order = [...Array(16).keys()].sort(() => rnd() - 0.5); const signs = () => order[(signI++) % 16];
    const f = {};
    for (const side of [1, -1]) {
      const gaps = this.gaps[side].map(([a, b]) => [a - 1.5, b + 1.5]);
      if (side > 0) gaps.push([this.shelterS - 6, this.shelterS + 6]);
      let s = 2;
      while (s < this.len - 8) {
        const w = 3 * (2 + Math.floor(rnd() * 3)); // 6, 9, 12 m
        const blocked = gaps.some(([a, b]) => s + w > a && s < b);
        if (blocked) { s += 1.5; continue; }
        if (rnd() < 0.08) { s += rr(4, 10); continue; } // occasional vacant plot / compound wall gap
        const sm = s + w / 2; this.path.at(sm, f);
        const d = X.FRONT * side, x = f.x + f.nx * d, z = f.z + f.nz * d;
        // building local +z must face the road: road direction from building is -n*side
        const yaw = Math.atan2(-f.nx * side, -f.nz * side);
        const floors = pick([1, 1, 2, 2, 2, 3, 3, 4]);
        this.building(B, ctx, x, z, yaw, w, rr(10, 15), floors, Math.floor(rnd() * 8), signs);
        s += w + (rnd() < 0.3 ? rr(0.3, 1.5) : 0.05);
      }
    }
    // along the junction arms, both faces
    for (const { F } of this.arms) for (const sg of [1, -1]) {
      let r = X.FRONT + 16.5;
      while (r < 100) {
        const w = 3 * (2 + Math.floor(rnd() * 3));
        const q = sg * (X.ARM_W + 3.6), p = this.AP(F, r + w / 2, q, 0);
        const yaw = Math.atan2(-F.tx * sg, -F.tz * sg);
        this.building(B, ctx, p[0], p[2], yaw, w, rr(10, 14), pick([1, 2, 2, 3, 4]), Math.floor(rnd() * 8), signs);
        r += w + 0.1;
      }
    }
    this.group.add(...B.meshes(this.M));
    this.addTanks();
  }
  addTanks() {
    const ctx = this.bctx; const geo = new THREE.CylinderGeometry(0.62, 0.62, 1.25, 14); geo.translate(0, 0.62, 0);
    const lid = new THREE.CylinderGeometry(0.25, 0.62, 0.2, 14); lid.translate(0, 1.35, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.55 });
    const mk = (g, list, m) => { const im = new THREE.InstancedMesh(g, m, list.length); const o = new THREE.Object3D(); list.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.scale.setScalar(t[3] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.receiveShadow = true; this.group.add(im); };
    mk(geo, ctx.tanks, mat); mk(lid, ctx.tanks, mat);
    const st = new THREE.BoxGeometry(1.4, 1.6, 1.4); st.translate(0, 0.8, 0); mk(st, ctx.stands, this.M.metal);
  }
  buildBack() {
    const B = new Builder(), sJ = this.sJ, P = this.path;
    for (const [h, pts] of this.data.back) {
      const pr = pts.map(p => P.project(p[0], p[1]));
      if (pr.some(q => Math.abs(q.s - sJ) < 16 && Math.abs(q.d) < 120)) continue;
      if (this.data.stubs.some(st => pr.some(q => Math.abs(q.s - st.s) < st.w / 2 + 2 && q.d * st.side > 0 && Math.abs(q.d) < 62))) continue;
      const v = Math.abs(Math.floor(pts[0][0] * 7 + pts[0][1] * 13)) % 8, fk = 'f' + v;
      let per = 0; const n = pts.length;
      // orientation: ensure CCW in x-z (seen from above, y up) so wall normals point outward
      let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
      const ring = area > 0 ? pts.slice().reverse() : pts.slice();
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        B.quad(fk, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], [[per / 9, 0], [(per + L) / 9, 0], [(per + L) / 9, h / 3.3], [per / 9, h / 3.3]]);
        per += L;
      }
      const v2 = ring.map(p => new THREE.Vector2(p[0], p[1]));
      const tris = THREE.ShapeUtils.triangulateShape(v2, []);
      for (const t of tris) { const A = ring[t[0]], Bq = ring[t[1]], C = ring[t[2]]; const up = (Bq[1] - A[1]) * (C[0] - A[0]) - (Bq[0] - A[0]) * (C[1] - A[1]); const tri = up > 0 ? [A, Bq, C] : [A, C, Bq]; B.tri('roof', ...tri.map(p => [p[0], h, p[1]]), tri.map(p => [p[0] / 6, p[1] / 6])); }
      if (rnd() < 0.6) { const c = ring.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); this.bctx.tanks.push([c[0], h, c[1], 1]); }
      this.bctx.boxes.push({ poly: ring, H: h });
    }
    this.group.add(...B.meshes(this.M));
  }
  // ---- vegetation ----
  treeGeos() {
    const trunk = new THREE.CylinderGeometry(0.16, 0.28, 4.2, 8, 1); trunk.translate(0, 2.1, 0);
    const blob = (r, x, y, z, det = 1) => { const g = new THREE.SphereGeometry(r, 9 + det * 3, 6 + det * 2); const p = g.attributes.position; const ph = rnd() * 10; for (let i = 0; i < p.count; i++) { const X0 = p.getX(i), Y0 = p.getY(i), Z0 = p.getZ(i); const k = lump(X0 / r, Y0 / r, Z0 / r, ph); p.setXYZ(i, X0 * k + x, Y0 * k * 0.8 + y, Z0 * k + z); } g.computeVertexNormals(); return g; };
    const parts = [blob(2.7, 0, 6.3, 0, 1), blob(1.9, 1.7, 5.6, 0.6, 0), blob(1.8, -1.6, 5.8, -0.6, 0), blob(1.8, 0.2, 5.6, 1.7, 0), blob(1.7, -0.2, 5.5, -1.8, 0)];
    const merged = mergeSimple(parts);
    // leaf cards around the canopy (alpha-tested)
    const cards = []; for (let i = 0; i < 46; i++) { const pl = new THREE.PlaneGeometry(1.6, 1.6); pl.rotateY(rnd() * 6.28); pl.rotateX(rr(-0.6, 0.6)); const a = rnd() * 6.28, e = rr(-0.3, 0.9), R = rr(2.2, 3.2); pl.translate(Math.cos(a) * R * Math.cos(e), 6.2 + Math.sin(e) * R * 0.8, Math.sin(a) * R * Math.cos(e)); cards.push(pl); }
    return { trunk, canopy: merged, cards: mergeSimple(cards) };
  }
  buildTrees() {
    const G = this.treeGeos();
    const leafMat = new THREE.MeshStandardMaterial({ map: T.leafTex(), roughness: 0.9, color: 0xdfe8cf });
    const cardTex = (() => { const c = T.canvas(256, 256), g = c.getContext('2d'); for (let i = 0; i < 700; i++) { const x = 128 + (rnd() - 0.5) * 220 * Math.sqrt(rnd()), y = 128 + (rnd() - 0.5) * 220 * Math.sqrt(rnd()); g.fillStyle = `hsl(${rr(75, 110)},${rr(30, 55)}%,${rr(16, 44)}%)`; g.beginPath(); g.ellipse(x, y, rr(4, 9), rr(2, 4), rnd() * 3, 0, 7); g.fill(); } return T.toTex(c, { repeat: false }); })();
    const cardMat = new THREE.MeshStandardMaterial({ map: cardTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    const barkMat = new THREE.MeshStandardMaterial({ map: T.barkTex(), roughness: 0.95 });
    const list = []; const f = {};
    for (const side of [1, -1]) {
      let s = rr(4, 15);
      while (s < this.len - 4) {
        const ok = !this.gaps[side].some(([a, b]) => s > a - 3 && s < b + 3) && !(side > 0 && Math.abs(s - this.shelterS) < 9);
        if (ok) { this.path.at(s, f); const d = 13.9 * side; list.push([f.x + f.nx * d, f.z + f.nz * d, rr(0.75, 1.25)]); this.colliders.push({ s0: s - 0.5, s1: s + 0.5, d0: side > 0 ? 13.4 : -14.4, d1: side > 0 ? 14.4 : -13.4 }); }
        s += rr(16, 34);
      }
    }
    // background trees between back buildings
    const boxes = this.bctx.boxes;
    for (let i = 0; i < (this.Q === 'low' ? 90 : 150); i++) {
      const s = rr(-80, this.len + 80), d = (rnd() < 0.5 ? 1 : -1) * rr(30, 200); const p = this.path.pt(s, d);
      if (boxes.some(b => b.poly ? inPoly(p.x, p.z, b.poly) : Math.hypot(p.x - b.x, p.z - b.z) < Math.max(b.w, b.dpt))) continue;
      if (Math.abs(s - this.sJ) < 12) continue;
      list.push([p.x, p.z, rr(0.9, 1.6)]);
    }
    this.treePos = list;
    const o = new THREE.Object3D();
    const ims = [new THREE.InstancedMesh(G.trunk, barkMat, list.length), new THREE.InstancedMesh(G.canopy, leafMat, list.length), new THREE.InstancedMesh(G.cards, cardMat, list.length)];
    list.forEach((t, i) => { o.position.set(t[0], 0, t[1]); o.rotation.y = rnd() * 6.28; o.scale.set(t[2], t[2] * rr(0.9, 1.15), t[2]); o.updateMatrix(); ims.forEach(m => m.setMatrixAt(i, o.matrix)); });
    const col = new THREE.Color(); list.forEach((t, i) => { col.setHSL(rr(0.22, 0.3), rr(0.2, 0.45), rr(0.38, 0.55)); ims[1].setColorAt(i, col); ims[2].setColorAt(i, col); });
    ims.forEach(m => { m.castShadow = true; m.receiveShadow = true; this.group.add(m); });
    this.trees = ims;
  }
  buildDivider() {
    const g = new THREE.SphereGeometry(0.45, 9, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = lump(p.getX(i) / 0.45, p.getY(i) / 0.45, p.getZ(i) / 0.45, 3.3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.1 + 0.4, p.getZ(i) * k); } g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: T.leafTex(), roughness: 0.9 });
    const pos = []; const f = {};
    for (let s = 1; s < this.len - 1; s += rr(0.9, 1.6)) { if (Math.abs(s - this.sJ) < 15.5) continue; this.path.at(s, f); const d = rr(-0.3, 0.3); pos.push([f.x + f.nx * d, f.z + f.nz * d, rr(0.6, 1.3)]); }
    const im = new THREE.InstancedMesh(g, mat, pos.length), o = new THREE.Object3D(), col = new THREE.Color();
    pos.forEach((t, i) => { o.position.set(t[0], 0.26, t[1]); o.rotation.y = rnd() * 6; o.scale.set(t[2], t[2] * rr(0.8, 1.6), t[2]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (rnd() < 0.18) col.setHSL(0.9, 0.55, 0.62); else col.setHSL(rr(0.2, 0.3), rr(0.3, 0.5), rr(0.4, 0.6)); im.setColorAt(i, col); });
    im.castShadow = true; im.receiveShadow = true; this.group.add(im);
  }
  buildLights() {
    // twin-arm street lights on the divider
    const parts = [];
    const pole = new THREE.CylinderGeometry(0.09, 0.16, 10, 8); pole.translate(0, 5, 0); parts.push(pole);
    for (const sg of [1, -1]) {
      const arm = new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6); arm.rotateX(Math.PI / 2 - 0.12 * sg); arm.translate(0, 9.85, sg * 1.25); parts.push(arm);
      const head = new THREE.BoxGeometry(0.32, 0.14, 0.75); head.translate(0, 9.9, sg * 2.6); parts.push(head);
    }
    const base = new THREE.BoxGeometry(0.4, 0.6, 0.4); base.translate(0, 0.3, 0); parts.push(base);
    const g = mergeSimple(parts);
    const pos = []; const f = {};
    for (let s = 6; s < this.len; s += 32) { if (Math.abs(s - this.sJ) < 18) continue; this.path.at(s, f); pos.push([f.x, f.z, Math.atan2(f.nx, f.nz)]); }
    const im = new THREE.InstancedMesh(g, this.M.metal, pos.length), o = new THREE.Object3D();
    pos.forEach((t, i) => { o.position.set(t[0], 0.26, t[1]); o.rotation.y = t[2]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; this.group.add(im); this.lightPos = pos;
  }
  buildPoles() {
    // concrete electric poles on the south footpath with sagging wires
    const pg = new THREE.BoxGeometry(0.26, 9.5, 0.2); pg.translate(0, 4.75, 0);
    const arm = new THREE.BoxGeometry(1.8, 0.1, 0.1); arm.translate(0, 8.9, 0);
    const arm2 = new THREE.BoxGeometry(1.2, 0.08, 0.08); arm2.translate(0, 7.6, 0);
    const ins = []; for (const x of [-0.8, 0, 0.8]) { const c = new THREE.CylinderGeometry(0.04, 0.06, 0.22, 6); c.translate(x, 9.06, 0); ins.push(c); }
    const g = mergeSimple([pg, arm, arm2, ...ins]);
    const pos = []; const f = {}, side = -1;
    for (let s = 3; s < this.len - 2; s += rr(34, 40)) { if (this.gaps[side].some(([a, b]) => s > a - 2 && s < b + 2)) continue; this.path.at(s, f); const d = 14.25 * side; pos.push({ x: f.x + f.nx * d, z: f.z + f.nz * d, yaw: Math.atan2(-f.nz, f.nx), s, f: { ...f } }); this.colliders.push({ s0: s - 0.3, s1: s + 0.3, d0: -14.6, d1: -13.9 }); }
    const im = new THREE.InstancedMesh(g, this.M.conc, pos.length), o = new THREE.Object3D();
    pos.forEach((t, i) => { o.position.set(t.x, 0.2, t.z); o.rotation.y = t.yaw; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; im.receiveShadow = true; this.group.add(im);
    // wires: offsets along the crossarm (perpendicular to road = along normal)
    const v = [];
    const offs = [[-0.8, 9.12], [0, 9.12], [0.8, 9.12], [-0.5, 7.6], [0.5, 7.6], [0.3, 6.4], [-0.2, 6.1]];
    for (let i = 0; i < pos.length - 1; i++) {
      const A = pos[i], Bp = pos[i + 1]; if (Bp.s - A.s > 60) continue;
      for (const [o2, h] of offs) {
        const sag = h < 7 ? 0.8 : 0.45; let prev = null;
        for (let k = 0; k <= 10; k++) { const t = k / 10; const x = A.x + (Bp.x - A.x) * t + A.f.nx * o2, z = A.z + (Bp.z - A.z) * t + A.f.nz * o2, y = 0.2 + h - sag * 4 * t * (1 - t); if (prev) v.push(...prev, x, y, z); prev = [x, y, z]; }
      }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.85 })));
    // transformer on one pole
    if (pos.length > 6) { const t = pos[6]; const tr = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.8), this.M.metal); tr.position.set(t.x - t.f.nx * 0.6, 5.2, t.z - t.f.nz * 0.6); tr.rotation.y = t.yaw; tr.castShadow = true; this.group.add(tr); }
  }
  buildShelter() {
    const s = this.shelterS, f = this.path.at(s), side = 1, d = 13.3, B = new Builder();
    const cx = f.x + f.nx * d, cz = f.z + f.nz * d, yaw = Math.atan2(-f.nx * side, -f.nz * side);
    const c = Math.cos(yaw), sn = Math.sin(yaw), P = (lx, ly, lz) => [cx + lx * c + lz * sn, ly, cz - lx * sn + lz * c];
    B.box('metal', ...pos(P(0, 2.7, 0)), yaw, 8, 0.12, 2.6, 0.5);
    for (const lx of [-3.8, 3.8]) for (const lz of [-1.1, 0.9]) B.box('metal', ...pos(P(lx, 0.2, lz)), yaw, 0.1, 2.5, 0.1, 0.5);
    B.box('conc', ...pos(P(0, 0.2, -0.6)), yaw, 6, 0.45, 0.5, 0.5); // bench
    B.box('dark', ...pos(P(0, 0.65, -1.15)), yaw, 7.6, 1.9, 0.06, 0.5);
    this.group.add(...B.meshes(this.M));
    // name board + ad panel
    const cv = T.canvas(1024, 256), g = cv.getContext('2d');
    g.fillStyle = '#123f7a'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 84px "ATS Telugu", sans-serif'; g.fillText('రసూల్‌పురా', 512, 105); g.font = 'bold 72px Arial'; g.fillText('RASOOLPURA BUS STOP', 512, 210);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshStandardMaterial({ map: T.toTex(cv, { repeat: false }), roughness: 0.6 }));
    nb.position.set(...P(0, 3.4, 1.0)); nb.rotation.y = yaw; nb.castShadow = true; this.group.add(nb);
    const nb2 = nb.clone(); nb2.position.set(...P(0, 3.4, 0.98)); nb2.rotation.y = yaw + Math.PI; this.group.add(nb2);
    const ad = T.canvas(512, 256), a = ad.getContext('2d'); const gr = a.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#f08a1c'); gr.addColorStop(1, '#1d3f9e'); a.fillStyle = '#fff'; a.fillRect(0, 0, 512, 256); a.fillStyle = gr; a.fillRect(0, 170, 512, 86);
    a.fillStyle = '#1d3f9e'; a.font = 'italic 900 56px Arial'; a.textAlign = 'center'; a.fillText('ALLEN TRAVELS', 256, 80); a.font = 'bold 30px Arial'; a.fillStyle = '#333'; a.fillText('Hyderabad ⇄ Vijayawada · Daily AC Sleeper', 256, 130); a.fillStyle = '#fff'; a.font = 'bold 34px "ATS Telugu", Arial'; a.fillText('సురక్షిత ప్రయాణం', 256, 225);
    const adm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: T.toTex(ad, { repeat: false }), roughness: 0.4, emissive: 0xffffff, emissiveMap: T.toTex(ad, { repeat: false }), emissiveIntensity: 0.15 }));
    adm.position.set(...P(-1.8, 1.6, -1.1)); adm.rotation.y = yaw; this.group.add(adm);
    this.colliders.push({ s0: s - 4.2, s1: s + 4.2, d0: 12.0, d1: 14.8 });
    this.shelter = { x: cx, z: cz, s };
  }
  buildCarts() {
    const B = new Builder(); const f = {};
    const spots = [[this.sJ - 22, 1], [this.sJ + 24, -1], [this.sJ - 60, -1], [this.sJ + 200, 1], [this.sJ - 180, 1]];
    this.carts = [];
    for (const [s, side] of spots) {
      this.path.at(s, f); const d = 12.6 * side, x = f.x + f.nx * d, z = f.z + f.nz * d, yaw = Math.atan2(-f.tz, f.tx);
      const c = Math.cos(yaw), sn = Math.sin(yaw), P = (lx, ly, lz) => [x + lx * c + lz * sn, ly, z - lx * sn + lz * c];
      B.box('cartw', ...pos(P(0, 0.85, 0)), yaw, 2.2, 0.25, 1.1, 0.5);
      for (const lx of [-1, 1]) B.box('dark', ...pos(P(lx * 0.95, 0.2, 0.45)), yaw, 0.08, 0.65, 0.08);
      // produce heap (fruit colours)
      for (let i = 0; i < 26; i++) B.box('fruit' + (i % 3), ...pos(P(rr(-0.95, 0.95), 1.1, rr(-0.45, 0.45))), yaw + rnd(), rr(0.14, 0.22), rr(0.12, 0.2), rr(0.14, 0.22), 1);
      B.box('dark', ...pos(P(0, 1.1, 0)), yaw, 0.05, 1.5, 0.05);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 8, 1, true), this.umb || (this.umb = new THREE.MeshStandardMaterial({ map: T.awningTex(), side: THREE.DoubleSide, roughness: 0.8 })));
      um.position.set(...P(0, 2.75, 0)); um.castShadow = true; this.group.add(um);
      this.carts.push({ x, z, s, side });
      this.colliders.push({ s0: s - 1.4, s1: s + 1.4, d0: side > 0 ? 11.8 : -13.4, d1: side > 0 ? 13.4 : -11.8 });
      // wheels
      for (const lz of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 16), this.M.dark); w.position.set(...P(0.3, 0.38, lz)); w.rotation.y = yaw; this.group.add(w); }
    }
    this.M.cartw = new THREE.MeshStandardMaterial({ color: 0x7a4f2a, roughness: 0.9 });
    this.M.fruit0 = new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: 0.6 }); this.M.fruit1 = new THREE.MeshStandardMaterial({ color: 0x3f8f2a, roughness: 0.6 }); this.M.fruit2 = new THREE.MeshStandardMaterial({ color: 0xc8341e, roughness: 0.6 });
    this.group.add(...B.meshes(this.M));
  }
  // collision against the street in road frame: returns penetration push in d (0 if none)
  hitD(s, d, halfLen, halfW) {
    for (const c of this.colliders) {
      if (s + halfLen < c.s0 || s - halfLen > c.s1) continue;
      if (d + halfW > c.d0 && d - halfW < c.d1) { const pL = d + halfW - c.d0, pR = c.d1 - (d - halfW); return pL < pR ? -pL : pR; }
    }
    return 0;
  }
}
function pos(p) { return p; }
function lump(x, y, z, ph) { return 0.82 + 0.13 * Math.sin(x * 3.1 + y * 1.7 + ph) + 0.1 * Math.sin(z * 2.7 - y * 2.3 + ph * 1.3) + 0.06 * Math.sin((x + z) * 5.1 + ph * 2); }
function inPoly(x, z, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi) c = !c; } return c; }
export function mergeSimple(geos) {
  const ps = [], ns = [], us = [];
  for (let g of geos) { g = g.index ? g.toNonIndexed() : g; ps.push(...g.attributes.position.array); ns.push(...g.attributes.normal.array); if (g.attributes.uv) us.push(...g.attributes.uv.array); else for (let i = 0; i < g.attributes.position.count; i++) us.push(0, 0); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2)); out.computeBoundingSphere(); return out;
}
