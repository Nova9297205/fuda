
/* ---------- 長く遊ぶための仕組み①：修行段位と旅のまとめ ----------
   修行：旅を終えるたび（負けても）、その主人公に経験が入り、段位が上がる。段位ごとに流派・表装・小さな加護が解放される。
   旅のまとめ：倒れたときは「あと少し」だった相手の体力、1ターンの最大ダメージと最大の一撃（自己ベスト）を見せ、同じ一行ですぐ再挑戦できる */
META.mastery=META.mastery||{};META.best=Object.assign({turn:0,hit:0},META.best||{});
const MLV=[0,60,150,270,420,600,810,1050,1320,1620];// 2段〜10段に必要な経験（累計）
const mXp=ch=>META.mastery[ch]||0;
const mLv=ch=>{const x=mXp(ch);let l=1;MLV.forEach((t,i)=>{if(x>=t)l=i+1});return l};
const MREWARD={2:'流派・弐',3:'旅立ちの金+25',4:'札の表装「藍」',5:'流派・参',6:'最大体力+4',7:'出立のときに霊薬1つ',8:'札の表装「金」',9:'印のついた札が出やすくなる',10:'免許皆伝（金色の名前）'};
TITLES.push(['kaiden','免許皆伝','いずれかの主人公の修行を10段にする']);
// 段位の加護を旅の始めに（日替わりの山でも同じ）
function masteryBoons(){
  const lv=mLv(P.ch);
  if(lv>=3)P.gold+=25;
  if(lv>=6){P.max+=4;P.hp+=4}
  if(lv>=7)gainPot();
}
const frameOf=ch=>mLv(ch)>=8?'kin':mLv(ch)>=4?'ai':'';
// 旅の経験：到達階・退治・大妖・山の主・踏破（修羅1につき1割増し）
function masteryGain(won){
  // 無間の山の階は1階につき1（二つの山までは3）
  const base=Math.min(P.floor,FLOORS*2)*3+Math.max(0,P.floor-FLOORS*2)+(P.kills||0)+(P.elites||0)*6+(RUN.bossN||0)*15+(P.cleared1?25:0)+(RUN.cleared2||won&&P.act>=2?50:0)+(RUN.uraDone?80:0);
  const xp=Math.round(base*(1+ASC*.1));
  return PL.map(pl=>{
    const ch=pl.ch||'onmyoji',b=mXp(ch),lb=mLv(ch);
    META.mastery[ch]=b+xp;const la=mLv(ch);
    if(la>=10){achieve('kaiden');stamp('kd:'+ch)}
    return {ch,xp,b,a:b+xp,lb,la};
  });
}
function masteryBar(ch,from){
  const x=mXp(ch),l=mLv(ch);
  if(l>=10)return {p:100,txt:'免許皆伝'};
  const lo=MLV[l-1],hi=MLV[l],p=(x-lo)/(hi-lo)*100;
  return {p,p0:from!=null?Math.max(0,(from-lo)/(hi-lo)*100):p,txt:`あと${hi-x}で${l+1}段：${MREWARD[l+1]}`};
}
function masteryHTML(list){
  if(!list||!list.length)return '';
  return '<div class="mast">'+list.map(m=>{
    const N=CHARS[m.ch].n,bar=masteryBar(m.ch,m.lb===m.la?m.b:null);
    const ups=[];for(let l=m.lb+1;l<=m.la;l++)ups.push(`${l}段：${MREWARD[l]}`);
    return `<div class="mrow2"><span class="mlb${m.la>=10?' kaiden':''}">${faceHTML(m.ch)}${N} <b>${m.la}段</b></span><span class="mxp">修行 +${m.xp}</span></div>`+
      `<div class="mbar2"><i style="--p0:${(bar.p0||0).toFixed(1)}%;--p:${bar.p.toFixed(1)}%"></i></div><div class="mnext">${bar.txt}</div>`+
      (ups.length?`<div class="lvup"><b>昇段</b>${ups.join('<br>')}</div>`:'');
  }).join('')+'</div>';
}

