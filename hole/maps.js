'use strict';
// 맵 네 곳의 물건 모형과 배치. 도형 함수(box, cyl, ball …)와 def()는 game.js에 있다.

function defineMapTypes() {
  const fence = (c, r, n, h) => Array.from({length: n}, (_, i) => box(c, .14, h, .14, Math.cos(i / n * 6.283) * r, 0, Math.sin(i / n * 6.283) * r));
  const dome = (c, r, x, y, z, sy = 1) => ({g: new THREE.SphereGeometry(r, 14, 6, 0, 6.2832, 0, 1.5708).scale(1, sy, 1), c, x, y, z});
  /* 눈꽃 마을 */
  def('snowman', .55, 1.9, 2, ['#ff5470', '#3a86ff'], c => [ball('#fff', .55, 0, .45), ball('#fff', .42, 0, 1.15), ball('#fff', .3, 0, 1.65), cyl(c, .4, .4, .14, 0, 1.36), cyl('#2b2740', .2, .2, .3, 0, 1.85), box('#ff9345', .08, .08, .3, 0, 1.6, .35)]);
  def('penguin', .34, 1, 1, [0], () => [ball('#2b3050', .34, 0, .45, 0, 1.3), ball('#fff', .26, 0, .42, .13, 1.3), ball('#2b3050', .22, 0, .92), box('#ff9f1c', .12, .07, .2, 0, .86, .22), box('#ff9f1c', .4, .06, .28, 0, 0, .1)]);
  def('gift', .4, .7, 1, ['#ff5470', '#2ec4b6', '#a56bff'], c => [box(c, .6, .5, .6), box('#ffd23f', .14, .52, .62), box('#ffd23f', .62, .52, .14), ball('#ffd23f', .14, 0, .58)]);
  def('candy', .4, 2.4, 2, [0], () => { const p = []; for (let i = 0; i < 7; i++) p.push(cyl(i % 2 ? '#fff' : '#ff4d5e', .11, .11, .3, 0, i * .3)); return [...p, box('#ff4d5e', .5, .2, .2, .2, 2.05), box('#fff', .2, .3, .2, .42, 1.8)]; });
  def('sled', .7, .8, 3, ['#ff5470', '#3a86ff'], c => [box(c, .9, .14, 1.7, 0, .3), box('#c97b48', .1, .3, 1.8, -.35), box('#c97b48', .1, .3, 1.8, .35), box(c, .9, .4, .1, 0, .4, -.8)]);
  def('snowpine', .9, 4.2, 3, [0], () => { const p = [cyl('#8a5638', .16, .2, .8, 0, 0, 0, 7)]; [[1.2, .7], [.95, 1.7], [.65, 2.7]].forEach(([r, y]) => p.push(cyl('#3a9480', r * .35, r, 1, 0, y, 0, 8), cyl('#fff', 0, r * .62, .75, 0, y + .55, 0, 8))); return p; });
  def('ice', 1.2, 3, 5, ['#a8ecff', '#c4d8ff'], c => [cyl(c, 0, .6, 3, 0, 0, 0, 5), cyl(c, 0, .5, 2, .6, 0, .2, 5), cyl('#e8fbff', 0, .45, 1.6, -.5, 0, .3, 5)]);
  def('igloo', 2.4, 2.4, 14, [0], () => [dome('#f4fbff', 2.3, 0, 0, 0, 1), box('#dcecf8', 1.7, 1.5, 1.4, 0, 0, 2), box('#4a5a86', 1, 1.05, .1, 0, 0, 2.7), cyl('#cfe2f2', 2.32, 2.36, .12, 0, .8, 0, 18)]);
  def('plow', 1.6, 2.2, 9, ['#ffb703', '#ff5470'], c => [box(c, 1.9, .8, 3, 0, .5), box(c, 1.6, 1, 1.4, 0, 1.3, -.4), box('#39406b', 1.65, .6, 1.1, 0, 1.55, -.3), box('#cfd2e0', 2.6, .9, .2, 0, .1, 1.9), box('#2b2740', .5, .8, 3.1, -.95), box('#2b2740', .5, .8, 3.1, .95)]);
  def('cabin', 3.3, 6, 24, ['#a8623c', '#8a4f3d', '#c07a4a'], c => [box(c, 5.4, 3, 5), roof('#ffffff', 6.6, 2.6, 6, 3), box('#6b4a3c', .8, 1.6, .8, 1.5, 4, -1), box('#fff', .95, .2, .95, 1.5, 5.6, -1), box('#5b3426', 1, 1.9, .12, 0, 0, 2.5), box('#ffe08a', 1.1, 1, .1, -1.7, 1.1, 2.5), box('#ffe08a', 1.1, 1, .1, 1.7, 1.1, 2.5)]);
  def('lodge', 4.6, 9, 55, ['#b56a45', '#6f86c9'], c => { const p = [box(c, 7.6, 5.6, 6.4), roof('#fff', 9, 3.4, 7.6, 5.6)]; for (let y = .9; y < 5; y += 2.4) for (let x = -2.7; x < 3; x += 1.8) p.push(box('#ffe08a', 1, 1.2, .1, x, y, 3.2)); return p; });
  def('icetower', 5.4, 18, 80, [['#8fd4f5', '#fff'], ['#b9b4ff', '#fff']], ([c, t]) => [cyl(c, 3.4, 4.6, 12, 0, 0, 0, 8), cyl(t, 4.3, 3.6, 1.2, 0, 12, 0, 8), cyl('#6f9fe0', 0, 3.8, 5, 0, 13.2, 0, 8), cyl(t, 4.8, 5, .8, 0, 0, 0, 8), box('#4a5a86', 1.7, 2.8, .3, 0, .4, 4.3), box('#ffe9a0', .9, 1.6, .3, 0, 5.5, 3.85), box('#ffe9a0', .9, 1.6, .3, 0, 9, 3.55)]);
  def('xmas', 7.8, 28, 200, [0], () => { const p = [cyl('#fff', 7.4, 7.8, .8, 0, 0, 0, 24), cyl('#8a5638', 1.2, 1.5, 3, 0, .5)]; [[7, 3], [5.8, 8], [4.5, 13], [3, 18]].forEach(([r, y], k) => { p.push(cyl('#2f8f62', r * .25, r, 6, 0, y, 0, 12), cyl('#fff', r * .97, r * 1.02, .35, 0, y - .1, 0, 12)); for (let i = 0; i < 9 - k; i++) { const a = i / (9 - k) * 6.283 + k; p.push(ball(SKINS[(i + k) % 6], .5, Math.cos(a) * r * .8, y + 1.3, Math.sin(a) * r * .8)); } }); return [...p, ball('#ffd23f', 1.3, 0, 25)]; });
  /* 사막 */
  def('pot', .33, .9, 1, ['#d9734a', '#3a9fb5'], c => [cyl(c, .32, .2, .6), cyl(c, .2, .24, .2, 0, .6), cyl('#fff1d6', .33, .33, .1, 0, .35)]);
  def('rock', .7, .9, 2, ['#c98d5e', '#b97a52'], c => [ball(c, .65, 0, .3, 0, .8), ball(c, .4, .5, .2, .2)]);
  def('cactus', .55, 2.2, 2, ['#3f9b62', '#57b065'], c => [cyl(c, .24, .27, 2, 0, 0, 0, 8), box(c, .5, .2, .2, .35, .8), cyl(c, .13, .14, .8, .56, .8, 0, 7), box(c, .5, .2, .2, -.35, 1.1), cyl(c, .13, .14, .6, -.56, 1.1, 0, 7), ball('#ff6f91', .17, 0, 2.08)]);
  def('palm', .85, 4.6, 3, [0], () => { const p = [cyl('#a8703f', .14, .24, 3.9, 0, 0, 0, 7), ball('#7a4a2a', .26, .15, 3.8, .15)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.push({g: new THREE.BoxGeometry(1.7, .1, .5).translate(.85, 0, 0).rotateZ(-.4), c: i % 2 ? '#3fa35b' : '#58b866', x: 0, y: 4.1, z: 0, ry: a}); } return p; });
  def('camel', 1, 2.2, 5, ['#d99f5c', '#c98845'], c => [box(c, .8, .8, 1.7, 0, .9), ball(c, .45, 0, 1.75, -.1), box(c, .3, 1.1, .3, 0, 1.3, .95), box(c, .36, .36, .7, 0, 2.2, 1.15), ...[-.28, .28].flatMap(x => [-.6, .6].map(z => box(c, .2, .95, .2, x, 0, z))), box('#ff5470', .86, .3, .7, 0, 1.45, -.1)]);
  def('tent', 2.1, 2.9, 12, ['#ff5470', '#35a7b5', '#ffb703'], c => [cyl('#fff1d6', 1.7, 1.9, 1.4, 0, 0, 0, 10), cyl(c, 0, 2.2, 1.5, 0, 1.4, 0, 10), box('#6b3f2c', .9, 1.2, .2, 0, 0, 1.75)]);
  def('jeep', 1.3, 1.8, 6, ['#6fa287', '#f0e0b8', '#ff9345'], c => [box(c, 1.8, .6, 3.4, 0, .45), box('#39406b', 1.6, .55, .1, 0, 1.05, .6), box(c, 1.7, .12, 1.9, 0, 1.65, -.4), box('#5b4636', 1.5, .35, .5, 0, 1.05, -.6), wheel(.45, .34, -.9, 1.1), wheel(.45, .34, .9, 1.1), wheel(.45, .34, -.9, -1.1), wheel(.45, .34, .9, -1.1)]);
  def('column', .9, 4.6, 5, [0], () => [box('#ecd3a0', 1.5, .4, 1.5), cyl('#f6e3b8', .5, .58, 3.6, 0, .4, 0, 10), box('#ecd3a0', 1.4, .5, 1.4, 0, 4)]);
  def('obelisk', 1.8, 10, 18, [0], () => [box('#d9b071', 2.6, .8, 2.6), cyl('#f0d79c', .75, 1.2, 7.5, 0, .8, 0, 4), cyl('#ffd23f', 0, .78, 1.5, 0, 8.3, 0, 4)]);
  def('mud', 3.3, 5.6, 24, ['#e9b87c', '#f3cf9b', '#dca06c'], c => [box(c, 5.4, 3.4, 5), box(c, 5.8, .5, 5.4, 0, 3.4), dome('#3a9fb5', 1.7, 0, 3.9, 0), box('#6b3f2c', 1.1, 2, .1, 0, 0, 2.5), box('#5b86a8', .8, 1, .1, -1.7, 1.4, 2.5), box('#5b86a8', .8, 1, .1, 1.7, 1.4, 2.5), box('#b9774a', .2, .2, .7, -2, 2.9, 2.7), box('#b9774a', .2, .2, .7, 2, 2.9, 2.7)]);
  def('palace', 4.7, 11, 55, ['#fff1d6', '#f6cfa8'], c => [box(c, 7, 5.6, 6.6), dome('#ffb703', 2.5, 0, 5.6, 0, 1.2), cyl('#ffb703', 0, .2, 1.4, 0, 8.4, 0, 6), ...[-3.2, 3.2].flatMap(x => [cyl(c, .7, .8, 8, x, 0, 3, 10), dome('#3a9fb5', .9, x, 8, 3, 1.4)]), box('#6b3f2c', 1.8, 3, .1, 0, 0, 3.3), box('#5b86a8', .9, 1.6, .1, -1.9, 2.6, 3.3), box('#5b86a8', .9, 1.6, .1, 1.9, 2.6, 3.3)]);
  def('pyramid', 5.6, 8, 80, ['#f0c878', '#e6b865'], c => Array.from({length: 7}, (_, i) => box(i % 2 ? c : '#f7dc9e', 9.8 - i * 1.4, 1.15, 9.8 - i * 1.4, 0, i * 1.15)));
  def('greatpyramid', 8.2, 17, 200, [0], () => [...Array.from({length: 11}, (_, i) => box(i % 2 ? '#e8bb66' : '#f7dc9e', 15 - i * 1.32, 1.35, 15 - i * 1.32, 0, i * 1.35)), cyl('#ffd23f', 0, 1.2, 2, 0, 14.8, 0, 4), box('#6b3f2c', 2.2, 2.6, .4, 0, 0, 7.4)]);
  /* 놀이공원 */
  def('balloon', .4, 3, 2, ['#ff5470', '#ffd23f', '#35c3d6', '#a56bff'], c => [box('#4b3f72', .3, .4, .3), box('#fff', .04, 2, .04, 0, .4), ball(c, .42, 0, 2.6, 0, 1.2)]);
  def('bear', .5, 2, 2, ['#c98845', '#ffa9c6', '#8fc7ff'], c => [ball(c, .5, 0, .65, 0, 1.2), ball('#fff1dc', .34, 0, .62, .24, 1.1), ball(c, .42, 0, 1.55), ball(c, .16, -.32, 1.95), ball(c, .16, .32, 1.95), ball('#fff1dc', .18, 0, 1.45, .32), ball('#2b2740', .07, 0, 1.52, .5)]);
  def('teacup', 1.1, 1.3, 5, ['#ff9ec0', '#9be3d6', '#ffe08a'], c => [cyl('#fff', 1.15, 1, .15, 0, 0, 0, 16), cyl(c, 1, .6, .95, 0, .15, 0, 16), cyl('#7a4a34', .85, .85, .06, 0, 1.06, 0, 16), box(c, .5, .5, .16, 1.05, .4)]);
  def('bumper', .95, 1.2, 4, ['#ff5470', '#3a86ff', '#7ed957', '#ffb703'], c => [box('#2b2740', 1.6, .3, 2, 0, .1), box(c, 1.3, .45, 1.7, 0, .4), box('#fff', .9, .5, .2, 0, .8, -.4), box('#39406b', .7, .1, .5, 0, .85, .3)]);
  def('train', 1.6, 2, 8, ['#ff5470', '#35c3d6', '#ffb703'], c => [box(c, 1.9, 1, 3.4, 0, .4), box('#fff', 2, .2, 3.5, 0, 1.4), box('#fff1dc', 1.4, .3, 2.8, 0, 1.5), cyl('#ffd23f', .22, .3, .9, 0, 1.4, 1.2), wheel(.4, .3, -.95, 1), wheel(.4, .3, .95, 1), wheel(.4, .3, -.95, -1), wheel(.4, .3, .95, -1)]);
  def('stall', 1.8, 3.2, 10, ['#ff5470', '#a56bff', '#35c3d6'], c => [box('#fff6e4', 2.6, 1.1, 2), ...[-1.2, 1.2].flatMap(x => [-.9, .9].map(z => box('#fff', .12, 2.3, .12, x, 0, z))), cyl(c, 0, 2.2, 1.1, 0, 2.2, 0, 8), ball('#ffd23f', .2, 0, 3.3), box(c, 2.62, .3, 2.02, 0, .8)]);
  def('carousel', 3.6, 6, 34, [0], () => { const p = [cyl('#ffb8d2', 3.5, 3.6, .5, 0, 0, 0, 20), cyl('#fff', .7, .7, 3.4, 0, .5), cyl('#ff5470', .3, 3.7, 1.8, 0, 3.8, 0, 12), cyl('#ffd23f', 3.7, 3.7, .35, 0, 3.5, 0, 20), ball('#ffd23f', .35, 0, 5.8)]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; p.push(box('#ffd23f', .09, 3, .09, x, .5, z), {...box(['#fff', '#8fc7ff', '#ffa9c6'][i % 3], .4, .6, 1.1, x, 1.2, z), ry: 0}, box('#6b4a3c', .3, .5, .3, x, 1.7, z + .5)); } return p; });
  def('drop', 3, 19, 45, [0], () => { const p = [cyl('#a56bff', 2.8, 2.9, .7, 0, 0, 0, 14), box('#ff5470', 1.6, 1.4, 1.6, 0, 17), ball('#ffd23f', .6, 0, 19), box('#ffd23f', 3.4, 1.1, 3.4, 0, 9)]; for (let y = .7; y < 17; y += 1.63) p.push(box((y / 1.63 | 0) % 2 ? '#fff' : '#35c3d6', 1.2, 1.63, 1.2, 0, y)); return p; });
  def('ferris', 4.9, 15, 70, [0], () => {
    const p = [box('#4b3f72', 6, .6, 3.4), ...[-1.3, 1.3].flatMap(z => [-1, 1].map(s => ({g: new THREE.BoxGeometry(.35, 8.6, .3).rotateZ(s * .32), c: '#fff', x: s * 1.35, y: 4.3, z}))), {g: new THREE.CylinderGeometry(.6, .6, 3, 12).rotateX(1.5708), c: '#ffd23f', x: 0, y: 8, z: 0}];
    for (const z of [-.7, .7]) p.push({g: new THREE.TorusGeometry(5.6, .16, 6, 32), c: '#ff5470', x: 0, y: 8, z});
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.cos(a) * 5.6, y = 8 + Math.sin(a) * 5.6; if (i < 5) p.push({g: new THREE.BoxGeometry(11.2, .12, .12).rotateZ(a), c: '#fff', x: 0, y: 8, z: 0}); p.push(box(SKINS[i % 6], 1.2, 1.2, 1.2, x, y - 1.2, 0)); }
    return p;
  });
  def('circus', 5.4, 11, 80, [['#ff5470', '#fff'], ['#3a86ff', '#ffe08a']], ([a, b]) => { const p = []; for (let i = 0; i < 16; i++) { const o = i / 16 * 6.2832, c = i % 2 ? a : b; p.push({g: new THREE.CylinderGeometry(5, 5, 3.4, 2, 1, true, o, .3928), c, x: 0, y: 1.7, z: 0}, {g: new THREE.CylinderGeometry(.3, 5.7, 5, 2, 1, true, o, .3928), c, x: 0, y: 5.9, z: 0}); } return [...p, box('#4b3f72', 2, 2.6, .4, 0, 0, 4.8), cyl('#fff', .1, .1, 2.4, 0, 8.2, 0, 6), box(a, 1.6, .8, .08, .8, 9.7)]; });
  def('castle', 8, 28, 200, [0], () => { const p = [box('#fff', 11, 7, 9), box('#ffd9ea', 6, 6, 5.5, 0, 7), box('#4b3f72', 2.4, 3.8, .3, 0, 0, 4.5), box('#ffd23f', 2.9, .4, .5, 0, 3.8, 4.5)]; for (const [x, z, h, r] of [[-5.5, 4.5, 11, 1.5], [5.5, 4.5, 11, 1.5], [-5.5, -4, 13, 1.5], [5.5, -4, 13, 1.5], [0, 0, 20, 1.9]]) p.push(cyl('#fff', r, r, h, x, 0, z, 12), cyl('#ffd23f', r * 1.2, r, .6, x, h, z, 12), cyl(x ? '#7d8cff' : '#ff5470', 0, r * 1.35, r * 3, x, h + .6, z, 12)); for (let i = 0; i < 5; i++) p.push(box('#8fc7ff', .9, 1.4, .2, -3.6 + i * 1.8, 4.6, 4.5)); return p; });
}

