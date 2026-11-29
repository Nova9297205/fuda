# 札 -FUDA- の作業メモ（AI と人のための決まりごと）

和風のデッキ構築ローグライク。`src/` を1枚の HTML にまとめて、GitHub Pages（https://nova9297205.github.io/fuda/）と Claude のアーティファクトの2か所で公開している。

## 組み立てと確認

- `python3 tools/build.py`：`dist/index.html` と公開用の付属ファイルを作る
- `python3 tools/build.py --claude`：Claude のアーティファクト用（`dist/fuda_claude.html`。doctype や head の外枠なし）
- `python3 tools/build.py --regen`：先に絵（`art/mkart.py`：numpy・scipy・Pillow）と筆の字（`fonts/mkfont.py`：fonttools・brotli）を作り直す
- `npm test`：スマホの大きさ（390×844）で開き、地図から最初の戦いまで進めてエラーがないか見る
- 送る前に、必ず組み立てて `npm test` を通す。`main` に送ると GitHub Actions が同じことをして公開する

## しくみの決まりごと

- `src/order.txt` の順番に意味がある。`b.js` が大きな即時関数を開き、`h.js` が閉じる。新しいファイルはその間に足し、`order.txt` にも書く
- 全部が1つの関数の中なので、ファイルをまたいで名前を共有している。同じ名前を2度 `const` で作らない
- 後ろのファイルが前のファイルの定義を上書きして調整していることがある（例：`heroes.js` の最後で札の数字を変えている）。札や敵の数字を変えるときは、`grep` で上書きがないか確かめる
- 保存（`localStorage`）の形を変えるときは、古いセーブを読んでも壊れないようにする
- Claude の機能（`window.claude`）は、Claude 上でだけある。ないときは、その機能の欄を出さずに動く（番付・セーブの引き継ぎ）。GitHub 版で壊れないようにする
- `dist/` は手で直さない（毎回作り直す）。`src/artdata.js` も手で直さない（`art/mkart.py` が作る）

## 見た目・文章

- スマホの縦画面が基本。指で押しやすい大きさにする。パソコンの横長でも崩さない
- 画面の文字はやさしい日本語。カタカナ語や専門用語は避ける（「エネルギー」ではなく「気」、など）
- 絵は墨絵（墨の黒と朱）。画像を足すときは、作者が用意した絵だけを使う。既存の作品やキャラクターに似せない
- 筆の字（Yuji Syuku）は、ゲームで使う字だけに絞って埋め込んでいる。新しい漢字を使ったら `fonts/mkfont.py` で作り直す（GitHub Actions でも毎回確かめている）

## 絵の足し方

- 道中の妖怪：`art/foes/<妖怪の鍵>.png`（和紙の生成り色の地に墨絵。縦長でも横長でもよい）を置いて `python3 tools/build.py --regen`。紙の地は自動で切り抜く
- 妖怪の鍵は `src/b2.js` などの敵の定義（`tengu:{n:'天狗',...}` の `tengu`）
