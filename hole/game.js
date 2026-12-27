'use strict';
// 꿀꺽 시티 — 구멍으로 도시를 삼키는 게임. 화면은 Three.js r128, 나머지는 이 파일 하나.

/* ---------- 조절값 ---------- */
const N = 7, PITCH = 36, MAXH = 10;              // 한 변의 블록 수(홀수), 블록 간격, 최대 구멍 수
const HALF = (N - 1) / 2 * PITCH + 25;           // 맵 반지름
const cross = () => ((Math.random() * (N - 1) | 0) - (N - 2) / 2) * PITCH;   // 아무 교차로
const RADII  = [1, 1.35, 1.8, 2.4, 3.1, 3.9, 4.8, 5.8, 6.9, 8.1, 9.6];      // 레벨별 구멍 크기
const LEVELS = [0, 10, 28, 60, 110, 190, 310, 480, 700, 1000, 1400];        // 레벨별 필요 점수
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
const P = {rev: 0, name: '나', coins: 0, up: {size: 0, speed: 0, boost: 0}, best: {}, skin: SKINS[0], mode: 'classic', map: 'city', diff: 'normal', eco: false, games: 0, wins: 0};
function adopt(d) {
  if (!d || typeof d !== 'object') return;
  for (const k of ['rev', 'coins', 'games', 'wins']) if (Number.isFinite(d[k])) P[k] = Math.max(0, d[k]);
  P.eco = d.eco === true;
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

/* ---------- 소리 ---------- */
let AC = null, muted = load('muted', false), lastPop = 0;
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (muted || !AC || AC.state !== 'running') return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
function wakeAudio() {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume().catch(() => {}); } catch {}
}
function popSound(fit) {
  const n = performance.now(); if (n - lastPop < 45) return; lastPop = n;
  window.buzz?.(fit > 3 ? 'HEAVY' : fit > 1 ? 'MEDIUM' : 'LIGHT');         // 아이폰 앱에서만 진동
  const f = 620 / (1 + fit * .5); tone(f, f * .4, .13 + fit * .03, .16, fit > 3 ? 'triangle' : 'sine');
}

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
let last = 0, idle = 0, renderer, scene, camera, sun, ground, solidMat, city = null;
const uH = {value: []};
const small = Math.min(innerWidth, innerHeight) < 600;

function initScene() {
  uH.value = Array.from({length: MAXH}, () => new THREE.Vector3());
  renderer = new THREE.WebGLRenderer({canvas: $('c'), antialias: devicePixelRatio < 2.5});
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = small ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#35c3d6');
  camera = new THREE.PerspectiveCamera(42, 1, 1, 420);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8ff', .68));
  sun = new THREE.DirectionalLight('#fff2d9', .5); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.bias = -.0012; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);
  solidMat = new THREE.MeshLambertMaterial({vertexColors: true});
  ground = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({vertexColors: true}));
  ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
  // 구멍 자리의 땅은 그리지 않는다. 그래서 떨어지는 물건이 땅 아래로 실제로 보인다.
  ground.material.onBeforeCompile = s => {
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

/* ---------- 도시 만들기 ---------- */
const quad = (c, w, d, x, y, z) => ({g: new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), c, x, y, z});
const disc = (c, r, x, y, z) => ({g: new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), c, x, y, z});

// 블록을 시계 방향으로 도는 길. 이웃 블록의 차와는 자연스럽게 반대 차선이 된다.
function loopAt(m, s) {
  const e = m.off, c = Math.min(2, e / 3), L = 2 * (e - c), A = Math.PI / 2 * c, seg = L + A;
  s = ((s % (4 * seg)) + 4 * seg) % (4 * seg);
  const k = s / seg | 0; let u = s - k * seg, x, z, a;
  if (u < L) { x = -e + c + u; z = -e; a = Math.PI / 2; }
  else { const t = (u - L) / c; x = e - c + Math.sin(t) * c; z = -e + c - Math.cos(t) * c; a = Math.PI / 2 - t; }
  const q = [[x, z], [-z, x], [-x, -z], [z, -x]][k];
  return [m.cx + q[0], m.cz + q[1], a - k * Math.PI / 2];
}

