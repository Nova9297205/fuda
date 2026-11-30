
/* ---------- 霊薬 ---------- */
const maxPots=()=>3+(has('yakuro')?2:0)+(perk('bag')?1:0);
function gainPot(k){
  if(P.pots.length>=maxPots())return null;
  k=k||potPick();P.pots.push(k);seen('pot',k);renderHUD();if(!DRY)coach('pot');return k;
}
let potArm=null,potArmT=0;
function tapPot(i){
  const k=P.pots[i];if(!k)return;
  const T=POTS[k],inCombat=C&&!$('s-combat').hidden;
  if(inCombat){
    if(busy)return;
    if(C.pot===i){usePot(i);return}
    C.sel=null;C.info=null;C.pot=i;render();return;
  }
  if(!T.any){toast(`${T.n}：${T.d}（戦闘中に使える・長押しで捨てられる）`);return}
  if(potArm===i&&Date.now()-potArmT<2500){potArm=null;usePot(i);return}
  potArm=i;potArmT=Date.now();toast(`${T.n}：${T.d} もう一度タップで使う（長押しで捨てられる）`);
}
// 霊薬を捨てる（使わずに薬袋から出す）
function dropPot(i,k){
  if(P.pots[i]!==k)return;
  const inCombat=C&&!$('s-combat').hidden;
  if(inCombat&&busy){toast('いまは捨てられない');return}
  P.pots.splice(i,1);
  if(C&&C.pot!=null){if(C.pot===i)C.pot=null;else if(C.pot>i)C.pot--}
  potArm=null;SFX.play('tap');toast(`${POTS[k].n}を捨てた`);
  if(inCombat){render();return}
  renderHUD();
  if(!$('s-rest').hidden)openRest();
  if(!$('s-shop').hidden)renderShop();
  if(!$('s-reward').hidden&&RUN&&RUN.seq&&RUN.seq.type==='reward')showReward(RUN.seq.list[RUN.seq.i]);
}
async function usePot(i){
  const k=P.pots[i];if(!k)return;
  FX.burstEl(document.querySelector(`#pots .pot[data-i="${i}"]`),FX.K.moegi);
  P.pots.splice(i,1);
  P.potsUsed=(P.potsUsed||0)+1;if(P.potsUsed>=8)achieve('apothecary');statPot(k);wish('pot');
  if(C)C.pot=null;
  LOG.begin(who()+POTS[k].n);
  POTS[k].fx();
  if(has('yagen')&&C)gainBlock(8);
  if(has('tonbodama')){const h=Math.min(6,P.max-P.hp);if(h>0){P.hp+=h;if(C)pop(P,'+'+h,'heal')}}
  LOG.end();
  toast(`${POTS[k].n}を使った`);
  if(C&&!$('s-combat').hidden){render();await afterAction();return}
  renderHUD();
  if(!$('s-rest').hidden)openRest();
  if(!$('s-shop').hidden)renderShop();
}

