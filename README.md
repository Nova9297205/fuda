# 札 -FUDA-

妖怪の山を、札で戦いながら登っていく和風のデッキ構築ローグライク。スマホでもパソコンでも、ブラウザで遊べます。

**▶ 遊ぶ：https://nova9297205.github.io/fuda/**

- スマホでは「ホーム画面に追加」すると、アプリのように全画面で開けます。一度開けば、電波がなくても遊べます。
- セーブは、遊んだ端末のブラウザに残ります。
- おみくじの「みんなの今日」の番付と、端末をまたいだセーブの引き継ぎは、Claude 上の版だけで使えます。

## 作りかた

ゲームは、`src/` の HTML と JavaScript を1枚の HTML にまとめたものです。

```bash
python3 tools/build.py     # dist/ に公開用の一式を作る（index.html・アイコンなど）
npm install                # 初回だけ（動作確認の道具）
npx playwright install chromium
npm test                   # スマホの大きさで開いて、地図から最初の戦いまで進める
```

`main` に送ると、GitHub Actions が組み立て → 動作確認 → 公開まで自動で行います。プルリクエストでは、組み立てと動作確認だけが走ります。

| 場所 | 中身 |
| --- | --- |
| `src/` | ゲーム本体。`a.html`（見た目）と `*.js`（しくみ）。まとめる順番は `src/order.txt` |
| `src/artdata.js` | 絵を埋め込んだもの（`art/mkart.py` が作る。手で直さない） |
| `art/src/`, `art/foes/` | 主人公・山の主・表題の絵と、道中の妖怪の絵（`art/foes/<妖怪の鍵>.png`） |
| `fonts/` | 筆の字（Yuji Syuku）と、使う字だけに絞る道具 |
| `web/` | 公開用の付属ファイル（アイコン、共有カードの絵、電波なしで遊ぶためのしくみ） |
| `tools/` | 組み立て（`build.py`）、アイコン・共有カードの絵を作る道具 |
| `tests/` | 動作確認 |

AI と一緒に作業するときの決まりごとは [`CLAUDE.md`](CLAUDE.md) にまとめています。

## 使っているもの

- 筆の字：[Yuji Syuku](https://github.com/Kinutafontfactory/Yuji)（SIL Open Font License 1.1、`fonts/LICENSE-YujiSyuku.txt`）
- 丸ゴシック：Zen Maru Gothic（Google Fonts から読み込み）
