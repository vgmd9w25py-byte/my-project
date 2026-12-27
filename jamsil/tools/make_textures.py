"""타일 가능한 PBR 재질 생성 + 원본 CC0/MIT 사진 재질 축소.
사용: python make_textures.py <enviropacks/asset> <ez-tree/src> <출력>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
ENV, EZ, OUT = sys.argv[1:4]
R = np.random.default_rng(3)
N = 1024
def noise(s):                                   # 타일 가능한 가우시안 노이즈 0..1
    a = gaussian_filter(R.standard_normal((N, N)), s, mode='wrap'); a -= a.min(); return a / a.max()
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5
def save(a, n, q=86): Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).save(f'{OUT}/{n}.jpg', quality=q)
tint = lambda g, c: g[..., None] * np.array(c)
# 아스팔트: 골재 + 패치 + 미세 균열
agg = noise(1.1); fine = noise(.6); big = noise(60); mid = noise(14)
h = agg * .7 + fine * .3
crack = np.abs(noise(26) - .5) + np.abs(noise(9) - .5) * .25; ck = np.clip(1 - crack / .006, 0, 1) * (big > .56)
g = .215 + (h - .5) * .30 + (big - .5) * .06 + (mid - .5) * .05; g = g * (1 - ck * .6)
save(tint(g, (1, 1, 1.02)), 'asphalt'); save(normal(h - ck * .6, 3.2), 'asphalt_n')
# 보도블록 (잠실 회색 인터로킹): 4m 타일, 블록 .2x.1 -> 가독성 위해 .25x.125
ph = 32; pw = 64; yy, xx = np.mgrid[0:N, 0:N]; row = yy // ph; xo = (xx + (row % 2) * pw // 2) % N; col = xo // pw
ex = np.minimum(xo % pw, pw - 1 - xo % pw); ey = np.minimum(yy % ph, ph - 1 - yy % ph); e = np.minimum(ex, ey)
bev = np.clip(e / 3., 0, 1); rnd = R.random((N // ph, N // pw))[row, col]
g = (.47 + (rnd - .5) * .16 + (fine - .5) * .16 + (big - .5) * .1) * (.45 + .55 * bev)
warm = (R.random((N // ph, N // pw)) < .16)[row, col][..., None]
save(tint(g, (1, .985, .95)) * np.where(warm, (1.06, .92, .82), (1, 1, 1)), 'paver'); save(normal(bev * 1.4 + fine * .5 + rnd * .15, 1.5), 'paver_n')
# 콘크리트
st = gaussian_filter(R.standard_normal((N, N)), (40, 2), mode='wrap'); st = (st - st.min()) / np.ptp(st)
g = .56 + (big - .5) * .14 + (fine - .5) * .09 + (mid - .5) * .07 + (st - .5) * .06
save(tint(g, (1, .985, .955)), 'concrete'); save(normal(fine * .6 + mid, 1.3), 'concrete_n')
# 벽돌 (빌라): 1024=2m, 벽돌 .2x.0667
bw, bh = 1024 // 10, 1024 / 30; row = (yy / bh).astype(int); xo = (xx + (row % 2) * bw // 2) % (bw * 10 + 4); col = np.minimum(xo // bw, 10)
ex = np.minimum(xo % bw, bw - 1 - xo % bw); f = (yy / bh) % 1 * bh; ey = np.minimum(f, bh - f); e = np.minimum(ex, ey)
br = np.clip((e - 2) / 2.5, 0, 1); rnd = R.random((31, 12))[row, col]
c = np.array((.66, .60, .56)) + (rnd[..., None] - .5) * .26 + (fine[..., None] - .5) * .18
save(c * br[..., None] + (1 - br[..., None]) * .5, 'brick'); save(normal(br * 1.6 + fine * .5, 1.6), 'brick_n')
# 대리석 바닥
v = np.abs(noise(34) + (noise(10) - .5) * .5 - .5); vein = np.clip(1 - v / .02, 0, 1) * .16
g = .83 - vein + (mid - .5) * .06; sl = np.minimum(np.minimum(xx % 512, 511 - xx % 512), np.minimum(yy % 512, 511 - yy % 512)); g = g * np.where(sl < 1.5, .72, 1)
save(tint(g, (1, .98, .95)), 'marble')
# 사진 재질
def shrink(src, name, s=1024, q=82): Image.open(src).convert('RGB').resize((s, s), Image.LANCZOS).save(f'{OUT}/{name}.jpg', quality=q)
shrink(f'{EZ}/app/public/grass.jpg', 'grass'); shrink(f'{EZ}/app/public/dirt_normal.jpg', 'grass_n', 512)
shrink(f'{ENV}/bark_brown_02_2k_jpg/bark_brown_02_diff_2k.jpg', 'bark', 512); shrink(f'{ENV}/bark_brown_02_2k_jpg/bark_brown_02_nor_2k.jpg', 'bark_n', 512)
shrink(f'{ENV}/WoodFloor041_2K-JPG/WoodFloor041_2K_Color.jpg', 'wood', 1024); shrink(f'{ENV}/Fabric026_2K-JPG/Fabric026_2K_Normal.jpg', 'fabric_n', 512)
# 잎
def leaf(src, name, f=None):
    im = Image.open(f'{EZ}/lib/assets/leaves/{src}_color.png').convert('RGBA').resize((512, 512), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255
    if f is not None: a[..., :3] = f(a[..., :3])
    m = a[..., 3:] > .4; c = a[..., :3]; avg = c[m[..., 0]].mean(0); a[..., :3] = np.where(m, c, avg)      # 가장자리 번짐 방지
    im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)); im.save(f'{OUT}/leaf_{name}.png', optimize=True)
leaf('oak', 'plane'); leaf('pine', 'pine'); leaf('ash', 'zelkova')
leaf('aspen', 'ginkgo', lambda c: c[..., [1, 0, 2]] * np.array((.95, .82, .7)))
im = Image.new('RGBA', (1024, 1024), (246, 205, 216, 0)); d = ImageDraw.Draw(im)
for k in range(3): d.line([(512, 1024), (512 + (k - 1) * 260, 520), (512 + (k - 1) * 380, 130)], fill=(74, 52, 46, 255), width=12)
for _ in range(330):                              # 벚꽃 송이
    k = R.integers(3) - 1; t = R.random(); x = 512 + k * 330 * t + R.normal(0, 85); y = 900 - 760 * t + R.normal(0, 75); r = R.uniform(17, 32); a0 = R.random() * 6
    b = R.uniform(.86, 1); col = tuple(int(v * b) for v in (255, R.integers(205, 236), R.integers(218, 240))) + (255,)
    for j in range(5):
        a = a0 + j * 1.2566; px, py = x + np.cos(a) * r * .6, y + np.sin(a) * r * .6; d.ellipse([px - r * .45, py - r * .45, px + r * .45, py + r * .45], fill=col)
    d.ellipse([x - r * .16, y - r * .16, x + r * .16, y + r * .16], fill=(222, 120, 150, 255))
im.resize((512, 512), Image.LANCZOS).save(f'{OUT}/leaf_cherry.png', optimize=True)
# 물결 노멀
h = sum(noise(s) * w for s, w in ((3, .25), (7, .5), (18, 1), (40, 1.4))); save(normal(h, 7), 'water_n', 90)