/* 旅のまとめ：1ターンの最大ダメージ・最大の一撃・倒れたときの「あと少し」 */
function trackDmg(u,r){
  if(!CB||!C||PL.includes(u)||!r.lost)return;
  if(CB.phase==='me'){C.tdmg=(C.tdmg||0)+r.lost;RUN.bestTurn=Math.max(RUN.bestTurn||0,C.tdmg);wish('turn',C.tdmg)}
  RUN.bestHit=Math.max(RUN.bestHit||0,r.lost);wish('hit',r.lost);
}
// 倒れた戦闘で、いちばん削れていた相手（山の主を優先）
function nearMiss(){
  if(!CB)return null;
  const live=CB.foes.filter(e=>e.hp>0);if(!live.length)return null;
  const boss=live.find(e=>FOES[e.fid].boss),e=boss||live.reduce((a,b)=>a.hp/a.max<b.hp/b.max?a:b);
  return {n:e.n,hp:e.hp,max:e.max,boss:!!boss,elite:!!FOES[e.fid].elite,more:live.length-1};
}
function bestCheck(){
  const t=RUN.bestTurn||0,h=RUN.bestHit||0,nt=t>META.best.turn,nh=h>META.best.hit;
  if(nt)META.best.turn=t;if(nh)META.best.hit=h;
  return {t,h,nt,nh};
}
function runSumHTML(s){
  const n=RUN.near,b=s.best||{t:0,h:0};
  let h='<div class="runsum">';
  if(n&&n.hp*2<=n.max){
    const pct=Math.max(1,Math.round(n.hp/n.max*100));
    h+=`<div class="rs-near"><span>${n.boss?'山の主 ':n.elite?'大妖 ':''}${n.n}の体力</span><b>あと ${n.hp}</b><small>（残り${pct}%${n.more?`・ほかに${n.more}体`:''}）</small></div>`;
  }
  const wl=wishesToday(),wn=wl.filter(w=>w.done).length;
  h+=`<div class="rs-wish">今日の願掛け <b>${wn}/3</b>${wn<3?' ・ 残り '+wl.filter(w=>!w.done).map(w=>`${wishText(w)}（${Math.min(w.p,w.n)}/${w.n}）`).join('、'):' ・ すべて叶った'}</div>`;
  h+=`<div class="rs-row"><span>1ターン最大 <b>${b.t}</b>${b.nt&&b.t?'<em>自己ベスト</em>':''}</span><span>最大の一撃 <b>${b.h}</b>${b.nh&&b.h?'<em>自己ベスト</em>':''}</span></div>`;
  return h+'</div>';
}