/* ---------- 出来事 ---------- */
const rareIds=()=>Object.keys(CARDS).filter(k=>CARDS[k].r==='r'&&isOpen('card',k)&&(!CARDS[k].ch||CARDS[k].ch===((P&&P.ch)||'onmyoji'))&&styOk(k));
function upgradeRandom(n){const up=shuffle(P.deck.filter(c=>!c.up&&def(c).t!=='x')).slice(0,n);up.forEach(c=>{c.up=true});return up}
const names=cs=>cs.map(c=>`「${cname(c)}」`).join('と');
// go は結果の文を返す。{fight|elite} で戦闘、{cards} で札選び。sheet はデッキから1枚選ばせる
const EVENTS=[
  {id:'kitsune',g:'狐',t:'狐の嫁入り',d:'晴れているのに細い雨が降りだした。提灯を下げた狐の行列が、山道を静かに横切っていく。',opts:[
    {l:'祝儀を包む',s:'金-40。御守を1つ得る',can:()=>P.gold>=40,go:()=>{P.gold-=40;const r=rollRelic();if(!r)return '狐たちは深く頭を下げて去っていった。';gainRelic(r);return `行列の最後の狐が振り返り、${RELICS[r].n}を置いていった。<br><small>${RELICS[r].d}</small>`}},
    {l:'物陰から覗く',s:'半々で稀な札を得るか、祟りを受ける',go:()=>{if(R()<.5){const c=mk(pick(rareIds()));P.deck.push(c);return `気づかれずに済んだ。足元に「${cname(c)}」の札が落ちていた。`}P.deck.push(mk('tatari'));return '狐と目が合った。デッキに「祟り」が加わった。'}},
    {l:'道を譲って待つ',s:'何も起きない',go:()=>'行列が通り過ぎるまで、木陰でじっと待った。'}]},
  {id:'jizo',g:'地',t:'六地蔵',d:'苔むした六体の地蔵が並んでいる。足元には団子と小銭が供えられている。',opts:[
    {l:'手を合わせる',s:'体力を最大の25%回復',go:()=>{P.hp=Math.min(P.max,P.hp+Math.round(P.max*.25));return '心が静まり、体が軽くなった。'}},
    {l:'自分も供え物をする',s:'金-30。最大体力+7',can:()=>P.gold>=30,go:()=>{P.gold-=30;P.max+=7;P.hp+=7;return '地蔵が少し微笑んだように見えた。最大体力が7増えた。'}},
    {l:'供え物を持ち去る',s:'金+60。祟りを受ける',go:()=>{P.gold+=60;P.deck.push(mk('tatari'));return '背中に冷たい視線を感じる。デッキに「祟り」が加わった。'}}]},
  {id:'kaji',g:'鍛',t:'山の刀鍛冶',d:'庵から鎚の音が響く。老いた刀鍛冶が、札も鍛えてやれると言う。',opts:[
    {l:'鍛えてもらう',s:'金-50。ランダムな札2枚を鍛える',can:()=>P.gold>=50,go:()=>{P.gold-=50;const u=upgradeRandom(2);return u.length?`${names(u)}が鍛えられた。`:'鍛えられる札がなかった。'}},
    {l:'鎚を振るう手伝いをする',s:'体力-8。ランダムな札1枚を鍛える',can:()=>P.hp>8,go:()=>{P.hp-=8;const u=upgradeRandom(1);return u.length?`汗だくになったが、${names(u)}が鍛えられた。`:'鍛えられる札がなかった。'}},
    {l:'立ち去る',s:'何も起きない',go:()=>'鎚の音を背に、先を急いだ。'}]},
  {id:'tera',g:'寺',t:'山寺',d:'古い山寺の住職が、御祓いと写経を申し出てくれた。',opts:[
    {l:'御祓いを受ける',s:'札を1枚取り除く',sheet:()=>({title:'祓う札を選ぶ',cards:P.deck,go:c=>{P.deck=P.deck.filter(x=>x!==c);return `「${cname(c)}」を祓ってもらった。`}})},
    {l:'札を写してもらう',s:'金-35。札を1枚複製する',can:()=>P.gold>=35,sheet:()=>({title:'写す札を選ぶ',cards:P.deck.filter(c=>def(c).t!=='x'),go:c=>{P.gold-=35;const d=mk(c.id,c.up);P.deck.push(d);return `「${cname(d)}」を写してもらった。`}})},
    {l:'立ち去る',s:'何も起きない',go:()=>'一礼して寺をあとにした。'}]},
  // mode:'vote' の出来事は、協力プレイでは全員の投票で選び、結果は全員に及ぶ
  {id:'ido',g:'井',t:'古井戸',mode:'vote',d:'底の見えない井戸の奥から、誰かが呼ぶ声がする。',opts:[
    {l:'手を差し入れる',s:'全員の体力-10（1は残る）。各自が珍しい札3枚から1枚選ぶ',go:()=>{forAll(()=>{P.hp=Math.max(1,P.hp-10)});return {text:'冷たい手が、何枚かの札を握らせてきた。',perCards:['u','u','r']}}},
    {l:'石を投げ入れる',s:'半々で全員に金+45か、妖怪が出てくる',go:()=>{if(R()<.5){forAll(()=>{P.gold+=45});return `底で何かが光った。引き上げると古銭の束だった。${coop()?'全員 ':''}金+45。`}return {fight:1,text:'井戸の底から妖怪が這い上がってきた。'}}},
    {l:'耳をふさいで去る',s:'何も起きない',go:()=>'振り返らずに走った。'}]},
  {id:'mayoiga',g:'家',t:'迷い家',mode:'vote',d:'山奥に誰もいない屋敷がある。囲炉裏には火が残り、膳が並んでいる。',opts:[
    {l:'椀を持ち帰る',s:'各自が霊薬を2つ得る',go:()=>{const t=[];forAll(pl=>{const got=[gainPot(),gainPot()].filter(Boolean).map(k=>POTS[k].n);t.push((coop()?plName(pl)+'：':'')+(got.length?got.join('と'):'薬袋がいっぱいで持てなかった'))});return `椀の中に霊薬が入っていた。<br>${t.join('<br>')}`}},
    {l:'膳をいただく',s:'全員の体力が全回復。全員が祟りを受ける',go:()=>{forAll(()=>{P.hp=P.max;P.deck.push(mk('tatari'))});return `体力が全回復した。だが、${coop()?'全員の':''}デッキに「祟り」が加わった。`}},
    {l:'奥の間へ進む',s:'大妖と戦う。勝てば各自が御守を得る',go:()=>({elite:1,text:'奥の間で、屋敷の主が待っていた。'})}]},
  {id:'bakuchi',g:'賽',t:'天狗の賭場',d:'岩場で天狗たちが賽子を転がしている。「人間、ひと勝負どうだ」',opts:[
    {l:'有り金の半分を賭ける',s:'半々で倍になる',can:()=>P.gold>=20,go:()=>{const b=Math.floor(P.gold/2);if(R()<.5){P.gold+=b;return `丁！ 金を${b}勝った。`}P.gold-=b;return `半……金を${b}失った。`}},
    {l:'体を賭ける',s:'体力-12。半々で稀な札を得る',can:()=>P.hp>12,go:()=>{P.hp-=12;if(R()<.5){const c=mk(pick(rareIds()));P.deck.push(c);return `勝った。天狗が渋々「${cname(c)}」の札を差し出した。`}return '負けた。天狗たちが腹を抱えて笑っている。'}},
    {l:'断る',s:'何も起きない',go:()=>'天狗たちの舌打ちを背に先へ進んだ。'}]},
  {id:'taki',g:'滝',t:'滝行',d:'山伏が滝に打たれている。「お主も打たれていけ。迷いが消えるぞ」',opts:[
    {l:'滝に打たれる',s:'体力-6。祟りをすべて祓う。最大体力+3',can:()=>P.hp>6,go:()=>{P.hp-=6;const n=P.deck.filter(c=>def(c).t==='x').length;P.deck=P.deck.filter(c=>def(c).t!=='x');P.max+=3;P.hp+=3;return n?`冷たい水が祟りを洗い流した（${n}枚）。最大体力+3。`:'身が引き締まった。最大体力+3。'}},
    {l:'山伏に教えを乞う',s:'ランダムな札1枚を鍛える',go:()=>{const u=upgradeRandom(1);return u.length?`${names(u)}の使い方を教わった。`:'教わることはなかった。'}},
    {l:'立ち去る',s:'何も起きない',go:()=>'滝の音を背に、山道へ戻った。'}]}
];
let curEv=null;
const SPECIAL={boon:{g:'祠',t:'出立の儀',d:'山の入口の祠で、旅の加護を一つだけ願える。'},chest:{g:'宝',t:'宝箱',d:'古い箱の中に宝が並んでいる。'},summit:{g:'頂',t:'山頂',d:'山の主を祓った。'},pick:{g:'札',t:'札を選ぶ',d:''}};
// 出来事のマスに入ったとき。投票の出来事は全員で、それ以外は1人ずつ選ぶ
function openEventNode(){
  const ok=EVENTS.filter(e=>isOpen('event',e.id)),pool=ok.filter(e=>!P.seenEv.includes(e.id)),ev=pick(pool.length?pool:ok);
  P.seenEv.push(ev.id);
  if(ev.mode==='vote'&&coop())openEvent(ev.id);
  else startSeq('event',{ev:ev.id});
}
// resolved なら選択肢は出さない（再開用）
function openEvent(id,resolved){
  const sp=SPECIAL[id],ev=sp?{id,...sp,opts:[]}:EVENTS.find(e=>e.id===id);
  curEv=ev.id;if(!sp)seen('event',ev.id);
  show('event');
  const b=$('eventBody'),vote=ev.mode==='vote'&&coop();
  b.innerHTML=`<div class="evg" aria-hidden="true">${ev.g}</div><h2>${ev.t}</h2>${vote?'':whoHTML()}<p class="lead">${ev.d}</p>${EV_LORE[ev.id]?`<p class="evlore">${EV_LORE[ev.id]}</p>`:''}`;
  b.scrollTop=0;renderHUD();
  if(resolved)return;
  save('event',{ev:ev.id});
  if(vote){
    b.appendChild(mkEl('p','lead','この出来事は全員で投票して決める。結果は全員に及ぶ。'));
    voteList(b,'ev:'+ev.id,ev.opts.map(o=>({cls:'opt',html:`<strong>${o.l}</strong><span>${o.s}</span>`})),i=>chooseOpt(ev.opts[i]),()=>save('event',{ev:ev.id}));
    return;
  }
  ev.opts.filter(o=>!o.ch||(P&&P.ch===o.ch)).forEach(o=>{
    const ok=!o.can||o.can(),v=mkEl('button',o.ch?'opt chopt':'opt',`<strong>${o.l}</strong><span>${o.s}${ok?'':'（条件が足りない）'}</span>`);
    if(ok)v.onclick=()=>chooseOpt(o);else{v.disabled=true;v.classList.add('sold')}
    b.appendChild(v);
  });
}
function chooseOpt(o){
  const evd=EVENTS.find(e=>e.id===curEv);if(evd){const i=evd.opts.indexOf(o);if(i>=0)statEvent(evd.id,i)}
  if(o.sheet){const s=o.sheet();openSheet({title:s.title,cards:s.cards,sort:true,onPick:c=>evResult(s.go(c))});return}
  evResult(o.go());
}
function evResult(r){
  if(typeof r==='string')r={text:r};
  if(r.fight||r.elite){toast(r.text);RUN.seq=null;startCombat(pickEnc(r.elite?elitePool():fightPool()),r.elite?'elite':'fight');return}
  if(r.perCards){const rar=r.perCards;startSeq('pick',{text:r.text,list:PL.map(pl=>{setActive(pl);return rollCards(3,false,rar)})});return}
  // 同時に選ぶときは、結果を人ごとに覚えておく（画面を出し直しても、選び直せないように）
  if(RUN.seq&&RUN.seq.par){RUN.seq.res[RUN.seq.i]=r}
  showEvRes(r);
  save('event',{ev:curEv,res:r});
}
function showEvRes(r){
  const b=$('eventBody');
  b.querySelectorAll('.opt,.vlist').forEach(x=>x.remove());
  b.appendChild(mkEl('p','evres',r.text));
  const more=moreSeq();
  if(r.cards)cardChoice(b,r.cards,more?'選ばずに次の人へ':'選ばずに進む');
  else b.appendChild(btn(more?'次の人へ':'先へ進む','primary',proceed));
  renderHUD();
}
const moreSeq=()=>!!(RUN&&RUN.seq&&!RUN.seq.par&&RUN.seq.i<PL.length-1);
