// 通信の協力の確認：手元に取り次ぎ（MQTT）を立て、2台で部屋を作って入り、出立から何十手か進めて、
// 2台の状態の指紋がずっとそろっているかを見る。  npm run test:net（先に python3 tools/build.py）
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const aedesMod = require('aedes');
const { WebSocketServer, createWebSocketStream } = require('ws');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PAGE = fs.readFileSync(path.join(ROOT, 'dist', 'index.html'));
// mqtt の配布物（ブラウザ用の1ファイル）。package の出入口の決まりで直接は指せないので、本体の場所からたどる
const mqRoot = (() => { let d = path.dirname(require.resolve('mqtt')); while (!fs.existsSync(path.join(d, 'package.json'))) d = path.dirname(d); return d; })();
const MQJS = fs.readFileSync(path.join(mqRoot, 'dist', 'mqtt.min.js'));
const STEPS = +(process.env.STEPS || 70);

// 手元の取り次ぎ（MQTT over WebSocket）
const aedes = aedesMod.Aedes ? await aedesMod.Aedes.createBroker() : aedesMod();
const psrv = http.createServer();
new WebSocketServer({ server: psrv }).on('connection', ws => aedes.handle(createWebSocketStream(ws)));
await new Promise(r => psrv.listen(0, '127.0.0.1', r));
const PP = psrv.address().port;
const web = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); s.end(PAGE); });
await new Promise(r => web.listen(0, '127.0.0.1', r));
const URL0 = `http://127.0.0.1:${web.address().port}/`, Q = `mqtt=ws://127.0.0.1:${PP}`;

const b = await chromium.launch();
const errs = [], cl = [];
for (let i = 0; i < 2; i++) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(i => {
    try {
      localStorage.setItem('fuda-spd', '3');
      localStorage.setItem('fuda-opt', JSON.stringify({ snd: 0, bgm: 0, coach: 0, tap2: 0 }));
      localStorage.setItem('fuda-nick', JSON.stringify(['あお', 'みどり'][i]));
    } catch (e) {}
  }, i);
  await ctx.route('https://unpkg.com/**', r => r.fulfill({ body: MQJS, contentType: 'text/javascript' }));
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(`${i}: ${e.message}`));
  p.on('console', m => { if (/resync/.test(m.text())) errs.push(`${i}: ${m.text()}`); });
  cl.push(p);
}
const [H, G] = cl;
let ok = true;
const check = (name, c, info = '') => { console.log((c ? 'ok   ' : 'NG   ') + name + (info ? '  ' + info : '')); if (!c) ok = false; };
try {
  await H.goto(URL0 + '?' + Q);
  await H.click('#netBtn');
  await H.click('#netMake');
  await H.waitForFunction(() => window.__NET && window.__NET.NET.code, null, { timeout: 15000 });
  const code = await H.evaluate(() => window.__NET.NET.code);
  await G.goto(URL0 + `?room=${code}&` + Q);
  await G.waitForSelector('#netEnter', { timeout: 10000 });
  await G.click('#netEnter');
  await G.waitForFunction(() => window.__NET.NET.seat === 1, null, { timeout: 15000 });
  await G.click('.nh[data-h="miko"]');
  await H.waitForFunction(() => window.__NET.NET.seats.length === 2 && window.__NET.NET.seats[1].ch === 'miko', null, { timeout: 10000 });
  check('部屋を作って、合言葉で入れる', true, code);
  await H.click('#netGo');
  await H.waitForTimeout(1500);

  const st = p => p.evaluate(() => {
    const X = window.__NET, N = X.NET;
    return { scr: ['map', 'combat', 'reward', 'event', 'shop', 'rest', 'end', 'title'].find(s => !document.getElementById('s-' + s).hidden),
      owner: X.netOwner(null), applied: N.applied, q: N.q.length, idle: X.netIdle(), hash: X.netHash() };
  });
  const settle = async () => {
    for (let k = 0; k < 120; k++) {
      const s = await Promise.all(cl.map(st));
      if (s.every(x => x.q === 0 && x.idle && x.applied === s[0].applied)) { await H.waitForTimeout(800); return Promise.all(cl.map(st)); }
      await H.waitForTimeout(150);
    }
    return Promise.all(cl.map(st));
  };
  let diff = 0, last = null;
  for (let step = 0; step < STEPS; step++) {
    const s = await settle();
    last = s;
    if (['end', 'title'].includes(s[0].scr)) break;
    if (s[0].hash !== s[1].hash) diff++;
    const who = s[0].owner < 0 ? step % 2 : s[0].owner;
    const p = cl[who];
    // 番の人の端末で、進む選択肢に印をつけて本物のタップで押す
    const has = await p.evaluate(() => {
      const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
      const mark = el => { if (!el) return false; qa('[data-tp]').forEach(x => x.removeAttribute('data-tp')); el.setAttribute('data-tp', '1'); return true; };
      if (!q('#sheet').hidden) return mark(q('#shCells .cell')) || mark(q('#shX'));
      if (!q('#ovl').hidden) return mark(q('#ovX'));
      const vis = id => !q('#s-' + id).hidden;
      if (vis('combat')) {
        if (q('#foes.targeting')) return mark(q('#foes .foe:not(.dead)'));
        if (q('#hand .card.sel')) return mark(q('#hand .card.sel'));
        const c = qa('#hand .card:not(.no)');
        return c.length && Math.random() < .85 ? mark(c[Math.floor(Math.random() * c.length)]) : mark(q('#endTurn'));
      }
      if (vis('map')) return mark(q('#mapNodes .node.reach')) || mark(q('#voteBar .vbtn.go'));
      if (vis('shop')) return mark(q('#shopBody .btn.primary'));
      if (vis('rest')) return mark(q('#restBody .svc'));
      for (const B of ['#rewardBody', '#eventBody']) {
        const bd = q(B); if (!bd || !bd.offsetParent) continue;
        if (mark(q(B + ' .vlist button') || q(B + ' .opt:not([disabled])') || q(B + ' .cell'))) return true;
        const bt = qa(B + ' .btn'); if (bt.length) return mark(bt[bt.length - 1]);
      }
      return false;
    });
    if (!has) { await H.waitForTimeout(300); continue; }
    try { const l = p.locator('[data-tp="1"]'); await l.scrollIntoViewIfNeeded({ timeout: 2000 }); await l.click({ timeout: 3000, force: true }); } catch (e) {}
    await p.waitForTimeout(120);
  }
  const fin = await settle();
  check('2台で同じだけ進む', fin[0].applied === fin[1].applied && fin[0].applied >= 20, fin.map(x => x.applied).join('/'));
  check('2台の状態がずっとそろう', !diff && fin[0].hash === fin[1].hash, diff ? diff + ' 回ずれた' : '');
  check('エラーなし', !errs.length, errs.slice(0, 3).join(' / '));
} finally {
  await b.close(); web.close(); psrv.close(); try { aedes.close(); } catch (e) {}
}
console.log(ok ? '\nすべて ok' : '\n問題あり');
process.exit(ok ? 0 : 1);
