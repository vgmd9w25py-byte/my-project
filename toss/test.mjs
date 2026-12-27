// npm test : 가짜 토스 앱 안에서 묶음을 돌려 저장, 뒤로가기, 여백, 바깥 통신을 검사한다 (playwright 필요)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = path.join(import.meta.dirname, 'dist'), type = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(dist, q.url === '/' ? 'index.html' : decodeURI(q.url.split('?')[0])); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f)) }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const check = (n, ok, x = '') => { console.log((ok ? '통과 ' : '실패 ') + n, x); if (!ok) bad++ };

// 토스 앱 흉내: 저장소, 계정, 이벤트. store는 기기의 토스 저장소, state로 고장을 흉내 낸다
async function phone(store, state, ctx) {
  ctx ||= await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(), errs = [], calls = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('request', r => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) out.push(r.url()) });
  await p.exposeFunction('__native', async (m, a) => {
    calls.push([m, a]);
    if (m === 'getAnonymousKey') { if (state.noKey) return { __instanceof: 'Error', name: 'E', message: 'x' }; return { type: 'HASH', hash: state.user || 'u1' } }
    if (m === 'getStorageItem') { if (state.down) return { __instanceof: 'Error', name: 'E', message: 'down' }; return store[a.key] ?? null }
    if (m === 'setStorageItem') { if (state.down) return { __instanceof: 'Error', name: 'E', message: 'down' }; store[a.key] = a.value }
    return null;
  });
  await p.addInitScript(() => {
    window.__appsInTossConstants = { safeAreaInsets: { top: 47, bottom: 34, left: 0, right: 0 }, tossAppVersion: '5.290.0', platformOS: 'ios', operationalEnvironment: 'toss', appsInTossGlobals: {}, deploymentId: 'x', isLoadFullScreenAdSupported: true, isShowFullScreenAdSupported: true };
    const subs = {};
    window.__fire = (m, v) => { for (const s of Object.values(subs)) if (s.m === m) window.nativeEmitterMap[s.b].emit('postMessage/appsInTossEvent', { subscriptionId: s.id, kind: 'event', payload: v }) };
    window.ReactNativeWebView = { postMessage: async t => {
      const { type, body, bridgeId } = JSON.parse(t);
      if (type === 'requestHydrate') return window.nativeEmitterMap[bridgeId].emit('hydrate', { bridgeMethods: ['getStorageItem'], nativeInitialState: {} });
      if (type !== 'bridge') return;
      const a = body.args[0];
      if (body.method === '__subscribeAppEvent') { subs[a.subscriptionId] = { m: a.method, id: a.subscriptionId, b: bridgeId }; if (/^load/.test(a.method)) setTimeout(() => window.__fire(a.method, { type: 'loaded' }), 50); (window.__subs ||= []).push(a.method) }
      const v = await window.__native(body.method, a);
      window.nativeEmitterMap[bridgeId].emit(`${body.method}-${body.eventId}`, v);
    } };
  });
  await p.goto(url);
  return { p, ctx, errs, calls, out, on: () => p.waitForFunction(() => window.gateGame && !document.getElementById('boot'), null, { timeout: 25000 }) };
}
const shown = p => p.evaluate(() => ({ over: !document.getElementById('over').hidden, t: document.getElementById('oT').textContent, page: ['play', 'hero', 'pull', 'shop', 'up'].find(k => !document.getElementById('p-' + k).hidden) }));
const store = {}, key = '#gate';

