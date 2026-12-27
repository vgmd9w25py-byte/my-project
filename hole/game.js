'use strict';
// 꿀꺽 시티 — 실제 도시 지도 위에서 구멍으로 도시를 삼키는 게임. 화면은 Three.js r128.
// maps.js: 모형과 색, cities/*.js: 실제 지도, tools/: 지도 만드는 도구

/* ---------- 조절값 ---------- */
let HALF = 270;                                  // 맵 반지름 (지도마다 다름)
const MAXH = 10, CELL = 24, CITY = {};           // 최대 구멍 수, 격자 한 칸, 불러온 지도
const RADII  = [1, 1.35, 1.8, 2.4, 3.1, 3.9, 4.8, 5.8, 6.9, 8.1, 9.6, 11.6, 13.6];      // 레벨별 구멍 크기
const LEVELS = [0, 10, 28, 60, 110, 190, 310, 480, 700, 1000, 1400, 2100, 3100];        // 레벨별 필요 점수
const MODES = {
  classic: {name: '2분 대결', time: 120, bots: 8, respawn: true,  desc: '2분 동안 가장 많이 삼키면 승리. 먹혀도 다시 나와요.'},
  battle:  {name: '생존전',   time: 180, bots: 8, respawn: false, desc: '먹히면 끝. 마지막까지 남은 구멍이 이겨요.'},
  relax:   {name: '느긋하게', time: Infinity, bots: 0, respawn: false, desc: '시간 제한도 상대도 없어요. 도시는 계속 다시 채워져요.'},
  solo:    {name: '혼자 싹쓸이', time: 120, bots: 0, respawn: false, desc: '방해꾼 없이 2분 안에 도시를 몇 %나 비울까요?'},
};
const DIFF = {                                   // 상대 속도, 나를 쫓을 확률, 코인 배율
  easy: {name: '쉬움', skill: [.45, .6], hunt: .15, coin: .8}, normal: {name: '보통', skill: [.62, .78], hunt: .4, coin: 1}, hard: {name: '어려움', skill: [.8, .98], hunt: .75, coin: 1.4},
};
const UPS = {
  size:  {name: '시작 크기', desc: '더 큰 구멍으로 출발', max: 4, cost: 120},
  speed: {name: '이동 속도', desc: '한 단계마다 5% 빠르게', max: 6, cost: 70},
  boost: {name: '부스터 시간', desc: '한 단계마다 1.5초 길게', max: 5, cost: 60},
};
const BOOST = {
  magnet: {name: '자석', color: '#ff5470', time: 7}, speed: {name: '번개', color: '#ffd23f', time: 7},
  big: {name: '왕구멍', color: '#a56bff', time: 7}, freeze: {name: '얼음', color: '#8fe6ff', time: 4},
};
const SKINS = ['#ff5470', '#ffd23f', '#35c3d6', '#7ed957', '#a56bff', '#ff9345'];
const RIVALS = [...SKINS, '#ffffff', '#3a86ff', '#ff8fc7', '#2f8f62'];
const NAMES = ['두부', '감자튀김', '블랙홀러', '먹깨비', '호떡왕', '배고파요', '라면요정', '구멍난양말', '콩이', '대식가', '심야야식', '도넛'];

/* ---------- 도우미 ---------- */
const $ = id => document.getElementById(id);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('gulp-' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('gulp-' + k, JSON.stringify(v)); } catch {} };

/* ---------- 내 기록: 이 기기와 (가능하면) 내 계정 저장소에 함께 보관 ---------- */
const P = {rev: 0, name: '나', coins: 0, up: {size: 0, speed: 0, boost: 0}, best: {}, skin: SKINS[0], mode: 'classic', map: 'seoul', diff: 'normal', eco: false, music: true, games: 0, wins: 0};
function adopt(d) {
  if (!d || typeof d !== 'object') return;
  for (const k of ['rev', 'coins', 'games', 'wins']) if (Number.isFinite(d[k])) P[k] = Math.max(0, d[k]);
  P.eco = d.eco === true; P.music = d.music !== false;
  if (typeof d.name === 'string') P.name = d.name.slice(0, 8);
  if (MODES[d.mode]) P.mode = d.mode; if (MAPS[d.map]) P.map = d.map; if (DIFF[d.diff]) P.diff = d.diff; if (SKINS.includes(d.skin)) P.skin = d.skin;
  for (const k in UPS) P.up[k] = clamp(d.up?.[k] | 0, 0, UPS[k].max);
  for (const k in d.best || {}) if (Number.isFinite(d.best[k])) P.best[MODES[k] ? 'city-' + k : k] = d.best[k];   // 맵이 하나일 때의 기록은 도시 기록으로
}
adopt(load('me', null));
let cloud = null, saveT = 0, busy = false, again = false;
function keep() { P.rev++; save('me', P); clearTimeout(saveT); saveT = setTimeout(push, 800); }
async function push() {
  if (!cloud) return; if (busy) { again = true; return; }
  busy = true; try { await cloud.set(JSON.parse(JSON.stringify(P))); } catch (e) { console.warn('저장 실패', e); }
  busy = false; if (again) { again = false; push(); }
}
(async () => {
  try {
    const db = await window.claude?.use?.('db'); if (!db) return;
    const doc = db.doc('me/save'), snap = await doc.get();
    if (snap.metadata?.fromCache) return;          // 확실히 읽었을 때만 덮어쓴다
    const d = snap.exists ? snap.data() : null;
    if (d && d.rev > P.rev) { const was = P.map; adopt(d); save('me', P); if (!G.on && !G.over && scene) was === P.map ? menu() : setup('classic', false); }
    cloud = doc; if (!d || d.rev < P.rev) push();
  } catch (e) { console.warn('계정 저장소를 쓸 수 없어요', e); }
})();

