import * as THREE from 'three';
import RAPIER from 'rapier';
import { M, H } from './ground.js';
import { clamp } from './util.js';
export class Physics {
  async init(street, bld, land) {
    await RAPIER.init(); const w = this.w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.R = RAPIER; this.bld = bld; this.live = new Map(); this.dyn = []; this.lamps = new Map(); this.street = street;
    // 지형 높이격자 (열 우선)
    const hs = new Float32Array(M.nx * M.nz); for (let i = 0; i < M.nx; i++) for (let j = 0; j < M.nz; j++) hs[i * M.nz + j] = H[j * M.nx + i];
    const sx = (M.nx - 1) * M.cell, sz = (M.nz - 1) * M.cell; this.ground = w.createCollider(RAPIER.ColliderDesc.heightfield(M.nz - 1, M.nx - 1, hs, { x: sx, y: 1, z: sz }).setTranslation(M.x0 + sx / 2, 0, M.z0 + sz / 2).setFriction(1));
    w.createCollider(RAPIER.ColliderDesc.trimesh(street.tri, street.idx).setFriction(1)); this.grid(land.col);
    for (const [x, z, hx, hz] of [[M.x0 + 12, (M.z0 + M.z1) / 2, 1, sz / 2], [M.x1 - 12, (M.z0 + M.z1) / 2, 1, sz / 2], [(M.x0 + M.x1) / 2, M.z0 + 12, sx / 2, 1], [(M.x0 + M.x1) / 2, M.z1 - 12, sx / 2, 1]]) w.createCollider(RAPIER.ColliderDesc.cuboid(hx, 60, hz).setTranslation(x, 0, z));
    this.cc = w.createCharacterController(.04); this.cc.enableAutostep(.42, .2, true); this.cc.enableSnapToGround(.4); this.cc.setMaxSlopeClimbAngle(.95); this.cc.setApplyImpulsesToDynamicBodies(true);
    this.walker = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 900, 0)); this.wc = w.createCollider(RAPIER.ColliderDesc.capsule(.55, .32), this.walker); this.acc = 0;
  }
  box([x, y, z, hx, hy, hz, r]) { const c = this.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }); return this.w.createCollider(c); }
  removeBody(b) { this.w.removeRigidBody(b); }
  carBody(c) { const b = this.w.createRigidBody(this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(c.x, c.y + .75, c.z)); this.w.createCollider(this.R.ColliderDesc.cuboid(c.T.W / 2, c.T.L > 6 ? 1.3 : .5, c.T.L / 2).setTranslation(0, c.T.L > 6 ? .9 : 0, 0).setDensity(120).setFriction(.5), b); return b; }
  moveKin(b, x, y, z, q) { b.setNextKinematicTranslation({ x, y, z }); b.setNextKinematicRotation(q); }
  // 고정 상자도 가까운 것만 올린다. 전부 올려 두면 물리엔진이 매 프레임 수천 개를 훑는다
  grid(L) { this.gc = new Map(); this.gl = new Map(); this.gk = null; const C = 32; for (const c of L) { const s = Math.abs(Math.sin(c[6] || 0)), k = Math.abs(Math.cos(c[6] || 0)), ex = c[3] * k + c[5] * s, ez = c[3] * s + c[5] * k; for (let i = Math.floor((c[0] - ex) / C); i <= Math.floor((c[0] + ex) / C); i++) for (let j = Math.floor((c[2] - ez) / C); j <= Math.floor((c[2] + ez) / C); j++) { const q = i + ',' + j; let l = this.gc.get(q); if (!l) this.gc.set(q, l = []); l.push(c); } } }
  streamBox(p) {
    const C = 32, a = Math.floor(p.x / C), b = Math.floor(p.z / C), k = a + ',' + b; if (k !== this.gk) { const far = !this.gk || Math.abs(a - this.ga) > 1 || Math.abs(b - this.gb) > 1; this.gk = k; this.ga = a; this.gb = b; const w = new Set(); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const c of this.gc.get((a + i) + ',' + (b + j)) || []) w.add(c); this.gq = [...w].filter(c => !this.gl.has(c)).sort((u, v) => Math.hypot(u[0] - p.x, u[2] - p.z) - Math.hypot(v[0] - p.x, v[2] - p.z)); this.gd = [...this.gl.keys()].filter(c => !w.has(c)); if (far) { while (this.gq.length) this.boxOn(this.gq.pop()); } }
    for (let n = 0; n < 12 && this.gq.length; n++) this.boxOn(this.gq.shift()); for (let n = 0; n < 12 && this.gd.length; n++) { const c = this.gd.pop(), o = this.gl.get(c); if (o) { this.w.removeCollider(o, false); this.gl.delete(c); } }
  }
  boxOn(c) { if (!this.gl.has(c)) this.gl.set(c, this.box(c)); }
  // 주변 건물만 충돌체로 올렸다 내린다
  stream(p) {
    this.streamBox(p);
    const C = 52, a = Math.floor(p.x / C), b = Math.floor(p.z / C), k0 = a + ',' + b; if (k0 === this.lk) return; this.lk = k0; const want = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const r of this.bld.chunks.get((a + i) + ',' + (b + j)) || []) want.add(r);
    for (const [r, c] of this.live) if (!want.has(r)) { this.w.removeCollider(c, false); this.live.delete(r); }
    for (const r of want) if (!this.live.has(r)) { const v = [], ix = []; r.R.forEach(q => { const o = v.length / 3, n = q.length; q.forEach(p2 => v.push(p2[0], r.y0, p2[1], p2[0], r.y1, p2[1])); for (let k = 0; k < n; k++) { const m = (k + 1) % n; ix.push(o + 2 * k, o + 2 * m, o + 2 * m + 1, o + 2 * k, o + 2 * m + 1, o + 2 * k + 1); } }); const vv = r.R.map(q => q.map(p2 => new THREE.Vector2(...p2))); if (!THREE.ShapeUtils.isClockWise(vv[0])) vv[0].reverse(); vv.slice(1).forEach(o => { if (THREE.ShapeUtils.isClockWise(o)) o.reverse(); }); const o = v.length / 3; vv.flat().forEach(q => v.push(q.x, r.y1 - .9, q.y)); THREE.ShapeUtils.triangulateShape(vv[0], vv.slice(1)).forEach(t => ix.push(o + t[0], o + t[1], o + t[2])); this.live.set(r, this.w.createCollider(this.R.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(ix)).setFriction(.3))); }
  }
  // 가로등: 가까운 것만 고정 충돌체, 세게 받으면 뽑혀 날아간다
  lampStep(p, car, scene) {
    const L = this.street.lamps; this.lt = (this.lt || 0) + 1; if (this.lt % 12 === 1) { for (const [i, b] of this.lamps) if (Math.hypot(L[i][0] - p.x, L[i][2] - p.z) > 60) { this.w.removeRigidBody(b); this.lamps.delete(i); } L.forEach((l, i) => { if (!l.gone && !this.lamps.has(i) && Math.abs(l[0] - p.x) < 50 && Math.abs(l[2] - p.z) < 50) { const b = this.w.createRigidBody(this.R.RigidBodyDesc.fixed().setTranslation(l[0], l[1], l[2]).setRotation({ x: 0, y: Math.sin(l[3] / 2), z: 0, w: Math.cos(l[3] / 2) })); this.w.createCollider(this.R.ColliderDesc.cuboid(.13, 4.4, .13).setTranslation(0, 4.4, 0).setDensity(180), b); this.lamps.set(i, b); } }); }
    if (!car) return; const v = car.body.linvel(), sp = Math.hypot(v.x, v.z); if (sp < 6) return; const f = car.half + .55, fx = v.x / sp, fz = v.z / sp;
    for (const [i, b] of this.lamps) { const dx = L[i][0] - p.x, dz = L[i][2] - p.z, a = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (a > 0 && a < f + sp * .035 && s < 1.15 && Math.abs(p.y - L[i][1]) < 3) { L[i].gone = true; this.lamps.delete(i); b.setBodyType(this.R.RigidBodyType.Dynamic, true); b.applyImpulseAtPoint({ x: fx * sp * 9, y: 25, z: fz * sp * 9 }, { x: L[i][0], y: L[i][1] + .6, z: L[i][2] }, true); const [ms, k] = this.street.lampRef[i], z0 = new THREE.Matrix4().makeScale(0, 0, 0); ms.forEach(m => { m.setMatrixAt(k, z0); m.instanceMatrix.needsUpdate = true; }); const g = new THREE.Mesh(this.street.lampGeo, this.street.lampMat); g.castShadow = true; scene.add(g); this.dyn.push([b, g]); car.body.setLinvel({ x: v.x * .86, y: v.y, z: v.z * .86 }, true); this.onHit?.(sp); } }
  }
  store(f) { this.dropFloor('store'); const L = this.fls.store = [], n = f.v2.length, plate = h => { const v = new Float32Array(n * 3); f.v2.forEach((p, k) => v.set([p.x, h, p.y], 3 * k)); L.push(this.w.createCollider(this.R.ColliderDesc.trimesh(v, new Uint32Array(f.tri.flat())).setFriction(1))); }; plate(f.y); plate(f.y - .12); plate(f.y + f.H); f.boxes.forEach(b => L.push(this.box(b))); if (f.seal) f.r.forEach((a, k) => { const b = f.r[(k + 1) % n]; L.push(this.box([(a[0] + b[0]) / 2, f.y + f.H / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, f.H / 2, .5, -Math.atan2(b[1] - a[1], b[0] - a[0])])); }); }
  interior(k, f) { this.dropFloor(k); const L = this.fls[k] = f.boxes.map(b => this.box(b)); if (f.tri) L.push(this.w.createCollider(this.R.ColliderDesc.trimesh(f.tri.v, f.tri.i).setFriction(1))); }
  fls = {};
  floor(f) { this.dropFloor('tower'); const L = this.fls.tower = [], R = this.R; L.push(this.w.createCollider(R.ColliderDesc.cylinder(.2, f.door ? 41 : 46).setTranslation(14, f.y - .2, 6.5).setFriction(1))); L.push(this.w.createCollider(R.ColliderDesc.cylinder(.2, 50).setTranslation(14, f.y + f.H + .2, 6.5))); f.boxes.forEach(b => L.push(this.box(b))); const n = f.ring.length; for (let k = 0; k < n - 1; k++) { const a = f.ring[k], b = f.ring[k + 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (f.door && f.door(x, z)) continue; L.push(this.box([x, f.y + f.H / 2, z, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + .05, f.H / 2, .25, -Math.atan2(b[1] - a[1], b[0] - a[0])])); } }
  dropFloor(k) { this.fls[k]?.forEach(c => this.w.removeCollider(c, false)); this.fls[k] = null; }
  walk(pos, mv) { this.cc.computeColliderMovement(this.wc, mv, undefined, undefined, c => c.handle !== this.wc.handle && !(this.dig && c.handle === this.ground.handle)); const m = this.cc.computedMovement(); pos.x += m.x; pos.y += m.y; pos.z += m.z; this.walker.setNextKinematicTranslation(pos); return this.cc.computedGrounded(); }
  // 레이캐스트 서스펜션 차량
  makeVehicle(T, x, y, z, h) {
    const R = this.R, bus = T.L > 6, body = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + .75, z).setRotation({ x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }).setCanSleep(false).setAngularDamping(.6).setLinearDamping(.04).setCcdEnabled(true)), mass = bus ? 7000 : 1550;
    this.w.createCollider(R.ColliderDesc.roundCuboid(T.W / 2 - .12, (bus ? 1.2 : .36) - .1, T.L / 2 - .12, .1).setTranslation(0, bus ? 1 : .04, 0).setDensity(.01).setFriction(.25).setRestitution(.12), body);
    body.setAdditionalMassProperties(mass, { x: 0, y: bus ? -.1 : -.32, z: .05 }, { x: mass * T.L * T.L / 12, y: mass * (T.L * T.L + T.W * T.W) / 12, z: mass * T.W * T.W / 7 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    const v = this.w.createVehicleController(body); v.indexUpAxis = 1; v.setIndexForwardAxis = 2; for (const wz of [T.wb, -T.wb]) for (const s of [-1, 1]) v.addWheel({ x: s * (T.W / 2 - .12), y: -.12, z: wz }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, .32, T.r);
    for (let i = 0; i < 4; i++) { v.setWheelSuspensionStiffness(i, 34); v.setWheelSuspensionCompression(i, 2.6); v.setWheelSuspensionRelaxation(i, 3.4); v.setWheelMaxSuspensionForce(i, mass * 26); v.setWheelMaxSuspensionTravel(i, .26); v.setWheelFrictionSlip(i, i < 2 ? 2.2 : 2.05); v.setWheelSideFrictionStiffness(i, 1); }
    return { body, v, T, mass, half: T.L / 2, steer: 0 };
  }
  drive(c, inp, dt) {
    const { v, T, mass } = c, sp = v.currentVehicleSpeed(), ab = Math.abs(sp), lim = .62 / (1 + ab * .062); c.steer += clamp(inp.steer * lim - c.steer, -dt * 2.2, dt * 2.2); v.setWheelSteering(0, c.steer); v.setWheelSteering(1, c.steer);
    let F = 0, B = 0; if (inp.gas > 0) sp < -1 ? B = 1 : F = inp.gas * mass * 5.4 * clamp(1 - sp / 52, 0, 1) * (sp < 12 ? 1 : 12 / sp * .55 + .45); else if (inp.gas < 0) sp > 1 ? B = -inp.gas : F = inp.gas * mass * 3 * clamp(1 + sp / 11, 0, 1); else B = .025;
    for (let i = 0; i < 4; i++) { v.setWheelEngineForce(i, F * (i < 2 ? .2 : .3)); v.setWheelBrake(i, B * mass * .014 * (i < 2 ? 1.2 : .8) + (inp.hand && i > 1 ? mass * .012 : 0)); v.setWheelFrictionSlip(i, i < 2 ? 2.2 : inp.hand ? 1.0 : 2.05); }
    v.updateVehicle(dt, undefined, undefined, k => k.parent()?.handle !== c.body.handle); c.speed = sp; const l = c.body.linvel(); c.body.addForce && c.body.applyImpulse({ x: 0, y: -ab * ab * .35 * dt, z: 0 }, true); return sp;
  }
  removeVehicle(c) { this.w.removeVehicleController(c.v); this.w.removeRigidBody(c.body); }
  sync() { for (const [b, g] of this.dyn) { const p = b.translation(); g.position.set(p.x, p.y, p.z); g.quaternion.copy(b.rotation()); } if (this.dyn.length > 24) { const [b, g] = this.dyn.shift(); this.w.removeRigidBody(b); g.removeFromParent(); } }
}