let deco = null, squads = [], waveNo = 0, waveT = 0, squadT = 0;
/* ---------- 몰려오는 부대 ---------- */
// 한 부대: 대열을 맞춰 걷다가 구멍 쪽으로 천천히 방향을 튼다. 먹힌 병사는 대기열로 돌아가 다음 부대가 된다.
function addSquad(target, angle, plan) {
  const far = Math.min(75, cam.d * .75 + 14), lim = HALF - 8; let x, z;
  for (let i = 0; i < 10; i++) {
    x = clamp(target.x + Math.sin(angle) * far, -lim, lim); z = clamp(target.z + Math.cos(angle) * far, -lim, lim);
    if (Math.hypot(x - target.x, z - target.z) > far * .8) break; angle += .7;
  }
  const s = {x, z, a: Math.atan2(target.x - x, target.z - z), sp: plan.sp * rnd(.9, 1.1), age: 0, target, men: []};
  let row = 0;
  for (const [t, n, cols, gap] of plan.rows) {
    const free = city.horde.filter(o => o.t.name === t && o.st === 2 && !o.sq).slice(0, n);
    free.forEach((o, i) => {
      Object.assign(o, {st: 0, sc: .01, y: 0, tilt: 0, vy: 0, by: null, loose: false, shake: 0, paid: false, sq: s, ox: (i % cols - (cols - 1) / 2) * gap + rnd(-.15, .15), oz: -row - (i / cols | 0) * gap, ph: rnd(6)}); s.men.push(o);
    });
    row += Math.ceil(n / cols) * gap + .8;
  }
  if (s.men.length) { squads.push(s); marchMen(s); }
}
function planFor(lv) {
  const c = ['orc', 'orc', 'guard']; if (lv >= 2) c.push('wolf', 'wolf'); if (lv >= 4) c.push('ogre', 'ogre'); if (lv >= 6) c.push('chief', 'mammoth');
  return {
    orc: {sp: 3.6, rows: [['orc', 40, 8, 1.15]]}, guard: {sp: 3.2, rows: [['orcguard', 14, 7, 1.3], ['orc', 21, 7, 1.15]]},
    wolf: {sp: 6, rows: [['wolf', 9, 3, 2.4]]}, ogre: {sp: 2.8, rows: [['ogre', 4, 4, 4], ['orc', 24, 12, 1.15]]},
    chief: {sp: 2.8, rows: [['orcguard', 10, 10, 1.3], ['chief', 1, 1, 5], ['orc', 24, 12, 1.15]]}, mammoth: {sp: 3, rows: [['mammoth', 2, 2, 9], ['orc', 20, 10, 1.15]]},
  }[pick(c)];
}
function marchMen(s) {
  const sa = Math.sin(s.a), ca = Math.cos(s.a), lim = HALF - 1.5;
  for (const o of s.men) if (o.st === 0 && !o.loose) {
    o.x = clamp(s.x + o.ox * ca + o.oz * sa, -lim, lim); o.z = clamp(s.z - o.ox * sa + o.oz * ca, -lim, lim);
    o.ry = s.a; o.y = Math.abs(Math.sin(G.t * s.sp * 2.4 + o.ph)) * .14 * Math.min(2.5, o.t.fit + .5);
  }
}
function stepHorde(dt) {
  const alive = holes.filter(h => h.alive); if (!alive.length) return;
  const focus = me && me.alive ? me : pick(alive);
  if ((squadT -= dt) <= 0) {                       // 평소에도 부대가 끊이지 않는다
    squadT = .9; const near = squads.filter(s => Math.hypot(s.x - focus.x, s.z - focus.z) < 90).reduce((n, s) => n + s.men.length, 0);
    if (near < 170 + focus.lv * 14) addSquad(focus, rnd(6.28), planFor(focus.lv));
  }
  if ((waveT -= dt) <= 0) {                        // 20초마다 한 방향에서 대군
    waveT = 20; waveNo++; const a = rnd(6.28);
    for (let i = -2; i <= 2; i++) addSquad(focus, a + i * .3, planFor(focus.lv));
    if (G.on) { say(`오크 대군 ${waveNo}진!`, 1500); [110, 110, 147].forEach((f, i) => tone(f, f * .97, .4, .16, 'sawtooth', i * .28)); }
  }
  for (const s of squads) {
    s.age += dt; if (!s.target.alive) s.target = focus;
    const dx = s.target.x - s.x, dz = s.target.z - s.z, d = Math.hypot(dx, dz);
    if (d > 4) { let da = Math.atan2(dx, dz) - s.a; da = Math.atan2(Math.sin(da), Math.cos(da)); s.a += clamp(da, -.6 * dt, .6 * dt); }
    s.x = clamp(s.x + Math.sin(s.a) * s.sp * dt, -HALF + 3, HALF - 3); s.z = clamp(s.z + Math.cos(s.a) * s.sp * dt, -HALF + 3, HALF - 3);
    const gone = s.age > 40 && d > cam.d * .8 + 25;
    s.men = s.men.filter(o => { if (gone && o.st === 0) { o.st = 2; o.sc = 0; } if (o.st === 2) o.sq = null; return o.st !== 2; });
    marchMen(s);
  }
  squads = squads.filter(s => s.men.length);
}
function buildCity(key) {
  if (city) for (const m of city.meshes) { scene.remove(m); m.dispose(); }
  if (deco) { scene.remove(deco); deco.geometry.dispose(); }
  const map = MAPS[key], F = [], D = [], objs = [], W = HALF;
  scene.background.set(map.sea); document.body.style.background = map.sea;
  for (let i = 0; i < 26; i++) {                   // 바깥 풍경
    const a = i / 26 * 6.283 + rnd(.2), d = W * 1.42 + rnd(20, 60), x = Math.cos(a) * d, z = Math.sin(a) * d, y = -1.5;
    if (map.boats && i % 3) D.push(box('#fff', 3, 1.2, 7, x, y, z), box('#ff5470', 3.1, .4, 7.1, x, y + .8, z), box('#ffd23f', .2, 7, .2, x, y, z), box('#fff', .15, 5, 3, x, y + 2, z + 1.6));
    else D.push(cyl(map.isle[0], 9, 12, 1.6, x, y, z, 14), cyl(map.isle[1], 5, 8, 2, x, y + 1.4, z, 12), cyl(map.isle[2], 0, 2.4, 6, x + 1, y + 3, z, 7), cyl(map.isle[2], 0, 1.9, 4, x - 3, y + 2.6, z + 1, 7));
  }
  deco = new THREE.Mesh(merge(D), solidMat); scene.add(deco);
  F.push(quad(map.road, W * 2, W * 2, 0, 0, 0));
  for (const s of [-1, 1]) {                       // 가장자리 길, 옹벽, 바다
    F.push(quad(map.shore, W * 2, 3, 0, .03, s * (W - 1.5)), quad(map.shore, 3, W * 2, s * (W - 1.5), .03, 0));
    F.push(box(map.wall, W * 2, 1.6, .1, 0, -1.61, s * W), box(map.wall, .1, 1.6, W * 2, s * W, -1.61, 0));
    F.push(quad(map.sea, 1000, 300, 0, -1.2, s * (W + 150)), quad(map.sea, 300, W * 2, s * (W + 150), -1.2, 0));
    F.push(quad(map.foam, W * 2 + 8, 4, 0, -1.1, s * (W + 2)), quad(map.foam, 4, W * 2, s * (W + 2), -1.1, 0));
  }
  const put = (t, x, z, ry = 0, extra) => {
    const o = {t: T[t], v: Math.random() * T[t].geos.length | 0, x, z, y: 0, ry, x0: x, z0: z, st: 0, vy: 0, tilt: 0, ax: 1, az: 0, sc: 1, shake: 0, back: 0, by: null, m: new Float32Array(16), ...extra};
    objs.push(o); return o;
  };
  const inner = shuffle([...map.inner]), outer = shuffle([...map.outer]), mid = (N - 1) / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ring = Math.max(Math.abs(i - mid), Math.abs(j - mid)), kind = ring === 0 ? map.center : ring < mid ? inner.pop() : outer.pop();
    const cx = (i - mid) * PITCH, cz = (j - mid) * PITCH, first = objs.length, [floor, fill] = BLOCKS[kind];
    F.push(quad(map.walk, 26, 26, cx, .02, cz), quad(floor, 21, 21, cx, .035, cz));
    if (!map.wild) for (const s of [-1, 1]) for (let q = 0; q < 5; q++) F.push(quad('#fff', .7, 2.4, cx + 14.2 + q * 1.9, .02, cz + s * 11), quad('#fff', 2.4, .7, cx + s * 11, .02, cz + 14.2 + q * 1.9));
    if (!map.wild) for (let q = -3; q <= 3; q++) F.push(quad(map.line, .25, 1.5, cx + 18, .02, cz + q * 2.8), quad(map.line, 1.5, .25, cx + q * 2.8, .02, cz + 18));
    const P = (t, x, z, ry, e) => put(t, cx + x, cz + z, ry, e);
    for (let side = 0; side < 4; side++) {         // 보도 위 소품
      const a = side * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), at = (t, u, v = 12.2) => P(t, u * ca + v * sa, -u * sa + v * ca, a);
      at(map.corner, 11.9, 11.9);
      for (let u = -9.5; u < 11; u += 2.4) at(pick(map.street), u + rnd(-.4, .4));
    }
    let layer = .04; const lift = () => layer += .005;
    fill({P,
      scatter(t, c, e = 9.5) {
        for (let n = 0, tries = 0; n < c && tries < c * 12; tries++) {
          const x = rnd(-e, e), z = rnd(-e, e), f = T[t].fit; let hit = false;
          for (let k = first; k < objs.length && !hit; k++) { const o = objs[k], g = f + o.t.fit; hit = Math.abs(o.x - cx - x) < g && Math.abs(o.z - cz - z) < g; }
          if (!hit) { P(t, x, z, rnd(6.28)); n++; }
        }
      },
      rect: (c, w, d, x, z) => F.push(quad(c, w, d, cx + x, layer, cz + z)),
      disc: (c, rad, x, z) => F.push(disc(c, rad, cx + x, lift(), cz + z)),
    });
    const nc = 2 + (Math.random() < .5), sp = rnd(4, 6);   // 돌아다니는 차와 사람
    for (let n = 0; n < nc; n++) put(pick(map.cars), 0, 0, 0, {mv: {cx, cz, off: 15.6, s: n * 40, sp}});
    for (let n = 0; n < 3; n++) put(pick(map.walkers), 0, 0, 0, {mv: {cx, cz, off: 11.1, s: rnd(88), sp: rnd(1, 1.7) * (n % 2 ? -1 : 1)}});
  }
  for (const [t, n] of Object.entries(map.horde || {})) for (let i = 0; i < n; i++) put(t, 0, 0, 0, {horde: true, st: 2, sc: 0});
  squads = []; waveNo = 0; waveT = 6; squadT = 0;
  ground.geometry.dispose(); ground.geometry = merge(F);
  const meshes = [], groups = new Map();
  for (const o of objs) { const g = o.t.geos[o.v]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); }
  for (const [g, list] of groups) {
    const m = new THREE.InstancedMesh(g, solidMat, list.length);
    m.castShadow = true; m.receiveShadow = list[0].t.fit > 2; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.userData.list = list; meshes.push(m); scene.add(m);
    list.forEach((o, i) => { if (o.mv) moveObj(o, 0); place(o); m.instanceMatrix.array.set(o.m, i * 16); });
  }
  city = {objs, meshes, total: objs.filter(o => !o.horde).length, eaten: 0, warm: true, horde: map.horde ? objs.filter(o => o.horde) : null};
}
// 화면(과 그림자)에 걸리는 물건만 골라 GPU로 보낸다. 맵이 넓어져도 그리는 양은 그대로다.
function cull() {
  if (city.warm) { city.warm = false; return; }    // 첫 장면에서 전부 한 번 그려 두면 플레이 중에 새 물건이 나타나도 멈칫하지 않는다
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const c = camera.position;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    V.set(a, b, .5).unproject(camera).sub(c); const k = -c.y / Math.min(V.y, -.05), x = c.x + V.x * k, z = c.z + V.z * k;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  for (const mesh of city.meshes) {
    const list = mesh.userData.list, t = list[0].t, g = t.h + t.fit + 1, arr = mesh.instanceMatrix.array; let n = 0;
    for (const o of list) if (o.st !== 2 && o.x > x0 - g && o.x < x1 + g && o.z > z0 - g && o.z < z1 + g) arr.set(o.m, n++ * 16);
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.updateRange.count = n * 16; mesh.instanceMatrix.needsUpdate = true;
  }
}
function moveObj(o, dt) { o.mv.s += o.mv.sp * dt; const [x, z, a] = loopAt(o.mv, o.mv.s); o.x = x; o.z = z; o.ry = o.mv.sp < 0 ? a + Math.PI : a; }