/* ---------- 소리: 모두 코드로 만든다 (음원 파일 없음) ---------- */
let AC = null, bus = null, musicBus = null, noiseBuf = null, muted = load('muted', false), lastPop = 0, silent = null;
function wakeAudio() {
  try {
    if (!AC) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // 아이폰 무음 스위치가 켜져 있어도 들리게
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const comp = AC.createDynamicsCompressor(); comp.connect(AC.destination);
      bus = AC.createGain(); bus.gain.value = 1.3; bus.connect(comp);
      musicBus = AC.createGain(); musicBus.gain.value = .5; musicBus.connect(comp);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (!navigator.audioSession && !silent) {      // 구형 아이폰용: 소리 없는 음원을 틀어 두면 무음 스위치의 영향을 받지 않는다
      const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      silent = new Audio(URL.createObjectURL(new Blob([b], {type: 'audio/wav'}))); silent.loop = true;
    }
    if (silent && !muted) silent.play().catch(() => {});
    if (AC.state !== 'running') AC.resume().catch(() => {});
  } catch (e) { console.warn('소리를 켤 수 없어요', e); }
}
const audible = () => !muted && AC && AC.state === 'running';
function tone(f0, f1, dur, vol, type = 'sine', delay = 0, out = bus, at = 0) {
  if (!audible()) return;
  const t = at || AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol, f, type = 'lowpass', at = 0, out = bus) {
  if (!audible()) return;
  const t = at || AC.currentTime, s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; q.type = type; q.frequency.setValueAtTime(f, t); if (type === 'lowpass') q.frequency.exponentialRampToValueAtTime(Math.max(60, f * .2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(q).connect(g).connect(out); s.start(t, Math.random() * .4, dur + .02);
}
function eatSound(t) {                              // 삼킨 물건마다 다른 소리
  const n = performance.now(), big = t.fit > 1.8; if (n - lastPop < (big ? 60 : 45)) return; lastPop = n;
  window.buzz?.(t.fit > 3 ? 'HEAVY' : t.fit > 1 ? 'MEDIUM' : 'LIGHT');         // 아이폰 앱에서만 진동
  if (/^(car|taxi|van|bus|ddbus)$/.test(t.name)) { tone(415, 400, .16, .1, 'square'); tone(523, 505, .16, .08, 'square'); tone(240, 80, .25, .22, 'sine', .08); }
  else if (/^(person|guard)$/.test(t.name)) tone(rnd(620, 820), rnd(300, 380), .17, .2, 'triangle');
  else if (/tree|pine|poplar|cypress|bush|flower/.test(t.name)) { noise(.14, .16, 2600, 'bandpass'); tone(520, 210, .12, .16); }
  else if (big) { noise(.3 + Math.min(.5, t.h * .02), Math.min(.6, .22 + t.fit * .04), 900); tone(150 - t.fit * 5, 42, .4, .4, 'sine'); }
  else tone(620 / (1 + t.fit * .5), 240 / (1 + t.fit * .5), .13, .22);
}
/* 배경음악: 도시마다 다른 음계와 빠르기 */
let beat = 0, beatAt = 0, tune = [];
function startMusic() {
  const m = MAPS[P.map]; beat = 0; beatAt = 0; tune = [];
  for (let i = 0; i < 32; i++) tune.push(i % 2 && Math.random() < .55 || Math.random() < .18 ? null : i >= 16 && i < 28 ? tune[i - 16] : pick(m.notes) + (Math.random() < .3 ? 12 : 0));
}
setInterval(() => {
  if (!audible() || !P.music || !G.on || G.paused) { beatAt = 0; return; }
  const m = MAPS[P.map], len = 60 / m.bpm / 2 * (G.left < 15 ? .8 : 1);          // 끝나갈 때 빨라진다
  if (!beatAt) beatAt = AC.currentTime + .05;
  while (beatAt < AC.currentTime + .3) {
    const i = beat % 32, hz = n => 220 * Math.pow(2, n / 12), root = [0, 0, m.notes[3] - 12, m.notes[2] - 12][(beat / 8 | 0) % 4];
    if (tune[i] != null) { tone(hz(tune[i] + 12), hz(tune[i] + 12), .22, .16, 'triangle', 0, musicBus, beatAt); tone(hz(tune[i] + 24), hz(tune[i] + 24), .1, .035, 'square', 0, musicBus, beatAt); }
    if (i % 4 === 0 || i % 8 === 6) tone(hz(root - 12), hz(root - 12), .3, .3, 'triangle', 0, musicBus, beatAt);
    if (i % 4 === 0) tone(130, 45, .12, .34, 'sine', 0, musicBus, beatAt); if (i % 4 === 2) noise(.07, .12, 1800, 'highpass', beatAt, musicBus); if (i % 2) noise(.03, .05, 6000, 'highpass', beatAt, musicBus);
    beatAt += len; beat++;
  }
}, 90);

/* ---------- 모형 만들기: 색칠한 도형들을 한 덩어리로 합친다 ---------- */
const box = (c, w, h, d, x = 0, y = 0, z = 0, ry = 0) => ({g: new THREE.BoxGeometry(w, h, d), c, x, y: y + h / 2, z, ry});
const cyl = (c, r1, r2, h, x = 0, y = 0, z = 0, n = 10) => ({g: new THREE.CylinderGeometry(r1, r2, h, n), c, x, y: y + h / 2, z});
const ball = (c, r, x = 0, y = 0, z = 0, sy = 1) => ({g: new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1), c, x, y, z});
const wheel = (r, w, x, z) => ({g: new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2), c: '#2b2740', x, y: r, z});
const roof = (c, w, h, d, y) => {                // 박공지붕
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h);
  return {g: new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}).translate(0, 0, -d / 2), c, x: 0, y, z: 0};
};
function merge(parts) {
  const pos = [], nor = [], col = [], C = new THREE.Color();
  for (const p of parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g;
    if (p.ry) g.rotateY(p.ry);
    g.translate(p.x, p.y, p.z);
    const a = g.attributes.position.array, n = g.attributes.normal.array; C.set(p.c);
    for (let i = 0; i < a.length; i += 3) {
      pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(C.r, C.g, C.b);
    }
    p.g.dispose(); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
function tower(c, w, h, trim, glass) {            // 남·동·서쪽에 창문을 낸 건물
  const p = [box(c, w, h, w), box(trim, w + .5, .5, w + .5, 0, h), box(trim, w + .3, 1.6, w + .3), box('#fff6e4', w * .3, .9, w * .3, w * .18, h + .5, -w * .1), box('#8d8aa6', .8, .7, .8, -w * .25, h + .5, w * .2)];
  const n = Math.max(2, Math.round(w / 2)), s = w / n;
  for (let y = 2.3; y < h - 1; y += 1.9) for (let i = 0; i < n; i++) {
    const u = -w / 2 + s * (i + .5), g = (i * 7 + (y * 10 | 0)) % 5 ? glass : '#ffe9a0';
    p.push(box(g, s * .6, 1.1, .1, u, y, w / 2), box(g, .1, 1.1, s * .6, w / 2, y, u), box(g, .1, 1.1, s * .6, -w / 2, y, u));
  }
  p.push(box('#4b3f72', w * .26, 1.4, .3, 0, 0, w / 2 + .1));
  return p;
}

// T[이름] = {fit: 삼키는 데 필요한 구멍 크기, h: 높이, pts: 점수, geos: 색깔별 모형}
const T = {};
function def(name, fit, h, pts, variants, make) { T[name] = {name, fit, h, pts, geos: variants.map(v => merge(make(v)))}; }
function defineTypes() {
  def('cone', .3, .8, 1, [0], () => [box('#ff7a3c', .6, .1, .6), cyl('#ff7a3c', .06, .22, .7, 0, .1), cyl('#fff', .13, .17, .16, 0, .38)]);
  def('flower', .25, .6, 1, ['#ff6f91', '#ffd23f', '#b47cff', '#ffffff'], c => [cyl('#4fae5b', .04, .05, .4, 0, 0, 0, 5), ball(c, .2, 0, .5, 0, .7), ball('#ff9f1c', .09, 0, .62, .05)]);
  def('person', .32, 1.5, 1, ['#ff5470', '#3a86ff', '#ffbe0b', '#8ac926', '#9b5de5', '#fb8500'], c => [box('#3d3a5c', .16, .5, .2, -.11), box('#3d3a5c', .16, .5, .2, .11), box(c, .5, .6, .3, 0, .48), box('#ffd1a6', .12, .5, .16, -.32, .52), box('#ffd1a6', .12, .5, .16, .32, .52), ball('#ffd1a6', .25, 0, 1.3), ball('#4a2f27', .26, 0, 1.4, -.06, .7)]);
  def('hydrant', .32, .9, 1, [0], () => [cyl('#e63946', .2, .24, .65), ball('#e63946', .21, 0, .7), cyl('#ffd23f', .08, .08, .15, 0, .85, 0, 6), box('#ffd23f', .62, .16, .16, 0, .38)]);
  def('bin', .4, 1, 1, ['#2a9d8f', '#5b6ee1'], c => [cyl(c, .34, .27, .8), cyl('#ffffff', .37, .37, .13, 0, .8)]);
  def('bush', .5, .8, 1, ['#57b65f', '#6fcf6a'], c => [ball(c, .5, 0, .35, 0, .85), ball(c, .36, .36, .28, .1), ball(c, .34, -.34, .27, -.06)]);
  def('mail', .4, 1.3, 1, [0], () => [box('#e63946', .6, .9, .5, 0, .25), box('#b5232f', .4, .1, .06, 0, .85, .25), box('#4b3f72', .2, .3, .2)]);
  def('bench', .75, .9, 2, [0], () => [box('#c97b48', 1.7, .12, .6, 0, .42), box('#c97b48', 1.7, .45, .1, 0, .55, -.28), box('#5b5674', .12, .42, .5, -.65), box('#5b5674', .12, .42, .5, .65)]);
  def('bike', .65, 1, 2, ['#ff5470', '#35c3d6'], c => [{...wheel(.35, .06, 0, .5)}, {...wheel(.35, .06, 0, -.5)}, box(c, .08, .1, 1, 0, .5), box(c, .07, .5, .07, 0, .4, -.25), box(c, .07, .6, .07, 0, .4, .42), box('#2b2740', .5, .07, .07, 0, 1, .42), box('#2b2740', .18, .08, .32, 0, .9, -.25)]);
  def('sign', .4, 2.4, 2, ['#3a86ff', '#ff5470'], c => [cyl('#cfd2e0', .06, .06, 2, 0, 0, 0, 6), box(c, .8, .8, .1, 0, 1.6), box('#fff', .5, .16, .12, 0, 1.92)]);
  def('lamp', .45, 4.4, 2, [0], () => [cyl('#4b3f72', .08, .16, 4, 0, 0, 0, 7), box('#4b3f72', 1.1, .12, .14, .45, 4), box('#fff3b0', .55, .16, .32, .8, 3.88)]);
  def('light', .5, 4, 2, [0], () => [cyl('#4b3f72', .1, .14, 3, 0, 0, 0, 7), box('#2b2740', .5, 1.5, .4, 0, 2.6), ball('#ff4d4d', .16, 0, 3.8, .2), ball('#ffd23f', .16, 0, 3.35, .2), ball('#5be37d', .16, 0, 2.9, .2)]);
  def('tree', .85, 3.4, 3, ['#4fb35c', '#6cc761', '#3fa37a', '#ffa9c6'], c => [cyl('#9a6240', .17, .24, 1.3, 0, 0, 0, 7), ball(c, 1, 0, 2.1), ball(c, .7, .4, 2.8, .1), ball(c, .6, -.5, 2.4, .35)]);
  def('pine', .9, 4.2, 3, [0], () => [cyl('#8a5638', .16, .2, .8, 0, 0, 0, 7), cyl('#2f8f62', .5, 1.2, 1.4, 0, .7, 0, 8), cyl('#38a06e', .3, .95, 1.3, 0, 1.7, 0, 8), cyl('#45b37c', 0, .65, 1.3, 0, 2.7, 0, 8)]);
  def('table', 1.05, 2.4, 3, ['#ff5470', '#ffd23f', '#35c3d6'], c => [cyl('#fff', .65, .65, .1, 0, .75), cyl('#cfd2e0', .06, .06, 2.1, 0, 0, 0, 6), cyl(c, .06, 1.25, .6, 0, 1.9, 0, 8), box('#fff', .4, .45, .4, .95), box('#fff', .4, .45, .4, -.95)]);
  def('vend', .7, 2, 3, ['#e63946', '#3a86ff'], c => [box(c, 1.1, 2, .8), box('#dff6ff', .7, 1, .06, -.12, .8, .4), box('#2b2740', .7, .25, .06, -.12, .25, .4)]);
  def('car', 1.3, 1.5, 6, ['#ff5470', '#ffd23f', '#3a86ff', '#ffffff', '#2ec4b6', '#ff9345'], c => [box(c, 1.8, .6, 3.7, 0, .32), box(c, 1.55, .15, 1.8, 0, 1.37, -.15), box('#39406b', 1.6, .5, 2, 0, .9, -.15), box('#fff6c2', .4, .2, .06, -.6, .6, 1.85), box('#fff6c2', .4, .2, .06, .6, .6, 1.85), box('#c1121f', 1.4, .16, .06, 0, .62, -1.86), wheel(.36, .3, -.85, 1.15), wheel(.36, .3, .85, 1.15), wheel(.36, .3, -.85, -1.15), wheel(.36, .3, .85, -1.15)]);
  def('van', 1.65, 2.3, 9, ['#ffffff', '#ffb703', '#90dbf4'], c => [box(c, 2, 1.7, 3.4, 0, .4, -.6), box(c, 2, .8, 1.3, 0, .4, 1.6), box('#39406b', 1.85, .75, 1.05, 0, 1.2, 1.5), box('#ff5470', 2.04, .28, 3, 0, 1, -.6), wheel(.42, .32, -.95, 1.4), wheel(.42, .32, .95, 1.4), wheel(.42, .32, -.95, -1.4), wheel(.42, .32, .95, -1.4)]);
  def('kiosk', 1.75, 2.9, 9, ['#ff5470', '#35c3d6'], c => { const p = [box('#fff6e4', 2.6, 2.2, 2), box('#4b3f72', 1.9, .8, .1, 0, 1.1, 1), box('#c97b48', 2.3, .12, .5, 0, 1, 1.1)]; for (let i = 0; i < 6; i++) p.push(box(i % 2 ? '#fff' : c, .5, .2, 3, -1.25 + i * .5, 2.2, .3)); return p; });
  def('fountain', 2.7, 2.6, 14, [0], () => [cyl('#e9e2f5', 2.6, 2.7, .6, 0, 0, 0, 20), cyl('#5fd6ea', 2.3, 2.3, .08, 0, .57, 0, 20), cyl('#e9e2f5', .3, .5, 1.6, 0, .4), cyl('#e9e2f5', 1.1, .3, .4, 0, 1.6, 0, 14), cyl('#a8f0fb', .95, .95, .08, 0, 1.95, 0, 14), cyl('#d8fbff', .05, .3, .7, 0, 2, 0, 8)]);
  def('bus', 2.5, 3, 18, ['#3a86ff', '#7ed957'], c => { const p = [box(c, 2.4, 1.3, 7.6, 0, .45), box('#39406b', 2.42, .8, 7.3, 0, 1.7), box('#fff', 2.4, .3, 7.6, 0, 2.5), box('#fff6c2', 1.8, .22, .08, 0, .8, 3.8)]; for (const z of [2.4, -2.4]) for (const x of [-1.15, 1.15]) p.push(wheel(.48, .35, x, z)); for (let i = 0; i < 5; i++) p.push(box('#fff', 2.46, .8, .14, 0, 1.7, -2.8 + i * 1.4)); return p; });
  def('goal', 1.9, 2, 6, [0], () => [box('#fff', .14, 2, .14, -1.8), box('#fff', .14, 2, .14, 1.8), box('#fff', 3.74, .14, .14, 0, 1.9), box('#dfe6ee', 3.6, .08, 1, 0, .02, -.5)]);
  def('house', 3.3, 6, 24, [['#ffe3b8', '#e2574c'], ['#fff', '#3d7ea6'], ['#ffc9d4', '#7d5ba6'], ['#c9f0e4', '#e98a3a']], ([w, r]) => [box(w, 5.4, 3.3, 5), roof(r, 6.4, 2.4, 5.8, 3.3), box('#c65b4b', .7, 1.5, .7, 1.5, 4.3, -1), box('#7a4a34', 1, 1.9, .12, 0, 0, 2.5), box('#e9e2f5', 1.8, .2, 1, 0, 0, 3), box('#6cc4e8', 1.1, 1.1, .1, -1.7, 1.2, 2.5), box('#6cc4e8', 1.1, 1.1, .1, 1.7, 1.2, 2.5), box('#6cc4e8', .1, 1.1, 1.3, 2.7, 1.2), box('#6cc4e8', .1, 1.1, 1.3, -2.7, 1.2)]);
  def('shop', 3.7, 5, 30, [['#fff1d6', '#ff5470'], ['#d8f3ff', '#3a86ff'], ['#ffe5ec', '#2a9d8f'], ['#fff', '#ff9345']], ([w, a]) => { const p = [box(w, 6.2, 4.4, 5.4), box(a, 6.5, .5, 5.7, 0, 4.4), box(a, 4.6, 1, .25, 0, 3.2, 2.75), box('#fff', 3.4, .35, .3, 0, 3.55, 2.78), box('#6cc4e8', 3.2, 1.7, .1, -1, .5, 2.7), box('#4b3f72', 1.2, 2.1, .1, 1.9, 0, 2.7), box('#a9a6c0', 1.1, .8, 1.1, 1.5, 4.9, -1)]; for (let i = 0; i < 8; i++) p.push(box(i % 2 ? '#fff' : a, .75, .16, 1.3, -2.62 + i * .75, 2.7, 3.2)); return p; });
  def('crane', 4.2, 19, 45, [0], () => { const p = [box('#8d8aa6', 4, .8, 4), box('#ffb703', 13, .7, .8, 2, 16.5), box('#fff', 1.6, 1.5, 1.6, .9, 15), box('#5b5674', 1.8, 1.6, 1.6, -4, 15.4), box('#2b2740', .08, 7, .08, 7, 9.5), box('#e2574c', 2.2, .6, 1, 7, 9), cyl('#ffb703', 0, .7, 2, 0, 17.2, 0, 4)]; for (let y = .8; y < 16; y += 1.9) p.push(box((y / 1.9 | 0) % 2 ? '#ffb703' : '#ffca3a', 1.3, 1.9, 1.3, 0, y)); return p; });
  def('apt', 4.6, 12, 55, [['#ff9a8b', '#fff'], ['#ffe08a', '#ff9345'], ['#9be3d6', '#fff']], ([c, t]) => tower(c, 7.2, 11, t, '#4f86c6'));
  def('tower', 5.4, 19, 80, [['#6db7f0', '#fff'], ['#b79bf0', '#ffd23f'], ['#f5f1ff', '#ff5470']], ([c, t]) => tower(c, 8, 18, t, '#365a9c'));
  def('landmark', 7.8, 32, 200, [0], () => [cyl('#e9e2f5', 7.4, 7.8, 1.2, 0, 0, 0, 24), cyl('#ff5470', 1.5, 3.4, 18, 0, 1.2, 0, 14), cyl('#fff', 2.42, 2.72, 2.6, 0, 7, 0, 14), cyl('#fff', 1.75, 2.0, 2.4, 0, 14, 0, 14), cyl('#ffd23f', 5, 3, 1.6, 0, 19, 0, 20), cyl('#365a9c', 4.8, 5, 1.6, 0, 20.6, 0, 20), cyl('#fff', 3, 5.1, 1.3, 0, 22.2, 0, 20), cyl('#ff5470', .15, .7, 6.5, 0, 23.5, 0, 8), ball('#ffd23f', .7, 0, 30.4), box('#4b3f72', 2, 2.6, .6, 0, 1.2, 3)]);
}

/* ---------- 장면 ---------- */
let last = 0, idle = 0, renderer, scene, camera, sun, groundMat, solidMat, city = null;
const uH = {value: []};
const small = Math.min(innerWidth, innerHeight) < 600;

function initScene() {
  uH.value = Array.from({length: MAXH}, () => new THREE.Vector3());
  renderer = new THREE.WebGLRenderer({canvas: $('c'), antialias: devicePixelRatio < 2.5});
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = small ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#35c3d6');
  camera = new THREE.PerspectiveCamera(42, 1, 4, 520);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8ff', .68));
  sun = new THREE.DirectionalLight('#fff2d9', .5); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.bias = -.0012; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);
  solidMat = new THREE.MeshLambertMaterial({vertexColors: true});
  groundMat = new THREE.MeshLambertMaterial({vertexColors: true});
  // 구멍 자리의 땅은 그리지 않는다. 그래서 떨어지는 물건이 땅 아래로 실제로 보인다.
  groundMat.onBeforeCompile = s => {
    s.uniforms.uH = uH;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vG;uniform vec3 uH[${MAXH}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfor(int i=0;i<${MAXH};i++){vec2 d=vG-uH[i].xy;if(dot(d,d)<uH[i].z*uH[i].z)discard;}`);
  };
  const fit = () => { idle = 0; applyTier(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', fit); fit();
}

/* ---------- 화질 자동 조절: 버벅이면 해상도를, 그래도 느리면 그림자를 내린다 ---------- */
const TIERS = [[2, true], [1.6, true], [1.3, true], [1.3, false], [1, false]];
const perf = {tier: clamp(load('tier', small ? 1 : 0) | 0, 0, TIERS.length - 1), sum: 0, n: 0, skip: 60, prev: 0, fixed: false};
function applyTier() {
  const [pr, sh] = TIERS[perf.tier];
  renderer.setPixelRatio(Math.min(devicePixelRatio, pr)); renderer.setSize(innerWidth, innerHeight, false);
  if (sun.castShadow !== sh) sun.castShadow = sh;
}
function watchSpeed(ms) {
  if (perf.fixed || document.hidden || ms > 250) return;
  if (perf.skip > 0) { perf.skip--; return; }        // 판을 막 시작했을 때는 재지 않는다
  perf.sum += ms; if (++perf.n < 90) return;
  const avg = perf.sum / perf.n; perf.sum = perf.n = 0;
  if (avg < 19.5) { perf.prev = 0; return; }
  if (perf.prev && avg > perf.prev * .93) {          // 내려도 빨라지지 않으면(저전력 모드의 30프레임 등) 화질을 되돌린다
    perf.tier = perf.from; perf.fixed = true; applyTier(); save('tier', perf.tier); return;
  }
  if (perf.tier === TIERS.length - 1) { perf.fixed = true; return; }
  perf.prev = avg; perf.from = perf.tier; perf.tier += perf.tier ? 1 : 2; perf.skip = 20; applyTier(); save('tier', perf.tier);
}

/* ---------- 지도 불러오기 ---------- */
const loading = {};
function loadCity(key) {
  if (CITY[key]) return Promise.resolve();
  return loading[key] = loading[key] || new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = `cities/${key}.js`;
    s.onload = () => CITY[key] ? ok() : no(new Error('지도')); s.onerror = no; document.head.append(s);
  }).catch(e => { delete loading[key]; throw e; });
}

/* ---------- 건물: 실제 폭·깊이·높이로 늘인 상자. 창문은 셰이더가 그려서 건물 하나가 삼각형 열두 개뿐이다 ---------- */
const BLD = {};
// 구멍과 카메라 사이를 가리는 건물은 구멍 둘레만 뚫어서 보여 준다
const uSee = {value: new THREE.Vector4()}, uEye = {value: new THREE.Vector3()};
function seeThrough(s) {
  s.uniforms.uSee = uSee; s.uniforms.uEye = uEye;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee;varying float vFall;').replace('#include <project_vertex>', `#include <project_vertex>
    vec4 sw=vec4(transformed,1.);vFall=0.;
    #ifdef USE_INSTANCING
    vFall=-instanceMatrix[3].y;
    sw=instanceMatrix*sw;
    #endif
    vSee=(modelMatrix*sw).xyz;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee;varying float vFall;uniform vec4 uSee;uniform vec3 uEye;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if(uSee.w>0.&&vFall<.01&&vSee.y>1.6){vec3 e=uSee.xyz-uEye;float k=dot(vSee-uEye,e)/dot(e,e);
      if(k<1.){float q=length(vSee-uEye-e*k)/max(k,.05)/uSee.w;if(q<.88||(q<1.&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5))discard;}}`);
}
function initBuildings() {
  solidMat.onBeforeCompile = seeThrough;
  const slope = (t, y0, over) => { const g = new THREE.CylinderGeometry(.7071 * t, .7071 * over, 1 - y0, 4).rotateY(Math.PI / 4).translate(0, (1 + y0) / 2, 0).toNonIndexed(); g.computeVertexNormals(); return g; };
  const join = list => { const p = [], n = []; for (const q of list) { const g = q.index ? q.toNonIndexed() : q; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
  const wall = h => new THREE.BoxGeometry(1, h, 1).translate(0, h / 2, 0);
  const geo = {flat: wall(1), hip: join([wall(.78), slope(.5, .78, 1.1)]), hanok: join([wall(.55).scale(.86, 1, .84), slope(.42, .5, 1.12)])};
  const compile = u => s => {
    seeThrough(s);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vN;varying float vHt;varying float vSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sz;vN=normal;vHt=sz.y;vSeed=floor(fract(sz.x*7.31+sz.z*3.17+sz.y*1.7)*32.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vN;varying float vHt;varying float vSeed;uniform vec3 uRoof;uniform float uBody;uniform float uPitch;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(vN.y>.15){diffuseColor.rgb=mix(uRoof,diffuseColor.rgb,uPitch);}
      else{float u=abs(vN.x)>.5?vL.z:vL.x;vec2 c=vec2(u/1.35,(vL.y-1.35)/1.6);vec2 f=fract(c);float k=clamp(1.3-fwidth(c.y)*2.2,0.,1.);
        float in1=step(.24,f.x)*step(f.x,.76)*step(.22,f.y)*step(f.y,.78)*step(1.35,vL.y)*step(vL.y,vHt*uBody-.45);
        float lit=step(.84,fract(sin(dot(floor(c)+floor(vSeed+.5),vec2(12.98,78.23)))*43758.5));
        vec3 win=mix(vec3(.36,.5,.68),vec3(1.,.9,.6),lit);
        diffuseColor.rgb=mix(diffuseColor.rgb,win,in1*k+(1.-k)*.22*step(1.35,vL.y));
        if(vL.y<1.15&&vL.y>.12&&vHt>4.&&abs(fract(u/2.4)-.5)<.42)diffuseColor.rgb=mix(vec3(.3,.34,.46),.5+.5*cos(6.28*(floor(vSeed+.5)*.31+floor(u/2.4)*.13+vec3(0.,.33,.67))),step(.75,vL.y));}`);
  };
  for (const [k, body, pitch] of [['flat', 1, .35], ['hip', .78, 0], ['hanok', .5, 0]]) {
    const u = {uRoof: {value: new THREE.Color('#888')}, uBody: {value: body}, uPitch: {value: pitch}}, mat = new THREE.MeshLambertMaterial(); mat.onBeforeCompile = compile(u);
    BLD[k] = {geo: geo[k], mat, u};
  }
}

/* ---------- 땅: 실제 도로·강·공원을 타일별로 나눠 화면에 걸리는 타일만 그린다 ---------- */
function buildGround(d, map) {
  const H = d.half, TN = 6, TS = 2 * H / TN, tiles = Array.from({length: TN * TN}, () => ({p: [], c: []})), col = {};
  const C = c => col[c] || (col[c] = new THREE.Color(c));
  const tri = (c, y, ax, az, bx, bz, cx, cz) => {
    if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) [bx, bz, cx, cz] = [cx, cz, bx, bz];
    const i = clamp(((ax + bx + cx) / 3 + H) / TS | 0, 0, TN - 1), j = clamp(((az + bz + cz) / 3 + H) / TS | 0, 0, TN - 1), t = tiles[j * TN + i], k = C(c);
    t.p.push(ax, y, az, bx, y, bz, cx, y, cz); for (let n = 0; n < 3; n++) t.c.push(k.r, k.g, k.b);
  };
  const quad4 = (c, y, x, z, ux, uz, l, w) => { const vx = -uz * w / 2, vz = ux * w / 2, ex = ux * l / 2, ez = uz * l / 2; tri(c, y, x - ex - vx, z - ez - vz, x + ex - vx, z + ez - vz, x + ex + vx, z + ez + vz); tri(c, y, x - ex - vx, z - ez - vz, x + ex + vx, z + ez + vz, x - ex + vx, z - ez + vz); };
  const area = (c, y, polys) => { for (const rings of polys) {
    const [out, ...holes] = rings.map(r => { const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i] / 10, r[i + 1] / 10)); return v; });
    if (THREE.ShapeUtils.isClockWise(out)) out.reverse(); holes.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    const all = [out, ...holes].flat(); for (const [a, b, e] of THREE.ShapeUtils.triangulateShape(out, holes)) tri(c, y, all[a].x, all[a].y, all[b].x, all[b].y, all[e].x, all[e].y);
  } };
  const strip = (c, y, pts, w, joint) => { for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], z = pts[i + 1];
    if (joint) for (let k = 0; k < 8; k++) { const a = k * .7854, b = a + .7854; tri(c, y, x, z, x + Math.cos(a) * w / 2, z + Math.sin(a) * w / 2, x + Math.cos(b) * w / 2, z + Math.sin(b) * w / 2); }
    if (i + 2 < pts.length) { const dx = pts[i + 2] - x, dz = pts[i + 3] - z, l = Math.hypot(dx, dz); if (l > .01) quad4(c, y, x + dx / 2, z + dz / 2, dx / l, dz / l, l, w); }
  } };
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) quad4(map.walk, 0, -H + TS * (i + .5), -H + TS * (j + .5), 1, 0, TS, TS);
  area(map.plaza, .02, d.plaza); area(map.green, .04, d.green); area(map.water, .06, d.water);
  for (const p of d.paths) strip('#ecd9ae', .05, p.map(v => v / 10), 1.1, false);
  const deg = new Uint8Array(d.nodes); for (const e of d.edges) { deg[e[0]]++; deg[e[1]]++; }
  for (const e of city.edges) strip(map.road, .08, e.p, e.w, true);
  for (const e of city.edges) {
    if (e.w < 4.8 || e.len < 7) continue;
    for (let s = 5; s < e.len - 4.5; s += 4) { const [x, z, ux, uz] = along(e, s); quad4(map.line, .1, x, z, ux, uz, 1.6, .22); }
    if (e.len > 13) for (const [n, s] of [[e.a, 4.4], [e.b, e.len - 4.4]]) if (deg[n] > 2) { const [x, z, ux, uz] = along(e, s), c = Math.floor(e.w / 1.3); for (let q = 0; q < c; q++) { const o = (q - (c - 1) / 2) * 1.25; quad4('#ffffff', .11, x - uz * o, z + ux * o, ux, uz, 2, .62); } }
  }
  const R = 420, far = '#cfd3dc';                  // 지도 밖: 도시가 이어지는 듯한 배경
  const list = tiles.map(t => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; return m; });
  const D = [box('#f6d365', 2 * H + 1.6, .5, .8, 0, 0, -H - .4), box('#f6d365', 2 * H + 1.6, .5, .8, 0, 0, H + .4), box('#f6d365', .8, .5, 2 * H, -H - .4), box('#f6d365', .8, .5, 2 * H, H + .4)];
  for (const s of [-1, 1]) D.push(box(far, 2 * R + 2 * H, .1, R, 0, -.15, s * (H + R / 2 + .4)), box(far, R, .1, 2 * H + .8, s * (H + R / 2 + .4), -.15, 0));
  for (let i = 0; i < 460; i++) { const side = i % 4, u = rnd(-H - 60, H + 60), v = H + 7 + Math.pow(Math.random(), 1.6) * 75, w = rnd(5, 11), h = rnd(3, 13), [x, z] = [[u, -v], [v, u], [u, v], [-v, u]][side]; D.push(box(pick(['#c3c9d6', '#b7bfce', '#cdd0d8']), w, side === 2 ? h * .4 : h, rnd(5, 11), x, -.1, z)); }
  list.push(new THREE.Mesh(merge(D), solidMat)); return list;
}
// 길을 따라 s만큼 간 곳의 위치와 방향
function along(e, s) {
  const p = e.p, L = e.l; let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++;
  const k = (s - L[i]) / Math.max(.001, L[i + 1] - L[i]), x = p[i * 2], z = p[i * 2 + 1], dx = p[i * 2 + 2] - x, dz = p[i * 2 + 3] - z, l = Math.hypot(dx, dz) || 1;
  return [x + dx * k, z + dz * k, dx / l, dz / l];
}
function moveObj(o, dt) {
  const m = o.mv; m.s += m.sp * dt;
  while (m.s > m.e.len) {                          // 교차로: 이어지는 다른 길을 고른다
    m.s -= m.e.len; const node = m.dir > 0 ? m.e.b : m.e.a, next = city.adj[node].filter(e => e !== m.e && (m.walk || e.drive));
    if (next.length) { m.e = pick(next); m.dir = m.e.a === node ? 1 : -1; } else m.dir = -m.dir;
    if (m.e.len < .3) { m.s = 0; break; }
  }
  const [x, z, ux, uz] = along(m.e, m.dir > 0 ? m.s : m.e.len - m.s), dx = ux * m.dir, dz = uz * m.dir, off = (m.walk ? m.e.w / 2 + 1 : m.e.w * .24) * m.side;
  const tx = x - dz * off, tz = z + dx * off, k = dt ? Math.min(1, dt * 6) : 1; o.x += (tx - o.x) * k; o.z += (tz - o.z) * k;
  const a = Math.atan2(dx, dz) - o.ry; o.ry += Math.atan2(Math.sin(a), Math.cos(a)) * k;
}
function streetSpot() { const e = pick(city.wide), [x, z] = along(e, e.len / 2), l = HALF - 20; return [clamp(x, -l, l), clamp(z, -l, l)]; }
function streetName(x, z) {
  let best = 9, name = ''; const c = city.names[cellOf(x, z)] || [];
  for (const [px, pz, n, w] of c) { const d = Math.hypot(px - x, pz - z) - w / 2; if (d < best) { best = d; name = n; } }
  return name;
}

