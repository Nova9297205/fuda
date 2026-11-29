# ホーム画面のアイコンを作る：和紙の地に朱の札、筆の「札」の字（Yuji Syuku）。出力：web/icons/*.png
# 作り直すときだけ動かす（python3 tools/mkicons.py）。Pillow が必要
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(R, 'fonts', 'YujiSyuku-Regular.ttf')
OUT = os.path.join(R, 'web', 'icons')
WASHI, SHU, SUMI, PAPER = (239, 227, 200), (196, 58, 36), (35, 27, 20), (250, 243, 228)

def icon(n, pad):
    """pad：札の外側の余白（0〜1）。maskable は丸く切られても欠けないよう広めに取る"""
    S = n * 4
    im = Image.new('RGB', (S, S), WASHI)
    d = ImageDraw.Draw(im)
    m = int(S * pad)
    # 札（縦長の朱い紙）
    w = S - 2 * m; h = w; x0 = m + int(w * .14); x1 = S - m - int(w * .14)
    d.rounded_rectangle((x0, m, x1, m + h), radius=int(w * .07), fill=SHU)
    # 内側の細い縁
    k = int(w * .045)
    d.rounded_rectangle((x0 + k, m + k, x1 - k, m + h - k), radius=int(w * .05), outline=PAPER, width=max(2, int(w * .012)))
    f = ImageFont.truetype(FONT, int(h * .62))
    bb = d.textbbox((0, 0), '札', font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    d.text(((S - tw) / 2 - bb[0], m + (h - th) / 2 - bb[1]), '札', font=f, fill=PAPER)
    return im.resize((n, n), Image.LANCZOS)

os.makedirs(OUT, exist_ok=True)
icon(192, .08).save(os.path.join(OUT, 'icon-192.png'))
icon(512, .08).save(os.path.join(OUT, 'icon-512.png'))
icon(512, .2).save(os.path.join(OUT, 'maskable-512.png'))
icon(180, .08).save(os.path.join(OUT, 'apple-touch-icon.png'))
icon(48, .04).save(os.path.join(OUT, 'favicon-48.png'))
print('icons ok')
