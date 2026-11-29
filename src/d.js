
/* ---------- 戦闘の進行（1〜4人の共有ターン） ----------
   味方の番：生きている人なら誰からでも行動でき、各自が「番を終える」と次の人へ。
   全員が終えたら妖怪の番。妖怪の行動は生きている全員に及ぶ */
const foes=()=>CB?CB.foes.filter(e=>e.hp>0):[];
function addSt(u,k,n){
  u.st[k]=(u.st[k]||0)+n;if(u.st[k]<=0)delete u.st[k];
  if(n>0&&!DRY&&CB)stFirst(k);
  // 人形：式が増えるたび守り2
  if(k==='shiki'&&n>0&&u===P&&has('hitogata'))gainBlock(2);
}
// このターンのみの力（大杯ならさらに+1）
function tempStr(n){if(has('ohzuki'))n++;addSt(P,'str',n);C.tstr+=n;pop(P,'力+'+n,'buf')}
// 攻撃の札1枚ぶんの上乗せ：天狗の団扇（最初の攻撃+4）・鍔迫り合い（次の攻撃）・妖刀（2枚目以降+2）
const cardBonus=d=>d.t==='a'?(C.atkN===0&&has('uchiwa')?4:0)+(C.nextAtk||0)+(C.atkN>0&&has('youtou')?2:0)+gBonus(d):0;
// 捨て札を山札に切り直したとき（陰陽寮の暦）
function onReshuffle(){if(has('koyomi')){C.energy++;pop(P,'気+1','buf')}}
// 操作中の人が敵に状態を与える（毒は蟲使い・蛇の抜け殻で増える）
function apply(T,k,n){
  if(!T||T.hp<=0||!n||!kzCanApply(T,k))return;
  if(k==='poison')n+=(P.st.mushi||0)+(has('nukegara')?1:0)+(dmod('poison')?1:0);
  addSt(T,k,n);pop(T,ST[k].n+'+'+n,'deb');
  kzApplied(T,k,n);
}
function dmgCalc(base,src,tgt,m=1){
  let d=base+(src.st.str||0)*m+(src===P?(has('hachimaki')&&P.hp*2<=P.max?3:0)+(C&&C.bonus||0)+(P.st.bake?BAKE_ATK:0):0);
  if(src===P&&CUR&&CUR.dmul)d*=CUR.dmul;
  if(src.st.weak)d*=.75;
  if(tgt.st.vuln)d*=1.5;
  return Math.max(0,Math.floor(d));
}
// 妖怪の攻撃1回で、相手が受けるダメージ（守りを引く前）。常世の守りの分を減らす
const atkB=m=>Math.round(m.atk*((CB&&CB.am)||1));
const atkDmg=(e,m,tgt)=>Math.max(0,dmgCalc(atkB(m)+e.ab+kzAtk(e,m,tgt),e,tgt)-((tgt.st&&tgt.st.tokoyo)||0));
function pierceDmg(u,d){u.hp=Math.max(0,u.hp-d);return {b:0,lost:d}}
function damage(u,d){const b=Math.min(u.block,d);u.block-=b;const lost=d-b;u.hp=Math.max(0,u.hp-lost);return {b,lost}}
// 攻撃の札によるダメージ。倒したら true を返す
function hit(T,base,m=1){
  if(!T)T=foes()[0];
  if(!T||T.hp<=0)return false;
  // 癖：かわす・潜る・読まれた札は当たらない。弱点や甲殻でダメージが変わる
  if(kzDodge(T))return false;
  const d=kzHitMul(T,dmgCalc(base,P,T,m)),r=damage(T,d);fxHit(T,r);
  if(r.lost>=50)achieve('oneshot');
  const th=kzThorns(T);
  if(th&&P.hp>0)playerHitFx(damage(P,th));
  kzHurt(T,d,'hit');
  if(T.hp<=0)return killFoe(T);
  return false;
}
// 力や棘が関わらないダメージ（式神・火薬玉）
function zap(T,n){
  if(!T||T.hp<=0)return;
  if(T.st.dive){pop(T,'潜っている','blk');return}
  const d=kzZapMul(T,T.st.vuln?Math.floor(n*1.5):n);
  fxHit(T,damage(T,d));kzHurt(T,d,'zap');
  if(T.hp<=0)killFoe(T);
}
function hitAll(base){foes().forEach(e=>hit(e,base))}
// 式神の攻撃（ターン終了時・急急如律令）。晴明桔梗なら敵全体、騰蛇は毒、白虎は守り
function shikiAttack(T){
  const n=P.st.shiki||0,live=foes();if(!n||!live.length)return;
  const ts=P.st.seimei?live:[T&&T.hp>0?T:pick(live)];
  ts.forEach(e=>{zap(e,n);if(P.st.tousha&&e.hp>0)apply(e,'poison',P.st.tousha)});
  if(P.st.byakko)gainBlock(P.st.byakko);
  if(has('shikiban'))heal(1);
}
// 山札から条件に合う札を上から探して引く（なければ捨て札を混ぜて探し直す）
function drawWhere(f,n){
  for(let i=0;i<n;i++){
    if(C.hand.length>=10)break;
    let k=C.draw.map(f).lastIndexOf(true);
    if(k<0&&C.disc.length){C.draw=[...shuffle(C.disc),...C.draw];C.disc=[];onReshuffle();k=C.draw.map(f).lastIndexOf(true)}
    if(k<0)break;
    C.hand.push(C.draw.splice(k,1)[0]);
  }
}
function gainBlock(n){if(n<=0)return;n+=P.st.dex||0;P.block+=n;pop(P,'守+'+n,'blk');if(P.block>=50)achieve('wall');wish('block',P.block);if(P.st.ama&&C){const f=foes();if(f.length)zap(pick(f),P.st.ama)}}
function heal(n){const h=Math.min(n,P.max-P.hp);if(h<=0)return;P.hp+=h;pop(P,'+'+h,'heal')}
function draw(n){
  for(let i=0;i<n;i++){
    if(C.hand.length>=10)break;
    if(!C.draw.length){if(!C.disc.length)break;C.draw=shuffle(C.disc);C.disc=[];onReshuffle()}
    C.hand.push(C.draw.pop());
  }
}
function exhaust(c){
  C.exh.push(c);
  if(has('kitsune'))gainBlock(3);
  if(has('senkou'))gainBlock(3);
  if(P.st.kuyou)draw(P.st.kuyou);
}
function onFoeDeath(e){
  kzDeath(e);
  const poi=e.st.poison||0,loot=e.st.loot||0;
  e.st={};e.block=0;
  if(has('kiba')&&C&&!busy){C.energy++;pop(P,'気+1','buf')}
  if(has('kuwagata')&&C&&!busy&&P.hp>0)gainBlock(5);
  if(has('bukou')&&C&&!busy&&P.hp>0){addSt(P,'str',1);pop(P,'力+1','buf')}
  if(poi&&has('wara')){const o=foes();if(o.length){const t=pick(o);addSt(t,'poison',poi);pop(t,'毒+'+poi,'deb')}}
  // ここから先は本番だけ（見込みの試算では記録も称号も動かさない）
  if(DRY)return;
  LASTKILL=e;FX.death(e);LOG.add(e,'退治');SFX.play('kill');P.kills++;wish('kill');
  META.totalKills++;META.foeKills[e.fid]=(META.foeKills[e.fid]||0)+1;achieve('first');if(META.totalKills>=100)achieve('hundred');
  if(loot){P.gold+=loot;pop(P,'金+'+loot,'buf');toast(`${e.n}から金を${loot}取り返した`)}
}
// 倒れた人はその戦闘のあいだ見学。勝てば戦闘後に体力1で復活する
function downPl(pl){
  if(pl.down)return;
  pl.down=1;LOG.add(pl,'倒れた');
  if(pl.pc){pl.pc.done=true;pl.pc.disc.push(...pl.pc.hand);pl.pc.hand=[]}
  if(coop()&&PL.some(alive))toast(`${plName(pl)}が倒れた。戦闘に勝てば体力1で戻る`);
}
const checkDowns=()=>PL.forEach(pl=>{if(pl.hp<=0)downPl(pl)});