/* ---------- 도시 세우기 ---------- */
const cellOf = (x, z) => clamp((z + HALF) / CELL | 0, 0, city.K - 1) * city.K + clamp((x + HALF) / CELL | 0, 0, city.K - 1);
function wake(o) { if (!o.on) { o.on = true; city.act.push(o); } }
// 가까운 칸의 물건만 훑는다. still이면 고정된 물건만.
function nearby(x, z, r, fn, still) {
  const K = city.K, i0 = clamp((x - r + HALF) / CELL | 0, 0, K - 1), i1 = clamp((x + r + HALF) / CELL | 0, 0, K - 1), j0 = clamp((z - r + HALF) / CELL | 0, 0, K - 1), j1 = clamp((z + r + HALF) / CELL | 0, 0, K - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const o of city.cells[j * K + i]) fn(o);
  if (!still) for (const o of city.movers) if (Math.abs(o.x - x) < r && Math.abs(o.z - z) < r) fn(o);
}
function buildCity(key) {
  if (city && city.key === key) return resetCity();
  if (city) { for (const m of [...city.meshes, ...city.ground]) scene.remove(m); for (const m of city.meshes) m.dispose(); for (const m of city.ground) m.geometry.dispose(); for (const m of city.marks) m.el.remove(); }
  const d = CITY[key], map = MAPS[key], objs = []; HALF = d.half;
  scene.background.set('#cfd3dc'); document.body.style.background = '#cfd3dc';
  const K = Math.ceil(2 * HALF / CELL); city = {key, K, cells: Array.from({length: K * K}, () => []), names: Array.from({length: K * K}, () => []), adj: Array.from({length: d.nodes}, () => []), act: [], movers: [], marks: [], tick: 0};
  city.edges = d.edges.map(([a, b, w, n, drive, ...q]) => { const p = q.map(v => v / 10), l = [0]; for (let i = 2; i < p.length; i += 2) l.push(l[l.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); return {a, b, w: w / 10, n, drive: !!drive, p, l, len: l[l.length - 1]}; });
  for (const e of city.edges) {
    city.adj[e.a].push(e); if (e.b !== e.a) city.adj[e.b].push(e);
    if (e.n) for (let s = 0; s <= e.len; s += 4) { const [x, z] = along(e, s); for (const c of new Set([[-8, 0], [8, 0], [0, -8], [0, 8], [0, 0]].map(([a, b]) => cellOf(x + a, z + b)))) city.names[c].push([x, z, d.names[e.n], e.w]); }
  }
  city.wide = city.edges.filter(e => e.drive && e.w > 4.8 && e.len > 3 && Math.max(Math.abs(e.p[0]), Math.abs(e.p[1])) < HALF - 22);
  const put = (t, x, z, ry, extra) => { const v = t.geos ? map.skin[t.name] ?? Math.random() * t.geos.length | 0 : 0, o = {t, v, id: objs.length, x, z, y: 0, ry, ry0: ry, x0: x, z0: z, st: 0, vy: 0, tilt: 0, ax: 1, az: 0, sc: 1, shake: 0, back: 0, by: null, m: new Float32Array(16), ...extra}; objs.push(o); return o; };
  const B = d.blds;
  for (let i = 0; i < B.length; i += 7) {          // 실제 건물
    const w = B[i + 2] / 10, dp = B[i + 3] / 10, h = B[i + 5] / 10, fit = .3 * (w + dp) + .2, hk = B[i + 6] === 1, hip = !hk && h < 13 && (i * 7919 % 1000) / 1000 < map.roof[2];
    put({name: hk ? 'hanok' : 'bld', fit, h, pts: Math.max(2, Math.round(1.1 * Math.pow(fit, 1.65) * (.7 + h / 22)))}, B[i] / 10, B[i + 1] / 10, B[i + 4] / 100, {w, d: dp, kind: hk ? 'hanok' : hip ? 'hip' : 'flat', color: new THREE.Color(hk ? '#f6ecd8' : map.walls[(i * 31 + (w * 10 | 0)) % map.walls.length])});
  }
  for (const [t, x, z, label, a] of d.marks) { const o = put(T[t], x / 10, z / 10, a, {label}); o.el = document.createElement('div'); o.el.className = 'mark'; o.el.textContent = label; $('labels').append(o.el); city.marks.push(o); }
  const W = d.walk; for (let i = 0; i < W.length; i += 3) put(T[pick(map.street)], W[i] / 10, W[i + 1] / 10, W[i + 2] / 10);
  const strew = (l, kinds) => { for (let i = 0; i < l.length; i += 2) put(T[pick(kinds)], l[i] / 10, l[i + 1] / 10, rnd(6.28)); };
  strew(d.gp, map.greens); strew(d.pp, map.plazaItems); strew(d.wp, ['sailboat', 'sailboat', 'ferry', 'duckboat', 'duckboat']);
  const drive = city.edges.filter(e => e.drive && e.len > 1), walkE = city.edges.filter(e => e.len > 1), longer = l => { let e = pick(l); for (let i = 0; i < 3; i++) { const f = pick(l); if (f.len * f.w > e.len * e.w) e = f; } return e; };
  city.drive = drive; city.walkE = walkE; city.longer = longer;
  for (let i = 0; i < 230; i++) put(T[pick(map.cars)], 0, 0, 0, {mv: {walk: false, side: map.left ? -1 : 1, sp: rnd(4.5, 7)}});
  for (let i = 0; i < 170; i++) put(T[pick(map.walkers)], 0, 0, 0, {mv: {walk: true, side: pick([-1, 1]), sp: rnd(1, 1.7)}});
  for (const o of objs) if (o.mv) city.movers.push(o); else city.cells[cellOf(o.x, o.z)].push(o);
  BLD.flat.u.uRoof.value.set(map.roof[0]); BLD.hip.u.uRoof.value.set(map.roof[1]); BLD.hanok.u.uRoof.value.set('#4a5266');
  const groups = new Map(); for (const o of objs) { const g = o.kind ? BLD[o.kind].geo : o.t.geos[o.v]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); }
  city.meshes = [];
  for (const [g, list] of groups) {
    const kind = list[0].kind, m = new THREE.InstancedMesh(g, kind ? BLD[kind].mat : solidMat, list.length);
    m.castShadow = true; m.receiveShadow = !!kind || list[0].t.fit > 2; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (kind) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    m.userData.n = 0; for (const o of list) o.mesh = m; city.meshes.push(m); scene.add(m);
  }
  city.objs = objs; city.total = objs.length;
  city.ground = buildGround(d, map); for (const m of city.ground) scene.add(m);
  miniBase = null; resetCity();
}
function resetCity() {                              // 같은 도시에서 다시 시작할 때는 새로 만들지 않고 제자리로 돌려놓는다
  city.act = []; city.eaten = 0; city.warm = true;
  for (const o of city.objs) {
    if (o.mv || !o.placed || o.st || o.x !== o.x0 || o.z !== o.z0 || o.tilt || o.sc !== 1) {
      Object.assign(o, {x: o.x0, z: o.z0, y: 0, ry: o.ry0, st: 0, vy: 0, tilt: 0, sc: 1, shake: 0, back: 0, by: null, loose: false, placed: true});
      if (o.mv) { o.mv.e = city.longer(o.mv.walk ? city.walkE : city.drive); o.mv.dir = pick([-1, 1]); o.mv.s = rnd(o.mv.e.len); moveObj(o, 0); }
      place(o);
    }
    o.on = false; if (o.mv) wake(o);
  }
}
// 화면(과 그림자)에 걸리는 칸의 물건만 골라 GPU로 보낸다. 도시가 아무리 넓어도 그리는 양은 그대로다.
function cull() {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const c = camera.position, meshes = city.meshes;
  for (const m of meshes) m.userData.n = 0;
  if (city.warm) { city.warm = false; const seen = new Set(); for (const o of city.objs) if (!seen.has(o.mesh)) { seen.add(o.mesh); show(o); } }   // 모든 모형을 미리 한 번씩 그려 두면 처음 나타날 때 멈칫하지 않는다
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    V.set(a, b, .5).unproject(camera).sub(c); const k = -c.y / Math.min(V.y, -.05), x = c.x + V.x * k, z = c.z + V.z * k;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  const K = city.K, g = 14, i0 = clamp((x0 - g + HALF) / CELL | 0, 0, K - 1), i1 = clamp((x1 + g + HALF) / CELL | 0, 0, K - 1), j0 = clamp((z0 - g + HALF) / CELL | 0, 0, K - 1), j1 = clamp((z1 + 24 + HALF) / CELL | 0, 0, K - 1);
  const inView = o => { const p = o.t.h * .75 + o.t.fit + 1; return o.x > x0 - p && o.x < x1 + p && o.z > z0 - p && o.z < z1 + p; };
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const o of city.cells[j * K + i]) if (!o.on && !o.st && inView(o)) show(o);
  for (const o of city.act) if (o.st !== 2 && inView(o)) show(o);
  for (const o of city.marks) if (!o.on && !o.st && o.t.h > 18 && !(o.x > x0 - g && o.x < x1 + g && o.z > z0 - g && o.z < z1 + 24) && inView(o)) show(o);
  for (const m of meshes) {
    const n = m.userData.n; m.count = n; m.visible = n > 0; if (!n) continue;
    m.instanceMatrix.updateRange.count = n * 16; m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) { m.instanceColor.updateRange.count = n * 3; m.instanceColor.needsUpdate = true; }
  }
}
function show(o) {
  const m = o.mesh, n = m.userData.n; if (n >= m.instanceMatrix.count) return; m.userData.n = n + 1;
  m.instanceMatrix.array.set(o.m, n * 16);
  if (o.color) { const a = m.instanceColor.array; a[n * 3] = o.color.r; a[n * 3 + 1] = o.color.g; a[n * 3 + 2] = o.color.b; }
}

