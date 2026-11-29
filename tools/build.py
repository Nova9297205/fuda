# 札 -FUDA- を組み立てる。
#   python3 tools/build.py            → dist/index.html（ゲーム本体、1枚のHTML）と、公開用のファイル一式
#   python3 tools/build.py --regen    → 先に絵（art/mkart.py）と筆の字（fonts/mkfont.py）を作り直す
#                                        （絵は numpy・scipy・Pillow、字は fonttools が必要。ふだんは要らない）
#   python3 tools/build.py --claude   → Claude のアーティファクトに載せる形（dist/fuda_claude.html。外枠なし）
#
# 中身の順番には意味がある（src/order.txt の順。b.js が即時関数を開き、h.js が閉じる）
import base64, hashlib, json, os, re, shutil, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST, WEB = os.path.join(R, 'src'), os.path.join(R, 'dist'), os.path.join(R, 'web')
SITE = 'https://nova9297205.github.io/fuda/'
NAME, DESC = '札 -FUDA-', '妖怪の山を越えていく、和風のデッキ構築ローグライク。スマホでもパソコンでも、ブラウザで遊べます。'

if '--regen' in sys.argv:
    subprocess.run([sys.executable, os.path.join(R, 'art', 'mkart.py')], check=True)
    subprocess.run([sys.executable, os.path.join(R, 'fonts', 'mkfont.py')], check=True)

order = open(os.path.join(SRC, 'order.txt'), encoding='utf-8').read().split()
js = ''.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in order)
body = open(os.path.join(SRC, 'a.html'), encoding='utf-8').read() + '<script>\n' + js + '</script>\n'

# 筆の字を埋め込む（通信が遅くても別の字に化けないように）。Google Fonts からは丸ゴシックだけ読む
font = base64.b64encode(open(os.path.join(R, 'fonts', 'yuji.woff2'), 'rb').read()).decode()
body = body.replace('family=Yuji+Syuku&', '', 1)
i = body.index('<style>')
body = body[:i] + '<style>@font-face{font-family:"Yuji Syuku";src:url(data:font/woff2;base64,' + font + ') format("woff2");font-display:block}</style>\n' + body[i:]

os.makedirs(DIST, exist_ok=True)
if '--claude' in sys.argv:
    # Claude のアーティファクトは外枠（doctype・head）を自分でつけるので、中身だけ
    open(os.path.join(DIST, 'fuda_claude.html'), 'w', encoding='utf-8').write(body)
    print('dist/fuda_claude.html', len(body.encode()) // 1024, 'KB')
    sys.exit(0)

# ---- 公開用：ふつうのウェブページの外枠と、ホーム画面に置ける（PWA）ための印をつける ----
ver = hashlib.sha1(body.encode()).hexdigest()[:10]
head = f'''<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#141933">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icons/favicon-48.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="{NAME}">
<meta property="og:type" content="website">
<meta property="og:title" content="{NAME}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{SITE}">
<meta property="og:image" content="{SITE}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<script>
// 電波がなくても遊べるように、2回目からは手元にしまった版で開く（新しい版は裏で取りに行き、次に開いたとき入れ替わる）
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{{}}));
</script>
'''
# a.html は <title>・<style> から始まるが、body に置いても効く（Claude のアーティファクトも同じ置き方）
page = head + '</head>\n<body>\n' + body + '</body>\n</html>\n'
open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(page)

# 公開用の付属ファイル
for d in ('icons',):
    shutil.copytree(os.path.join(WEB, d), os.path.join(DIST, d), dirs_exist_ok=True)
shutil.copy(os.path.join(WEB, 'og.jpg'), os.path.join(DIST, 'og.jpg'))
open(os.path.join(DIST, '.nojekyll'), 'w').close()
manifest = {
    'name': NAME, 'short_name': '札', 'description': DESC, 'lang': 'ja',
    'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
    'background_color': '#141933', 'theme_color': '#141933',
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
}
json.dump(manifest, open(os.path.join(DIST, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sw = open(os.path.join(WEB, 'sw.js'), encoding='utf-8').read().replace('__VERSION__', ver)
open(os.path.join(DIST, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('dist/index.html', len(page.encode()) // 1024, 'KB  version', ver)
