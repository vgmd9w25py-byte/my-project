// 게임 파일을 토스에 올릴 dist로 묶는다. node build.mjs [--test]
import { build, transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname, game = path.join(here, '../game'), dist = path.join(here, 'dist'), test = process.argv.includes('--test');
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist + '/fonts', { recursive: true });
const need = (ok, m) => { if (!ok) { console.error('빌드 중단: ' + m); process.exit(1) } };

let html = fs.readFileSync(game + '/index.html', 'utf8');
const files = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]), main = html.match(/<script>([\s\S]*?)<\/script>/);
need(files[0] === 'three.min.js' && files.length > 8 && main, '게임의 스크립트 구성을 읽지 못했습니다');

// 게임 코드는 원래 순서대로 한 파일에 담는다. 검사용 창구는 배포본에서 뺀다
let code = files.slice(1).map(f => fs.readFileSync(path.join(game, f), 'utf8')).join('\n;\n') + '\n;\n' + main[1];
if (!test) { const n = code.length; code = code.replace(/^window\.gateGame=.*$/m, ''); need(code.length < n, '검사용 창구를 찾지 못했습니다') }
fs.writeFileSync(dist + '/game.js', (await transform(code, { minifyWhitespace: true, minifySyntax: true, target: 'es2020', charset: 'utf8' })).code);
fs.copyFileSync(game + '/three.min.js', dist + '/three.min.js');
// 광고 그룹 ID는 ads.json에 적는다. 검사용 ID가 든 묶음은 심사에서 반려되므로 막는다
const ad = test ? 'ait.dev.43daa14da3ae487b' : JSON.parse(fs.readFileSync(here + '/ads.json', 'utf8')).rewarded;
need(test || !/dev|test/i.test(ad), 'ads.json에 검사용 광고 ID가 들어 있습니다');
await build({ define: { REWARD_AD: JSON.stringify(ad) }, entryPoints: [here + '/src/host.js'], bundle: true, minify: true, target: 'es2020', format: 'iife', outfile: dist + '/host.js' });

// 글꼴은 게임에 나오는 글자가 든 조각만 담는다 (Jua, Noto Sans KR 모두 SIL OFL 1.1)
const used = new Set([...html + code].map(c => c.codePointAt(0)));
let css = '';
for (const [font, weights] of [['jua', [400]], ['noto-sans-kr', [500, 700, 900]]]) {
  const dir = path.join(here, 'node_modules/@fontsource', font);
  for (const w of weights) for (const [face, url] of fs.readFileSync(`${dir}/${w}.css`, 'utf8').matchAll(/@font-face\s*{[^}]*?url\(\.\/files\/([^)]+\.woff2)\)[^}]*}/g)) {
    const range = face.match(/unicode-range:\s*([^;}]+)/)?.[1].split(',').map(r => r.trim().slice(2).split('-').map(x => parseInt(x, 16)));
    if (range && ![...used].some(c => range.some(([a, b = a]) => c >= a && c <= b))) continue;
    fs.copyFileSync(`${dir}/files/${url}`, `${dist}/fonts/${url}`);
    css += face.replace(/src:[^;]+;/, `src:url(fonts/${url}) format("woff2");`).replace(/\s+/g, ' ') + '\n';
  }
  fs.copyFileSync(dir + '/LICENSE', `${dist}/fonts/${font}-LICENSE.txt`);
}
need(css.includes("Jua") && css.includes("Noto Sans KR"), '글꼴을 찾지 못했습니다');
fs.writeFileSync(dist + '/fonts.css', css);

const boot = `<div id="boot" style="position:fixed;inset:0;z-index:99;background:#2b2459;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font:400 20px/1.4 Jua,sans-serif;text-align:center;padding:24px"><b style="font:400 44px/1.05 Jua,sans-serif;color:#ffe04a">숫자게이트<br><span style="color:#fff">돌격대</span></b><span id="bootT" role="status">불러오는 중입니다</span><button id="bootB" hidden style="font:400 20px Jua,sans-serif;padding:12px 28px;border:0;border-radius:14px;background:#ffc928;color:#1b1730">다시 시도</button></div>`;
html = html.replace(/<script[\s\S]*<\/script>/, () => boot + '\n<script src="host.js"></script>')
  .replace(/<link rel="stylesheet" href="https:[^>]+>/, '<link rel="stylesheet" href="fonts.css">').replace(/<meta name="claude:[^>]+>\n?/g, '');
need(!/https?:\/\/(?!www\.w3\.org)/.test(html), '바깥 주소가 남아 있습니다');
fs.writeFileSync(dist + '/index.html', html);

let size = 0, n = 0;
for (const f of fs.readdirSync(dist, { recursive: true, withFileTypes: true })) if (f.isFile()) { size += fs.statSync(path.join(f.parentPath, f.name)).size; n++ }
need(size < 100e6, '압축 전 100MB를 넘습니다');
console.log(ad ? '보상형 광고 켜짐' : '보상형 광고 꺼짐 (ads.json이 비어 있음)');
console.log(`dist 완성: 파일 ${n}개, ${(size / 1e6).toFixed(1)}MB`);
