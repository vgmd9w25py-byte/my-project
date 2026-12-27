// 웹 게임(../index.html, ../game.js)을 인터넷 없이 도는 앱용 www/ 폴더로 만든다. 게임 코드는 한 벌만 관리한다.
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
const N = 'node_modules/', swap = (s, a, b) => { if (!s.includes(a)) throw new Error('index.html에서 찾지 못함: ' + a); return s.replace(a, b); };
rmSync('www', {recursive: true, force: true}); mkdirSync('www/font', {recursive: true});
let h = readFileSync('../index.html', 'utf8');
h = swap(h, 'https://fonts.googleapis.com/css2?family=Jua&display=swap', 'font/index.css');
h = swap(h, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
  ['capacitor.js', 'native.js', 'three.min.js'].map(f => `<script src="${f}"></script>`).join('\n'));
if (/<(script|link)[^>]*(src|href)="https?:/.test(h)) throw new Error('외부 주소가 남아 있음');
writeFileSync('www/index.html', h);
for (const f of ['game.js', 'maps.js']) cpSync('../' + f, 'www/' + f); cpSync('../cities', 'www/cities', {recursive: true}); cpSync('native.js', 'www/native.js');
cpSync(N + '@capacitor/core/dist/capacitor.js', 'www/capacitor.js');
cpSync(N + 'three/build/three.min.js', 'www/three.min.js');
cpSync(N + '@fontsource/jua/index.css', 'www/font/index.css');
cpSync(N + '@fontsource/jua/files', 'www/font/files', {recursive: true, filter: f => !f.endsWith('.woff')});
cpSync(N + '@fontsource/jua/LICENSE', 'www/font/LICENSE');
console.log('www 준비 완료');
