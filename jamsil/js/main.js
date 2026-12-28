import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ContactPass, CameraPass } from './photo.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U, clamp, lerp, texJobs } from './util.js';
import { Atmosphere } from './sky.js';
import { setMap, buildGround, buildWater, hgt, M } from './ground.js';
import { buildBuildings } from './facade.js';
import { buildShops } from './shops.js';
import { buildPlaza } from './plaza.js';
import { buildCorner } from './corner.js';
import { buildPark } from './park.js';
import { buildTheater } from './theater.js';
import { prepDine, buildDine } from './dine.js';
import { buildSpots, claimed } from './spots.js';
import { buildGarden } from './garden.js';
import { buildIsland } from './island.js';
import { prepGreenway, buildGreenway } from './greenway.js';
import { Forest } from './trees.js';
import { Tower, LROT, TC, floorY, zoneOf, ZONES, radius } from './tower.js';
import { buildLandmarks } from './landmarks.js';
import { buildStreet, STN, LINE } from './street.js';
import { Traffic, makeCar, carLights } from './cars.js';
import { Retail, STORES } from './retail.js';
import { buildAlley, Parked } from './alley.js';
import { buildFill } from './fill.js';
import { Station } from './station.js';
import { inWell, wellDist } from './subway.js';
import { ENDS } from './links.js';
import { Adventure, RING } from './adventure.js';
import { Physics } from './physics.js';
import { Lift } from './lift.js';
import { Far } from './far.js';
import { SPECIAL } from './signiel.js';
import { optimize, Governor, Prefetch, freeGeometry, slimTextures } from './perf.js';
import { seoul, seasonOf, SEASON } from './live.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches, reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FILES = { meta: 8, roofs: 9, height: 700, roads: 581, rails: 16, buildings: 656, surface: 6200, water: 20, marks: 1200, trees: 684, lamps: 74, props: 38, retail: 2, lake: 10, shops: 216, plaza: 40, park: 90 };
const PACK = 2.6e6;
const QUAL = { low: { n: '가볍게', px: 1.25, sh: 1024, near: 34, trees: 40, cars: 12, post: false, ao: false, far: 4200 }, mid: { n: '보통', px: 1.6, sh: 2048, near: 55, trees: 90, cars: 24, post: true, ao: true, far: 6000 }, high: { n: '고화질', px: 2, sh: 4096, near: 90, trees: 220, cars: 40, post: true, ao: true, far: 9000 }, ultra: { n: '최고 (고성능 PC)', px: 2, sh: 4096, near: 170, trees: 700, cars: 50, post: true, ao: true, far: 9500 } };
const PLACES = [['잠실역 사거리', -178, -112, .9], ['롯데백화점 앞', -262, -14, .1], ['롯데월드타워', -62, 96, 2.62], ['크리스마스 마켓', 112, 19, 3.6], ['플리마켓 자리 마켓', -66, 88, -2.7], ['롯데월드몰 앞', 60, -60, 2.2], ['석촌호수 서호 산책로', -150, 561, -2.5], ['석촌호수 동호 산책로', 77, 295, -2.5], ['롯데월드 입구', -292, 262, 3.5], ['매직아일랜드 앞', -336, 613, 2.5], ['새내역 먹자골목', -1840, 330, 1.2], ['올림픽주경기장', -2460, -210, -1.5], ['잠실야구장', -2560, 160, -2.2], ['잠실한강공원', -1450, -590, 3.0], ['잠실대교 위', -860, -1050, 2.6], ['송리단길', 330, 420, 1.2]];
const gov = new Governor(); let shE = 3; let park, retail, petals, adv, alley, parked, station, stF; let d = {}, scene, cam, r, comp, ao, atm, tower, land, street, bld, forest, traffic, phys, Q, qk;
const S = { mode: 'intro', pos: new THREE.Vector3(-62, 1, 96), yaw: 2.6, pitch: 0, vy: 0, car: null, carG: null, t: 0, hour: 14.2, day: seoul().day, live: false, season: null, clock: false, bob: 0, floor: 0, cam: 0 }, K = {}, In = { mx: 0, my: 0, gas: 0, steer: 0, hand: false };