/* ---------- 블록별 배치 ----------
   P(물건, x, z, 방향)  scatter(물건, 개수, 범위)  rect/disc: 바닥 그림. 블록 안쪽은 -10.5 ~ 10.5 */
const quadHouse = t => ({P, scatter}) => { for (const x of [-5.3, 5.3]) for (const z of [-6, 4]) P(t, x, z); };
const BLOCKS = {
  homes: ['#a8dc8c', b => { quadHouse('house')(b); b.P('car', 0, -5, 0); b.scatter('tree', 3); b.scatter('bush', 7); b.scatter('flower', 10); b.scatter('person', 3); }],
  shops: ['#f7c9a9', ({P, scatter}) => { for (const x of [-7, 0, 7]) P('shop', x, -6.5); P('kiosk', 7, 5.5); for (let i = 0; i < 4; i++) P('table', -8 + i * 3.2, 1.5 + i % 2 * 3); P('vend', 9, -.5); P('vend', 9, 1.2, 0); scatter('person', 7); scatter('bike', 3); scatter('flower', 6); }],
  tower: ['#d8cfee', ({P, scatter}) => { P('tower', -5, -4.5); P('tower', 5, 4.5); P('van', 5.5, -6, 0); P('fountain', -5.5, 6.5); scatter('person', 6); scatter('bush', 7); scatter('tree', 3); scatter('bench', 3); }],
  apt: ['#c3e6b0', ({P, scatter}) => { P('apt', -5.6, -5.6); P('apt', 5.6, 5.4); for (const x of [3, 6, 9]) P('car', x, -5, 0); scatter('tree', 4); scatter('person', 4); scatter('bike', 3); scatter('flower', 9); }],
  park: ['#8fd67f', ({P, scatter, rect, disc}) => { rect('#f3dfb0', 2.4, 21, 0, 0); rect('#f3dfb0', 21, 2.4, 0, 0); disc('#f3dfb0', 4.4, 0, 0); disc('#f3dfb0', 3.6, 6, -6); disc('#5fd6ea', 3.1, 6, -6); P('fountain', 0, 0); scatter('tree', 9); scatter('pine', 5); scatter('flower', 20); scatter('bush', 5); scatter('person', 6); scatter('bench', 3); }],
  parking: ['#8a8fae', ({P, scatter, rect}) => { for (let i = 0; i < 7; i++) { rect('#fff', .16, 5, -10 + i * 2.9, -7); rect('#fff', .16, 5, -10 + i * 2.9, 1); if (i < 6) for (const z of [-7, 1]) if (Math.random() < .85) P('car', -8.55 + i * 2.9, z, Math.random() < .5 ? 0 : Math.PI); } P('bus', -4.5, 7.2, Math.PI / 2); P('bus', 5, 7.2, Math.PI / 2); scatter('cone', 9); scatter('person', 4); }],
  site: ['#d9a873', ({P, scatter}) => { P('crane', -4, -4); P('van', 7, 5, .4); P('van', 3, 7, 1.2); P('kiosk', 7, -7); scatter('cone', 22); scatter('person', 5); scatter('bin', 6); }],
  sport: ['#7cc96f', ({P, scatter, rect, disc}) => { for (const s of [-1, 1]) { rect('#fff', 19, .2, 0, s * 7); rect('#fff', .2, 14, s * 9.4, 0); P('goal', s * 8.4, 0, -s * Math.PI / 2); } rect('#fff', .2, 14, 0, 0); disc('#fff', 2.4, 0, 0); disc('#7cc96f', 2.2, 0, 0); scatter('person', 14); for (let i = 0; i < 5; i++) { P('bench', -8 + i * 4, -9); P('flower', -8 + i * 4, 9); } P('kiosk', 0, 8.7); }],
  landmark: ['#ffd9e0', ({P, scatter}) => { P('landmark', 0, 0); for (const x of [-8.7, 8.7]) for (const z of [-8.7, 8.7]) P('kiosk', x, z); scatter('person', 8, 10); scatter('flower', 16, 10); }],

  cabins: ['#f7fbff', b => { quadHouse('cabin')(b); b.scatter('snowpine', 4); b.scatter('snowman', 4); b.scatter('gift', 8); b.scatter('person', 4); b.scatter('sled', 2); }],
  igloos: ['#eaf6ff', ({P, scatter}) => { for (const [x, z] of [[-6.5, -6], [0, -6.5], [6.5, -6], [-6, 4], [6, 4]]) P('igloo', x, z); scatter('penguin', 16); scatter('ice', 3); scatter('snowman', 3); }],
  rink: ['#f7fbff', ({scatter, disc}) => { disc('#8fd4f0', 9.6, 0, 0); disc('#bdeaf9', 8.8, 0, 0); scatter('penguin', 14); scatter('person', 8); scatter('sled', 5); scatter('ice', 3); scatter('candy', 6); }],
  woods: ['#e6f4f4', ({scatter}) => { scatter('snowpine', 17); scatter('ice', 5); scatter('snowman', 5); scatter('penguin', 8); scatter('rock', 3); }],
  lodges: ['#e3ecfb', ({P, scatter}) => { P('lodge', -4.8, -5.5); P('lodge', 4.8, 4.5); P('plow', 6, -6, .3); P('plow', -7, 5, 1.4); scatter('gift', 10); scatter('snowpine', 3); scatter('person', 5); }],
  icecastle: ['#d5e9ff', ({P, scatter}) => { P('icetower', -5, -4.5); P('icetower', 5, 4.5); scatter('ice', 7); scatter('penguin', 9); scatter('candy', 5); }],
  snowfair: ['#fbe4ea', ({P, scatter}) => { for (const x of [-7, -2.4, 2.4, 7]) { P('kiosk', x, -7); P('kiosk', x, 5.5); } scatter('gift', 14); scatter('candy', 6); scatter('person', 9); scatter('snowman', 3); }],
  xmasplaza: ['#fbe4ea', ({P, scatter}) => { P('xmas', 0, 0); scatter('gift', 26, 10); scatter('candy', 6, 10); scatter('person', 8, 10); }],

  mudtown: ['#f0c98c', b => { quadHouse('mud')(b); b.scatter('pot', 11); b.scatter('palm', 3); b.scatter('person', 5); b.scatter('camel', 2); }],
  bazaar: ['#eab676', ({P, scatter}) => { for (const x of [-7, -2.4, 2.4, 7]) { P('tent', x, -7); P('tent', x, 5.5); } scatter('pot', 16); scatter('person', 10); scatter('camel', 3); }],
  oasis: ['#b9d383', ({scatter, disc}) => { disc('#f7e0a4', 6.6, 0, 0); disc('#45c4cf', 5.7, 0, 0); disc('#7ce0e0', 4, 0, 0); scatter('palm', 13); scatter('camel', 4); scatter('bush', 8); scatter('flower', 9); scatter('person', 3); }],
  dunes: ['#f3cd8c', ({scatter, disc}) => { disc('#f8dba5', 6, -3, -3); disc('#e9bd78', 4, 6, 6); scatter('cactus', 14); scatter('rock', 8); scatter('jeep', 2); scatter('camel', 2); }],
  ruins: ['#e6c48d', ({P, scatter}) => { for (let i = 0; i < 5; i++) { P('column', -8 + i * 4, -7); P('column', -8 + i * 4, 6); } P('obelisk', -4, 0); P('obelisk', 4, 0); scatter('rock', 9); scatter('pot', 7); scatter('person', 4); }],
  palaces: ['#f6dcae', ({P, scatter}) => { P('palace', -4.9, -5); P('palace', 4.9, 4.8); P('fountain', -5.5, 6.5); scatter('palm', 5); scatter('pot', 8); scatter('person', 5); }],
  pyramids: ['#f3cd8c', ({P, scatter}) => { P('pyramid', -4.6, -4.4); P('pyramid', 5, 5); scatter('camel', 4); scatter('rock', 5); scatter('cactus', 5); scatter('person', 5); }],
  great: ['#f0c98c', ({P, scatter}) => { P('greatpyramid', 0, 0); scatter('camel', 4, 10); scatter('pot', 10, 10); scatter('person', 8, 10); }],

  rides: ['#ffe3a8', ({P, scatter}) => { P('carousel', -5, -5); P('carousel', 5.4, 5); for (const [x, z] of [[4, -7], [7.5, -6], [5.5, -3.2], [-7, 5], [-3.6, 6], [-6, 8.6]]) P('teacup', x, z); scatter('balloon', 9); scatter('person', 9); scatter('bear', 3); }],
  bumpers: ['#b6a4e8', ({scatter, rect, P}) => { rect('#5b5f8c', 19, 15, 0, -2); scatter('bumper', 18, 7); P('stall', -6, 8.4); P('stall', 6, 8.4); scatter('person', 6); }],
  wheel: ['#bfe8c6', ({P, scatter}) => { P('ferris', 0, -4); P('stall', -7, 6); P('stall', 7, 6); scatter('person', 10); scatter('balloon', 7); scatter('bench', 4); scatter('tree', 3); }],
  drops: ['#ffc9d9', ({P, scatter}) => { P('drop', -5, -5); P('drop', 5.5, 4); P('stall', 5, -6.5); P('stall', -6, 6); scatter('person', 9); scatter('bear', 4); scatter('balloon', 6); }],
  bigtop: ['#ffe3a8', ({P, scatter}) => { P('circus', -3.6, -3.6); P('stall', 7, -6); P('stall', 7, 0); P('stall', -5, 7.8); scatter('bear', 6); scatter('balloon', 9); scatter('person', 7); }],
  fair: ['#ffd1b0', ({P, scatter}) => { for (const x of [-7, -2.4, 2.4, 7]) { P('stall', x, -7); P('stall', x, 5.5); } scatter('table', 3); scatter('balloon', 8); scatter('bear', 4); scatter('person', 10); }],
  castleplaza: ['#f3d4ff', ({P, scatter}) => { P('castle', 0, -1); scatter('balloon', 12, 10); scatter('bear', 5, 10); scatter('flower', 14, 10); scatter('person', 8, 10); }],
};
const rep = o => Object.entries(o).flatMap(([k, n]) => Array(n).fill(k));
// inner는 가운데 24칸, outer는 바깥 24칸
const MAPS = {
  city: {name: '도시', road: '#6f7596', walk: '#fff1dc', line: '#ffe08a', shore: '#ffe6a8', wall: '#d9b98a', sea: '#35c3d6', foam: '#8fe6ea', isle: ['#ffe6a8', '#7fd17a', '#2f8f62'], boats: true,
    center: 'landmark', inner: rep({tower: 7, apt: 5, shops: 6, park: 4, parking: 1, sport: 1}), outer: rep({homes: 9, shops: 3, park: 4, parking: 2, site: 2, sport: 2, apt: 2}),
    street: rep({tree: 17, lamp: 10, hydrant: 10, bin: 10, flower: 10, cone: 10, bench: 7, mail: 7, sign: 6, bush: 6, bike: 7}), corner: 'light', cars: rep({car: 6, van: 2, bus: 1}), walkers: ['person'],
    miss: [['사람', ['person'], [15, 20]], ['나무', ['tree', 'pine'], [10, 16]], ['자동차', ['car', 'van', 'bus'], [8, 14]], ['집', ['house'], [2, 4]], ['가게', ['shop', 'kiosk'], [3, 5]], ['빌딩', ['tower', 'apt'], [1, 2]]]},
  snow: {name: '눈마을', road: '#a9bbdc', walk: '#ffffff', line: '#ffffff', shore: '#eef8ff', wall: '#b5d3ea', sea: '#5fb6dc', foam: '#bfe9f7', isle: ['#e4f5ff', '#ffffff', '#a8d8f0'], boats: false,
    center: 'xmasplaza', inner: rep({icecastle: 6, lodges: 6, snowfair: 5, rink: 3, cabins: 4}), outer: rep({cabins: 8, igloos: 6, woods: 6, rink: 3, lodges: 1}),
    street: rep({snowpine: 16, candy: 12, gift: 14, snowman: 10, penguin: 12, lamp: 8, bench: 6, sled: 5, mail: 5}), corner: 'lamp', cars: rep({plow: 3, van: 2, car: 3}), walkers: ['person', 'penguin'],
    miss: [['펭귄', ['penguin'], [12, 20]], ['눈사람', ['snowman'], [6, 10]], ['선물', ['gift'], [12, 20]], ['이글루', ['igloo'], [2, 4]], ['오두막', ['cabin'], [2, 4]], ['얼음탑', ['icetower'], [1, 2]]]},
  desert: {name: '사막', road: '#c99a6b', walk: '#fbe6bd', line: '#f7dba4', shore: '#f3cd8c', wall: '#d9a965', sea: '#eebf77', foam: '#f7d79c', isle: ['#e2ad63', '#f6d596', '#d99a55'], boats: false,
    center: 'great', inner: rep({palaces: 6, pyramids: 6, bazaar: 5, oasis: 3, ruins: 4}), outer: rep({mudtown: 8, dunes: 6, oasis: 4, ruins: 3, bazaar: 3}),
    street: rep({cactus: 16, pot: 20, rock: 10, palm: 14, bench: 4, sign: 5, bush: 6, bin: 5}), corner: 'column', cars: rep({jeep: 5, camel: 3}), walkers: ['person'],
    miss: [['낙타', ['camel'], [5, 9]], ['선인장', ['cactus'], [8, 14]], ['항아리', ['pot'], [14, 22]], ['천막', ['tent'], [3, 6]], ['흙집', ['mud'], [2, 4]], ['피라미드', ['pyramid', 'greatpyramid'], [1, 2]]]},
  fun: {name: '놀이공원', road: '#8c82c4', walk: '#fff3e2', line: '#ffd23f', shore: '#ffe6a8', wall: '#e6a5bd', sea: '#46cfc4', foam: '#a4efe2', isle: ['#ffe6a8', '#ffb3cf', '#a56bff'], boats: true,
    center: 'castleplaza', inner: rep({bigtop: 6, wheel: 6, drops: 5, rides: 4, fair: 3}), outer: rep({rides: 5, bumpers: 5, fair: 6, park: 4, wheel: 2, parking: 2}),
    street: rep({balloon: 16, tree: 12, bear: 8, bin: 9, flower: 14, lamp: 8, bench: 9, vend: 5, bush: 7}), corner: 'balloon', cars: rep({train: 5, bumper: 2}), walkers: ['person', 'bear'],
    miss: [['풍선', ['balloon'], [12, 20]], ['곰인형', ['bear'], [6, 10]], ['범퍼카', ['bumper'], [6, 12]], ['회전목마', ['carousel'], [1, 2]], ['매점', ['stall', 'kiosk'], [3, 6]], ['대관람차', ['ferris'], [1, 2]]]},
};
