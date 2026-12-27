// 콘솔 등록용 그림 만들기: node shots.mjs (playwright 필요). 모두 실제 게임 모형과 화면을 쓴다
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = path.join(import.meta.dirname, 'store'), game = 'file://' + path.join(import.meta.dirname, '../game/index.html');
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }), sleep = ms => new Promise(r => setTimeout(r, ms));
const own = `for(const h of HEROES)gateGame.save.heroes[h.id]={lv:5,n:3,evo:0};const E={hero:2,dking:2,orc:2,storm:3,titan:2};for(const i in E)if(gateGame.save.heroes[i])gateGame.save.heroes[i].evo=E[i];Object.assign(gateGame.save,{coins:48200,gems:3150,stage:34,prog:[34,1,1],team:['hero','dking','orc']});gateGame.save.lv={men:9,dmg:9,rate:8,gold:6,luck:4};gateGame.store();`;
const open = async (w, h, s) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s })).newPage(); await p.goto(game); await p.waitForTimeout(500); await p.evaluate(own); await p.reload(); await p.waitForTimeout(900); return p };
const fight = (p, stage, t) => p.evaluate(([stage, t]) => { const g = gateGame; g.setCrew(); g.run(stage); document.getElementById('tip').hidden = true; for (let i = 0; i < t * 60; i++) { g.G.men = Math.max(g.G.men, 90); g.G.sp = Math.max(g.G.sp || 0, 6); if (i % 150 === 0 && g.G.sn < 9) g.summon(); g.step(1 / 60) } }, [stage, t]);

if (!process.argv[2] || process.argv[2] === 'art') {
  const p = await open(400, 400, 1);
  const art = await p.evaluate(() => { const o = {}, st = makeStand(new THREE.WebGLRenderer({ antialias: true, alpha: true }), ...heroMaterials()); for (const [k, id, e, turn] of [['hero', 'hero', 2, .25], ['dking', 'dking', 2, -.45], ['orc', 'orc', 2, .45], ['storm', 'storm', 3, .3]]) { const c = document.createElement('canvas'); st.snap(gateGame.form(HERO[id], e), c, 1000, turn, 0); o[k] = c.toDataURL() } return o });
  const gate = (t, c, d, x) => `<div style="position:absolute;${x};background:linear-gradient(${c},${d});border:10px solid #fff;outline:9px solid #1b1730;border-radius:18px;font:400 150px/210px Jua;width:380px;text-align:center;color:#fff;-webkit-text-stroke:20px #1b1730;paint-order:stroke fill">${t}</div>`;
  const page = async (w, h, body, name) => { const q = await b.newPage({ viewport: { width: w, height: h } });
    await q.goto(game); await q.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua"><style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;position:relative;background:#6a3df0}img{position:absolute;filter:drop-shadow(0 14px 0 #1b173055)}h1{position:absolute;margin:0;font:400 150px/.95 Jua;color:#fff;-webkit-text-stroke:30px #1b1730;paint-order:stroke fill;text-align:center}h1 span{color:#ffe04a;font-size:.68em;display:block}i{position:absolute;inset:-60%;background:repeating-conic-gradient(#ffffff1f 0 7.5deg,transparent 0 15deg)}u{position:absolute;inset:0}</style>${body}`); await q.waitForLoadState('networkidle'); await q.evaluate(() => document.fonts.load('40px Jua', '숫자게이트돌격대×+0123')); await sleep(300); await q.screenshot({ path: `${out}/${name}.png` }); await q.close() };
  await page(600, 600, `<u style="background:radial-gradient(circle at 50% 42%,#ffd84a,#ff7a1f 72%)"></u><i></i><img src="${art.hero}" style="width:760px;left:-80px;top:-50px"><div style="position:absolute;right:26px;bottom:26px;font:400 190px/1 Jua;color:#ffe04a;-webkit-text-stroke:34px #1b1730;paint-order:stroke fill">×2</div>`, 'logo-600');
  const wide = (w, h, k) => `<u style="background:radial-gradient(ellipse at 50% 60%,#ff6fa8,#7a45f5 60%,#2b1f7a)"></u><i></i><img src="${art.dking}" style="width:${760 * k}px;left:calc(50% - ${790 * k}px);top:${110 * k}px"><img src="${art.orc}" style="width:${760 * k}px;left:calc(50% + ${30 * k}px);top:${110 * k}px"><img src="${art.hero}" style="width:${800 * k}px;left:calc(50% - ${400 * k}px);top:${150 * k}px"><h1 style="left:0;right:0;top:${30 * k}px;transform:scale(${k});transform-origin:50% 0"><span>숫자게이트</span>돌격대</h1>${gate('+50', '#4aa8ff', '#1465d8', `left:${40 * k}px;bottom:${40 * k}px;transform-origin:0 100%;transform:rotate(-6deg) scale(${k})`)}${gate('×3', '#ffc23d', '#f07a12', `right:${40 * k}px;bottom:${40 * k}px;transform-origin:100% 100%;transform:rotate(6deg) scale(${k})`)}`;
  await page(1932, 828, wide(1932, 828, 1), 'thumbnail-1932x828');
  await page(1504, 741, wide(1504, 741, .82), 'landscape-1504x741');
}
if (!process.argv[2] || process.argv[2] === 'shots') {
  const p = await open(477, 786, 4 / 3), snap = n => p.screenshot({ path: `${out}/${n}.png` });
  await p.addStyleTag({ content: '#toast,#got{display:none!important}' });
  await fight(p, 12, 9); await sleep(500); await snap('shot-1-battle');
  await fight(p, 33, 13); await sleep(700); await snap('shot-2-skill');
  await p.evaluate(() => { gateGame.run(1); document.getElementById('pause').click(); document.getElementById('o2').click(); gateGame.tab('hero') }); await sleep(500); await snap('shot-3-heroes');
  await p.evaluate(() => gateGame.heroCard('orc', 'idle', 2)); await sleep(900); await snap('shot-4-evolution');
}
await b.close();