/* ---------- 미니맵 ---------- */
let miniBase = null;
function drawMini() {
  const cv = $('mini'), W = cv.width, k = W / (2 * HALF), d = CITY[P.map], map = MAPS[P.map], X = v => (v + HALF) * k;
  if (!miniBase) {
    miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = W; const g = miniBase.getContext('2d');
    g.fillStyle = map.walk; g.fillRect(0, 0, W, W);
    for (const [c, l] of [[map.green, d.green], [map.water, d.water]]) { g.fillStyle = c; for (const rings of l) { g.beginPath(); for (const r of rings) { for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(r[i] / 10), X(r[i + 1] / 10)); g.closePath(); } g.fill('evenodd'); } }
    g.strokeStyle = map.road; for (const e of city.edges) { if (e.w < 3.5) continue; g.lineWidth = Math.max(.7, e.w * k * .8); g.beginPath(); for (let i = 0; i < e.p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(e.p[i]), X(e.p[i + 1])); g.stroke(); }
  }
  const g = cv.getContext('2d'); g.drawImage(miniBase, 0, 0);
  const dot = (x, z, r, c) => { g.beginPath(); g.arc(X(x), X(z), r, 0, 6.3); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2a1a4a'; g.stroke(); };
  for (const m of city.marks) if (!m.st) dot(m.x, m.z, 4.5, '#ffd23f');
  for (const h of holes) if (h.alive && !h.isMe) dot(h.x, h.z, 3 + h.r * .5, h.color);
  if (me && me.alive) { dot(me.x, me.z, 6 + me.r * .5, me.color); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
}

let M, Q, Q2, V, S, UP;
function place(o) {
  Q.setFromAxisAngle(UP, o.ry);
  if (o.tilt) Q.premultiply(Q2.setFromAxisAngle(V.set(o.ax, 0, o.az), o.tilt));
  M.compose(V.set(o.x, o.y, o.z), Q, o.w ? S.set(o.w * o.sc, o.t.h * o.sc, o.d * o.sc) : S.setScalar(o.sc));
  o.m.set(M.elements);
}

/* ---------- 구멍 ---------- */
let holes = [], me = null;
function makeHole(name, color, isMe) {
  const g = new THREE.Group(), C = new THREE.Color(color), D = new THREE.Color('#140a28');
  const wall = new THREE.CylinderGeometry(1, .92, 1, 48, 8, true), p = wall.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const k = Math.pow(p.getY(i) + .5, 3) * .75, c = D.clone().lerp(C, k); col.push(c.r, c.g, c.b); }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); wall.translate(0, -.5, 0);
  g.add(new THREE.Mesh(wall, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2).translate(0, -1, 0), new THREE.MeshBasicMaterial({color: D})));
  const ring = (a, b, c, extra) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 64, 1, Math.PI / 2, -Math.PI * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: c, side: THREE.DoubleSide, ...extra})); m.position.y = 0; g.add(m); return m; };
  const rim = ring(.985, 1.08, color); let bar = null, ghost = null;
  if (isMe) {
    ring(1.08, 1.2, '#2a1a4a', {transparent: true, opacity: .45});
    bar = ring(1.08, 1.2, '#ffffff'); bar.renderOrder = 2;
    ghost = ring(.985, 1.12, color, {transparent: true, opacity: .55, depthFunc: THREE.GreaterDepth, depthWrite: false}); ghost.renderOrder = 5;  // 건물에 가려도 보이는 테두리
  }
  scene.add(g);
  const el = document.createElement('div'); el.textContent = name; $('labels').append(el);
  return {name, color, isMe, g, bar, rim, el, x: 0, z: 0, vx: 0, vz: 0, dx: 0, dz: 0, r: 1, score: 0, lv: 0, alive: true, wait: 0, eaten: 0, kills: 0, think: rnd(.4), goal: null, safe: 0, by: null, skill: rnd(...DIFF[P.diff].skill), count: {}, fx: {}};
}
function spawn(h) {
  let best = null, bd = -1;
  for (let i = 0; i < 14; i++) {                   // 다른 구멍에서 가장 먼 교차로
    const [x, z] = streetSpot();
    let d = 999; for (const o of holes) if (o !== h && o.alive) d = Math.min(d, Math.hypot(o.x - x, o.z - z));
    if (d > bd) { bd = d; best = [x, z]; }
  }
  [h.x, h.z] = best; h.alive = true; h.r = .05; h.safe = 2.5; h.vx = h.vz = 0; h.goal = null; h.by = null;
}
function addScore(h, n) {
  h.score += n; let l = h.lv;
  while (l < LEVELS.length - 1 && h.score >= LEVELS[l + 1]) l++;
  if (l > h.lv) { h.lv = l; if (h.isMe && G.on) { pop(h.x, h.z, '커졌다!', 30); [523, 659, 784].forEach((f, i) => tone(f, f, .14, .12, 'triangle', i * .07)); } }
}
const speed = h => (8.5 + h.r * 1.15) * (h.isMe ? (1 + P.up.speed * .05) * (h.fx.speed > 0 ? 1.55 : 1) : 1);