{ const t0 = Date.now(), a = await phone(store, {}); await a.on(); check('첫 화면', Date.now() - t0 < 10000, `${Date.now() - t0}ms`);
  const box = await a.p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return { top: Math.min(r('#mute').top, r('#coin').top), tabs: innerHeight - r('#tabs button').bottom, font: document.fonts.check('20px Jua') } });
  check('위쪽 토스 버튼 자리 비움', box.top >= 47 + 48, box.top + 'px'); check('아래 여백', box.tabs >= 34, box.tabs + 'px'); check('글꼴 내장', box.font);
  check('관리자 배속 숨김', await a.p.evaluate(() => { const g = gateGame; g.pref.x10 = true; document.getElementById('x2').click(); const v = document.getElementById('x2').textContent; g.pref.x10 = g.pref.x5 = g.pref.x2 = false; return !/x(5|10)/.test(v) }));
  await a.p.evaluate(() => { gateGame.save.coins = 4321; gateGame.store() }); await sleep(900);
  check('토스 저장소에 복사', JSON.parse(store['save-u1'] || '{}').keys?.['gate-squad-2']?.includes('4321'));
  const back = () => a.p.evaluate(() => __fire('backEvent')).then(() => sleep(250));
  await a.p.evaluate(() => gateGame.tab('hero')); await back(); check('뒤로: 영웅 화면에서 전투로', (await shown(a.p)).page === 'play');
  await a.p.evaluate(() => gateGame.run(1)); await sleep(300); await back(); check('뒤로: 전투 일시정지', (await shown(a.p)).t === '일시정지'); await back(); check('뒤로: 계속하기', !(await shown(a.p)).over);
  const hud = await a.p.evaluate(() => Math.min(...['#pause', '#coin', '#prog'].map(q => document.querySelector(q).getBoundingClientRect().top))); check('전투 화면도 위쪽 비움', hud >= 95, hud + 'px');
  await back(); await a.p.click('#o2'); await back(); check('뒤로: 종료 확인', (await shown(a.p)).t === '게임을 끝낼까요?');
  await a.p.click('#o2'); await sleep(300); check('나가기', a.calls.some(c => c[0] === 'closeView')); check('화면 꺼짐 방지는 전투 때만', JSON.stringify(a.calls.filter(c => c[0] === 'setScreenAwakeMode').map(c => c[1].enabled)) === '[true,false]');
  check('오류 없음', !a.errs.length, a.errs[0]); check('바깥 통신 없음', !a.out.length, a.out[0]); await a.ctx.close() }

{ const a = await phone(store, {}); await a.on(); check('웹 저장이 지워져도 복구', await a.p.evaluate(() => gateGame.save.coins) === 4321); await a.p.close();
  const c = await phone(store, { user: 'u2' }, a.ctx); await c.on(); check('다른 토스 계정은 새 기록', await c.p.evaluate(() => gateGame.save.coins) === 0); await c.p.close();
  const d = await phone(store, {}, a.ctx); await d.on(); check('원래 계정으로 돌아오면 그대로', await d.p.evaluate(() => gateGame.save.coins) === 4321); await d.p.close();
  const e = await phone(store, { noKey: true }, a.ctx); await e.on(); check('계정 확인 실패해도 마지막 기록', await e.p.evaluate(() => gateGame.save.coins) === 4321); await a.ctx.close() }

{ const st = { down: true }, old = store['save-u1'], a = await phone(store, st); await a.p.waitForSelector('#bootB:not([hidden])', { timeout: 9000 });
  check('저장소를 못 읽으면 시작하지 않음', store['save-u1'] === old && await a.p.evaluate(() => !window.gateGame)); st.down = false; await a.p.click('#bootB'); await a.on(); check('다시 시도하면 이어짐', await a.p.evaluate(() => gateGame.save.coins) === 4321); await a.ctx.close() }
{ const s = {}, a = await phone(s, {}); await a.on(); const p = a.p, gems = () => p.evaluate(() => gateGame.save.gems), tap = async evs => { await p.evaluate(() => { gateGame.tab('shop'); [...document.querySelectorAll('#goods button')].find(b => /광고/.test(b.textContent)).click() }); await sleep(150); for (const t of evs) await p.evaluate(t => __fire(__subs.filter(m => /^show/.test(m)).pop(), t === 'userEarnedReward' ? { type: t, data: { unitType: '', unitAmount: 1 } } : { type: t }), t); await sleep(500) };
  await p.evaluate(() => gateGame.tab('shop')); await sleep(300); await p.screenshot({ path: path.join(process.env.SHOT || dist, 'ad.png') });
  const g0 = await gems(); await tap(['show', 'dismissed']); check('광고를 중간에 닫으면 보상 없음', await gems() === g0); await tap(['show', 'userEarnedReward', 'userEarnedReward', 'dismissed']); check('끝까지 보면 한 번만 지급', await gems() === g0 + 30, await gems() - g0);
  for (let i = 0; i < 4; i++) await tap(['userEarnedReward', 'dismissed']); check('하루 5번까지', await gems() === g0 + 150 && !await p.evaluate(() => [...document.querySelectorAll('#goods button')].some(b => /광고/.test(b.textContent)))); check('광고 뒤 소리 설정 유지', await p.evaluate(() => gateGame.pref.mute === false)); check('광고 오류 없음', !a.errs.length, a.errs[0]); await a.ctx.close() }
await b.close(); srv.close(); console.log(bad ? `실패 ${bad}개` : '모두 통과'); process.exit(bad ? 1 : 0);