const say = (t, p) => { $('load-t').textContent = t; if (p !== undefined) $('load-b').style.transform = `scaleX(${p})`; };
// 묶음 파일 하나를 받아 푼다. 압축 풀기를 못 하는 옛 브라우저만 JSON 을 따로 받는다
async function pack() {
  const q = await fetch('data/map.bin'); if (!q.ok) throw new Error('map.bin ' + q.status); const rd = q.body.getReader(), ch = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; say(`잠실 지도를 받는 중 ${(got / 1048576).toFixed(1)}MB`, Math.min(got / PACK, 1) * .6); }
  let b = new Blob(ch); const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); if (h[0] === 31 && h[1] === 139) b = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob(); const a = await b.arrayBuffer(), n = new DataView(a).getUint32(0, true); Object.assign(d, JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n)))); let o = 4 + n;
  for (const k of ['surface', 'marks']) for (const r of d[k]) { const nv = r[3], ni = r[4], s = new Uint16Array(a, o, nv * 4 + ni), v = new Int32Array(nv * 2), ix = new Uint16Array(ni); o += s.byteLength; for (let c = 0; c < 2; c++) for (let i = 0, x = 0, q = c * 2 * nv; i < nv; i++) v[2 * i + c] = x = x + (s[q + i] | s[q + nv + i] << 16) | 0; for (let i = 0, p = 0; i < ni; i++) ix[i] = p = p + s[4 * nv + i] & 65535; r[3] = v; r[4] = ix; }
}
async function load() {
  if (window.DecompressionStream) try { return await pack(); } catch (e) { console.warn(e); d = {}; }
  const tot = Object.values(FILES).reduce((a, b) => a + b); let got = 0;
  await Promise.all(Object.keys(FILES).map(async k => { const q = await fetch(`data/${k}.json`); if (!q.ok) throw new Error(`${k}.json ${q.status}`); const rd = q.body.getReader(), ch = []; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length / 1024; say(`잠실 지도를 받는 중 ${(got / 1024).toFixed(1)} / ${(tot / 1024).toFixed(1)}MB`, Math.min(got / tot, 1) * .6); } d[k] = JSON.parse(await new Blob(ch).text()); }));
}
const step = async (t, p, f) => { say(t, p); await new Promise(q => setTimeout(q, 20)); const o = await f(); if (touch && scene) slimTextures(scene, true); return o; };
async function boot() {
  await load(); setMap(d.meta, d.height);
  qk = 'mid'; try { qk = localStorage.getItem('jamsil-q') || (touch ? 'low' : 'mid'); } catch { qk = touch ? 'low' : 'mid'; } if (!QUAL[qk]) qk = 'mid'; Q = QUAL[qk];
  r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !Q.post, powerPreference: 'high-performance', logarithmicDepthBuffer: false }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .72; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); $('load').hidden = false; say('기기 메모리가 부족해 화면이 멈췄어요. 여기를 누르면 다시 불러옵니다.'); $('load').onclick = () => location.reload(); });
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, .25, Q.far); atm = new Atmosphere(scene, r); atm.shadow(Q.sh); atm.setHour(S.hour, S.day); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
  await step('도로와 지형을 까는 중', .64, () => { buildGround(scene, d); buildWater(scene, d); });
  await step('롯데월드타워 123층을 올리는 중', .70, () => { tower = new Tower(scene); land = buildLandmarks(scene); retail = new Retail(scene, d.retail); adv = new Adventure(scene); });
  await step('건물 7,300여 동을 세우는 중', .76, () => { for (const b of d.buildings) { const n = claimed(b); if (n) { b[0] = 14; b[4] = '+' + n; } } prepDine(d); prepGreenway(d); land.col.push(...buildGreenway(scene)); bld = buildBuildings(scene, d.buildings, (x, z, n) => (n === '롯데월드' && x > -420) || n === '롯데월드몰', d.roofs); buildShops(scene, d.shops); land.col.push(...buildPlaza(scene, d.plaza), ...buildCorner(scene, d.buildings), ...buildTheater(scene, d.buildings)); spots = buildSpots(scene, d.buildings); garden = buildGarden(scene); island = buildIsland(scene); land.col.push(...garden.col, ...island.col, ...spots.col, ...buildDine(scene, d.roads).col); retail.s.find(q => q.mf).mf.finish(scene, d.buildings, scene); park = buildPark(scene, d.park); land.col.push(...park.col); });
  await step('다리, 신호등, 가로등을 설치하는 중', .84, () => { street = buildStreet(scene, d); makePetals(); alley = buildAlley(scene, d.roads, bld, inBld); buildFill(scene, d.park, alley.cars); });
  await step('지하철역을 짓는 중', .88, () => { station = new Station(scene); stF = station.enter(0); station.leave(); });
  await step('나무 2만 3천 그루를 심는 중', .88, async () => { forest = new Forest(scene, r, d.trees); await Promise.all(texJobs); forest.setSeason(S.season = seasonOf(S.day)); forest.init(Q.trees); forest.setSeason(S.season); });
  await step('물리엔진을 켜는 중', .94, async () => { phys = new Physics(); land.col.push(...retail.colliders(), ...adv.colliders(), ...street.col, ...alley.cols); await phys.init(street, bld, land); initLifts(); phys.onHit = v => { shake = Math.min(1, v / 25); thud(v); }; traffic = new Traffic(scene, d.roads, phys); });
  optimize(scene); slimTextures(scene, touch); freeGeometry(scene, touch); scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.matrixAutoUpdate && !o.parent?.userData?.wheels) { o.updateMatrixWorld(); } if (o.userData.lod) lods.push([o, o.userData.lod, o.castShadow]); });
  d.surface = d.marks = d.height = d.buildings = null; makeMap(); setupUI(); resize(); await step('첫 화면을 준비하는 중', .97, warm); say('', 1); $('load').hidden = true; $('intro').hidden = false; last = performance.now(); requestAnimationFrame(frame); setTimeout(() => look4(new THREE.Vector3(-178, 1.4, -112), 1, 4), 500);
}
// 셰이더와 역 둘레 모형을 시작 화면 뒤에서 미리 준비한다
async function warm() {
  atm.setHour(S.hour, S.day); const P0 = new THREE.Vector3(-178, 1.4, -112); atm.inside(true); atm.inside(false); adv.enter(); adv.leave(); const St = touch ? [] : retail.s; if (!touch) tower.enter(1); St.forEach(s => s.enter(1)); forest.update(P0, Q.near); for (let k = 0; k < 4; k++) traffic.update(1 / 60, k, P0, null, Q.cars); parked = new Parked(scene, alley.cars, phys); parked.update(P0, false); pre = new Prefetch(r, scene); r.setRenderTarget(comp ? comp.renderTarget1 : null); r.compileAsync(scene, cam).catch(e => console.warn(e)); r.setRenderTarget(null); if (!touch) tower.leave(); St.forEach(s => s.leave());
  const t = performance.now(), p = { x: -190, z: -77 }; while (performance.now() - t < 500 && pre.step(p, touch ? 90 : 160, 3e5, 8));
  await look4(P0, 0, 1);
}
// 실제로 보게 될 화면을 네 방향으로 한 번씩 그려 그림자용 셰이더까지 만든다. 첫 방향만 기다리고 나머지는 시작 화면이 떠 있는 동안 그린다
async function look4(P0, k0, k1) {
  for (let k = k0; k < k1 && S.mode === 'intro'; k++) { cam.fov = 68; cam.updateProjectionMatrix(); cam.position.copy(P0); const a = .9 + k * Math.PI / 2; cam.lookAt(P0.x + Math.sin(a), P0.y, P0.z + Math.cos(a)); atm.follow(cam, P0, 90); r.shadowMap.needsUpdate = true; comp ? comp.render() : r.render(scene, cam); await new Promise(q => setTimeout(q, k ? 350 : 0)); }
}
let pre, lodI = 0; let spots, garden, island; const lods = []; let shake = 0, last = 0, acc = 0, dpr = 1;
function resize() {
  const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, Q.px) * scaleQ; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  comp?.dispose?.(); comp = null; if (!Q.post) return; const rt = new THREE.WebGLRenderTarget(w * dpr, h * dpr, { type: THREE.HalfFloatType, samples: 4 }); comp = new EffectComposer(r, rt); comp.setPixelRatio(dpr); comp.setSize(w, h); comp.addPass(new RenderPass(scene, cam));
  rt.depthTexture = new THREE.DepthTexture(w * dpr, h * dpr, THREE.UnsignedIntType); comp.renderTarget1.depthTexture = rt.depthTexture; comp.renderTarget2.depthTexture = rt.depthTexture.clone(); if (Q.ao) { comp.addPass(cp = new ContactPass(cam)); cp.enabled = gov.k > .9; }; comp.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .12, .7, 1)); comp.addPass(new OutputPass()); comp.addPass(lens = new CameraPass());
}
let bloom, lens, cp, scaleQ = 1;
// 느린 기기에서는 화질을 한 단계씩만 낮춘다: 그림자 갱신 간격 → 접촉 그늘 → 해상도 85%. 그 아래로는 흐려지지 않게 고정
function stage() { const k = gov.k; shE = k < .8 ? 6 : k < 1 ? 4 : 3; if (cp) cp.enabled = k > .9; if (bloom) bloom.enabled = k > .6; const q = k < .46 ? .6 : k < .6 ? .7 : k < .8 ? .85 : 1; if (q !== scaleQ) { scaleQ = q; resize(); } }
// ---------- 이동 ----------
function setMode(m) {
  if (m !== 'walk') leaveStore(); if (S.mode === 'car' && m !== 'car') { const p = S.car.body.translation(), h = S.yaw; S.pos.set(p.x + Math.cos(h) * 2.2, p.y + .6, p.z - Math.sin(h) * 2.2); parkCar(); S.pitch = 0; }
  if (m !== 'walk' && m !== 'intro' && S.floor) exitTower(); if (m === 'car' && !S.car) spawnCar('sedan', 0xf2f3f4, S.pos.x, S.pos.z, S.yaw, true); if (m === 'drone') { S.pos.y = Math.max(S.pos.y, hgt(S.pos.x, S.pos.z)) + 14; } if (m === 'walk' && S.mode === 'drone') { S.pos.y = hgt(S.pos.x, S.pos.z) + 1.2; unstick(); }
  S.mode = m; S.vy = 0; $('intro').hidden = m !== 'intro'; $('hud').hidden = m === 'intro'; document.body.dataset.mode = m; for (const b of document.querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', b.dataset.m === m);
  $('help').innerHTML = touch ? '' : { walk: '<b>WASD</b> 이동 <b>Shift</b> 달리기 <b>Space</b> 점프 <b>E</b> 차 타기·승강기', car: '<b>WASD</b> 운전 <b>Space</b> 핸드브레이크 <b>E</b> 내리기 <b>C</b> 시점 <b>R</b> 바로 세우기', drone: '<b>WASD</b> 비행 <b>Q·E</b> 하강·상승 <b>Shift</b> 고속' }[m] || '';
}
function unstick() { for (let k = 0; k < 40; k++) { const a = k * 2.4, q = k * 1.6, x = S.pos.x + Math.cos(a) * q, z = S.pos.z + Math.sin(a) * q; if (!inBld(x, z)) { S.pos.x = x; S.pos.z = z; S.pos.y = hgt(x, z) + 1.2; return; } } }
function inBld(x, z) { for (const b of bld.chunks.get(Math.floor(x / 52) + ',' + Math.floor(z / 52)) || []) { const R = b.R[0]; let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; if (c) return b; } return null; }
function spawnCar(type, color, x, z, h, snap, taxi, y) {
  if (S.car) { phys.removeVehicle(S.car); scene.remove(S.carG); } if (snap) { const n = traffic.nearest(x, z, 5); if (n && n[2] < 90) { const q = traffic.lane(n[0], n[1], 1, 9); x = q[0]; z = q[2]; y = q[1]; h = Math.atan2(q[3], q[4]); } }
  S.carG = makeCar(type, color, taxi); scene.add(S.carG); S.car = phys.makeVehicle(S.carG.userData.T, x, (y ?? hgt(x, z)) + .15, z, h); S.yaw = h; S.pos.set(x, 1, z); phys.lk = ''; phys.stream(S.pos); S.camA = h;
}
function parkCar() { S.parked = true; }
let nearEsc; function interact() {
  if (S.ride) return; if (S.mode === 'walk' && nearEsc) return startRide(nearEsc); 
  if (S.mode === 'car') return Math.abs(S.car.speed) < 6 ? setMode('walk') : toast('조금 더 천천히 달릴 때 내릴 수 있어요'); if (S.mode !== 'walk') return; const lk = liftCan(); if (lk) { if (lk[1] === 'call') lk[0].call(); else if (lk[1] === 'pick') askLift(lk[0]); return prompt(); } let best = null, bd = 4.2; if (S.car) { const p = S.car.body.translation(), q = Math.hypot(p.x - S.pos.x, p.z - S.pos.z); if (q < bd) { bd = q; best = 'own'; } }
  for (const c of traffic.cars) { const q = Math.hypot(c.x - S.pos.x, c.z - S.pos.z) - (c.T.L > 6 ? 3 : 0); if (q < bd && Math.abs(c.y - S.pos.y) < 3) { bd = q; best = c; } } if (!best) return toast('가까이에 탈 수 있는 차가 없어요'); if (best !== 'own') { const { type, color, taxi } = best.g.userData; traffic.remove(best); spawnCar(type, color, best.x, best.z, best.h, false, taxi, best.y); } S.yaw = S.camA = heading(); setMode('car');
}
const heading = () => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(S.car.body.rotation()); return Math.atan2(f.x, f.z); };
function goTo(x, z, yaw) { if (S.floor) exitTower(); leaveStore(); closePanels(); if (S.mode === 'car') spawnCar(S.carG.userData.type, S.carG.userData.color, x, z, yaw, true, S.carG.userData.taxi); else { S.pos.set(x, hgt(x, z) + 1.2, z); S.yaw = yaw; S.pitch = .06; unstick(); if (S.mode === 'drone') { S.pos.y += 30; S.pitch = -.12; } if (S.mode === 'intro') setMode('walk'); } traffic.warm = false; phys.lk = ''; fade(); }
// ---------- 타워 내부 ----------
const DOORS = []; function doorAt(x, z) { if (!DOORS.length) for (const s of [0, 1]) for (const k of [16, 49]) { const a = tower.seamA + s * Math.PI + Math.PI * k / 64; DOORS.push([TC[0] + Math.cos(a) * radius(a, 0), TC[1] + Math.sin(a) * radius(a, 0)]); } return DOORS.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.6); }
function enterFloor(n, move) { const f = tower.enter(n); if (n === 1) f.door = doorAt; phys.floor(f); S.floor = n; if (tl.busy) S.yaw += tl.place(tower.site, S.pos); else tl.place(tower.site); if (move) { S.pos.set(f.spawn[0], f.y + 1.1, f.spawn[1]); S.vy = 0; S.yaw = Math.atan2(f.spawn[0] - TC[0], f.spawn[1] - TC[1]); S.pitch = 0; } }
// ---------- 승강기 ----------
let far, tl, sl; function initLifts() {
  const cb = { ask: askLift, ding, start: () => openLift(false), go: (l, n) => { if (l === tl) enterFloor(n); else enterStore(S.store, n); }, end: l => { const n = l.site.cur; if (l === tl) { const z = zoneOf(n); title(`${n}층`, `${SPECIAL[n] || z.n} · 지상 ${Math.round(floorY(n))}m`); } else { const D = S.store.D.floors[n]; title(D.n, D.t); } } };
  tl = new Lift(scene, phys, cb); sl = new Lift(scene, phys, cb);
}
const liftCan = () => { for (const l of [sl, tl]) { const k = l?.can(S.pos); if (k) return [l, k]; } return null; };
function askLift(l) { S.lf = l; openLift(true); }
function ding() { if (!ac || S.mute) return; for (const [f, t] of [[988, 0], [784, .28]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.07, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.0005, ac.currentTime + t + .9); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 1); } }
function exitTower() { tl.drop(); tower.leave(); phys.dropFloor('tower'); const was = S.floor; S.floor = 0; if (was > 1) { S.pos.set(DOORS[0][0] * 1.2, 1.2, DOORS[0][1] * 1.2); } }
// ---------- 백화점 / 몰 ----------
function enterStore(s, f, move) { const i = s.enter(f); phys.store(i); S.store = s; S.sf = f; if (sl.busy) S.yaw += sl.place(s.site, S.pos); else sl.place(s.site); if (move) { S.pos.set(i.spawn[0], i.y + 1.1, i.spawn[1]); S.yaw = i.look; S.pitch = 0; S.vy = 0; } }
function leaveStore() { if (!S.store) return; sl.drop(); S.store.leave(); phys.dropFloor('store'); S.store = null; nearEsc = null; prompt(); }
function goStore(s, f) { closePanels(); if (S.floor) exitTower(); if (tower.xray) toggleX(); if (S.store && S.store !== s) leaveStore(); fade(700); setTimeout(() => { if (S.mode !== 'walk') setMode('walk'); enterStore(s, f, true); const D = s.D.floors[f]; title(D.n, s.D.name + ' · ' + D.t); }, 380); }
function startRide(e) { S.ride = { e, t: 0, sw: false, from: S.pos.clone() }; prompt(); }
function rideStep(dt) { const r = S.ride, e = r.e, T = 7.5; r.t += dt / T; const a = new THREE.Vector3(...e.a), b = new THREE.Vector3(...e.b), t = r.t, L = Math.hypot(b.x - a.x, b.z - a.z), k = clamp((t * L - 1.6) / (L - 3.2), 0, 1); S.pos.set(lerp(a.x, b.x, t), lerp(a.y, b.y, k) + 1.02, lerp(a.z, b.z, t)); if (t < .08) S.pos.lerp(r.from, 1 - t / .08); if (t < .3) { const y = Math.atan2(b.x - a.x, b.z - a.z); S.yaw += Math.atan2(Math.sin(y - S.yaw), Math.cos(y - S.yaw)) * Math.min(1, dt * 4); } if (!r.sw && t > .5) { r.sw = true; const s = S.store; enterStore(s, e.to); const D = s.D.floors[e.to]; title(D.n, D.t); } if (t >= 1) { S.ride = null; S.vy = 0; } }
function makePetals() { const g = new THREE.PlaneGeometry(.045, .035), m = new THREE.MeshStandardMaterial({ color: 0xffd9e4, side: 2, roughness: .9 }); petals = new THREE.InstancedMesh(g, m, 700); petals.frustumCulled = false; petals.p = Array.from({ length: 700 }, () => [Math.random() * 44 - 22, Math.random() * 9, Math.random() * 44 - 22, Math.random() * 6.28]); scene.add(petals); }
function petalStep(dt) { const c = cam.position, on = S.season === 'blossom' && S.floor < 2 && !S.store && Math.abs(c.x) < 460 && c.z > -70 && c.z < 640 && c.y < 40; petals.visible = on; if (!on) return; const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), g = hgt(c.x, c.z); petals.p.forEach((p, i) => { p[1] -= dt * .75; p[0] += dt * (.5 + Math.sin(S.t + p[3]) * .5); p[2] += dt * Math.cos(S.t * .8 + p[3]) * .5; if (p[1] < 0) p[1] += 9; const w = v => ((v + 22) % 44 + 44) % 44 - 22, x = w(p[0] - c.x) + c.x, z = w(p[2] - c.z) + c.z; petals.setMatrixAt(i, m.compose(new THREE.Vector3(x, g + p[1], z), q.setFromEuler(e.set(S.t * 2 + p[3], p[3], S.t * 1.4)), one)); }); petals.instanceMatrix.needsUpdate = true; }
function openLift(o) { if (o) fillLift(); $('lift').hidden = !o; if (o) { document.exitPointerLock?.(); $('lift').querySelector('button[data-f]')?.focus(); } }
function ride(n) { openLift(false); leaveStore(); if (tower.xray) toggleX(); fade(900); setTimeout(() => { doorAt(0, 0); if (S.mode !== 'walk') { setMode('walk'); } enterFloor(n, true); tl.ready(); const z = zoneOf(n); title(`${n}층`, `${z.n} · 지상 ${Math.round(floorY(n))}m`); }, 420); }
function toggleX() { const v = !tower.xray; if (v && S.floor) exitTower(); tower.setXray(v); $('b-x').setAttribute('aria-pressed', v); $('zones').hidden = !v; if (v) { if (S.mode !== 'drone') setMode('drone'); S.pos.set(-250, 250, 330); look(TC[0], 235, TC[1]); } }
const look = (x, y, z) => { const v = new THREE.Vector3(x, y, z).sub(S.pos).normalize(); S.yaw = Math.atan2(v.x, v.z); S.pitch = Math.asin(v.y); };
// ---------- 프레임 ----------
function control(dt) {
  const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + In.my, s = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) - In.mx, run = K.ShiftLeft || K.ShiftRight || Math.hypot(In.mx, In.my) > .92;
  if (S.mode === 'car') { const c = S.car; phys.drive(c, { gas: clamp(f + In.gas, -1, 1), steer: clamp(s, -1, 1), hand: K.Space || In.hand }, dt); return; }
  if (S.car && S.parked) phys.drive(S.car, { gas: 0, steer: 0, hand: true }, dt);
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  if (S.mode === 'walk' && S.ride) return rideStep(dt);
  if (S.mode === 'walk') {
    const wet = S.pos.y < -4.2 && !S.floor && hgt(S.pos.x, S.pos.z) < -6.2, v = (run ? 6.4 : 2.6) * (wet ? .5 : 1), l = Math.max(1, Math.hypot(f, s)); if (S.gr && S.vy < 0) S.vy = -1; S.vy -= 9.81 * 1.7 * dt; if (wet) S.vy = clamp(((hgt(S.pos.x, S.pos.z) < -7 ? -5.9 : -4.6) - S.pos.y) * 3, -2, 2); if ((K.Space || In.hand) && S.gr) { S.vy = 5.6; S.gr = false; }
    phys.dig = S.stOn && (S.sub || !!inWell(S.pos.x, S.pos.z, .25)); S.gr = phys.walk(S.pos, { x: (fx * f + fz * s) / l * v * dt, y: S.vy * dt, z: (fz * f - fx * s) / l * v * dt }); S.sp = Math.hypot(f, s) > .05 ? v : 0; if (S.gr) S.bob += S.sp * dt * 1.9; const g = S.sub ? -26 : S.adv && adv.inside(S.pos) ? adv.y - 14 : S.store && S.sf !== 1 ? S.store.fy(S.sf) - 2 : S.floor > 1 ? floorY(S.floor) - 3 : hgt(S.pos.x, S.pos.z) - 2.5; if (S.pos.y < g) { S.pos.y = g + 5; S.vy = 0; }
  } else if (S.mode === 'drone') { const v = (run ? 130 : 38) * dt, cp = Math.cos(S.pitch); S.pos.x += (fx * cp * f + fz * s) * v; S.pos.z += (fz * cp * f - fx * s) * v; S.pos.y += (Math.sin(S.pitch) * f + (K.KeyE || K.Space || In.hand ? 1 : 0) - (K.KeyQ ? 1 : 0)) * v; S.pos.x = clamp(S.pos.x, M.x0 + 30, M.x1 - 30); S.pos.z = clamp(S.pos.z, M.z0 + 30, M.z1 - 30); S.pos.y = clamp(S.pos.y, hgt(S.pos.x, S.pos.z) + 1.5, 900); }
}
function camera(dt) {
  shake *= Math.exp(-dt * 5); const sh = reduced ? 0 : shake * .25;
  if (S.mode === 'intro') { const a = reduced ? 2.3 : 2.3 + S.t * .018; cam.position.set(TC[0] - 60 + Math.cos(a) * 820, 235 + Math.sin(S.t * .05) * 40, 160 + Math.sin(a) * 760); cam.lookAt(TC[0] - 60, 205, TC[1]); S.pos.set(TC[0], 1, TC[1]); return; }
  if (S.mode === 'car') {
    const b = S.car.body, p = b.translation(), q = b.rotation(), T = S.car.T; S.carG.position.set(p.x, p.y, p.z).add(new THREE.Vector3(0, -.62, 0).applyQuaternion(q)); S.carG.quaternion.copy(q);
    const h = heading(), rev = S.car.speed < -2; S.lookT = Math.max(0, (S.lookT || 0) - dt); if (!S.lookT) { S.camA += Math.atan2(Math.sin(h - S.camA), Math.cos(h - S.camA)) * Math.min(1, dt * (Math.abs(S.car.speed) > 1 ? 3.2 : 1)); S.pitch += (-.1 - S.pitch) * Math.min(1, dt * 2); } S.pos.set(p.x, p.y, p.z); S.yaw = S.camA;
    if (S.cam === 1) { const e = new THREE.Vector3(.36, T.L > 6 ? 1.5 : .56, T.L > 6 ? 4.6 : .12).applyQuaternion(q); cam.position.set(p.x, p.y, p.z).add(e); const f = new THREE.Vector3(Math.sin(S.camA - h), -.05, Math.cos(S.camA - h)).applyQuaternion(q); cam.lookAt(cam.position.clone().add(f)); }
    else { const D = (T.L > 6 ? 15 : 6.6) + Math.abs(S.car.speed) * .05, y = (T.L > 6 ? 5 : 2.1) - Math.sin(S.pitch + .1) * D * .8, dir = new THREE.Vector3(-Math.sin(S.camA), y / D, -Math.cos(S.camA)); const o = { x: p.x, y: p.y + .9, z: p.z }, hit = phys.w.castRay(new phys.R.Ray(o, dir), D, true, undefined, undefined, undefined, b), k = hit ? Math.max(1.8, hit.timeOfImpact - .4) : D; S.cd = lerp(S.cd ?? k, k, k < S.cd ? 1 : Math.min(1, dt * 3)); cam.position.set(o.x + dir.x * S.cd, Math.max(o.y + dir.y * S.cd, hgt(o.x + dir.x * S.cd, o.z + dir.z * S.cd) + .5), o.z + dir.z * S.cd); cam.lookAt(p.x + Math.sin(S.camA) * 3, p.y + .85, p.z + Math.cos(S.camA) * 3); }
    S.car.half = T.L / 2; const v = S.car.v; S.carG.userData.wheels.forEach((w, i) => { const l = v.wheelSuspensionLength(i) ?? .3; w.h.position.y = .5 - l + 0; w.h.rotation.y = v.wheelSteering(i) || 0; w.r.rotation.x = v.wheelRotation(i) || 0; }); cam.fov += ((62 + clamp(Math.abs(S.car.speed) - 12, 0, 30) * .5) - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); cam.position.y += (Math.random() - .5) * sh;
    if (p.y < -7.6) { toast('물에 빠졌어요. 가까운 도로로 옮길게요'); spawnCar(S.carG.userData.type, S.carG.userData.color, p.x, p.z, h, true, S.carG.userData.taxi); }
  } else { const e = S.mode === 'walk' ? .74 : 0, b = S.mode === 'walk' && !reduced ? Math.sin(S.bob) * .028 * Math.min(1, S.sp || 0) : 0; cam.position.set(S.pos.x, S.pos.y + e + b, S.pos.z); const c = Math.cos(S.pitch); cam.lookAt(cam.position.x + Math.sin(S.yaw) * c, cam.position.y + Math.sin(S.pitch), cam.position.z + Math.cos(S.yaw) * c); const fv = S.mode === 'walk' ? 68 : 60; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); } if (S.car && S.parked) { const p = S.car.body.translation(), q = S.car.body.rotation(); S.carG.position.set(p.x, p.y, p.z).add(new THREE.Vector3(0, -.62, 0).applyQuaternion(q)); S.carG.quaternion.copy(q); } }
}
const DT = 1 / 60;
function tick(dt) {
  S.t += dt; U.uTime.value = S.t; if (S.live && (S.lvT = (S.lvT || 0) - dt) <= 0) { S.lvT = 5; const n = seoul(); S.hour = n.h; $('hour').value = S.hour; if (n.day !== S.day) { S.day = n.day; atm.hour = -9; } } if (S.clock) { S.hour = (S.hour + dt / 60) % 24; $('hour').value = S.hour; } if (Math.abs(S.hour - (atm.hour ?? -9)) > .004) { atm.setHour(S.hour, S.day); carLights(U.uNight.value); r.toneMappingExposure = lerp(.8, 1.1, U.uNight.value); if (bloom) bloom.strength = lerp(.12, .5, U.uNight.value); $('clock').textContent = `${String(Math.floor(S.hour)).padStart(2, '0')}:${String(Math.floor(S.hour % 1 * 60)).padStart(2, '0')}`; }
  acc = Math.min(acc + dt, .05); while (acc >= DT) { acc -= DT; if (S.mode !== 'intro') { phys.stream(S.pos); phys.lampStep(S.pos, S.mode === 'car' ? S.car : null, scene); control(DT); } const pl = S.mode === 'intro' || S.mode === 'drone' || S.floor > 1 ? null : { x: S.pos.x, y: S.pos.y, z: S.pos.z, half: S.mode === 'car' ? S.car.half : .4 }; traffic.update(DT, S.t, S.pos, pl, S.floor > 1 ? 0 : Q.cars); if (S.mode === 'car') bump(); phys.w.timestep = DT; phys.w.step(); }
  phys.sync(); camera(dt);
  // 타워 1층 자동 진입
  if (S.mode === 'walk') { const dd = tower.near(S.pos); subStep(); if (!S.floor && !S.sub && dd < 62 && S.pos.y < 9 && !tower.xray) { doorAt(0, 0); enterFloor(1); } else if (S.floor === 1 && dd > 80) { tl.drop(); tower.leave(); phys.dropFloor('tower'); S.floor = 0; } storeStep(); tl.update(dt, S); sl.update(dt, S); const lk = (liftCan() || [])[1] || ''; if (lk !== S.lk) { S.lk = lk; if (lk !== 'pick') openLift(false); prompt(); } }
  tower.tick(); retail.tick(); if (spots.n !== U.uNight.value) { spots.night(spots.n = U.uNight.value); garden.night(spots.n); island.night(spots.n); } park.tick(S.t, S.hour); advStep(); adv.tick(S.t); parked ||= new Parked(scene, alley.cars, phys); parked.update(S.pos, !!S.store && S.sf !== 1 || S.floor > 6); bld.sm.emissiveIntensity = U.uNight.value * .9; petalStep(dt); const ind = S.mode === 'walk' && (S.adv && adv.inside(S.pos) || !!S.store && (S.sf !== 1 || retail.inside(S.store, S.pos.x, S.pos.z)) || S.floor > 1 && S.floor < 117 || S.floor === 1 && tower.near(S.pos) < 38); if (ind !== !!atm.ind) atm.inside(ind); land.tick(S.t); street.ticks.forEach(f => f(S.t)); const alt = Math.max(0, cam.position.y - Math.max(0, hgt(cam.position.x, cam.position.z))); forest.update(cam.position, S.mode === 'intro' || alt > 160 ? 1 : Q.near); (far ||= new Far(scene)).update(alt, cam, Q.far);
  const span = clamp(90 + alt * 2.4, 90, 1000), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize().multiplyScalar(span * .62).add(cam.position); f.y = 0; atm.follow(cam, S.mode === 'intro' ? new THREE.Vector3(-40, 0, 40) : S.floor > 1 ? cam.position : f, S.mode === 'intro' ? 700 : span);
  for (let n = Math.ceil(lods.length / 10); n--;) { const [o, m, sh] = lods[lodI = (lodI + 1) % lods.length]; const g = o.boundingSphere || o.geometry.boundingSphere, e = g.center.distanceTo(cam.position) - g.radius; o.visible = e < m && g.radius > e * .0035; if (sh) o.castShadow = e < (m <= 210 ? 24 : 100); }
  headlight(); hud();
}
// 역: 출입구 근처나 지하에 있을 때만 켠다. 계단은 땅이 실제로 뚫려 있어 그대로 걸어 오르내린다
function subStep() {
  if (S.store && S.sf === 0 && S.pos.y > -2.6 && !S.ride && !sl.busy && !retail.inside(S.store, S.pos.x, S.pos.z)) leaveStore();        // 매장을 띄운 채 계단으로 올라갈 때
  const b1 = !!S.store && S.sf === 0, w = S.mode === 'walk' && (!S.store || b1) && S.floor < 2, dw = w ? wellDist(S.pos.x, S.pos.z) : 999; S.sub = w && S.stOn && S.pos.y < -.6 && (S.sub || b1 || !!inWell(S.pos.x, S.pos.z, .3)); const on = w && (S.sub || b1 || dw < 30);
  if (on !== !!S.stOn) { S.stOn = on; if (on) { station.enter(0); phys.interior('sub', stF); } else { station.leave(); phys.dropFloor('sub'); } } if (on) { station.tick(S.t, 1 / 60, S.pos); if (S.sub) linkStep(); }
  const deep = S.sub && S.pos.y < -3.2 && !(dw < 13 && S.pos.y > -9); if (deep !== !!S.deep) { S.deep = deep; deep ? cam.layers.set(1) : (cam.layers.set(0), cam.layers.enable(1)); }
}
// 지하 통로 끝에 있는 매장의 지하 1층을 미리 띄워 문으로 갈아타지 않고 걸어서 들어가게 한다
function linkStep() {
  const x = S.pos.x, z = S.pos.z, in0 = S.store && retail.inside(S.store, x, z); let e = null, m = 1e9, cur = 1e9; for (const q of ENDS) { const d = Math.hypot(q.x - x, q.z - z); if (S.store?.kind === q.kind) cur = Math.min(cur, d); if (d < m) { m = d; e = q; } }
  if (!in0 && !S.ride && !sl.busy && S.pos.y > -9) { if (S.store ? S.store.kind !== e.kind && m < cur - 3 : m < 46) { if (S.store) leaveStore(); enterStore(retail.s.find(s => s.kind === e.kind), 0); } else if (S.store && cur > 60) leaveStore(); }
  const far = in0 && cur > 48; station.grp.visible = !far; station.bd.forEach((b, i) => b.visible = S.store?.kind !== ENDS[i].kind);
  if (!!in0 !== !!S.b1in) { S.b1in = !!in0; if (in0 && !S.ride && !sl.busy) { const D = S.store.D.floors[0]; title(D.n, S.store.D.name + ' · ' + D.t); } }
}
function advStep() { const on = !S.sub && S.mode !== 'intro' && !S.store && S.floor < 2 && S.pos.y > -14 && S.pos.y < 60 && (S.mode === 'walk' ? adv.near(S.pos) : S.mode === 'drone' && adv.dist(S.pos.x, S.pos.z) < 140); if (on && !S.adv) { const f = adv.enter(); phys.interior('adv', f); S.adv = true; } else if (!on && S.adv) { adv.leave(); phys.dropFloor('adv'); S.adv = false; } }
function storeStep() {
  if (S.ride || sl.busy) return; const x = S.pos.x, z = S.pos.z; if (!S.sub && wellDist(x, z) < 10) { if (S.store && S.sf === 1) leaveStore(); return; } if (S.sub) { } else if (!S.store && S.floor < 2 && S.pos.y < 6) { const s = retail.at(x, z, 13); if (s) enterStore(s, 1); } else if (S.store && S.sf === 1) { const s = retail.at(x, z, 4); if (s && s !== S.store) { leaveStore(); enterStore(s, 1); } else if (!retail.inside(S.store, x, z, 24)) leaveStore(); }
  let e = null; if (S.store) for (const q of S.store.escs) if (Math.hypot(q.a[0] - x, q.a[2] - z) < 2.4) e = q; if (e !== nearEsc) { nearEsc = e; prompt(); }
  // 에스컬레이터: 그쪽으로 걸어 들어가면 저절로 탄다
  const vx = x - (S.lx ?? x), vz = z - (S.lz ?? z), v = Math.hypot(vx, vz); S.lx = x; S.lz = z; if (e && v > .004 && v < .5) { const dx = e.b[0] - e.a[0], dz = e.b[2] - e.a[2], l = Math.hypot(dx, dz), al = ((x - e.a[0]) * dx + (z - e.a[2]) * dz) / l, sd = Math.abs((x - e.a[0]) * dz - (z - e.a[2]) * dx) / l; if (sd < .75 && al > -.35 && al < 1.6 && (vx * dx + vz * dz) / (v * l) > .75) startRide(e); }
}
function bump() { const b = S.car.body, v = b.linvel(), p = b.translation(); for (const c of traffic.cars) if (!c.wreck && c.body) { const dx = c.x - p.x, dz = c.z - p.z, D = Math.hypot(dx, dz); if (D > c.T.L / 2 + 3.4 || Math.abs(c.y - p.y) > 2.5) continue; const rv = Math.hypot(v.x - Math.sin(c.h) * c.v, v.z - Math.cos(c.h) * c.v), ap = (v.x * dx + v.z * dz) / D; if (rv > 4 && ap > 2 && D < c.T.L / 2 * Math.abs((dx * Math.sin(c.h) + dz * Math.cos(c.h)) / D) + 3.1) { c.body.setBodyType(phys.R.RigidBodyType.Dynamic, true); c.body.setLinvel({ x: Math.sin(c.h) * c.v, y: 0, z: Math.cos(c.h) * c.v }, true); c.wreck = 14; shake = Math.min(1, rv / 20); thud(rv); } } }
let hl; function headlight() { if (!hl) { hl = new THREE.SpotLight(0xfff3dc, 0, 90, .5, .6, 1.4); scene.add(hl, hl.target); } const on = S.mode === 'car' && U.uNight.value > .3; hl.intensity = on ? 420 : 0; hl.visible = on || U.uNight.value > .3; if (on) { const q = S.car.body.rotation(), p = S.car.body.translation(); hl.position.set(0, .1, 2.3).applyQuaternion(q).add(p); hl.target.position.set(0, -1.1, 20).applyQuaternion(q).add(p); } }
let fN = 0, pv = 0; function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return; tick(dt); if (++fN % (S.mode === 'car' ? Math.max(2, shE - 1) : shE) === 0) r.shadowMap.needsUpdate = true; pre?.step(S.pos); comp ? comp.render() : r.render(scene, cam); if (gov.frame(now - pv)) stage(); pv = now; if (lens) { lens.m.uniforms.t.value = S.t; lens.m.uniforms.nt.value = U.uNight.value; }
  sound();
}
// ---------- 소리 ----------
let ac, eng, eg, hum; function audio() { if (ac) return ac.resume(); try { ac = new AudioContext(); eng = ac.createOscillator(); const e2 = ac.createOscillator(), lp = ac.createBiquadFilter(); eng.type = 'sawtooth'; e2.type = 'square'; lp.frequency.value = 420; eg = ac.createGain(); eg.gain.value = 0; eng.connect(lp); e2.connect(lp); lp.connect(eg).connect(ac.destination); eng.start(); e2.start(); eng.b = e2; eng.lp = lp; const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), c = n.getChannelData(0); let q = 0; for (let i = 0; i < c.length; i++) { q = q * .985 + (Math.random() * 2 - 1) * .015; c[i] = q * 5; } const s = ac.createBufferSource(); s.buffer = n; s.loop = true; hum = ac.createGain(); hum.gain.value = .05; s.connect(hum).connect(ac.destination); s.start(); audio.n = n; } catch { ac = null; } }
function sound() { if (!ac) return; const on = S.mode === 'car' && !S.mute, v = on ? Math.abs(S.car.speed) : 0, g = v < 9 ? v / 9 : v < 18 ? (v - 5) / 13 : v < 30 ? (v - 11) / 19 : (v - 18) / 30, f = 38 + g * 78; eng.frequency.setTargetAtTime(f, ac.currentTime, .06); eng.b.frequency.setTargetAtTime(f * .5, ac.currentTime, .06); eng.lp.frequency.setTargetAtTime(240 + g * 700, ac.currentTime, .06); eg.gain.setTargetAtTime(on ? .028 + g * .022 : 0, ac.currentTime, .1); hum.gain.setTargetAtTime(S.mute ? 0 : S.floor > 1 ? .015 : .05 + v * .003, ac.currentTime, .3); }
function thud(v) { if (!ac || S.mute) return; const s = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(); s.buffer = audio.n; l.frequency.value = 900; g.gain.setValueAtTime(Math.min(1.2, v / 14), ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .4); s.connect(l).connect(g).connect(ac.destination); s.start(0, Math.random() * 2, .5); }
// ---------- 화면 표시 ----------
let mapC; const MS = .5; function makeMap() {
  mapC = document.createElement('canvas'); mapC.width = (M.x1 - M.x0) * MS; mapC.height = (M.z1 - M.z0) * MS; const g = mapC.getContext('2d'); g.scale(MS, MS); g.translate(-M.x0, -M.z0); g.fillStyle = '#2b3136'; g.fillRect(M.x0, M.z0, 9e3, 9e3); g.fillStyle = '#2f6f93'; for (const [, v, ix] of d.water) { g.beginPath(); for (let k = 0; k < ix.length; k += 3) { for (let q = 0; q < 3; q++) g[q ? 'lineTo' : 'moveTo'](v[2 * ix[k + q]] / 100, v[2 * ix[k + q] + 1] / 100); g.closePath(); } g.fill(); g.strokeStyle = '#2f6f93'; g.lineWidth = 1; g.stroke(); }
  g.fillStyle = '#454d54'; for (const b of [...bld.all, { R: [RING] }, ...retail.s.map(s => ({ R: [s.r] }))]) { g.beginPath(); b.R[0].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.fill(); } g.lineCap = g.lineJoin = 'round'; for (const e of [...traffic.E].sort((a, b) => b.c - a.c)) { g.strokeStyle = e.c <= 1 ? '#f0c65a' : e.c <= 3 ? '#e8eaec' : '#7c868e'; g.lineWidth = e.c <= 3 ? Math.max(8, e.w) : 4; g.beginPath(); for (let k = 0; k < e.p.length; k += 3) g[k ? 'lineTo' : 'moveTo'](e.p[k], e.p[k + 2]); g.stroke(); } g.fillStyle = '#ff5a4d'; g.beginPath(); g.arc(TC[0], TC[1], 22, 0, 7); g.fill();
  for (const [n, x, z, l] of STN) { l.forEach((q, i) => { const u = x + (i - (l.length - 1) / 2) * 34; g.fillStyle = '#fff'; g.beginPath(); g.arc(u, z, 19, 0, 7); g.fill(); g.fillStyle = LINE[q]; g.beginPath(); g.arc(u, z, 16, 0, 7); g.fill(); }); } for (const p of d.props) if (p[0] === 'subway') { g.fillStyle = '#f7c51e'; g.fillRect(p[1] - 5, p[3] - 5, 10, 10); }
  const b = $('big'), bw = 1144; b.width = bw; b.height = bw * mapC.height / mapC.width; const c = b.getContext('2d'); c.drawImage(mapC, 0, 0, b.width, b.height); c.font = '700 17px "IBM Plex Sans KR","Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#14181b'; for (const [n, x, z] of STN) { const u = (x - M.x0) / (M.x1 - M.x0) * b.width, v = (z - M.z0) / (M.z1 - M.z0) * b.height; c.strokeText(n, u, v - 11); c.fillStyle = '#fff'; c.fillText(n, u, v - 11); } b.onclick = e => { const q = b.getBoundingClientRect(), x = lerp(M.x0, M.x1, (e.clientX - q.left) / q.width), z = lerp(M.z0, M.z1, (e.clientY - q.top) / q.height); goTo(clamp(x, M.x0 + 40, M.x1 - 40), clamp(z, M.z0 + 40, M.z1 - 40), S.yaw); };
}
let hudT = 0; function hud() {
  if (S.mode === 'intro' || ++hudT % 4) return; const m = $('mini'), g = m.getContext('2d'), w = m.width, z = S.mode === 'car' ? 1.0 : S.mode === 'drone' ? .55 : 1.7; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b3136'; g.fillRect(0, 0, w, w); g.translate(w / 2, w * .6); g.rotate(S.yaw + Math.PI); g.scale(z / MS, z / MS); g.drawImage(mapC, -(S.pos.x - M.x0) * MS, -(S.pos.z - M.z0) * MS); g.setTransform(1, 0, 0, 1, w / 2, w * .6); g.fillStyle = '#fff'; g.strokeStyle = '#14181b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill();
  if (S.mode === 'car') $('spd').textContent = Math.round(Math.abs(S.car.speed) * 3.6); if (hudT % 24 === 0) { const n = traffic.nearest(S.pos.x, S.pos.z, 7), b = S.mode !== 'drone' && inBldNear(); $('road').textContent = S.sub && !(S.store && retail.inside(S.store, S.pos.x, S.pos.z)) ? '잠실역 ' + (S.pos.y < -15 ? '8호선 승강장' : S.pos.y < -8 ? '2호선 승강장' : '지하 대합실') : S.adv && adv.inside(S.pos) ? '롯데월드 어드벤처' : S.store && (S.sf !== 1 || retail.inside(S.store, S.pos.x, S.pos.z)) ? `${S.store.D.sign} ${S.store.D.floors[S.sf].n} ${S.store.D.floors[S.sf].t}` : S.floor > 1 ? `롯데월드타워 ${S.floor}층` : S.floor === 1 && tower.near(S.pos) < 42 ? '롯데월드타워 로비' : (n && n[2] < 45 && n[0].name) || b || area(); prompt(); }
}
const inBldNear = () => { for (const b of bld.chunks.get(Math.floor(S.pos.x / 52) + ',' + Math.floor(S.pos.z / 52)) || []) if (b.name) return b.name; }; const area = () => { let q = '잠실', m = 420; for (const p of d.meta.places) { const k = Math.hypot(p[1] - S.pos.x, p[2] - S.pos.z); if (k < m) { m = k; q = p[0]; } } return q; };
function prompt() { let t = ''; if (S.mode === 'walk') { if (S.ride) t = ''; else if (nearEsc) t = `에스컬레이터 ${nearEsc.d > 0 ? '올라가기' : '내려가기'} (${S.store.D.floors[nearEsc.to].n})`; else if (S.lk) t = { call: '승강기 부르기', pick: '층 고르기', wait: '' }[S.lk]; else if (!S.floor || S.floor === 1) { const own = S.car && Math.hypot(S.car.body.translation().x - S.pos.x, S.car.body.translation().z - S.pos.z) < 4.2; if (own || traffic.cars.some(c => Math.hypot(c.x - S.pos.x, c.z - S.pos.z) < 4.2)) t = '차 타기'; } } $('act').hidden = !t; $('act').textContent = t ? (touch ? t : 'E  ' + t) : ''; }
let tt; const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2600); }; let ttm; const title = (a, b) => { $('ttl').querySelector('b').textContent = a; $('ttl').querySelector('span').textContent = b; $('ttl').classList.add('on'); clearTimeout(ttm); ttm = setTimeout(() => $('ttl').classList.remove('on'), 3600); }; const fade = (ms = 260) => { $('fade').classList.add('on'); setTimeout(() => $('fade').classList.remove('on'), ms); };
const closePanels = () => { for (const i of ['pmap', 'pset', 'lift']) $(i).hidden = true; }, panel = i => { const o = $(i).hidden; closePanels(); $(i).hidden = !o; if (o) document.exitPointerLock?.(); };
function fillLift() {
  const l = S.lf, tw = l === tl, cur = l?.site?.cur, z = n => zoneOf(n), row = (n, a, b, c) => `<button data-f="${n}" style="--c:${c}"${n === cur ? ' disabled' : ''}><b>${a}</b>${b}${n === cur ? ' (지금 이 층)' : ''}</button>`; $('fl-go').hidden = !tw; if (!l?.site) return;
  $('lift-z').innerHTML = tw ? [123, 122, 121, 120, 119, 118, 117, 101, 81, 79, 1].map(n => row(n, n + '층', SPECIAL[n] || z(n).n, z(n).c)).join('') : S.store.D.floors.map((f, i) => row(i, f.n, f.t, S.store.kind === 'dept' ? '#ff5a4d' : S.store.kind === 'mall' ? '#5ab0e6' : '#d2b27a')).reverse().join('');
}
function setupUI() {
  for (const [n] of STN.slice(1)) { const p = d.props.find(q => q[0] === 'subway' && q[5] === n); if (p) PLACES.push([n, p[1] - Math.sin(p[4]) * 13, p[3] - Math.cos(p[4]) * 13, p[4]]); }
  $('places').innerHTML = PLACES.map((p, i) => `<button data-p="${i}">${p[0]}</button>`).join('') + '<button data-sky>롯데월드타워 승강기 앞</button>'; $('places').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('sky' in b.dataset) { closePanels(); setMode('walk'); goTo(TC[0] + 9 * Math.cos(LROT), TC[1] - 9 * Math.sin(LROT), LROT - Math.PI / 2); title('롯데월드타워 1층', '승강기를 불러 서울스카이와 시그니엘로 올라가세요'); } else { const p = PLACES[b.dataset.p]; goTo(p[1], p[2], p[3]); title(p[0], '서울 송파구'); } };
  $('lift').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { S.lf.go(+b.dataset.f); openLift(false); } }; $('fl-go').onsubmit = e => { e.preventDefault(); S.lf?.go(clamp(Math.round(+$('fl').value || 1), 1, 123)); openLift(false); };
  $('zones').innerHTML = [...ZONES].reverse().map(z => `<li style="--c:${z.c};flex:${Math.max(2.4, z.b - z.a + 1)}"><b>${z.a === z.b ? z.a : z.a + '–' + z.b}F</b> ${z.n}</li>`).join('');
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { audio(); closePanels(); const m = b.dataset.m; if (S.mode === 'intro') { S.pos.set(-178, 1.2, -112); S.yaw = .9; S.pitch = .1; if (m === 'drone') { S.pos.set(-330, 60, 420); look(TC[0], 170, TC[1]); } else unstick(); } if (m !== S.mode) setMode(m); if (S.floor === 1 && m === 'car') exitTower(); });
  $('b-map').onclick = () => panel('pmap'); $('b-set').onclick = () => panel('pset'); $('b-x').onclick = () => { closePanels(); toggleX(); }; document.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanels); $('act').onclick = interact;
  $('hour').oninput = e => { S.hour = +e.target.value; setLive(false); }; const setLive = v => { S.live = v; S.lvT = 0; $('live').checked = v; if (v) { S.clock = $('run').checked = false; S.day = seoul().day; pick(seasonOf(S.day)); } }, pick = k => { $('sea').value = k; if (k === S.season) return; S.season = k; forest.setSeason(k); atm.hour = -9; }; $('live').onchange = e => setLive(e.target.checked); $('sea').innerHTML = Object.entries(SEASON).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join(''); $('sea').value = S.season; $('sea').onchange = e => { S.live = false; $('live').checked = false; S.day = SEASON[e.target.value].day; pick(e.target.value); }; $('run').onchange = e => { S.clock = e.target.checked; if (S.clock) setLive(false); }; $('mute').onchange = e => S.mute = !e.target.checked; $('q').innerHTML = Object.entries(QUAL).map(([k, v]) => `<option value="${k}"${k === qk ? ' selected' : ''}>${v.n}</option>`).join(''); $('q').onchange = e => { try { localStorage.setItem('jamsil-q', e.target.value); } catch { } Q = QUAL[qk = e.target.value]; scaleQ = gov.k = gov.cap = 1; atm.shadow(Q.sh); resize(); if (bloom) bloom.strength = lerp(.12, .5, U.uNight.value); };
  addEventListener('resize', resize); addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName) && e.code !== 'Escape') return; if (S.mode !== 'intro' && /^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat) return; K[e.code] = 1; if (e.code === 'KeyE' && S.mode !== 'drone') interact(); if (e.code === 'KeyC') S.cam ^= 1; if (e.code === 'KeyM') panel('pmap'); if (e.code === 'KeyR' && S.mode === 'car') flip(); if (e.code === 'Escape') closePanels(); }); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  const v = $('view'), turn = (dx, dy, s) => { if (S.mode === 'intro') return; if (S.mode === 'car') { S.camA -= dx * s; S.lookT = 1.6; } else S.yaw -= dx * s; S.pitch = clamp(S.pitch - dy * s, -1.45, 1.45); };
  v.addEventListener('click', () => { if (!touch && S.mode !== 'intro') { closePanels(); try { v.requestPointerLock?.()?.catch?.(() => { }); } catch { } } }); document.addEventListener('mousemove', e => { if (document.pointerLockElement === v || (e.buttons & 1 && e.target === v)) turn(e.movementX, e.movementY, .0022); });
  let lt = null; v.addEventListener('touchstart', e => { audio(); for (const t of e.changedTouches) if (!lt) lt = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true }); v.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (lt?.id === t.identifier) { turn(t.clientX - lt.x, t.clientY - lt.y, .005); lt.x = t.clientX; lt.y = t.clientY; } }, { passive: false }); for (const n of ['touchend', 'touchcancel']) v.addEventListener(n, e => { for (const t of e.changedTouches) if (lt?.id === t.identifier) lt = null; });
  const st = $('stick'), kn = st.firstElementChild; let sid = null; const mv = e => { const q = st.getBoundingClientRect(); let x = (e.clientX - q.left - q.width / 2) / (q.width / 2), y = (e.clientY - q.top - q.height / 2) / (q.height / 2), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } In.mx = x; In.my = S.mode === 'car' ? 0 : -y; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; st.onpointerdown = e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }; st.onpointermove = e => e.pointerId === sid && mv(e); st.onpointerup = st.onpointercancel = () => { sid = null; In.mx = In.my = 0; kn.style.transform = ''; };
  const hold = (id, f) => { const b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); f(1); }; b.onpointerup = b.onpointercancel = () => f(0); b.oncontextmenu = e => e.preventDefault(); }; hold('gas', v2 => In.gas = v2); hold('brk', v2 => In.gas = -v2); hold('hnd', v2 => In.hand = !!v2);
  document.body.classList.toggle('touch', touch); $('hour').value = S.hour;
}
function flip() { const b = S.car.body, p = b.translation(), h = heading(); b.setTranslation({ x: p.x, y: p.y + 1, z: p.z }, true); b.setRotation({ x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
boot().catch(e => { console.error(e); say('맵을 불러오지 못했어요. 새로고침해 주세요. (' + e.message + ')'); });
window.jamsil = { get lifts() { return { t: tl, s: sl }; }, S, K, In, get x() { return { scene, cam, r, tower, phys, traffic, atm, bld, comp, forest, street, land }; }, setMode, ride, goTo, goStore, startRide, enterStore, get retail() { return retail; }, get adv() { return adv; }, get station() { return station; }, lods, gov, toggleX, tick, look, interact, render: () => { r.shadowMap.needsUpdate = true; comp ? comp.render() : r.render(scene, cam); } };