function botThink(h) {
  h.think = rnd(.25, .5); h.goal = null;
  let flee = null, fd = 1e9, prey = null, pd = 1e9;
  for (const o of holes) if (o !== h && o.alive) {
    const d = Math.hypot(o.x - h.x, o.z - h.z);
    if (o.r > h.r * 1.12 && d < o.r + h.r + 9 && d < fd) { fd = d; flee = o; }
    if (h.r > o.r * 1.15 && !o.safe && d < h.r * 2 + 14 && d < pd) { pd = d; prey = o; }
  }
  if (flee) {                                      // 벽에 몰리지 않게 중앙 쪽으로 비껴 달아난다
    const a = Math.atan2(h.z - flee.z, h.x - flee.x);
    h.goal = {x: clamp(h.x + Math.cos(a) * 20, -HALF + 3, HALF - 3) * .9, z: clamp(h.z + Math.sin(a) * 20, -HALF + 3, HALF - 3) * .9}; return;
  }
  if (prey && Math.random() < DIFF[P.diff].hunt) { h.goal = prey; return; }
  let bs = 0;
  nearby(h.x, h.z, 30 + h.r * 2, o => {
    if (o.st || o.t.fit >= h.r * .97) return;
    const d = Math.hypot(o.x - h.x, o.z - h.z), s = o.t.pts / (d + 2 + h.r) * rnd(.75, 1.25);
    if (s > bs) { bs = s; h.goal = o; }
  });
  if (!h.goal) { const [x, z] = streetSpot(); h.goal = {x, z}; h.think = 3; }   // 주변을 다 먹었으면 다른 동네로
}

