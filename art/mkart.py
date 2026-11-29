# 主人公の絵を、ゲームに埋め込める形（WebP の data URI を並べた artdata.js）にする
# 大きな絵：紙を白にそろえる（掛け軸やカットインでは和紙の地に「乗算」で重ねる）
# 小さな顔：和紙の色をつけたまま丸く切り抜いて使う
# 九尾の枠・傀儡師の人形：透過のまま（人形には和紙色の縁をつける）
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, '..', 'src', 'artdata.js')
WASHI = np.array([239, 230, 208], float)

srcs = [os.path.join(SRC, f) for f in os.listdir(SRC)] + [os.path.abspath(__file__)]
if os.path.isdir(os.path.join(HERE, 'foes')): srcs += [os.path.join(HERE, 'foes', f) for f in os.listdir(os.path.join(HERE, 'foes'))]
if os.path.exists(OUT) and os.path.getmtime(OUT) > max(os.path.getmtime(f) for f in srcs) and '-f' not in sys.argv:
    print('artdata.js is up to date')
    sys.exit(0)

C = json.load(open(os.path.join(SRC, 'crops.json'), encoding='utf-8'))

def uri(im, q, alpha=False):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6, **({'exact': False} if alpha else {}))
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

def white(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    p = np.median(np.concatenate([a[10:80, 10:80].reshape(-1, 3), a[10:80, -80:-10].reshape(-1, 3)]), axis=0)
    return np.clip(a / p, 0, 1)  # 紙＝1.0

big, face, box = {}, {}, {}
for k, v in C.items():
    w = white(os.path.join(SRC, v['file']))
    H, W = w.shape[:2]
    big[k] = uri(Image.fromarray((w * 255).astype(np.uint8)).resize((600, 800), Image.LANCZOS), 72)
    x0, y0, x1, y1 = v['box']
    t = Image.fromarray(np.clip(w * WASHI, 0, 255).astype(np.uint8))
    face[k] = uri(t.crop((x0, y0, x1, y1)).resize((192, 192), Image.LANCZOS), 80)
    box[k] = [round(x0 / W, 4), round(y0 / H, 4), round(x1 / W, 4), round(y1 / H, 4)]

frame = uri(Image.open(os.path.join(SRC, 'frame_kyubi.png')).convert('RGBA').resize((384, 384), Image.LANCZOS), 82, True)

# 人形：いちばん大きな塊だけ残し（飛沫や糸の切れ端を落とす）、和紙色の縁で囲んで正方形に置く
d = Image.open(os.path.join(SRC, 'kugutsu_doll.png')).convert('RGBA')
# 細い操り糸は、いったん削って太らせる（開く）と消えるので、その形で塊を選ぶ
op = d.split()[3].point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7))
a = np.asarray(op) > 0
from collections import deque
lab = np.zeros(a.shape, int); best, bestn, n = 0, 0, 0
for y in range(a.shape[0]):
    for x in range(a.shape[1]):
        if a[y, x] and not lab[y, x]:
            n += 1; q = deque([(y, x)]); lab[y, x] = n; cnt = 0
            while q:
                cy, cx = q.popleft(); cnt += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < a.shape[0] and 0 <= nx < a.shape[1] and a[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
            if cnt > bestn: best, bestn = n, cnt
keep = np.asarray(Image.fromarray(((lab == best) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
keep &= np.asarray(d)[:, :, 3] > 40
arr = np.asarray(d).copy(); arr[~keep, 3] = 0
ys, xs = np.where(keep); arr = arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
doll = Image.fromarray(arr)
S = 150; pad = 12
sc = (S - 2 * pad) / max(doll.size)
doll = doll.resize((max(1, round(doll.width * sc)), max(1, round(doll.height * sc))), Image.LANCZOS)
cv = Image.new('RGBA', (S, S), (0, 0, 0, 0)); cv.alpha_composite(doll, ((S - doll.width) // 2, (S - doll.height) // 2))
al = cv.split()[3].point(lambda v: 255 if v > 50 else 0)
ring = al.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.2))
under = Image.new('RGBA', (S, S), (239, 230, 208, 0)); under.putalpha(ring)
under.alpha_composite(cv)
doll_uri = uri(under.resize((112, 112), Image.LANCZOS), 85, True)

# ---- 山の主：紙から切り抜き、まわりに和紙色の霞、朱の所に淡い朱の光 ----
# 霞が四角く切れないよう、左右24%・上下12%の紙の余白を足してから作る（姿は画像の中央 FIG の割合を占める）
from scipy import ndimage
BOSS = {  # 鍵: (ファイル, 朱の光の強さ, 上の端を薄くする幅の倍率)
    'shuten': ('boss_shuten.jpg', .75, 1), 'tamamo': ('boss_tamamo.jpg', .4, 1), 'kyubi': ('boss_kyubi.jpg', .8, 1),
    'orochi': ('boss_orochi.jpg', .8, 1), 'tengu': ('boss_tengu.jpg', .22, 1), 'nura': ('boss_nura.jpg', .35, 1),
    'otake': ('boss_otake.jpg', .75, .35), 'yomi': ('boss_yomi.jpg', .75, 1)}
def paper_of(a):
    return np.median(np.concatenate([a[10:80, 10:80].reshape(-1, 3), a[10:80, -80:-10].reshape(-1, 3), a[-80:-10, 10:80].reshape(-1, 3)]), axis=0)
def cutout(path, glow, top):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float) / 255
    o = np.clip(a / paper_of(a), 0, 1)
    al = np.clip((np.max(1 - o, axis=2) - .07) / .93, 0, 1)
    C = np.clip((o - (1 - al[..., None])) / np.maximum(al[..., None], 1e-4), 0, 1)
    red = np.clip(((o[..., 0] - np.maximum(o[..., 1], o[..., 2])) - .18) / .2, 0, 1) * (o[..., 0] > .35)
    H, W = al.shape
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.minimum(np.minimum(yy / top, H - 1 - yy), np.minimum(xx, W - 1 - xx)).astype(float)
    rng = np.random.default_rng(3)
    nz = Image.fromarray((rng.random((H // 24 + 2, W // 24 + 2)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    nz = (np.asarray(nz).astype(float) / 255 - .5) * 60
    e = np.clip((d + nz) / 110, 0, 1); e = e * e * (3 - 2 * e); al = al * e; red = red * e
    PX, PY = int(W * .24), int(H * .12); W2, H2 = W + 2 * PX, H + 2 * PY
    A2 = np.zeros((H2, W2)); C2 = np.ones((H2, W2, 3)); R2 = np.zeros((H2, W2))
    A2[PY:PY + H, PX:PX + W] = al; C2[PY:PY + H, PX:PX + W] = C; R2[PY:PY + H, PX:PX + W] = red
    op = ndimage.binary_opening(A2 > .25, iterations=2)
    lab, n = ndimage.label(op); sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.zeros_like(op)
    for i in range(n):
        if sz[i] > max(sz.max() * .012, 900): keep |= lab == (i + 1)
    g = Image.fromarray(keep.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(51)).filter(ImageFilter.GaussianBlur(52))
    ga = np.clip(np.asarray(g).astype(float) / 255 * 1.35, 0, 1)
    Y, X = np.mgrid[0:H2, 0:W2]; r = np.sqrt(((X - W2 / 2) / (W2 / 2)) ** 2 + ((Y - H2 / 2) / (H2 / 2)) ** 2)
    fall = np.clip((1 - r) / .28, 0, 1); fall = fall * fall * (3 - 2 * fall); ga = ga * fall * .9
    rg = Image.fromarray((np.clip(R2, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(14))
    ra = np.clip(np.asarray(rg).astype(float) / 255 * 2.2, 0, 1) * glow
    def rgba(c, alpha):
        c = np.broadcast_to(c, alpha.shape + (3,)) if np.ndim(c) == 1 else c
        return Image.fromarray((np.dstack([c, alpha]) * 255).astype(np.uint8), 'RGBA')
    I = Image.new('RGBA', (W2, H2), (0, 0, 0, 0)); I.alpha_composite(rgba(WASHI / 255, ga))
    if glow > 0: I.alpha_composite(rgba(np.array([255, 96, 64]) / 255, ra))
    I.alpha_composite(rgba(C2, A2))
    return I, (W / W2, H / H2)
# 重さを減らすため、色は和紙に重ねた不透明な絵（img）と、形は小さな透明度の絵（mask）に分ける。
# ゲームでは CSS の mask で重ね（拡大するとなめらか）、登場の場面では canvas で重ねる
boss, fig = {}, None
for k, (f, gl, tp) in BOSS.items():
    I, fig = cutout(os.path.join(SRC, f), gl, tp)
    I = I.resize((560, round(I.height * 560 / I.width)), Image.LANCZOS)
    flat = Image.new('RGB', I.size, tuple(int(v) for v in WASHI)); flat.paste(I, mask=I.split()[3])
    a = I.split()[3].resize((140, round(I.height / 4)), Image.LANCZOS)
    m = Image.new('RGBA', a.size, (255, 255, 255, 0)); m.putalpha(a)
    mb = io.BytesIO(); m.save(mb, 'WEBP', lossless=True, method=6)
    boss[k] = {'img': uri(flat, 74), 'mask': 'data:image/webp;base64,' + base64.b64encode(mb.getvalue()).decode(), 'ar': round(I.width / I.height, 4)}
# 手下の丸：八岐大蛇の首（手前の大きな首は胴の顔なので使わない）、大嶽丸の三本の剣
def tinted(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    return Image.fromarray(np.clip(a / (paper_of(a / 255) * 255) * WASHI, 0, 255).astype(np.uint8))
oro = tinted(os.path.join(SRC, 'boss_orochi.jpg'))
heads = [uri(oro.crop(b).resize((128, 128), Image.LANCZOS), 80) for b in [(150, 105, 290, 245), (35, 245, 175, 385), (55, 495, 195, 635), (530, 470, 670, 610), (595, 210, 735, 350), (555, 140, 675, 260)]]
ota = tinted(os.path.join(SRC, 'boss_otake.jpg'))
swords = {k: uri(ota.crop(b).resize((128, 128), Image.LANCZOS), 80) for k, b in [('tsuren', (330, 10, 500, 180)), ('shotsuren', (20, 190, 260, 430)), ('kenmyo', (530, 250, 760, 490))]}

# ---- 道中の妖怪：山の主と同じく紙から切り抜いて霞をまとわせる。art/foes/<妖怪の鍵>.png があるものだけ ----
FOE_DIR = os.path.join(HERE, 'foes')
FOE_GLOW = {'onibi': .15}
foe = {}
for f in sorted(os.listdir(FOE_DIR)) if os.path.isdir(FOE_DIR) else []:
    k, ext = os.path.splitext(f)
    if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
    I, _ = cutout(os.path.join(FOE_DIR, f), FOE_GLOW.get(k, .55), 1)
    bb = I.split()[3].point(lambda v: 255 if v > 10 else 0).getbbox()
    if bb: I = I.crop(bb)
    I.thumbnail((300, 340), Image.LANCZOS)
    foe[k] = {'img': uri(I, 78, True), 'ar': round(I.width / I.height, 4)}

# ---- 表題画面の山：和紙に描いた墨の絵のまま。紙を白にそろえ、和紙の地に「乗算」で重ねる（朱は残す） ----
# 左右の端は白へ溶かす：パソコンの横長の画面で、絵の外の遠い山並みと和紙に、境目なくつながるように
def light_mountain(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    H, W, _ = im.shape
    edge = np.concatenate([im[:20].reshape(-1, 3), im[:H // 3, :12].reshape(-1, 3), im[:H // 3, -12:].reshape(-1, 3)])
    paper = np.percentile(edge, 60, axis=0)
    o = np.clip(im / paper, 0, 1)
    o = np.clip((o - .015) / .985, 0, 1)
    x = (np.arange(W, dtype=np.float32) + .5) / W
    f = np.clip(np.minimum(x, 1 - x) / .1, 0, 1); f = f * f * (3 - 2 * f)
    o = 1 - (1 - o) * f[None, :, None]
    return Image.fromarray((o * 255 + .5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, 35, 2))
tm = light_mountain(os.path.join(SRC, 'title_mountain.jpg'))
title = {'img': uri(tm, 82), 'ar': round(tm.width / tm.height, 4)}

js = '/* 主人公と山の主の絵（art/mkart.py が art/src から作る。手で書き換えない） */\nconst ART={big:' + json.dumps(big) + ',face:' + json.dumps(face) + ',box:' + json.dumps(box) + ',frame:' + json.dumps(frame) + ',doll:' + json.dumps(doll_uri) + ',boss:' + json.dumps(boss) + ',bossFig:' + json.dumps([round(fig[0], 4), round(fig[1], 4)]) + ',heads:' + json.dumps(heads) + ',swords:' + json.dumps(swords) + ',title:' + json.dumps(title) + ',foe:' + json.dumps(foe) + '};\n'
open(OUT, 'w', encoding='utf-8').write(js)
print('artdata.js', round(len(js) / 1024), 'KB')