/* ---------- 長く遊ぶための仕組み②：流派・札の印・荒ぶる大妖 ---------- */
// 流派：主人公ごとの初期デッキと初期の御守。1つ目は今までの形、2つ目は修行2段、3つ目は5段で解放
const STYLES={
  onmyoji:[{id:'shiki',n:'式神流',d:'式神を育てる基本の構え'},
    {id:'jugon',n:'呪禁流',lv:2,d:'毒の呪術でじわじわ削る',relic:'shouki',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','noroikugi','hari']},
    {id:'senjutsu',n:'占術流',lv:5,d:'札を回して手を整える',relic:'koyomi',deck:['zan','zan','zan','zan','mamori','mamori','mamori','katashiro','shikifu','senshou']}],
  samurai:[{id:'iai',n:'居合流',d:'一太刀目から重ねて斬る基本の構え'},
    {id:'nitou',n:'二刀流',lv:2,d:'軽い連撃と、その場かぎりの力',relic:'ohzuki',hp:-2,deck:['zan','zan','zan','wakizashi','wakizashi','ren','mamori','mamori','mamori','kiai']},
    {id:'oni',n:'鬼武者',lv:5,d:'力を育て、打たれながら打ち返す',relic:'kogote',hp:-6,deck:['zan','zan','zan','zan','zan','mamori','mamori','mamori','chikara','iai']}],
  miko:[{id:'kekkai',n:'結界流',d:'守りを重ねて祓う基本の構え'},
    {id:'harai',n:'祓い流',lv:2,d:'弱らせて射抜く',relic:'oonusa',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','harae','hamaya']},
    {id:'yaegaki',n:'八重垣流',lv:5,d:'守りを持ち越して攻めに変える',relic:'yaegaki',hp:2,deck:['zan','zan','zan','mamori','mamori','mamori','mamori','mamori','kamui','kashiwade']}],
  yoko:[{id:'houju',n:'宝珠流',d:'妖力をためて化ける基本の構え'},
    {id:'tomoshibi',n:'灯火流',lv:2,d:'化けるたびに狐火で焼き払う',relic:'andon',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','rinka','kitsunezume']},
    {id:'tamamo',n:'玉藻流',lv:5,d:'九尾の姿に何度でも化け直す',relic:'kanzashi',hp:-2,deck:['zan','zan','zan','zan','mamori','mamori','mamori','konoha','houju','kitsunezume']}]
};
META.style=META.style||{};
// 日替わりの山は、いつも基本の流派で
function styleOf(ch,daily){const L=STYLES[ch]||[{id:'base'}];if(daily)return L[0];return L.find(x=>x.id===META.style[ch]&&mLv(ch)>=(x.lv||1))||L[0]}
const styleRelic=(ch,S)=>S.relic||CHARS[ch].relic;
const styleDeck=(ch,S)=>S.deck||CHARS[ch].deck;

// 札の印：報酬や茶屋の札が、まれに印つきで出る（大妖の報酬は出やすく、修行9段でさらに倍）
const SEALS={
  kin:{g:'金',n:'金印',d:'使うたび金+2。'},
  shu:{g:'朱',n:'朱印',d:'戦闘で最初に使ったとき、1枚引く。'},
  ju:{g:'重',n:'重印',d:'戦闘で最初に使ったとき、効果がもう一度出る。'},
  go:{g:'護',n:'護印',d:'使うたび守り3を得る。'}
};
const rollSeal=()=>pick(Object.keys(SEALS));
function maybeSeal(c,elite){
  if(def(c).t!=='x'&&R()<(elite?.12:.07)*(P&&mLv(P.ch)>=9?2:1))c.seal=rollSeal();
  return c;
}
// 札の効き目のあとに印の効き目（重印は戦闘で最初の1回だけ、同じ札の効果をもう一度）
function sealFx(c,d,T){
  const s=c.seal;
  if(s==='kin'){P.gold+=2;pop(P,'金+2','buf')}
  else if(s==='go')gainBlock(3);
  else if(!c.sealUsed){
    c.sealUsed=1;
    if(s==='shu')draw(1);
    else if(s==='ju'){pop(P,'重印','buf');d.fx(vals(c),T&&T.hp>0?T:(d.tg==='e'?foes()[0]:null))}
  }
}
EVENTS.push({id:'inban',g:'印',t:'印判師',d:'峠の小屋で、年老いた印判師が朱肉を練っている。「札に印を押してやろう。押してみるまで、どの印になるかはわからんがね」',opts:[
  {l:'好きな札に押してもらう',s:'金-60。選んだ札にランダムな印を押す',can:()=>P.gold>=60&&P.deck.some(c=>def(c).t!=='x'&&!c.seal),
    sheet:()=>({title:'印を押す札を選ぶ',cards:P.deck.filter(c=>def(c).t!=='x'&&!c.seal),go:c=>{P.gold-=60;c.seal=rollSeal();wish('seal');return `「${cname(c)}」に${SEALS[c.seal].n}が押された。<br><small>${SEALS[c.seal].d}</small>`}})},
  {l:'おまかせで押してもらう',s:'金-25。ランダムな札にランダムな印を押す',can:()=>P.gold>=25&&P.deck.some(c=>def(c).t!=='x'&&!c.seal),
    go:()=>{P.gold-=25;const c=pick(P.deck.filter(x=>def(x).t!=='x'&&!x.seal));c.seal=rollSeal();wish('seal');return `「${cname(c)}」に${SEALS[c.seal].n}が押された。<br><small>${SEALS[c.seal].d}</small>`}},
  {l:'立ち去る',s:'何も起きない',go:()=>'印判師は黙って朱肉を練り続けた。'}
]});

// 荒ぶる大妖：各山に1つ。体力・力が高く、性質を1つ持つ。倒すと御守を3つから選べ、金も多い
Object.assign(ST,{fury:{n:'荒',c:'s-vuln',d:'荒ぶる大妖。体力と力が高い。倒すと御守を3つから選べる'}});
function furyUp(e){
  e.hp=e.max=Math.round(e.max*1.35);
  e.st.str=(e.st.str||0)+2;e.st.fury=1;
  const t=pick([['regen',4],['thorns',3],['ritual',1]]);e.st[t[0]]=(e.st[t[0]]||0)+t[1];
}
// 御守を重ならないように n 個（その主人公の専用は1つまで混ざりやすく）
function relicChoices(n){
  const pool=Object.keys(RELICS).filter(relicOk),own=shuffle(pool.filter(k=>RELICS[k].ch)),gen=shuffle(pool.filter(k=>!RELICS[k].ch));
  return shuffle([...(own.length&&R()<.6?own.slice(0,1):[]),...gen].slice(0,n));
}

/* ---------- 長く遊ぶための仕組み③：主人公ごとの修羅・裏の山（根の国）・無間の山 ---------- */
// 修羅：主人公ごとに解放する（今までの全体の修羅は、全員の出発点として引き継ぐ）。表題で選んだ修羅は、その主人公の上限までで出立
let ASC_SEL=store.get('ascsel',rec.asc||0);
// 主人公ごとの記録がまだない主人公：記録が始まる前（昔の保存）は全体の修羅、あとから加わった主人公は修羅0から
const ascMax=ch=>rec.ascBy&&rec.ascBy[ch]!=null?rec.ascBy[ch]:(rec.ascBy?0:(rec.asc||0));
const ascTop=()=>Math.max(rec.asc||0,...Object.keys(CHARS).map(ascMax));
function ascUnlock(){
  // はじめての解放のときに、全員の出発点（今までの修羅）をそれぞれに記録してから上げる
  rec.ascBy=rec.ascBy||{};Object.keys(CHARS).forEach(c=>{if(rec.ascBy[c]==null)rec.ascBy[c]=rec.asc||0});const up=[];
  PL.forEach(pl=>{const m=ascMax(pl.ch);if(ASC>=m&&m<10){rec.ascBy[pl.ch]=ASC+1;up.push(pl.ch)}else rec.ascBy[pl.ch]=m});
  rec.asc=ascTop();return up;
}

// 三つの御霊：荒魂（荒ぶる大妖を鎮める）・和魂（焚き火で祈る）・奇魂（宝箱で御守の代わりに受け取る）。そろうと黄泉の主のあと、根の国への扉が開く
const KEYS=[['ara','荒魂','荒ぶる大妖を鎮める'],['nigi','和魂','焚き火で、休まず鍛えずに祈る'],['kushi','奇魂','宝箱で、御守の代わりに受け取る']];
const keysAll=()=>!!(RUN&&RUN.keys&&KEYS.every(([k])=>RUN.keys[k]));
function gainKey(k){
  RUN.keys=RUN.keys||{};if(RUN.keys[k])return;RUN.keys[k]=1;
  const K=KEYS.find(x=>x[0]===k),n=KEYS.filter(([x])=>RUN.keys[x]).length;
  toast(`${K[1]}を得た（三つの御霊 ${n}/3）`);renderHUD();
}
function renderKeys(){
  const el=$('keys');if(!el)return;
  const k=RUN&&RUN.keys||{},n=KEYS.filter(([x])=>k[x]).length;el.hidden=!n;if(!n)return;
  el.innerHTML=KEYS.map(([x,nm])=>`<span class="key${k[x]?' on':''}">${nm[0]}</span>`).join('');
  el.setAttribute('aria-label',`三つの御霊 ${n}/3`);
}
function keysTip(){
  const k=RUN&&RUN.keys||{};
  openPanel({title:'三つの御霊',cls:'tip',html:`<p>三つそろえて黄泉の主を祓うと、根の国への扉が開く。</p><ul class="gloss">${KEYS.map(([x,nm,how])=>`<li><b>${k[x]?'◆':'◇'} ${nm}</b>${how}</li>`).join('')}</ul>`});
}
Object.assign(FOES,{
  shikome:{n:'黄泉醜女',g:'醜',hp:[22,26],ai:e=>[{n:'掴みかかる',atk:7},{n:'呪い声',atk:4,weak:1},{n:'群がる',blk:5,str:1}][e.t%3]},
  // 根の国の主：黄泉醜女を呼び、穢れ・毒・縛りで弱らせる。半分を切ると千引の岩を退けて荒れ狂う
  yomotsu:{n:'黄泉津大神',g:'冥',hp:[300,300],boss:1,ai:e=>{
    const n=foes().length;
    if(!e.ph&&e.hp*2<=e.max){e.ph=1;e.p2=0;return {n:'千引の岩',say:'黄泉津大神が千引の岩を押しのけた',str:2,cleanse:1,summon:['shikome']}}
    if(e.ph)return [{n:'千人殺し',atk:6,x:4},{n:'黄泉戸喫',heal:8,blk:6},{n:'国産みの怒り',atk:22,shred:10}][e.p2++%3];
    // 黄泉醜女は場に3体まで（大神を含めて）
    return [n<3?{n:'黄泉の呼び声',summon:['shikome','shikome'].slice(0,3-n)}:{n:'腐れの息',atk:8,x:2,weak:1},{n:'穢れの雨',curse:1,poison:2,blk:8},{n:'冥府の鎖',atk:12,bind:1},{n:'腐れの息',atk:8,x:2,weak:1}][e.t%4];
  }}
});
TITLES.push(['nenokuni','根の国','黄泉津大神を鎮める'],['mugen10','無間の行者','無間の山で10階まで登る'],['mugen30','無間の覇者','無間の山で30階まで登る']);
META.mugen=Object.assign({best:0,by:{}},META.mugen||{});

// 山の主を倒したあとの行き先
function bossCleared(){
  if(RUN.endless){endCombat();return endlessGate()}
  if(RUN.ura)return uraClear();
  if(P.act===2)return act2Clear();
  return actClear();
}
function act2Clear(){
  clearAct1();
  if(!RUN.cleared2){RUN.cleared2=1;achieve('yomi');PL.forEach(pl=>stamp('c2:'+pl.ch))}
  endCombat();
  if(keysAll()&&!RUN.uraDone)uraGate();else endlessGate();
}
// 全員で決める分かれ道（1人なら即決）
function gateScreen(key,g,t,lead,items,onDecide){
  curEv=key;show('event');FX.setMood('yomi');BGM.scene('yomi');
  const b=$('eventBody');
  b.innerHTML=`<div class="evg" aria-hidden="true">${g}</div><h2>${t}</h2><p class="lead">${lead}</p>`;
  b.scrollTop=0;renderHUD();save(key);
  voteList(b,key,items,onDecide,()=>save(key));
}
function uraGate(){
  gateScreen('ura','冥','根の国への扉','三つの御霊が共鳴し、黄泉のさらに奥、根の国へ続く道が開いた。その底では、黄泉を統べる大神が待っているという。',
    [{cls:'opt risk',html:'<strong>根の国へ降りる</strong><span>体力を大きく回復して、根の国の主に挑む。倒れても、二つの山の踏破は記録に残る</span>'},
     {cls:'opt',html:'<strong>扉を閉じる</strong><span>根の国には降りずに先へ進む</span>'}],
    i=>i===0?toUra():endlessGate());
}
function toUra(){
  RUN.ura=1;P.floor=FLOORS*2+1;
  forAll(()=>{P.hp=Math.min(P.max,P.hp+Math.ceil((P.max-P.hp)*.75))});
  startCombat(['yomotsu'],'boss');
}
function uraClear(){
  RUN.ura=0;RUN.uraDone=1;achieve('nenokuni');
  forAll(()=>{const r=rollRelic();if(r)gainRelic(r)});
  endCombat();toast('根の国の主が、各自に御守を遺した');
  endlessGate();
}
function endlessGate(){
  const n=RUN.endless||0;
  gateScreen('mugen','無',n?`無間 第${n}層を越えた`:'夜はまだ明けない',
    n?`無間の山を${P.floor-FLOORS*2}階まで登った。坂はさらに上へ続いている。`:'二つの山を越えた。だが坂は、まだ上へ続いている。終わりのない無間の山――どこまで登れるか。',
    [{cls:'opt risk',html:`<strong>${n?'さらに登る':'無間の山へ'}</strong><span>体力を半分回復し、御守と稀な札を得て次の層へ。登るほど妖怪は強くなる。倒れても、ここまでの踏破は記録に残る</span>`},
     {cls:'opt',html:'<strong>ここで旅を終える</strong><span>踏破として旅を終える</span>'}],
    i=>i===0?toEndless(n+1):victory());
}
function toEndless(layer){
  RUN.endless=layer;RUN.ura=0;
  P.act=2+layer;P.floor=(P.act-1)*FLOORS;P.pos=null;P.path=[];
  forAll(()=>{P.hp=Math.min(P.max,P.hp+Math.ceil((P.max-P.hp)*.5))});
  MAP=genMap();
  const list=PL.map(pl=>{setActive(pl);return {title:`無間の山 第${layer}層`,lead:'夜明けを待たず、坂の途中の祠で加護を授かった。',relic:rollRelic(),cards:rollCards(3,false,['r'])}});
  startSeq('reward',{list});
}
// 無間の山の記録（倒れたとき・旅を終えたとき）
function mugenRecord(){
  const n=Math.max(0,P.floor-FLOORS*2),nb=n>META.mugen.best;
  if(nb)META.mugen.best=n;PL.forEach(pl=>{META.mugen.by[pl.ch]=Math.max(META.mugen.by[pl.ch]||0,n)});
  if(n>=10){achieve('mugen10');stamp('mugen10')}if(n>=20)stamp('mugen20');if(n>=30)achieve('mugen30');saveMeta();
  return `<div class="dscore">無間の山<b>${n}階</b>${nb?'自己ベストを更新':`自己ベスト ${META.mugen.best}階`}</div>`;
}

/* ---------- 長く遊ぶための仕組み④：今日の願掛け・御朱印帳 ---------- */
// 今日の願掛け：日付から3つ。旅をまたいで進み、1つ叶うごとに功徳+15。3つそろえば連続日数が伸び、さらに功徳（最大+70）
const WISH={
  kill:{t:'妖怪を{n}体退治する',n:[12,20]},
  elite:{t:'大妖を{n}体祓う',n:[2,3]},
  boss:{t:'山の主を祓う',n:[1,1]},
  combo:{t:'1ターンに札を{n}枚使う',n:[7,8],max:1},
  hit:{t:'1回の攻撃で{n}以上のダメージを与える',n:[25,35],max:1},
  turn:{t:'1ターンに{n}以上のダメージを与える',n:[45,65],max:1},
  block:{t:'守りを{n}以上ためる',n:[25,35],max:1},
  poison:{t:'毒で妖怪を{n}体倒す',n:[2,3]},
  floor:{t:'{n}階まで登る',n:[8,11],max:1},
  gold:{t:'金を{n}以上持つ',n:[220,280],max:1},
  pot:{t:'霊薬を{n}回使う',n:[3,4]},
  forge:{t:'焚き火で札を{n}回鍛える',n:[2,3]},
  seal:{t:'印のついた札を手に入れる',n:[1,1]},
  fury:{t:'荒ぶる大妖を鎮める',n:[1,1]},
  charfloor:{t:'{ch}で{n}階まで登る',n:[6,9],max:1,ch:1}
};
META.wish=META.wish||{};
const dayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function wishesToday(){
  const k=dayKey(),W=META.wish;
  if(W.key===k&&W.list)return W.list;
  let h=2166136261;for(const c of 'wish'+k){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
  let s=h>>>0;const r=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
  const ids=Object.keys(WISH),chs=Object.keys(CHARS).filter(c=>isOpen('char',c)),list=[];
  while(list.length<3){const id=ids[Math.floor(r()*ids.length)];if(list.some(x=>x.id===id))continue;const w=WISH[id];list.push({id,n:w.n[0]+Math.floor(r()*(w.n[1]-w.n[0]+1)),ch:w.ch?chs[Math.floor(r()*chs.length)]:null,p:0,done:0})}
  W.key=k;W.list=list;W.all=0;saveMeta();
  return list;
}
const wishText=w=>WISH[w.id].t.replace('{n}',w.n).replace('{ch}',w.ch?CHARS[w.ch].n:'');
// 進み具合を記録する（試算中や旅の外では数えない）
function wish(id,v=1){
  if(DRY||!RUN)return;
  const list=wishesToday();let changed=0;
  for(const w of list){
    if(w.id!==id&&!(id==='floor'&&w.id==='charfloor'))continue;
    if(w.done)continue;
    if(w.id==='charfloor'&&!PL.some(pl=>pl.ch===w.ch))continue;
    const before=w.p;w.p=WISH[w.id].max?Math.max(w.p,v):w.p+v;
    if(w.p!==before)changed=1;
    if(w.p>=w.n){w.done=1;META.merit+=15;achQ=achQ.then(()=>FX.banner(`願掛け成就`,'elite',wishText(w)+' ・ 功徳 +15'))}
  }
  if(changed){
    const W=META.wish;
    if(!W.all&&list.every(w=>w.done)){
      W.all=1;stamp('wish');const y=new Date();y.setDate(y.getDate()-1);
      const yk=`${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,'0')}-${String(y.getDate()).padStart(2,'0')}`;
      W.streak=W.last===yk?(W.streak||0)+1:1;W.last=W.key;W.days=(W.days||0)+1;
      const bonus=Math.min(70,10*W.streak);META.merit+=bonus;
      achQ=achQ.then(()=>FX.banner(`三つの願いが叶った`,'win',`連続${W.streak}日 ・ 功徳 +${bonus}`));
      if(W.streak>=7)achieve('wish7');
    }
    saveMeta();
  }
}
TITLES.push(['wish7','七日参り','今日の願掛けを7日続けてすべて叶える']);
// 連続日数：今日か昨日まで続いていれば有効
function streakNow(){
  const W=META.wish;if(!W.streak||!W.last)return 0;
  const y=new Date();y.setDate(y.getDate()-1);
  const yk=`${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,'0')}-${String(y.getDate()).padStart(2,'0')}`;
  return W.last===dayKey()||W.last===yk?W.streak:0;
}
function wishHTML(compact){
  const list=wishesToday(),W=META.wish,n=list.filter(w=>w.done).length,st=streakNow();
  if(compact)return `今日の願掛け ${n}/3<small>${W.all?'今日はすべて叶った':'タップで願いを見る'}${st?` ・ 連続${st}日`:''}</small>`;
  return `<ul class="wishl">${list.map(w=>`<li class="${w.done?'done':''}"><span>${w.done?'◆':'◇'} ${wishText(w)}</span><b>${Math.min(w.p,w.n)}/${w.n}</b></li>`).join('')}</ul><p class="tipmeta">1つ叶うごとに功徳+15。3つすべて叶えると、連続日数に応じて功徳がさらに増える（連続${st}日・これまで${W.days||0}日）。願いは毎日かわる</p>`;
}
function openWish(){openDaily(true)}
// 絵馬（表題の今日の願掛け）：叶った数だけ朱の丸
function wishEma(){
  const list=wishesToday(),W=META.wish,n=list.filter(w=>w.done).length,st=streakNow();
  return {label:`今日の願掛け ${n}/3${W.all?'、すべて叶った':''}${st?`、連続${st}日`:''}`,
    html:`<span class="em-t">今日の願掛け</span><span class="em-d" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span><small>${W.all?'すべて叶った':st?'願いを見る':'タップで願いを見る'}${st?` ・ 連続${st}日`:''}</small>`};
}

// 御朱印帳：山の主・大妖・主人公の踏破・免許皆伝・修羅・無間の山。押されるたびに功徳+10
META.stamps=META.stamps||{};
function stampList(){
  const L=[];
  const bosses=[...new Set([...ENC.boss,...ENC2.boss].map(x=>x[0]))];
  bosses.forEach(b=>L.push({id:'b:'+b,sec:'山の主',g:FOES[b].g,n:FOES[b].n,how:`${FOES[b].n}を祓う`}));
  L.push({id:'b:yomotsu',sec:'山の主',g:'冥',n:'黄泉津大神',how:'根の国の主を鎮める',secret:1});
  const els=[...ENC.elite,...ENC2.elite];
  els.forEach(e=>{const k=e.join('+'),F=FOES[e[0]];L.push({id:'e:'+k,sec:'大妖',g:F.g,n:e.length>2?'鎌鼬三兄弟':F.n,how:`${e.length>2?'鎌鼬三兄弟':F.n}を祓う`})});
  L.push({id:'fury',sec:'大妖',g:'荒',n:'荒ぶる大妖',how:'荒ぶる大妖を鎮める'});
  L.push({id:'nohit',sec:'大妖',g:'無',n:'無傷',how:'体力を減らさずに山の主を祓う'});
  Object.keys(CHARS).forEach(c=>{L.push({id:'c1:'+c,sec:'主人公',g:CHARS[c].g,n:CHARS[c].n+' 踏破',how:`${CHARS[c].n}で第一の山を越える`});L.push({id:'c2:'+c,sec:'主人公',g:CHARS[c].g,n:CHARS[c].n+' 二山',how:`${CHARS[c].n}で二つの山を越える`});L.push({id:'kd:'+c,sec:'主人公',g:CHARS[c].g,n:CHARS[c].n+' 皆伝',how:`${CHARS[c].n}の修行を10段にする`})});
  L.push({id:'asc5',sec:'道',g:'修',n:'修羅五',how:'修羅5以上で第一の山を越える'},{id:'asc10',sec:'道',g:'羅',n:'修羅十',how:'修羅10で第一の山を越える'},
    {id:'mugen10',sec:'道',g:'無',n:'無間十',how:'無間の山で10階まで登る'},{id:'mugen20',sec:'道',g:'間',n:'無間二十',how:'無間の山で20階まで登る'},
    {id:'wish',sec:'道',g:'願',n:'願掛け',how:'今日の願掛けを3つすべて叶える'});
  return L;
}
function stamp(id){
  if(DRY||META.stamps[id])return;
  const S=stampList().find(x=>x.id===id);if(!S)return;
  const d=new Date();META.stamps[id]=`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;META.merit+=10;saveMeta();
  achQ=achQ.then(()=>FX.banner(`御朱印「${S.n}」`,'elite','御朱印帳に押された ・ 功徳 +10'));
}
function renderStamps(b){
  const L=stampList(),have=L.filter(s=>META.stamps[s.id]).length;
  b.appendChild(mkEl('p','lead',`${have} / ${L.length} 押印`));
  [...new Set(L.map(s=>s.sec))].forEach(sec=>{
    const list=L.filter(s=>s.sec===sec);
    b.appendChild(mkEl('h4','sec',`${sec} <small>${list.filter(s=>META.stamps[s.id]).length} / ${list.length}</small>`));
    const g=mkEl('div','stamps');
    list.forEach(s=>{const d=META.stamps[s.id];g.appendChild(mkEl('div','stp'+(d?' got':''),`<span class="stg">${d?s.g:'？'}</span><b>${d||!s.secret?s.n:'？？？'}</b><small>${d?d:s.secret?'隠された主':s.how}</small>`))});
    b.appendChild(g);
  });
}