/* ---------- 부스터와 미션 ---------- */
let hudT = 0, gems = [], gemT = 0, missions = [], gemGeo = null;
function clearGems() { gems.forEach(g => { scene.remove(g.m); g.el.remove(); }); gems = []; }
function initGems() {
  gemGeo = {core: new THREE.OctahedronGeometry(1, 0), ring: new THREE.TorusGeometry(1.7, .14, 8, 36).rotateX(Math.PI / 2), white: new THREE.MeshBasicMaterial({color: '#ffffff'})};
  for (const k in BOOST) gemGeo[k] = new THREE.MeshLambertMaterial({color: BOOST[k].color, emissive: BOOST[k].color, emissiveIntensity: .35});
  const keepWarm = new THREE.Mesh(gemGeo.core, gemGeo.magnet); keepWarm.scale.setScalar(.001); keepWarm.position.y = -3; keepWarm.frustumCulled = false; scene.add(keepWarm);   // 부스터 셰이더를 미리 준비
}
function addGem() {
  const kinds = Object.keys(BOOST).filter(k => k !== 'freeze' || holes.length > 1), k = pick(kinds), [a, b] = streetSpot();
  if (gems.some(g => Math.hypot(g.x - a, g.z - b) < 8) || Math.hypot(me.x - a, me.z - b) < 8) return;
  const m = new THREE.Group(), c = new THREE.Mesh(gemGeo.core, gemGeo[k]);
  c.castShadow = true; m.add(c, new THREE.Mesh(gemGeo.ring, gemGeo.white)); m.position.set(a, .2, b); scene.add(m);
  const el = document.createElement('div'); el.textContent = BOOST[k].name; $('labels').append(el);
  gems.push({k, x: a, z: b, m, el});
}
function stepGems(dt) {
  if ((gemT -= dt) <= 0) { gemT = 2.5; if (gems.length < 10) addGem(); }
  for (const k in me.fx) me.fx[k] = Math.max(0, me.fx[k] - dt);
  for (const g of gems) {
    if (!me.alive || Math.hypot(g.x - me.x, g.z - me.z) > me.r + 1.5) continue;
    g.got = true; me.fx[g.k] = BOOST[g.k].time + P.up.boost * 1.5; scene.remove(g.m); g.el.remove();
    say(BOOST[g.k].name + '!', 900); [440, 660, 990].forEach((f, i) => tone(f, f * 1.2, .12, .12, 'square', i * .06));
  }
  gems = gems.filter(g => !g.got);
}
const eatM = (t, name, n) => ({name, text: `${name} ${n}`, n, get: () => t.reduce((s, k) => s + (me.count[k] || 0), 0)});
function newMissions(mode) {
  const list = [...MAPS[P.map].miss.map(([name, types, n]) => eatM(types, name, pick(n))), {name: '레벨', text: '레벨 8', n: 8, get: () => me.lv + 1}];
  if (MODES[mode].bots) list.push({name: '상대 구멍', text: '상대 구멍 2', n: 2, get: () => me.kills}, {name: '상대 구멍', text: '상대 구멍 1', n: 1, get: () => me.kills});
  return shuffle(list).slice(0, 3);
}
function checkMissions() {
  for (const m of missions) if (!m.done && m.get() >= m.n) { m.done = true; say('미션 성공! +40', 1300); [784, 988, 1318].forEach((f, i) => tone(f, f, .15, .13, 'triangle', i * .08)); }
}

/* ---------- 한 판 ---------- */
const G = {on: false, paused: false, mode: 'classic', left: 0, t: 0};
const input = {x: 0, z: 0, id: null, ox: 0, oy: 0}, keys = new Set();
function clearHoles() {
  for (const h of holes) { scene.remove(h.g); h.g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); h.el.remove(); }
  holes = []; me = null;
}
function setup(mode, play) {
  if (!CITY[P.map]) return loadCity(P.map).then(() => setup(mode, play), () => { $('desc').textContent = '지도를 불러오지 못했어요. 인터넷 연결을 확인하고 도시를 다시 눌러 주세요.'; });
  clearHoles(); buildCity(P.map);
  Object.assign(G, {mode, on: play, paused: false, left: MODES[mode].time, t: 0, over: false});
  const names = shuffle([...NAMES]), cols = shuffle(RIVALS.filter(c => c !== P.skin));
  if (play) { me = makeHole(P.name.trim() || '나', P.skin, true); holes.push(me); }
  const n = play ? MODES[mode].bots : 7;
  for (let i = 0; i < n; i++) holes.push(makeHole(names[i], cols[i % cols.length], false));
  holes.forEach(spawn);
  if (me) { me.lv = P.up.size; me.score = LEVELS[me.lv]; }
  clearGems(); gemT = 2; missions = play ? newMissions(mode) : []; hudT = 0;
  if (!play) holes.forEach((h, i) => { h.score = LEVELS[i + 2]; h.lv = i + 2; });
  $('hud').hidden = !play; $('menu').hidden = play; $('over').hidden = true;
  cam.snap = true; gain.n = 0; perf.skip = 60; perf.sum = perf.n = 0;
  $('pause').textContent = '일시정지'; $('quit').hidden = true; if (!play) menu();
  if (play) { say(MAPS[P.map].name + '\n' + MAPS[P.map].area, 1800); startMusic(); }
}
let sayT = 0;
function say(t, ms = 1600) { const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => m.classList.remove('on'), ms); }

// 깨어 있는 물건 하나를 움직인다. true를 돌려주면 다시 잠든다.
function stepObj(o, dt, pull) {
  if (o.st === 2) {
    if (!o.back) return true;
    if ((o.back -= dt) > 0) return false;           // 작은 물건은 한참 뒤 다시 생긴다
    if (holes.some(h => h.alive && Math.hypot(h.x - o.x0, h.z - o.z0) < 14 + h.r * 3)) { o.back = 3; return false; }
    Object.assign(o, {st: 0, x: o.x0, z: o.z0, y: 0, tilt: 0, vy: 0, sc: .01, back: 0, by: null, ry: o.ry0, loose: false});
    if (o.mv) moveObj(o, 0); place(o); return false;
  }
  if (o.st === 1) {
    const h = o.by, f = o.t.fit;
    o.vy -= (20 + f * 5) * dt; o.y += o.vy * dt;
    o.tilt = Math.min(1.1, o.tilt + dt * 5 / Math.sqrt(1 + o.t.h));
    if (h.alive) {
      o.x += h.dx; o.z += h.dz;
      const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), m = Math.max(0, h.r - f);
      if (d > m) { const k = 1 - (d - m) / d * Math.min(1, dt * 12); o.x = h.x + dx * k; o.z = h.z + dz * k; }
    }
    if (!o.paid && o.y < -o.t.h * .4) {
      o.paid = true; h.eaten++; h.count[o.t.name] = (h.count[o.t.name] || 0) + 1; if (h.alive || h.isMe) addScore(h, o.t.pts);
      if (h.isMe && G.on) { eatSound(o.t); gain.n += o.t.pts; if (o.label) say(o.label + ' 꿀꺽!', 1800); }
    }
    if (o.y < -o.t.h - 1.5) { o.st = 2; o.sc = 0; city.eaten++; o.back = G.mode === 'relax' || G.mode !== 'solo' && f < 4 ? rnd(18, 35) : 0; }
    place(o); return false;
  }
  let dirty = !!o.mv && !o.loose;
  if (dirty) {                                      // 멀리 있는 차와 사람은 띄엄띄엄 움직인다
    const far = Math.abs(o.x - cam.x) > cam.d + 12 || Math.abs(o.z - cam.z) > cam.d + 12;
    if (far) { if ((city.tick + o.id) % 6) return false; moveObj(o, dt * 6); } else moveObj(o, dt);
  }
  if (pull && o.t.fit <= me.r) {
    const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz);
    if (d < pull && d > .1) { const v = Math.min(d, dt * (9 + me.r * 2)) / d; o.x += dx * v; o.z += dz * v; o.loose = dirty = true; }
  }
  if (o.sc < 1) { o.sc = Math.min(1, o.sc + dt * 4); dirty = true; }
  if (o.shake > 0) { o.shake -= dt; o.tilt = o.shake > 0 ? Math.sin(G.t * 45) * .025 : 0; dirty = true; }
  for (const h of holes) {
    if (!h.alive) continue;
    const dx = h.x - o.x, dz = h.z - o.z; if (Math.abs(dx) > h.r || Math.abs(dz) > h.r) continue;
    const d = Math.hypot(dx, dz); if (d > h.r * .94) continue;
    if (o.t.fit <= h.r) {
      o.st = 1; o.by = h; o.vy = 0; o.paid = false; o.tilt = 0; o.shake = 0; o.ry0 = o.ry;
      o.ax = d > .01 ? dz / d : 1; o.az = d > .01 ? -dx / d : 0; dirty = true; break;
    }
    o.shake = .15; o.ax = 1; o.az = 0;              // 아직 너무 크면 흔들리기만
  }
  if (dirty) place(o);
  return !o.st && !o.mv && !o.loose && o.sc >= 1 && o.shake <= 0;
}

