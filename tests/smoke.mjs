// 公開前のひと通りの確認：dist/ をその場で配信し、スマホの大きさで開いて、地図から最初の戦いまで進める
//   npm test（先に python3 tools/build.py で dist/ を作っておく）
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, s) => {
  let f = path.join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(s);
}).listen(0);
const URL0 = `http://localhost:${server.address().port}/`;

const bad = [];
const check = (name, ok, info = '') => { console.log((ok ? 'ok   ' : 'NG   ') + name + (info ? '  ' + info : '')); if (!ok) bad.push(name); };
const b = await chromium.launch();
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // 音は止めておく（テストでは鳴らせない）
  await ctx.addInitScript(() => { try { localStorage.setItem('fuda-opt', JSON.stringify({ snd: 0, bgm: 0 })); } catch (e) {} });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0);
  await p.waitForSelector('#go', { state: 'visible', timeout: 20000 });
  const pg = await p.evaluate(() => ({ mode: document.compatMode, title: document.title, w: document.documentElement.clientWidth, manifest: !!document.querySelector('link[rel=manifest]') }));
  check('ふつうのページとして開く（doctype あり）', pg.mode === 'CSS1Compat', pg.mode);
  check('題名', pg.title === '札 -FUDA-', pg.title);
  check('スマホの幅で表示される', pg.w <= 420, 'width ' + pg.w);
  check('ホーム画面用の印（manifest）', pg.manifest);
  for (const f of ['manifest.webmanifest', 'sw.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'og.jpg']) {
    const r = await p.request.get(URL0 + f);
    check('付属ファイル ' + f, r.ok());
  }
  const scr = () => p.evaluate(() => ['title', 'char', 'map', 'combat', 'reward', 'event', 'shop', 'rest', 'end'].find(s => !document.getElementById('s-' + s).hidden));
  // はじめての出立は侍ひとりですぐ地図へ
  await p.click('#go');
  await p.waitForTimeout(2500);
  for (let i = 0; i < 6 && (await scr()) !== 'map'; i++) {
    if (!(await p.evaluate(() => document.getElementById('ovl').hidden))) await p.click('#ovX').catch(() => {});
    await p.waitForTimeout(600);
  }
  check('出立して地図へ', (await scr()) === 'map', await scr());
  // 手ほどきの板が出ていたら閉じる
  for (let i = 0; i < 3; i++) if (!(await p.evaluate(() => document.getElementById('ovl').hidden))) { await p.click('#ovX'); await p.waitForTimeout(300); }
  // 決める前の確かめ：1回目のタップでは進まず、印がつく。同じマスをもう一度で進む
  await p.click('#mapNodes .node.reach');
  await p.waitForTimeout(600);
  const armed = await p.evaluate(() => ({ scr: !document.getElementById('s-map').hidden, armed: !!document.querySelector('#mapNodes .node.armed') }));
  check('1回目のタップでは進まない（印がつく）', armed.scr && armed.armed);
  await p.click('#mapNodes .node.armed');
  await p.waitForTimeout(3500);
  for (let i = 0; i < 3; i++) if (!(await p.evaluate(() => document.getElementById('ovl').hidden))) { await p.click('#ovX'); await p.waitForTimeout(300); }
  check('最初のマス（戦い）に入る', (await scr()) === 'combat', await scr());
  // 2ターン、札を使わずに番を終える
  for (let t = 0; t < 2 && (await scr()) === 'combat'; t++) {
    await p.waitForFunction(() => !document.getElementById('endTurn').disabled, null, { timeout: 20000 });
    await p.click('#endTurn');
    await p.waitForTimeout(400);
    if (!(await p.evaluate(() => document.getElementById('ovl').hidden))) await p.click('#ovX').catch(() => {});
    await p.waitForTimeout(2500);
  }
  check('戦いが進む', ['combat', 'end', 'reward'].includes(await scr()), await scr());
  check('エラーなし', !errs.length, errs.join(' / '));
} finally {
  await b.close();
  server.close();
}
console.log(bad.length ? `\n${bad.length} 件の問題` : '\nすべて ok');
process.exitCode = bad.length ? 1 : 0;