// 道中の戦い（大妖・山の主を除く）の妖怪の体力と攻撃の倍率
const NOHIT_GOLD=10,FIGHT_HP=1.45,FIGHT_ATK=.72;
// 第二の山：道中と大妖の体力を少し上げる。道中の攻撃の減らし方を第一の山より小さくする（A2_ATK）
const A2_HP=.1,A2_AB=0,A2_ATK=.85;
async function startCombat(ids,kind,extra){
  busy=true;artWarm();
  // 山の主以外は、4階から先で深い階ほど体力と攻撃が少しずつ上がる。修羅の縛りと人数もここで反映する
  const boss=kind==='boss',fl=boss?0:Math.max(0,P.floor-(P.act-1)*FLOORS-3),lay=Math.max(0,P.act-2);
  const party=1+.85*(PL.length-1);
  // 無間の山：層を重ねるほど急に強く（体力 1層+55%・2層+140%・3層+255%…、攻撃+3ずつ、2層目からは力も）
  const a2=!boss&&P.act===2;
  const mul=(1+(a2?A2_HP:0)+ASC*.03+fl*.025+(kind==='elite'&&asc(4)?.1:0)+(boss&&asc(8)?.1:0)+(dmod('storm')?.15:0)+lay*.4+lay*lay*.15)*party*(kind==='fight'?FIGHT_HP:1),ab=(a2?A2_AB:0)+Math.floor(fl/4)+(asc(2)?1:0)+(boss&&asc(10)?2:0)+lay*3;
  CB={ids:[...ids],kind,turn:0,els:{},info:null,poisonKill:0,phase:'me',log:[],mul,ab,am:kind==='fight'?(a2?A2_ATK:FIGHT_ATK):1,nk:ids.length,fury:extra&&extra.fury?1:0,
    foes:ids.map((id,i)=>{
      const F=FOES[id],hp=Math.round((F.hp[0]+rnd(F.hp[1]-F.hp[0]+1))*mul);
      return {key:'f'+i,fid:id,n:F.n,g:F.g,hp,max:hp,block:0,st:{...(F.st||{})},t:0,ab,move:null};
    })};
  PL.forEach(pl=>{
    pl.down=0;
    pl.pc=linkPc({hp0:pl.hp,fresh:{},draw:shuffle(pl.deck.map(c=>({...c}))),hand:[],disc:[],exh:[],energy:0,played:0,atkN:0,sklN:0,tstr:0,nextAtk:0,bonus:0,sel:null,pot:null,done:false,shown:new Set()});
    setActive(pl);P.block=0;P.st={};
    if(has('tsurugi'))addSt(P,'str',1);
    if(has('ougi'))CB.foes.forEach(e=>addSt(e,'vuln',1));
    if(has('hoju'))P.st.youki=5;
    // 主人公の御守：式盤（式+1）・瘴気の香炉（全体に毒2）・大麻（全体に弱1）・身代わり守り（加護1）
    if(has('shikiban'))P.st.shiki=(P.st.shiki||0)+2;
    if(has('hamaya')&&kind!=='fight')addSt(P,'str',2);
    // 主人公の御守（段階1）：戦闘開始時に、その主人公の力の状態を付ける
    for(const[r,k,n]of [...COMMON_RELIC_ST,...HERO_RELIC_ST])if(has(r))addSt(P,k,n);
    if(has('hoozuki')){const t=CB.foes.reduce((a,b)=>b.hp>a.hp?b:a);addSt(t,'poison',6+(has('nukegara')?1:0))}
    if(has('shouki'))CB.foes.forEach(e=>addSt(e,'poison',2+(has('nukegara')?1:0)+(dmod('poison')?1:0)));
    if(has('oonusa'))CB.foes.forEach(e=>addSt(e,'weak',1));
    if(has('migawari'))P.st.buffer=(P.st.buffer||0)+1;
    // 後から解放する3人：操りの糸巻（からくり武者）・琵琶の譜
    if(has('itomaki'))putDoll('musha',6,4);
    if(isBiwa()){C.fu=newFu();C.fuI=0}
  });
  setActive(PL[0]);
  if(CB.fury)CB.foes.forEach(furyUp);
  if(lay>=2)CB.foes.forEach(e=>{e.st.str=(e.st.str||0)+lay-1});
  CB.foes.forEach(e=>{e.move=FOES[e.fid].ai(e)});
  kzCombatStart();
  logAdd(`${CB.foes.map(fName).join('・')}が現れた`);
  statFightStart(ids,kind);
  await FX.wipe(()=>{show('combat');buildFoes();render()});
  FX.setMood(kind==='boss'?'boss':P.act>=2?'yomi':'night');
  if(kind==='boss'){await FX.bossIntro(CB.foes[0],RUN.ura?'根の国の主':P.act>=3?'無間の主':P.act===2?'黄泉の主':'山の主');
    // 山の主の一言は、登場の演出のあとに短く出す（演出そのものは元のまま）
    const bl=BOSS_LINE[CB.foes[0].fid];if(bl)toast(`${CB.foes[0].n}「${bl}」`,3200)}
  else if(kind==='elite')await FX.banner(CB.fury?'荒ぶる大妖':'大妖が現れた','elite',CB.foes.map(e=>e.n).join('・'));
  else{FX.banner('妖怪が現れた','foe',CB.foes.map(e=>e.n).join('・'));await sleep(480)}
  kzIntro();
  startTurn();
}
// 味方の番の始まり：生きている全員が手札を引く
function startTurn(){
  CB.turn++;CB.phase='me';
  logAdd(`―― ${CB.turn}ターン目 ――`,'turn');
  let first=null;
  for(const pl of PL){
    setActive(pl);
    C.played=0;C.atkN=0;C.sklN=0;C.tdmg=0;C.sel=null;C.pot=null;C.done=!alive(pl);
    if(!alive(pl))continue;
    delete P.st.counter;
    // 守りは手番の始めに消える（亀甲は15だけ減り、八重垣は半分残る）
    if(!P.st.barricade)P.block=Math.max(0,has('kikko')?P.block-15:0,has('yaegaki')?Math.floor(P.block/2):0);
    if(P.st.poison){
      const d=P.st.poison;P.hp=Math.max(0,P.hp-d);pop(P,'毒 -'+d,'poi');addSt(P,'poison',-1);
      if(P.hp<=0){downPl(pl);continue}
    }
    if(CB.turn===1&&has('kagami'))gainBlock(10);
    if(has('sakaki'))gainBlock(2);
    if(has('naruko')&&foes().some(e=>e.move&&e.move.atk!=null))gainBlock(3);
    if(has('komainu')&&P.hp*2<=P.max)gainBlock(8);
    if(P.st.nextB){gainBlock(P.st.nextB);delete P.st.nextB}
    if(P.st.ikki){addSt(P,'str',P.st.ikki);pop(P,'力+'+P.st.ikki,'buf')}
    if(P.st.tenshou){addSt(P,'shiki',P.st.tenshou);pop(P,'式+'+P.st.tenshou,'buf')}
    if(CB.turn===1&&has('yumi')){LOG.begin(who()+'破魔弓');foes().forEach(e=>zap(e,5));LOG.end()}
    if(P.st.venom){LOG.begin(who()+'蛇神');foes().forEach(e=>apply(e,'poison',P.st.venom));LOG.end()}
    // 妖狐：九尾の姿は手番の始めに1減り、0で解ける。千年狐は妖力をためる
    if(P.st.bake){P.st.bake--;if(P.st.bake<=0){delete P.st.bake;pop(P,'化けが解けた','deb');logAdd(who()+'九尾の姿が解けた');if(has('kanzashi'))addYouki(5)}}
    const yk=(P.st.sennen||0)+(has('ema')?1:0);if(yk)addYouki(yk);
    C.energy=Math.max(0,3+(CB.turn===1&&(has('chochin')?1:0)+(dmod('swift')?1:0))+(CB.turn%3===0&&has('horagai')?1:0)+(P.st.nextE||0)+(P.st.bake&&P.st.bakeE||0)-(P.st.drain||0));
    if(P.st.bake&&P.st.bakeE)pop(P,'気+'+P.st.bakeE,'buf');
    delete P.st.nextE;delete P.st.drain;
    draw(Math.max(0,5+(P.st.insight||0)+(P.st.bake?1:0)+(CB.turn===1&&has('suzu')?2:0)+(CB.turn===2&&has('orizuru')?2:0)+(P.st.nextD||0)-(P.st.bind||0)));
    delete P.st.nextD;delete P.st.bind;
    kzPlStart();
    if(!first)first=pl;
  }
  if(!first){render();return lose()}
  kzTurnStart(first);
  setActive(first);
  busy=false;render();SFX.play('turn');
  const en=$('energy');en.classList.remove('refill');void en.offsetWidth;en.classList.add('refill');
  if(CB.turn>1)FX.banner(coop()?'味方の手番':'あなたの手番','me small');
  if(!foes().length){afterAction();return}
  save('combat');
}
const canPlay=c=>def(c).t!=='x'&&cost(c)<=C.energy&&!(C.lim&&C.played>=C.lim);
async function playCard(c,T){
  if(busy||C.done||!canPlay(c))return;
  const d=def(c);
  if(d.tg==='e'&&(!T||T.hp<=0))T=foes()[0];
  T=kzTarget(T,d);
  busy=true;C.sel=null;CB.info=null;C.pot=null;endArmT=0;
  SFX.play('card');
  // この札で戦いが終わるなら、斬る前に使った人の絵のカットイン（見込みは盤面の写しで確かめる）
  const fin=finWill(c,T);FINHIT=0;LASTKILL=null;
  // カットインは札が飛び立つのと重ねて始める（待ち時間を延ばしすぎないように）
  const fly=FX.cardFly(c,T,d);
  if(fin){await sleep(150);await cutIn(P,c)}
  await fly;
  busy=false;
  statPlay(c);
  if(d.t==='p')FX.glyphRise(d.g);
  FIN=fin;
  try{resolveCard(c,T)}finally{FIN=false}
  // 一閃が出なかった倒し方（ダメージの数字を通らない）でも、最後に倒れた妖怪へ一閃
  if(fin&&!FINHIT&&!foes().length&&LASTKILL){FINHIT=1;FX.finisher(LASTKILL)}
  if(C.played>=10)achieve('combo');
  wish('combo',C.played);
  render();
  await afterAction();
}
// 札1枚の効き目を順に解決する（演出なし・同期）。自動プレイの先読みも同じ処理を使う
function resolveCard(c,T){
  const d=def(c);
  if(d.tg==='e'&&(!T||T.hp<=0))T=foes()[0];
  T=kzTarget(T,d);
  C.energy-=cost(c);
  delete c.dc;delete c.web;
  C.hand=C.hand.filter(x=>x!==c);
  kzBefore(c,d);
  C.bonus=cardBonus(d);
  if(d.t==='a')C.nextAtk=0;
  LOG.begin(who()+cname(c));
  d.fx(vals(c),T);
  // 剣聖：毎ターン最初の攻撃の札は、もう一度効果が出る
  if(d.t==='a'&&P.st.kensei&&C.atkN===0&&foes().length){pop(P,'剣聖','buf');d.fx(vals(c),T&&T.hp>0?T:(d.tg==='e'?foes()[0]:null))}
  if(c.seal)sealFx(c,d,T);
  C.bonus=0;
  C.played++;
  if(has('tsuzumi')&&C.played%5===0){C.energy++;pop(P,'気+1','buf')}
  // 妖狐：人の姿で札を使うたび、妖力が1たまる
  if(isFox()&&!P.st.bake)addYouki(1,true);
  if(d.t==='a'){
    C.atkN++;if(C.atkN>=2&&!DRY){SFX.play('chain',C.atkN);comboFx(C.atkN)}
    if(has('kimen')&&C.atkN%3===0){addSt(P,'str',1);pop(P,'力+1','buf')}
    if(has('tessen')&&C.atkN%3===0)foes().forEach(e=>zap(e,3));
    if(P.st.raijin){const f=foes();if(f.length)zap(pick(f),P.st.raijin)}
    if(has('tsuba'))gainBlock(1);
    if(P.st.zanshin)gainBlock(P.st.zanshin);
    if(P.st.musou)tempStr(P.st.musou);
  }
  LOG.end();
  if(d.t==='s'){
    if(has('hotarukago')&&C.sklN===0)gainBlock(3);
    C.sklN++;if(has('kyokan')&&C.sklN%3===0)draw(1);
    foes().forEach(e=>{if(e.st.enrage){addSt(e,'str',e.st.enrage);pop(e,'怒 力+'+e.st.enrage,'buf')}});
    if(P.st.chihaya)foes().forEach(e=>zap(e,P.st.chihaya));
  }
  kzAfter(c,d);
  if(d.t==='p'&&has('tourou'))gainBlock(6);
  if(d.t==='p')C.exh.push(c);else if(d.ex)exhaust(c);else C.disc.push(c);
}
// 行動のあとで勝敗を確かめる。決着したら true
async function afterAction(){
  if(!CB)return true;
  checkDowns();
  if(!PL.some(alive)){busy=true;render();lose();return true}
  if(!foes().length){busy=true;render();if(FINHIT){FINHIT=0;await sleep(450)}await winFx();win();return true}
  if(C.done){await advance();return true}
  save('combat');
  return false;
}
async function winFx(){BGM.fade(1.1);SFX.play('win');await sleep(380);await FX.banner(CB.kind==='boss'?'調伏':'退治','win')}
// 弱・脆は手番の終わりに1減る。妖怪がこのラウンドに与えた分（fresh）は、次の味方の番まで残す
function decay(u,fresh){for(const k of ['weak','vuln'])if(u.st[k]&&!(fresh&&fresh[k]))addSt(u,k,-1)}
// 操作中の人が番を終える
async function endTurn(){
  if(busy||!CB||C.done)return;
  busy=true;C.sel=null;CB.info=null;C.pot=null;$('endTurn').disabled=true;
  if(has('juzu')&&C.energy>0)gainBlock(C.energy*3);
  if(P.st.armor)gainBlock(P.st.armor);
  const kg=C.hand.filter(c=>c.id==='kegare').length;
  if(kg){P.hp=Math.max(0,P.hp-2*kg);pop(P,'穢れ -'+2*kg,'dmg');anim(P,'hit')}
  if(C.tstr){addSt(P,'str',-C.tstr);C.tstr=0}
  C.hand.forEach(c=>{delete c.dc;delete c.web;delete c.die});
  delete P.st.wrapped;C.lim=0;C.dice=[];C.dieSel=null;
  await FX.tossHand();
  // 授かりの札（神便鬼毒酒）は使わなければ消える
  C.disc.push(...C.hand.filter(c=>!def(c).tmp));C.hand=[];
  render();
  C.done=true;
  checkDowns();
  if(!PL.some(alive)){render();return lose()}
  if(!foes().length){render();await winFx();return win()}
  await advance();
}
// まだ番を終えていない人がいればその人へ、全員終えたら妖怪の番
async function advance(){
  const next=PL.find(pl=>alive(pl)&&pl.pc&&!pl.pc.done);
  if(next){
    setActive(next);busy=false;render();
    FX.banner(plName(next)+'の番','me small');
    save('combat');return;
  }
  await enemyPhase();
}
async function enemyPhase(){
  busy=true;CB.phase='foe';render();
  // 式神は、全員が番を終えてから攻撃する（協力プレイで先に番を終えても、その時点では動かない）
  for(const pl of PL){
    if(!alive(pl)||!pl.st.shiki)continue;
    setActive(pl);
    const k=1+(P.st.seiryu||0);
    for(let i=0;i<k&&foes().length;i++){await sleep(i?200:250);LOG.begin(who()+'式神');shikiAttack(null);LOG.end();render()}
  }
  // 傀儡師の人形も、式神のあとに動く
  await kgtPhase();
  if(!foes().length){render();await winFx();return win()}
  kzFoeStart();
  logAdd('―― 妖怪の手番 ――','turn');SFX.play('foeTurn');
  FX.banner('妖怪の手番','foe small');
  await sleep(560);
  // 1回の妖怪の手番で、ひとりが受けたいちばん大きいダメージ（調整用の記録：急な大ダメージを見つける）
  const hp0=PL.map(pl=>pl.hp),spk=()=>{let m=0;PL.forEach((pl,i)=>{m=Math.max(m,hp0[i]-Math.max(0,pl.hp))});if(m>(CB.spike||0))CB.spike=m;(CB.tr||(CB.tr=[])).push(m)};
  // 呼ばれたばかりの手下は、次の手番から動く
  for(const e of [...CB.foes]){
    if(e.hp<=0)continue;
    if(!kzKeepBlock(e))e.block=0;
    if(e.st.poison&&e.fid==='kyoukotsu')delete e.st.poison;
    if(e.st.poison){
      const d=kzZapMul(e,e.st.poison);e.hp=Math.max(0,e.hp-d);pop(e,'毒 -'+d,'poi');addSt(e,'poison',-1);anim(e,'hit');
      if(e.hp<=0){if(CB.kind==='boss')CB.poisonKill=1;wish('poison');if(killFoe(e)){render();await sleep(320);continue}}
    }
    render();
    LOG.begin(`${fName(e)}の「${e.move?e.move.n:'…'}」`,null);
    await act(e);
    LOG.end();
    render();
    if(!PL.some(alive)){spk();await sleep(450);return lose()}
    await sleep(420);
  }
  for(const e of foes()){
    decay(e);
    if(e.st.regen){const h=Math.min(e.st.regen,e.max-e.hp);if(h){e.hp+=h;pop(e,'+'+h,'heal')}}
    if(e.st.ritual&&e.t>0){addSt(e,'str',e.st.ritual);pop(e,'力+'+e.st.ritual,'buf')}
    e.t++;e.move=FOES[e.fid].ai(e);
  }
  kzFoeEnd();spk();
  for(const pl of PL){
    setActive(pl);decay(P,C.fresh);C.fresh={};
    if(alive(pl)&&P.st.norito&&P.block>0)heal(P.st.norito);
    if(alive(pl)&&P.st.iyashi){heal(P.st.iyashi);addSt(P,'iyashi',-1)}
  }
  if(!foes().length){render();await winFx();return win()}
  startTurn();
}
// 妖怪の行動。攻撃や呪いは生きている全員に及ぶ
async function act(e){
  const m=e.move;if(!m)return;
  if(m.stun){pop(e,m.lbl?m.n:'動けない','deb');await sleep(250);return}
  anim(e,'act');await sleep(150);
  if(m.dive){e.st.dive=1;pop(e,'水に潜った','blk');return}
  if(m.flee){e.hp=0;e.st={};toast(`${e.n}が金を持って逃げた`);return}
  // 惑：この攻撃はほかの妖怪に向かい、味方に向けた崩し・盗み・呪いも外れる（守りや力を得るなど自分への効果はそのまま）
  const cf=m.atk!=null&&e.st.confuse>0;
  if(cf){addSt(e,'confuse',-1);pop(e,'惑わされた','deb')}
  const targets=()=>cf?[]:PL.filter(alive);
  if(m.say)await FX.banner(m.say,'elite');
  const CL=['poison','weak','vuln'];
  if(m.cleanse&&CL.some(k=>e.st[k])){CL.forEach(k=>delete e.st[k]);pop(e,'浄化','buf')}
  if(m.cleanseAll)foes().forEach(f=>{if(CL.some(k=>f.st[k])){CL.forEach(k=>delete f.st[k]);pop(f,'浄化','buf')}});
  if(m.shred)for(const pl of targets()){setActive(pl);const s=Math.min(P.block,m.shred);if(s){P.block-=s;pop(P,'守-'+s,'deb')}}
  if(m.atk!=null&&cf)await foxStrike(e,m);
  else if(m.atk!=null){
    const n=m.x||1;let horn=0;
    for(let i=0;i<n;i++){
      if(e.hp<=0)break;
      for(const pl of targets()){
        if(e.hp<=0)break;
        setActive(pl);
        if(P.st.buffer){addSt(P,'buffer',-1);pop(P,'加護で防いだ','blk')}
        else{
          const d=dollGuard(atkDmg(e,m,P),e),r=m.pierce?pierceDmg(P,d):damage(P,d);playerHitFx(r);if(P.st.bachi&&r.b&&e.hp>0)zap(e,r.b*P.st.bachi);
          gHurt(e,r);
          // 癖：餓鬼は削った体力を喰らい、牛鬼の突進は守りで防ぎきると角が刺さる
          if(m.leech&&r.lost&&e.hp>0){const h=Math.min(r.lost,e.max-e.hp);if(h){e.hp+=h;pop(e,'+'+h,'heal')}}
          if(m.horn&&!r.lost&&r.b)horn=1;
        }
        if(P.st.counter&&P.hp>0&&e.hp>0)zap(e,P.st.counter);
        if(has('kogote')&&P.hp>0&&e.hp>0)zap(e,3);
        if(P.hp<=0)downPl(pl);
      }
      render();
      if(!PL.some(alive))return;
      if(n>1)await sleep(180);
    }
    if(horn&&e.hp>0){e.stuck=1;pop(e,'角が刺さった','deb')}
  }
  if(e.hp<=0){render();return}
  if(m.land){delete e.st.sky;addSt(e,'vuln',2);pop(e,'地に降りた','deb')}
  if(m.steal)for(const pl of targets()){setActive(pl);const g=Math.min(P.gold,m.steal);if(g){P.gold-=g;addSt(e,'loot',g);pop(P,'金-'+g,'deb')}}
  if(m.blk){e.block+=m.blk;pop(e,'守+'+m.blk,'blk')}
  if(m.str){addSt(e,'str',m.str);pop(e,'力+'+m.str,'buf')}
  if(m.ritual){addSt(e,'ritual',m.ritual);pop(e,'昂+'+m.ritual,'buf')}
  if(m.strAll)foes().forEach(f=>{addSt(f,'str',m.strAll);pop(f,'力+'+m.strAll,'buf')});
  if(m.healAlly){
    const t=foes().sort((a,b)=>(b.max-b.hp)-(a.max-a.hp))[0],h=t?Math.min(m.healAlly,t.max-t.hp):0;
    if(h){t.hp+=h;pop(t,'+'+h,'heal')}
  }
  if(m.heal){const h=Math.min(m.heal,e.max-e.hp);if(h){e.hp+=h;pop(e,'+'+h,'heal')}}
  if(m.sip)nuraSip(e);
  if(m.summon)summon(m.summon);
  for(const pl of targets()){
    setActive(pl);
    for(const k of ['weak','vuln','poison'])if(m[k]){addSt(P,k,m[k]);C.fresh[k]=1;pop(P,ST[k].n+'+'+m[k],'deb')}
    if(m.curse){for(let i=0;i<m.curse;i++)C.disc.push(mk('kegare'));pop(P,'穢れ+'+m.curse,'deb')}
    if(m.drain){addSt(P,'drain',m.drain);pop(P,'疲+'+m.drain,'deb')}
    if(m.bind){addSt(P,'bind',m.bind);pop(P,'縛+'+m.bind,'deb')}
    if(m.ito){addSt(P,'ito',1);pop(P,'糸+1','deb')}
    if(m.wrap){addSt(P,'wrap',1);pop(P,'巻きつかれた','deb')}
    if(m.gulp){
      const xs=C.disc.filter(c=>def(c).t!=='x');
      if(xs.length){const mx=Math.max(...xs.map(cost)),c=xs.find(x=>cost(x)===mx);C.disc=C.disc.filter(x=>x!==c);e.gulpC=[...(e.gulpC||[]),{pi:PL.indexOf(pl),c}];addSt(e,'gulp',1);pop(P,cname(c)+'を呑まれた','deb')}
    }
    if(m.dispel){
      if(P.st.shiki){const h=Math.ceil(P.st.shiki/2);addSt(P,'shiki',-h);pop(P,'式-'+h,'deb')}
      if(P.st.str>0){const h=Math.ceil(P.st.str/2);addSt(P,'str',-h);pop(P,'力-'+h,'deb')}
    }
  }
}
// 手下を呼ぶ（場に出ている妖怪は4体まで）
function summon(ids){
  let n=0;CB.nk=CB.nk||CB.foes.length;
  for(const id of ids){
    if(foes().length>=4)break;
    const F=FOES[id],hp=Math.round((F.hp[0]+rnd(F.hp[1]-F.hp[0]+1))*(CB.mul||1));
    const f={key:'f'+(CB.nk++),fid:id,n:F.n,g:F.g,hp,max:hp,block:0,st:{...(F.st||{})},t:0,ab:CB.ab||0,move:null};
    f.move=F.ai(f);CB.foes.push(f);n++;LOG.add(f,'現れた');
  }
  if(n){buildFoes();render()}
}
function win(){
  const kind=CB.kind;
  statFightEnd(true);
  if(kind==='boss')RUN.bossN=(RUN.bossN||0)+1;
  if(CB.fury){gainKey('ara');stamp('fury');wish('fury')}
  if(kind==='elite'){wish('elite');stamp('e:'+(CB.ids||[]).join('+'))}
  if(kind==='boss'){wish('boss');stamp('b:'+CB.foes[0].fid);if(PL.every(pl=>!pl.pc||pl.hp>=pl.pc.hp0))stamp('nohit')}
  if(kind==='elite'){P.elites=(P.elites||0)+1;achieve('elite');if(PL.some(pl=>pl.pc&&pl.hp>=pl.pc.hp0))achieve('flawless')}
  forAll(pl=>{
    if(pl.hp<=0)pl.hp=1;
    pl.down=0;
    if(has('magatama'))P.hp=Math.min(P.max,P.hp+6);
    if(has('omiki')){P.max+=1;P.hp+=1}
    if(has('kumade')&&kind!=='fight')P.gold+=40;
    if(has('gama')&&P.hp*2<=P.max)P.hp=Math.min(P.max,P.hp+10);
    P.block=0;P.st={};
  });
  setActive(PL[0]);
  if(kind==='boss')return bossCleared();
  // 報酬は各自が受け取る（金・霊薬・御守・札選び）
  const list=PL.map(pl=>{
    setActive(pl);
    let g=kind==='elite'?28+rnd(11):12+rnd(9);
    if(CB.fury)g=Math.round(g*1.5);
    if(has('neko'))g=Math.round(g*1.5);
    if(dmod('gold'))g=Math.round(g*1.5);
    if(asc(9))g=Math.round(g*.8);
    // 無傷の褒美：この戦いで体力が減らなければ金+10（道中・大妖）
    const nohit=!!(pl.pc&&pl.hp>=pl.pc.hp0);if(nohit)g+=NOHIT_GOLD;
    const cards=rollCards(has('kozuchi')||dmod('harvest')?4:3,kind==='elite');
    // 荒ぶる大妖：御守は3つから選び、札のどれか1枚には必ず印
    if(CB.fury&&cards.length&&!cards.some(c=>c.seal)){const c=pick(cards.filter(x=>def(x).t!=='x'));if(c)c.seal=rollSeal()}
    const fo=CB.fury?relicChoices(3):null;
    return {title:CB.fury?'荒ぶる大妖を鎮めた':kind==='elite'?'大妖を祓った':'妖怪を退治した',gold:g,pot:R()<(kind==='elite'?.5:.35)?potPick():null,relic:kind==='elite'&&!(fo&&fo.length)?rollRelic():null,relicOpts:fo&&fo.length?fo:null,cards,nohit};
  });
  endCombat();
  startSeq('reward',{list});
}
function lose(){
  BGM.fade(1.4);statFightEnd(false);SFX.play('lose');
  busy=true;document.body.classList.add('fallen');clearSave();RUN.near=nearMiss();rec.best=Math.max(rec.best,P.floor);store.set('rec',rec);
  // 二つの山を越えた先（根の国・無間の山）で倒れたときは、踏破として記録する
  const won=!!RUN.cleared2,st=settle(won),ds=P.daily?dailyEnd(won):null;recordRun(won,ds&&ds.score);
  const mg=RUN.endless?mugenRecord():'';
  const head=won?(RUN.endless?`無間 ${P.floor-FLOORS*2}階`:'二山踏破'):'力尽きた';
  const msg=won?`${RUN.endless?`無間の山の${P.floor-FLOORS*2}階`:'根の国'}で${coop()?'一行が倒れた':'倒れた'}。二つの山の踏破は記録に残る。`:`${P.floor}階で${coop()?'一行が倒れた':'倒れた'}。`;
  const en=endNote(won);
  setTimeout(()=>showEnd(head,`${msg}<br>修羅${ASC} ・ 退治 ${P.kills}体 ・ 最高到達 ${rec.best}階`+en+mg+(ds?ds.html:'')+meritHTML(st),!won),600);
}
// 終わりの画面に添える：何に倒されたか、次への一言、そのときのデッキ（段階2）
function endNote(won){
  const fs=CB&&CB.foes?CB.foes:[],by=[...new Set(fs.map(e=>fName(e)))].join('・');
  const deck=P.deck||[],n=deck.length,cnt=t=>deck.filter(c=>def(c).t===t).length,blk=deck.filter(c=>/守/.test(def(c).sh||'')).length;
  let tip;
  if(!won&&CB&&CB.kind==='boss')tip='山の主は大技の前に必ず予告する。その手番だけ守りを厚くし、ほかの手番で削り切るとよい。';
  else if(!won&&CB&&CB.kind==='elite')tip='大妖は道中より長く戦う。体力が少ないときは「強」のマスを避け、焚き火を挟む道を選ぶとよい。';
  else if(n>=26)tip=`デッキが${n}枚と多い。強い札を引きにくくなるので、茶屋で祓ったり、報酬の札を取らずに進むのも手。`;
  else if(blk<=3)tip='守りの札が少ない。妖怪の予告を見て、攻撃してくる手番は守りに回すと長く戦える。';
  else if(cnt('p')===0)tip='力の札（ずっと効く札）が1枚もない。長い戦いほど、早めに出した力の札が効いてくる。';
  else tip='無傷で勝つと金が増える。予告の数字と自分の守りを見比べて、受ける被害を0にする手番を作るとよい。';
  const order={p:0,a:1,s:2,x:3},cards=[...deck].sort((a,b)=>(order[def(a).t]-order[def(b).t])||(def(a).g<def(b).g?-1:1));
  return `<div class="endnote">${!won&&by?`<p class="endby">倒した相手 <b>${by}</b></p>`:''}<p class="endtip">${tip}</p>`
    +`<p class="enddk-h">デッキ ${n}枚</p><div class="enddk">${cards.map(c=>`<span class="dk ${{a:'atk',s:'skl',p:'pow',x:'cur'}[def(c).t]}${c.up?' up':''}" title="${cname(c)}">${def(c).g}</span>`).join('')}</div></div>`;
}