function step(dt) {
  const mode = MODES[G.mode]; G.t += dt;
  // 움직임
  for (const h of holes) {
    if (!h.alive) {
      h.r = Math.max(0, h.r - dt * 8 * Math.max(1, h.r));
      if (h.by) { h.x += (h.by.x - h.x) * Math.min(1, dt * 8); h.z += (h.by.z - h.z) * Math.min(1, dt * 8); }
      if (h.wait > 0 && (h.wait -= dt) <= 0) { spawn(h); if (h.isMe) say('다시 출발!', 1000); }
      continue;
    }
    h.safe = Math.max(0, h.safe - dt);
    h.r += (RADII[h.lv] * (h.fx.big > 0 ? 1.45 : 1) - h.r) * Math.min(1, dt * 5);
    let dx = 0, dz = 0, sp = !h.isMe && me && me.fx.freeze > 0 ? 0 : speed(h);
    if (h.isMe) { dx = input.x; dz = input.z; }
    else {
      if ((h.think -= dt) <= 0 || (h.goal && h.goal.st)) botThink(h);
      if (h.goal) { dx = h.goal.x - h.x; dz = h.goal.z - h.z; const d = Math.hypot(dx, dz); if (d > .3) { dx /= d; dz /= d; } else dx = dz = 0; }
      sp *= h.skill;
    }
    const k = Math.min(1, dt * 9); h.vx += (dx * sp - h.vx) * k; h.vz += (dz * sp - h.vz) * k;
    const lim = HALF - .3 - Math.max(h.r, 1) * 1.2, ox = h.x, oz = h.z;
    h.x = clamp(h.x + h.vx * dt, -lim, lim); h.z = clamp(h.z + h.vz * dt, -lim, lim);
    h.dx = h.x - ox; h.dz = h.z - oz;
  }
  // 구멍끼리 잡아먹기
  for (const a of holes) for (const b of holes) if (a !== b && a.alive && b.alive && !a.safe && !b.safe && a.r > b.r * 1.12 && Math.hypot(a.x - b.x, a.z - b.z) < a.r - b.r * .45) {
    b.alive = false; b.by = a; b.wait = mode.respawn || !G.on ? 3 : 0; b.diedAt = G.t; a.kills++;
    const gain = 15 + Math.round(b.score * .25); addScore(a, gain);
    if (G.on && a.isMe) { pop(a.x, a.z, '+' + gain, 34); say(b.name + ' 꿀꺽!'); window.buzz?.('HEAVY'); tone(180, 60, .4, .25, 'triangle'); }
    if (G.on && b.isMe) { say(a.name + '에게 먹혔어요', mode.respawn ? 2600 : 1600); window.buzz?.('HEAVY'); tone(300, 50, .7, .25, 'sawtooth'); }
  }
  if (G.on) stepGems(dt);
  const pull = me && me.alive && me.fx.magnet > 0 ? me.r * 2.2 + 4 : 0;
  // 물건: 구멍 근처에 있는 것만 깨워서 계산한다. 나머지는 잠들어 있어 도시가 커져도 느려지지 않는다.
  for (const h of holes) if (h.alive) nearby(h.x, h.z, h.r, o => { if (!o.on && !o.st && Math.hypot(o.x - h.x, o.z - h.z) < h.r * .94) wake(o); }, true);
  if (pull) nearby(me.x, me.z, pull, o => { if (!o.on && !o.st && o.t.fit <= me.r) wake(o); }, true);
  city.tick++;
  const act = city.act;
  for (let i = act.length - 1; i >= 0; i--) {
    const o = act[i];
    if (stepObj(o, dt, pull)) { o.on = false; act[i] = act[act.length - 1]; act.pop(); }
  }
  if (!G.on) return;
  checkMissions();
  const before = Math.ceil(G.left); G.left -= dt;
  const now = Math.ceil(G.left);
  if (now !== before && now <= 5 && now > 0) { say(String(now), 700); tone(660, 660, .1, .12, 'square'); }
  const live = holes.filter(h => h.alive);
  if (G.mode === 'battle') { if (!me.alive && G.t - me.diedAt > 1.6 || me.alive && live.length === 1) finish(); }
  if (G.mode === 'solo' && city.eaten === city.total) finish();
  if (G.left <= 0) finish();
}
const ranking = () => [...holes].sort((a, b) => G.mode === 'battle' && a.alive !== b.alive ? b.alive - a.alive : G.mode === 'battle' && !a.alive ? b.diedAt - a.diedAt : b.score - a.score);
const percent = () => Math.floor(city.eaten / city.total * 1000) / 10;

function row(tag, h, i) {
  const li = document.createElement('li'); if (h.isMe) li.className = 'me';
  const s = document.createElement('span'), a = document.createElement('b'), b = document.createElement('b');
  a.textContent = i + 1; s.textContent = h.name; b.textContent = h.score; a.style.fontWeight = b.style.fontWeight = 400;
  li.append(a, s, b); return li;
}
function finish() {
  if (!G.on) return; G.on = false; G.over = true; endStick();
  const solo = G.mode === 'solo', lone = holes.length === 1, r = ranking(), pos = r.indexOf(me) + 1;
  const val = solo ? percent() : me.score, best = P.best, bk = P.map + '-' + G.mode, rec = val > (best[bk] || 0);
  if (rec) best[bk] = val;
  const won = !solo && r.length > 1 && pos === 1, done = missions.filter(m => m.done).length;
  const base = LEVELS[P.up.size], coins = Math.round((Math.max(0, me.score - base) / 25 + (r.length > 1 ? Math.max(0, 5 - pos) * 12 : 0)) * (r.length > 1 ? DIFF[P.diff].coin : .7)) + done * 40;
  P.coins += coins; P.games++; if (won) P.wins++; keep();
  $('earn').textContent = `코인 +${coins} (미션 ${done}/3)`;
  $('ot').textContent = solo ? `도시의 ${val}%를 비웠어요` : lone ? '잘 먹었어요' : pos === 1 ? '1등! 도시를 삼켰어요' : `${pos}등`;
  $('sum').textContent = `${me.score}점, 물건 ${me.eaten}개${lone ? '' : `, 구멍 ${me.kills}개`}를 삼켰어요.` + (rec ? ' 최고 기록!' : '');
  $('final').replaceChildren(...(lone ? [] : r.map((h, i) => row('li', h, i))));
  $('hud').hidden = true; $('over').hidden = false; $('msg').classList.remove('on'); showBest();
  (pos === 1 ? [523, 659, 784, 1046] : [523, 440, 392]).forEach((f, i) => tone(f, f, .25, .14, 'triangle', i * .13));
}

