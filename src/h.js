
/* ---------- 画面遷移と結末 ---------- */
function toMap(){
  endCombat();closeSheet();if(RUN){RUN.seq=null;RUN.vote=RUN.vote&&RUN.vote.key==='map'?RUN.vote:null}
  rec.best=Math.max(rec.best,P.floor);store.set('rec',rec);
  show('map');renderHUD();renderMap();save('map');
  coach('map');
}
function victory(){
  clearSave();
  clearAct1();
  const two=!!RUN.cleared2||P.act===2,ura=!!RUN.uraDone;
  if(two)achieve('yomi');
  const st=settle(true),ds=P.daily?dailyEnd(true):null;recordRun(true,ds&&ds.score);
  const mg=RUN.endless?mugenRecord():'';
  showEnd(ura?'三界踏破':two?'二山踏破':'踏破',`${ura?'根の国の主を鎮め、三つの界を越えた。':two?'黄泉の主を祓い、二つの山を越えた。':'山の主を祓い、山頂にたどり着いた。'}${PL.map(pl=>HERO_LINE[pl.ch]?`<span class="endq">${CHARS[pl.ch].n}「${HERO_LINE[pl.ch].win}」</span>`:'').join('')}${RUN.endless?`<br>無間の山を${P.floor-FLOORS*2}階まで登った。`:''}<br>${chOf().n} ・ 修羅${ASC} ・ デッキ ${P.deck.length}枚 ・ 退治 ${P.kills}体`+(P.unlockedAsc?`<br>${P.unlockedAsc}：修羅${ASC+1}に挑めるようになった。`:'')+mg+(ds?ds.html:'')+meritHTML(st));
  if(P.unlockedAsc){ASC_SEL=Math.max(ASC_SEL,ASC+1);store.set('ascsel',ASC_SEL)}
  FX.setMood('dawn');FX.petals(two?140:80);
}
function showEnd(k,sub,lost){
  // 倒れた瞬間の灰色は、まとめの画面では戻す（あと少しの数字や昇段が目に入るように）
  endCombat();closeSheet();document.body.classList.remove('fallen');$('endK').textContent=k;$('endSub').innerHTML=sub;
  // 一行の顔。倒れたときは墨を薄く
  const ep=$('endPt');ep.className='endpt'+(PL.length>2?' many':'')+(lost?' lost':'');ep.innerHTML=PL.map(pl=>faceHTML(pl.ch)).join('');
  const r=$('retry');r.hidden=!LASTRUN;
  if(LASTRUN)r.textContent=LASTRUN.daily?'日替わりの山にもう一度':(LASTRUN.party&&LASTRUN.party.length>1?'同じ一行でもう一度':`${CHARS[LASTRUN.party?LASTRUN.party[0]:'onmyoji'].n}でもう一度`);
  show('end');$('s-end').scrollTop=0;BGM.scene(lost?'make':'kachi');
}
const SCREENS=['title','map','combat','reward','event','shop','rest','end','dex','char'];
const WASHI_SCR=['map','reward','event','shop','rest','end','dex','char'];
// 画面ごとの曲。戦闘は相手の格と山で変わる。まとめの画面は showEnd が、山頂と分かれ道はそれぞれが決める
function bgmFor(n){
  const deep=!!(P&&(P.act>=2||(RUN&&(RUN.ura||RUN.endless))));
  if(n==='title'||n==='char'||n==='dex')return ['title'];
  if(n==='map'||n==='reward')return [deep?'yomi':'michi'];
  if(n==='event'||n==='shop'||n==='rest')return ['yasumi',{deep}];
  if(n==='combat'&&CB)return CB.kind==='boss'?['nushi',{deep,delay:CB.turn?0:2.2}]:['tatakai',{deep,elite:CB.kind==='elite'}];
  return null;
}
function show(n){
  closeMapView();
  {const bg=bgmFor(n);if(bg)BGM.scene(...bg)}
  SCREENS.forEach(s=>{
    const el=$('s-'+s);el.hidden=s!==n;
    if(s===n){el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');clearTimeout(el._et);el._et=setTimeout(()=>el.classList.remove('enter'),900)}
  });
  $('hud').hidden=['title','end','dex','char'].includes(n);
  FX.moonDim(['reward','event','shop','rest','char','dex'].includes(n));
  TTL.on(n==='title');
  // 段階2：戦闘のほかの画面は、表題と同じ和紙と墨で描く
  document.body.classList.toggle('washi',WASHI_SCR.includes(n));
  if(n!=='combat'){busy=false;FX.setMood(P&&P.act>=2&&!['title','end','dex','char'].includes(n)?'yomi':'night')}
}
function ascText(){
  const A=ASC_SEL;$('ascN').textContent=A;
  $('ascD').textContent=(A?ASC_RULES[A]+(A>1?`（ほか${A-1}つの縛りも有効）`:''):'ふつうの難しさ')+(ascTop()>=1?'・主人公ごとに解放':'');
}
function title(){
  document.body.classList.remove('fallen','danger');
  rec=store.get('rec',rec);ASC_SEL=Math.min(ASC_SEL,ascTop());ASC=ASC_SEL;
  $('ascRow').hidden=ascTop()<1;ascText();
  $('recLine').textContent=rec.wins||rec.best?`踏破 ${rec.wins}回 ・ 最高到達 ${rec.best}階`:'';
  const sv=loadSave();
  $('cont').hidden=!sv;
  // 続きからは朱の判（下に旅の様子）、はじめからは小さな紙の札
  if(sv){const f=sv.RUN.floor;$('cont').innerHTML=`<span class="lbl">つづける</span><small>${f?f+'階':'出立前'}・${sv.PL.length>1?sv.PL.length+'人の一行':'体力'+sv.PL[0].hp}</small>`}
  $('go').innerHTML=sv?'はじめから':'<span class="lbl">出立する</span>';
  $('go').classList.toggle('hanko',!sv);
  $('s-title').classList.toggle('vet',!!(rec.wins||rec.best||sv));
  dailyButton();
  const em=wishEma();$('wishBtn').innerHTML=em.html;$('wishBtn').setAttribute('aria-label',em.label);
  show('title');
}
function layout(){
  // 札はやや大きめに（5枚で少し重なるくらい）。表の文字が小さくなりすぎないように
  CW=clamp(Math.floor(($('app').clientWidth-32)/4.8),60,86);
  $('app').style.setProperty('--cw',CW+'px');
  if(C&&!$('s-combat').hidden)renderHand();
}

// 出立・はじめから・続きから：判を押す太鼓が鳴り、墨が広がって夜の画面へ（ttl.js）
// はじめての人は主人公選びを飛ばし、侍ひとりで出立する（段階5）。2回目からは主人公選びへ
$('go').onclick=()=>{const first=!META.runs&&!store.get('firstGo',0)&&!loadSave()&&!window.__NOFIRST;if(first){store.set('firstGo',1);TTL.go($('go'),()=>newRun({party:['samurai'],first:true}));return}TTL.go($('go'),openChars)};
$('dailyBtn').onclick=()=>openDaily();
$('again').onclick=title;
$('retry').onclick=()=>{if(LASTRUN)newRun(LASTRUN)};
$('cont').onclick=()=>TTL.go($('cont'),()=>resume('run'));
// 名前の札：戦闘中は操作する人を切り替え、茶屋では買う人を、地図では持ち物を見る人を切り替える
$('party').onclick=e=>{
  const b=e.target.closest('.pchip');if(!b||!P||!$('sheet').hidden||!$('ovl').hidden)return;
  const pl=PL[+b.dataset.i];if(!pl||pl===P)return;
  if(CB){if(busy||!alive(pl)||!pl.pc||pl.pc.done)return;setActive(pl);CB.info=null;render();save('combat');return}
  if(!$('s-shop').hidden){setActive(pl);renderShop();return}
  if(!$('s-map').hidden){setActive(pl);renderHUD();toast(`${plName(pl)}の持ち物を表示中`)}
};
$('dexBtn').onclick=()=>openDex();
$('wishBtn').onclick=openWish;
$('dexBack').onclick=title;
$('dexTabs').onclick=e=>{const b=e.target.closest('button[data-t]');if(b)openDex(b.dataset.t)};
$('pLog').onclick=e=>{e.stopPropagation();openLog()};
$('hOpt').onclick=e=>{e.stopPropagation();openOpt()};
$('optBtn').onclick=openOpt;$('howBtn').onclick=openHow;
$('ascM').onclick=()=>{ASC_SEL=Math.max(0,ASC_SEL-1);ASC=ASC_SEL;store.set('ascsel',ASC_SEL);ascText()};
$('ascP').onclick=()=>{ASC_SEL=Math.min(ascTop(),ASC_SEL+1);ASC=ASC_SEL;store.set('ascsel',ASC_SEL);ascText()};
$('keys').onclick=e=>{e.stopPropagation();keysTip()};
$('endTurn').onclick=e=>{e.stopPropagation();tapEnd()};
$('bakeBtn').onclick=e=>{e.stopPropagation();bakeru()};
// 元からの3人のゲージ：神降ろし・構えの切り替え
$('meGauge').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;e.stopPropagation();const k=b.dataset.g;if(k==='kami')kamioroshi();else if(k==='die')tapDie(+b.dataset.i);else setKamae(k)};
$('hDeck').onclick=()=>{if(P)openSheet({title:`デッキ ${P.deck.length}枚`,cards:P.deck,sort:true})};
$('pDraw').onclick=e=>{e.stopPropagation();if(C)openSheet({title:`山札 ${C.draw.length}枚（引く順は伏せてある）`,cards:C.draw,sort:true})};
$('pDisc').onclick=e=>{e.stopPropagation();if(C)openSheet({title:`捨て札 ${C.disc.length}枚`,cards:C.disc,sort:true})};
$('relics').onclick=e=>{const b=e.target.closest('.relic');if(b)relicTip(b.dataset.r)};
$('pots').onclick=e=>{const b=e.target.closest('.pot[data-i]');if(b&&P)tapPot(+b.dataset.i)};
$('me').onclick=e=>{e.stopPropagation();if(!C||busy)return;C.sel=null;C.pot=null;C.info=C.info==='me'?null:'me';render()};
$('s-combat').addEventListener('click',()=>{if(!C||busy)return;if(C.sel||C.info||C.pot!=null){C.sel=null;C.info=null;C.pot=null;render()}});
$('shX').onclick=closeSheet;
addEventListener('resize',layout);
applyOpt();layout();title();
})();
