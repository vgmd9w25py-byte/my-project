// 등급분류용 실행 영상 조각: node video.mjs <1|2|3> <출력 폴더>. 게임 시간을 직접 넘기며 찍어 끊기지 않는다
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [part, out] = [process.argv[2], path.join(process.argv[3], 'v' + process.argv[2])]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }), p = await (await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 1 })).newPage();
// 가짜 시계: 한 장 찍을 때마다 0.05초씩만 흐르고 화면도 한 번만 그린다
await p.addInitScript(() => { let now = 1000, id = 1, raf = [], due = new Map(); performance.now = () => now;
  window.requestAnimationFrame = f => (raf.push(f), id++);
  window.setTimeout = (f, ms = 0, ...a) => (due.set(++id, { f, a, t: now + Math.max(0, ms) }), id); window.clearTimeout = window.clearInterval = i => due.delete(i);
  window.setInterval = (f, ms) => (due.set(++id, { f, a: [], t: now + ms, every: ms }), id);
  window.__go = ms => { now += ms; for (const [i, d] of [...due]) if (d.t <= now) { d.every ? d.t = now + d.every : due.delete(i); d.f(...d.a) } const q = raf; raf = []; for (const f of q) f(now);
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = (a.currentTime || 0) + ms } } });
await p.goto('file://' + path.join(import.meta.dirname, '../game/index.html')); await p.evaluate(async () => { await document.fonts.ready; for (let i = 0; i < 20; i++) __go(50) });
await p.evaluate(() => { const g = gateGame; for (const [i, e] of [['hero', 2], ['dking', 2], ['orc', 1], ['volt', 0], ['storm', 1]]) g.save.heroes[i] = { lv: 4, n: 4, evo: e }; g.save.team = ['hero', 'dking', 'orc']; Object.assign(g.save, { coins: 20000, gems: 1500, stage: 9, prog: [9, 1, 1] }); g.save.lv = { men: 6, dmg: 6, rate: 5, gold: 3, luck: 2 }; g.store(); g.setCrew(); g.tab('play') });
let n = 0; const t0 = Date.now(), shot = async s => { for (let i = 0; i < s * 20; i++) { await p.evaluate(() => __go(50)); await p.screenshot({ path: `${out}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 82 }) } };
const click = q => p.evaluate(q => document.querySelector(q).click(), q);
const play = async s => { for (let t = 0; t < s; t += 2) { await p.evaluate(() => { const g = gateGame; g.pref.auto = true; g.G.sp = Math.max(g.G.sp, 6); document.getElementById('sum').click(); document.getElementById('mrg').click() }); await shot(2) } };
if (part === '1') { await shot(2); await click('#go'); await play(18) }
if (part === '2') { await p.evaluate(() => { gateGame.run(10); for (let i = 0; i < 60 * 60 && !gateGame.G.boss; i++) { gateGame.G.men = Math.max(gateGame.G.men, 60); gateGame.step(1 / 60) } }); await play(8); await p.evaluate(() => gateGame.run(4, false, true)); await play(10) }
if (part === '3') { await p.evaluate(() => gateGame.tab('hero')); await shot(2); await p.evaluate(() => gateGame.heroCard('orc', 'skill', 1)); await shot(3); await click('#over'); await p.evaluate(() => gateGame.tab('pull')); await shot(2); await click('#pull10'); await shot(3); await click('#resX'); await p.evaluate(() => document.getElementById('rates').scrollIntoView({ block: 'end' })); await shot(3); await p.evaluate(() => gateGame.tab('shop')); await shot(2); await p.evaluate(() => gateGame.tab('up')); await shot(2) }
await b.close(); console.log(part, n, ((Date.now() - t0) / n | 0) + 'ms');