/* ---------- 화면 표시 ---------- */
const pops = Array.from({length: 16}, () => $('pops').appendChild(document.createElement('span'))); let popI = 0;
function toScreen(x, y, z) { V.set(x, y, z).project(camera); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; }
const gain = {n: 0, t: 0};                       // 한꺼번에 삼킨 점수는 하나로 모아 띄운다
function showGain(dt) { if ((gain.t -= dt) > 0 || !gain.n || !me) return; pop(me.x, me.z - me.r * .6, '+' + gain.n, 20 + Math.min(18, Math.sqrt(gain.n) * 2)); gain.n = 0; gain.t = .14; }
function pop(x, z, text, size) {
  const el = pops[popI++ % 16], [sx, sy] = toScreen(x, 1, z), jx = sx + rnd(-26, 26);
  el.textContent = text; el.style.fontSize = size + 'px';
  el.animate([{opacity: 1, transform: `translate(${jx}px,${sy - 30}px) translate(-50%,-50%) scale(.6)`}, {opacity: 1, transform: `translate(${jx}px,${sy - 62}px) translate(-50%,-50%) scale(1)`, offset: .35}, {opacity: 0, transform: `translate(${jx}px,${sy - 105}px) translate(-50%,-50%) scale(1)`}], {duration: 750, easing: 'ease-out'});
}
const cam = {x: 0, z: 0, d: 40, snap: true, ext: 0};
let shadowN = 0, shadowExt = 0;
function draw(dt) {
  holes.forEach((h, i) => {
    const show = h.r > .02; h.g.visible = show;
    uH.value[i].set(h.x, h.z, show ? h.r : 0);
    h.g.position.set(h.x, 0, h.z); h.g.scale.set(h.r, h.r * 2 + 4, h.r);
    h.g.children.forEach((m, k) => { if (k > 1) m.position.y = (.14 + k * .01) / h.g.scale.y; });
    if (h.bar) { const a = LEVELS[h.lv], b = LEVELS[h.lv + 1], p = b ? clamp((h.score - a) / (b - a), 0, 1) : 1; h.bar.geometry.setDrawRange(0, Math.round(64 * p) * 6); }
    if (h.safe) h.rim.visible = (h.safe * 8 | 0) % 2 === 0; else h.rim.visible = true;
  });
  for (let i = holes.length; i < MAXH; i++) uH.value[i].set(0, 0, 0);
  // 카메라
  const f = me || holes[holes.length - 1], tall = Math.max(1, Math.pow(1 / camera.aspect, .55));
  const want = me ? (20 + f.r * 6.2) * tall : 62 * tall, k = cam.snap ? 1 : 1 - Math.exp(-dt * 5);
  cam.d += (want - cam.d) * (cam.snap ? 1 : 1 - Math.exp(-dt * 2));
  const fx = f ? f.x : 0, fz = f ? f.z : 0; cam.x += (fx - cam.x) * k * (me ? 1 : .3); cam.z += (fz - cam.z) * k * (me ? 1 : .3); cam.snap = false;
  if (me) { camera.position.set(cam.x, cam.d * .86, cam.z + cam.d * .52); camera.lookAt(cam.x, 0, cam.z); }
  else {                                            // 메뉴: 그 도시의 대표 명소를 천천히 둘러본다
    const m = city.marks[0], q = Math.min(1.5, .75 + m.t.h / 50), a = Math.sin(G.t * .12) * .35, x = m.x + Math.sin(a) * 62 * q * tall * .72, z = m.z + Math.cos(a) * 62 * q * tall * .72;
    cam.x = m.x; cam.z = m.z; cam.d = 62 * tall; camera.position.set(x, 46 * q * tall, z); camera.lookAt(m.x, -m.t.h * .5 - 14 * q, m.z);
  }
  camera.updateMatrixWorld();
  uEye.value.copy(camera.position); uSee.value.set(cam.x, 0, cam.z, me && me.alive ? me.r * 1.25 + 2.2 : 0); if (me) { uSee.value.x = me.x; uSee.value.z = me.z; }
  // 그림자는 보이는 곳만
  const ext = Math.ceil(cam.d * .75 / 8) * 8 + 8;
  if (ext !== cam.ext) { cam.ext = ext; const c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 1; c.far = 260; c.updateProjectionMatrix(); }
  const sx = Math.round(cam.x / 4) * 4, sz = Math.round(cam.z / 4) * 4;
  // 그림자는 두 프레임에 한 번만 새로 그린다 (발열 감소). 위치가 바뀌는 순간에는 바로 그린다.
  if (++shadowN % 2 === 0 || sx !== sun.target.position.x || sz !== sun.target.position.z || ext !== shadowExt || city.warm) { renderer.shadowMap.needsUpdate = true; shadowExt = ext; }
  sun.target.position.set(sx, 0, sz); sun.position.set(sx - 60, 110, sz + 45);
  for (const g of gems) { g.m.children[0].rotation.y = G.t * 2.5; g.m.children[0].position.y = 1.7 + Math.sin(G.t * 3 + g.x) * .3; }
  cull(); renderer.render(scene, camera);
  for (const g of gems) { const [x, y] = toScreen(g.x, 3.4, g.z); const on = G.on && x > -60 && x < innerWidth + 60 && y > -20 && y < innerHeight + 40; g.el.style.display = on ? '' : 'none'; if (on) g.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  for (const m of city.marks) {
    const [x, y] = toScreen(m.x, Math.min(m.t.h, 9), m.z), on = !m.st && G.on && m.label && x > -40 && x < innerWidth + 40 && y > 90 && y < innerHeight - 60;
    m.el.style.display = on ? '' : 'none'; if (on) m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  }
  for (const h of holes) {
    const show = h.alive && !h.isMe && h.r > .3 && G.on; h.el.style.display = show ? '' : 'none';
    if (show) { const [x, y] = toScreen(h.x, 0, h.z - h.r * 1.2); if (x < -80 || x > innerWidth + 80 || y < -20 || y > innerHeight + 60) { h.el.style.display = 'none'; continue; } h.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; h.el.style.color = me && h.r > me.r * 1.12 ? '#ff9aa8' : '#fff'; }
  }
}
const drawn = {};
function redraw(id, key, make) { key = key.join('|') + missions.map(m => m.text); if (drawn[id] === key) return; drawn[id] = key; $(id).replaceChildren(...make()); }   // 바뀐 것만 다시 그린다
function hud(dt) {
  if (!G.on || (hudT -= dt) > 0) return; hudT = .15;
  const s = Math.max(0, Math.ceil(G.left)); $('time').hidden = !Number.isFinite(G.left); $('time').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('time').classList.toggle('low', s <= 10);
  $('pts').textContent = G.mode === 'solo' ? percent() + '%' : me.score;
  $('lv').textContent = me.lv === LEVELS.length - 1 ? '최대 크기' : `레벨 ${me.lv + 1}`;
  $('rank').hidden = holes.length === 1; drawMini();
  const st = streetName(me.x, me.z); if (st && $('street').textContent !== st) $('street').textContent = st;
  redraw('miss', missions.map(m => m.done ? 'x' : Math.min(m.n, m.get())), () => missions.map(m => { const li = document.createElement('li'); li.textContent = m.done ? `${m.text} 완료` : `${m.name} ${Math.min(m.n, m.get())}/${m.n}`; if (m.done) li.className = 'done'; return li; }));
  redraw('fx', Object.keys(BOOST).map(k => Math.ceil(me.fx[k] || 0)), () => Object.keys(BOOST).filter(k => me.fx[k] > 0).map(k => { const b = document.createElement('span'); b.style.background = BOOST[k].color; b.textContent = `${BOOST[k].name} ${Math.ceil(me.fx[k])}`; return b; }));
  if (holes.length > 1) { const r = ranking(), i = r.indexOf(me), top = r.map((h, n) => [h, n]).filter(([h, n]) => n < 3 || h === me).slice(0, 4); redraw('rank', top.map(([h, n]) => h.name + h.score + n), () => top.map(([h, n]) => row('li', h, n))); }
}

/* ---------- 조작 ---------- */
function readKeys() {
  const on = (...k) => k.some(c => keys.has(c)) ? 1 : 0;
  if (input.id !== null) return;
  const x = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'), z = on('ArrowDown', 'KeyS') - on('ArrowUp', 'KeyW'), d = Math.hypot(x, z) || 1;
  input.x = x / d; input.z = z / d;
}
function endStick() { input.id = null; input.x = input.z = 0; $('stick').hidden = true; }
function moveStick(e) {
  let dx = e.clientX - input.ox, dy = e.clientY - input.oy, d = Math.hypot(dx, dy); const R = 50;
  if (d > R) { input.ox += dx * (1 - R / d); input.oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; d = R; }  // 기준점이 손가락을 따라온다
  const p = d < 6 ? 0 : Math.min(1, d / 32); input.x = d ? dx / d * p : 0; input.z = d ? dy / d * p : 0;
  $('stick').style.transform = `translate(${input.ox}px,${input.oy}px)`; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
}
function bind() {
  const c = $('c');
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => { if (!AC || AC.state !== 'running') wakeAudio(); }, true);   // 아이폰은 손가락이 닿아야 소리를 허락한다
  c.addEventListener('pointerdown', e => { if (!G.on || G.paused || input.id !== null) return; input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; try { c.setPointerCapture(e.pointerId); } catch {} $('stick').hidden = false; moveStick(e); });
  c.addEventListener('pointermove', e => { if (e.pointerId === input.id) moveStick(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, e => { if (e.pointerId === input.id) endStick(); });
  document.addEventListener('touchmove', e => { if (G.on) e.preventDefault(); }, {passive: false});
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (G.on && /^Arrow/.test(e.code)) e.preventDefault(); if ((e.code === 'KeyP' || e.code === 'Escape') && G.on) pause(!G.paused); keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); endStick(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.on) pause(true); if (AC) AC.suspend().catch(() => {}); } else if (AC) wakeAudio(); });
  const start = () => { wakeAudio(); document.activeElement?.blur(); setup(P.mode, true); };
  $('play').onclick = start; $('again').onclick = start;
  $('quit').onclick = finish;
  $('home').onclick = () => setup('classic', false);
  $('pause').onclick = e => { e.currentTarget.blur(); pause(!G.paused); };
  for (const b of document.querySelectorAll('.snd')) b.onclick = e => { muted = !muted; save('muted', muted); wakeAudio(); e.currentTarget.blur(); sndText(); };
}
function pause(p) { G.paused = p; endStick(); $('pause').textContent = p ? '계속하기' : '일시정지'; $('quit').hidden = !p; if (p) say('잠깐 멈춤', 0); else say('출발!', 600); }
const sndText = () => { document.querySelectorAll('.snd').forEach(b => { b.textContent = muted ? '소리 꺼짐' : '소리 켜짐'; }); };

/* ---------- 메뉴 ---------- */
function showBest() { const b = P.best[P.map + '-' + P.mode]; $('best').textContent = b ? `최고 기록 ${b}${P.mode === 'solo' ? '%' : '점'}, ${P.games}판 중 ${P.wins}승` : '화면을 끌어서 움직여요 (키보드는 방향키)'; }
const choices = (id, obj, cur, set) => $(id).replaceChildren(...Object.entries(obj).map(([k, m]) => { const b = document.createElement('button'); b.textContent = m.name; b.setAttribute('aria-pressed', k === cur); b.onclick = () => { set(k); keep(); menu(); }; return b; }));
const price = k => Math.round(UPS[k].cost * Math.pow(P.up[k] + 1, 1.5) / 10) * 10;
function tab(id) { for (const t of ['tmain', 'tup', 'tset']) $(t).hidden = t !== id; }
function menu() {
  choices('maps', Object.fromEntries(MAP_ORDER.map(k => [k, {name: MAPS[k].tab || MAPS[k].name}])), P.map, k => { if (k !== P.map || !city || city.key !== k) { P.map = k; setTimeout(() => setup('classic', false), 30); } });
  choices('modes', MODES, P.mode, k => { P.mode = k; }); choices('diff', DIFF, P.diff, k => { P.diff = k; });
  $('skins').replaceChildren(...SKINS.map((c, i) => { const b = document.createElement('button'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `구멍 색 ${i + 1}`); b.setAttribute('aria-pressed', c === P.skin); b.onclick = () => { P.skin = c; keep(); menu(); }; return b; }));
  $('ups').replaceChildren(...Object.entries(UPS).map(([k, u]) => {
    const li = document.createElement('li'), d = document.createElement('div'), sm = document.createElement('small'), b = document.createElement('button'), n = P.up[k], full = n >= u.max, c = price(k);
    d.textContent = `${u.name} ${n}/${u.max}`; sm.textContent = u.desc; d.append(sm); b.textContent = full ? '완료' : `${c} 코인`; b.disabled = full || P.coins < c;
    b.onclick = () => { P.coins -= c; P.up[k]++; keep(); wakeAudio(); tone(520, 1040, .2, .14, 'triangle'); menu(); }; li.append(d, b); return li;
  }));
  if (document.activeElement !== $('name')) $('name').value = P.name;
  $('music').textContent = P.music ? '음악 켜짐' : '음악 꺼짐';
  $('eco').textContent = P.eco ? '절전 켜짐' : '절전 꺼짐'; $('eco').setAttribute('aria-pressed', P.eco);
  $('coins').textContent = `내 코인 ${P.coins}`; $('desc').textContent = MODES[P.mode].desc; { const c = CITY[P.map]; $('where').textContent = `${MAPS[P.map].area}${c ? ` (북위 ${c.center[0].toFixed(3)}°, ${c.center[1] < 0 ? '서경' : '동경'} ${Math.abs(c.center[1]).toFixed(3)}°)` : ''}`; } showBest(); sndText();
}
$('name').oninput = e => { P.name = e.target.value.slice(0, 8); keep(); };
$('music').onclick = () => { P.music = !P.music; keep(); wakeAudio(); menu(); };
$('eco').onclick = () => { P.eco = !P.eco; keep(); menu(); };
$('toup').onclick = () => tab('tup'); $('toset').onclick = () => tab('tset');
document.querySelectorAll('.back').forEach(b => { b.onclick = () => tab('tmain'); });

/* ---------- 시작 ---------- */
let sdt = 1 / 60;
function frame(t) {
  requestAnimationFrame(frame);
  // 발열 줄이기: 게임은 최대 60프레임, 메뉴와 절전은 30프레임, 멈춘 화면은 아예 그리지 않는다.
  const slow = !G.on || P.eco;
  if (last && t - last < (slow ? 1000 / 30 : 1000 / 60) - 3) return;
  if (G.paused || G.over) { if (++idle > 3) { last = t; return; } } else idle = 0;
  const raw = Math.min(.1, (t - last) / 1000 || 0); if (last && !slow) watchSpeed(t - last); last = t;
  sdt += (raw - sdt) * .25; const dt = Math.min(.05, sdt);   // 프레임 간격의 잔떨림을 걸러 움직임을 고르게
  if (!G.paused && !G.over) { readKeys(); step(dt); showGain(dt); }
  draw(dt); hud(dt);
}
menu();
try {
  if (!window.THREE) throw new Error('three.js');
  M = new THREE.Matrix4(); Q = new THREE.Quaternion(); Q2 = new THREE.Quaternion(); V = new THREE.Vector3(); S = new THREE.Vector3(); UP = new THREE.Vector3(0, 1, 0);
  defineTypes(); defineMapTypes(); initScene(); initBuildings(); initGems(); bind();
  const boot = () => { $('play').disabled = false; $('play').textContent = '시작'; setup('classic', false); menu(); requestAnimationFrame(frame); };
  loadCity(P.map).then(boot, () => { $('play').textContent = '지도를 불러오지 못했어요'; $('desc').textContent = '인터넷 연결을 확인하고 새로 열어 주세요.'; });
} catch (e) {
  console.error(e); $('play').textContent = '실행할 수 없어요'; $('desc').textContent = '3D 화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 열어 주세요.';
}