let M, Q, Q2, V, S, UP;
function place(o) {
  Q.setFromAxisAngle(UP, o.ry);
  if (o.tilt) Q.premultiply(Q2.setFromAxisAngle(V.set(o.ax, 0, o.az), o.tilt));
  M.compose(V.set(o.x, o.y, o.z), Q, S.setScalar(o.sc));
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
    const x = cross(), z = cross();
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
    h.goal = {x: clamp(h.x + Math.cos(a) * 20, -HALF + 17, HALF - 17) * .9, z: clamp(h.z + Math.sin(a) * 20, -HALF + 17, HALF - 17) * .9}; return;
  }
  if (prey && Math.random() < DIFF[P.diff].hunt) { h.goal = prey; return; }
  let bs = 0;
  for (const o of city.objs) if (!o.st && o.t.fit < h.r * .97) {
    const d = Math.hypot(o.x - h.x, o.z - h.z), s = o.t.pts / (d + 2 + h.r) * rnd(.75, 1.25);
    if (s > bs) { bs = s; h.goal = o; }
  }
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
  const kinds = Object.keys(BOOST).filter(k => k !== 'freeze' || holes.length > 1), k = pick(kinds), a = cross(), b = cross() + pick([-12, 0, 12]);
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
  if (play) say(mode === 'solo' ? '싹 비우자!' : '출발!', 1200);
}
let sayT = 0;
function say(t, ms = 1600) { const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => m.classList.remove('on'), ms); }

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
  if (city.horde) stepHorde(dt);
  const pull = me && me.alive && me.fx.magnet > 0 ? me.r * 2.2 + 4 : 0;
  // 물건
  for (const o of city.objs) {
    if (o.st === 2) {
      if (o.back && (o.back -= dt) <= 0) {         // 작은 물건은 한참 뒤 다시 생긴다
        if (holes.some(h => h.alive && Math.hypot(h.x - o.x0, h.z - o.z0) < 14 + h.r * 3)) { o.back = 3; continue; }
        Object.assign(o, {st: 0, x: o.x0, z: o.z0, y: 0, tilt: 0, vy: 0, sc: .01, back: 0, by: null, ry: o.ry0, loose: false}); if (o.mv) moveObj(o, 0);
      }
      continue;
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
        if (h.isMe && G.on) { popSound(f); gain.n += o.t.pts; }
      }
      if (o.y < -o.t.h - 1.5) { o.st = 2; o.sc = 0; if (!o.horde) city.eaten++; o.back = o.horde ? 0 : G.mode === 'relax' || G.mode !== 'solo' && f < 4 ? rnd(18, 35) : 0; }
      place(o); continue;
    }
    let dirty = !!(o.mv || o.sq) && !o.loose; if (dirty && o.mv) moveObj(o, dt);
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
        o.ax = d > .01 ? dz / d : 1; o.az = d > .01 ? -dx / d : 0; break;
      }
      o.shake = .15; o.ax = 1; o.az = 0;            // 아직 너무 크면 흔들리기만
    }
    if (dirty) place(o);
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
    h.g.children.forEach((m, k) => { if (k > 1) m.position.y = (.075 + k * .008) / h.g.scale.y; });
    if (h.bar) { const a = LEVELS[h.lv], b = LEVELS[h.lv + 1], p = b ? clamp((h.score - a) / (b - a), 0, 1) : 1; h.bar.geometry.setDrawRange(0, Math.round(64 * p) * 6); }
    if (h.safe) h.rim.visible = (h.safe * 8 | 0) % 2 === 0; else h.rim.visible = true;
  });
  for (let i = holes.length; i < MAXH; i++) uH.value[i].set(0, 0, 0);
  // 카메라
  const f = me || holes[holes.length - 1], tall = Math.max(1, Math.pow(1 / camera.aspect, .55));
  const want = me ? (20 + f.r * 6.2) * tall : 62 * tall, k = cam.snap ? 1 : 1 - Math.exp(-dt * 5);
  cam.d += (want - cam.d) * (cam.snap ? 1 : 1 - Math.exp(-dt * 2));
  const fx = f ? f.x : 0, fz = f ? f.z : 0; cam.x += (fx - cam.x) * k * (me ? 1 : .3); cam.z += (fz - cam.z) * k * (me ? 1 : .3); cam.snap = false;
  camera.position.set(cam.x, cam.d * .86, cam.z + cam.d * .52); camera.lookAt(cam.x, 0, cam.z + (me ? 0 : cam.d * .08)); camera.updateMatrixWorld();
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
  $('rank').hidden = holes.length === 1;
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
  c.addEventListener('pointerdown', e => { if (!G.on || G.paused || input.id !== null) return; input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; try { c.setPointerCapture(e.pointerId); } catch {} $('stick').hidden = false; moveStick(e); });
  c.addEventListener('pointermove', e => { if (e.pointerId === input.id) moveStick(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, e => { if (e.pointerId === input.id) endStick(); });
  document.addEventListener('touchmove', e => { if (G.on) e.preventDefault(); }, {passive: false});
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (G.on && /^Arrow/.test(e.code)) e.preventDefault(); if ((e.code === 'KeyP' || e.code === 'Escape') && G.on) pause(!G.paused); keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); endStick(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.on) pause(true); if (AC) AC.suspend().catch(() => {}); } else if (AC) AC.resume().catch(() => {}); });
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
const choices = (id, obj, cur, set) => $(id).replaceChildren(...Object.entries(obj).map(([k, m]) => { const b = document.createElement('button'); b.textContent = m.name; b.setAttribute('aria-pressed', k === cur); if (m.wide) b.className = 'wide'; b.onclick = () => { set(k); keep(); menu(); }; return b; }));
const price = k => Math.round(UPS[k].cost * Math.pow(P.up[k] + 1, 1.5) / 10) * 10;
function tab(id) { for (const t of ['tmain', 'tup', 'tset']) $(t).hidden = t !== id; }
function menu() {
  choices('maps', MAPS, P.map, k => { if (k !== P.map) { P.map = k; setTimeout(() => setup('classic', false), 30); } });
  choices('modes', MODES, P.mode, k => { P.mode = k; }); choices('diff', DIFF, P.diff, k => { P.diff = k; });
  $('skins').replaceChildren(...SKINS.map((c, i) => { const b = document.createElement('button'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `구멍 색 ${i + 1}`); b.setAttribute('aria-pressed', c === P.skin); b.onclick = () => { P.skin = c; keep(); menu(); }; return b; }));
  $('ups').replaceChildren(...Object.entries(UPS).map(([k, u]) => {
    const li = document.createElement('li'), d = document.createElement('div'), sm = document.createElement('small'), b = document.createElement('button'), n = P.up[k], full = n >= u.max, c = price(k);
    d.textContent = `${u.name} ${n}/${u.max}`; sm.textContent = u.desc; d.append(sm); b.textContent = full ? '완료' : `${c} 코인`; b.disabled = full || P.coins < c;
    b.onclick = () => { P.coins -= c; P.up[k]++; keep(); wakeAudio(); tone(520, 1040, .2, .14, 'triangle'); menu(); }; li.append(d, b); return li;
  }));
  if (document.activeElement !== $('name')) $('name').value = P.name;
  $('eco').textContent = P.eco ? '절전 켜짐' : '절전 꺼짐'; $('eco').setAttribute('aria-pressed', P.eco);
  $('coins').textContent = `내 코인 ${P.coins}`; $('desc').textContent = MODES[P.mode].desc; showBest(); sndText();
}
$('name').oninput = e => { P.name = e.target.value.slice(0, 8); keep(); };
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
  defineTypes(); defineMapTypes(); initScene(); initGems(); bind(); setup('classic', false);
  $('play').disabled = false; $('play').textContent = '시작';
  requestAnimationFrame(frame);
} catch (e) {
  console.error(e); $('play').textContent = '실행할 수 없어요'; $('desc').textContent = '3D 화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 열어 주세요.';
}
