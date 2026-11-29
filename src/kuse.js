
/* ---------- 妖怪の癖：一体ごとの固有のルール ----------
   KZ[妖怪] = {g:印の一文字, n:名前, d:説明, now:いまの様子}。名前の横に印を出し、タップで説明が読める。
   戦闘の各所から呼ぶ：札を使う前後（kzBefore/kzAfter）・攻撃を受ける前後（kzDodge/kzHitMul/kzHurt）・
   状態を受けるとき（kzCanApply）・倒れるとき（kzRevive/kzDeath）・手番の始め（kzTurnStart/kzPlStart）・妖怪の手番（kzFoeStart/kzFoeEnd）。
   どれも盤面の写し（DRY：見込みと自動プレイの先読み）でも同じように動く。演出は pop/toast の側で止まる */
let CUR=null;// いま解決している札 {c,d,miss:覚に読まれた妖怪,said:見切りを出した妖怪}
const KZ={
  kappa:{g:'辞',n:'お辞儀',d:'技の札を使うと、河童もお辞儀をして皿の水がこぼれる。3回こぼれると皿が乾き、1回動けず脆2になる'},
  kasa:{g:'翻',n:'ひらり',d:'毎ターン、最初に受ける攻撃の札の1撃をひらりとかわす（式神・毒などは当たる）'},
  onibi:{g:'爆',n:'爆ぜる',d:'倒されると爆ぜて、あなたとほかの妖怪に4ダメージ（守りで防げる）'},
  kumo:{g:'糸',n:'蜘蛛の糸',d:'糸を吐いた次の手番、手札の札1枚に糸がからみ、その札の気が1増える'},
  nezumi:{g:'逃',n:'逃げ足',d:'金を2回盗むと逃げる。逃げる前に倒せば取り返せる'},
  tanuki:{g:'化',n:'化け術',d:'次の行動が見えない（？）。攻撃の札を当てると見破れる'},
  tengu:{g:'鼻',n:'鼻っ柱',d:'一度に12以上のダメージを受けると鼻が折れ、力をすべて失って次の行動ができない（1回だけ）'},
  kasha:{g:'攫',n:'亡骸さらい',d:'ほかの妖怪が倒れると、亡骸をさらって体力10を回復し、力+2'},
  nurikabe:{g:'塞',n:'通せんぼ',d:'塗壁がいるあいだ、ほかの妖怪には単体の札を使えない（全体攻撃・式神・毒は届く）'},
  hannya:{g:'怨',n:'怨み',d:'あなたの山札・手札・捨て札にある穢れ1枚につき、攻撃+2'},
  gaki:{g:'貪',n:'貪る',d:'攻撃であなたの体力を削ると、そのぶん体力を回復する（守りで防げば回復しない）'},
  nozuchi:{g:'呑',n:'丸呑み',d:'大口で、捨て札から一番気の重い札を丸呑みにする（この戦闘では使えない）。倒せば吐き出す'},
  amanojaku:{g:'逆',n:'あべこべ',d:'場にいるあいだ、手札で一番気の重い札と一番軽い札の気が入れ替わる（同じ重さなら左の札）'},
  hakaisou:{g:'戒',n:'破戒',d:'あなたが秘術の札を使うたび、力+2'},
  ittan:{g:'巻',n:'巻きつく',d:'巻きつかれた次の手番は、札を3枚までしか使えない'},
  satori:{g:'読',n:'心を読む',d:'手番の始めに、あなたが最初に使う札の種類（攻撃か技）を読む。読みは手札に多いほう。当たればその札は覚に効かず、外れれば覚は怯んで脆2',now:e=>e.yomi?`いまの読み：${e.yomi==='a'?'攻撃':'技'}`:''},
  hitotsume:{g:'回',n:'目を回す',d:'1ターンに攻撃の札で3回打たれると目を回し、次の行動ができない'},
  rokuro:{g:'首',n:'伸びる首',d:'首を伸ばす手番の前は、首が狙いやすく脆1になる'},
  inugami:{g:'群',n:'群れ',d:'仲間の妖怪が倒れると、怒って力+2'},
  onibaba:{g:'喰',n:'人喰い',d:'体力が半分以下の相手には、攻撃+5'},
  nureonna:{g:'潜',n:'水に潜る',d:'体力が半分を切ると、その手番の終わりに水に潜り、次のあなたの手番のあいだダメージを受けない（1回だけ）'},
  nekomata:{g:'命',n:'猫の九生',d:'一度だけ、倒されても体力の3割で起き上がる'},
  hone:{g:'組',n:'組み直し',d:'倒されても、ほかの妖怪が残っていれば2ターン後に体力半分で組み直す（1回だけ）'},
  wanyudo:{g:'溜',n:'溜め',d:'回り出したあと、大技「轢き潰す」を放つ。轢き潰すの前の手番に、1ターンで一定のダメージを与えると転んで不発になる'},
  kyoukotsu:{g:'骨',n:'骨ばかり',d:'骨ばかりで、毒が効かない'},
  kageonna:{g:'写',n:'影写し',d:'あなたがこのターン最後に使った札を真似する。攻撃の札ならその札と同じダメージ、それ以外なら影縛り（縛1・弱1）'},
  tenjouname:{g:'嘗',n:'嘗め清める',d:'2ターンごとに、妖怪全員の毒・弱・脆を嘗めて消す'},
  gyuki:{g:'角',n:'角',d:'突進を守りで防ぎきると、角が地面に刺さって次の行動ができない'},
  yuki:{g:'雪',n:'溶けない雪',d:'雪女の守りは溶けずに残る（手番が変わっても消えない）'},
  itachi1:{g:'連',n:'三匹の連携',d:'鎌鼬が3匹そろっているあいだ、それぞれの攻撃+1'},
  oomukade:{g:'殻',n:'甲殻',d:'硬い甲殻で、攻撃の札の1撃ごとにダメージ-2（式神・毒は通る）'},
  nue:{g:'変',n:'正体不明',d:'毎ターン、猿・狸・虎・蛇のどれかに姿を変える。姿ごとに行動と弱点が変わる',now:e=>e.form&&NUE[e.form]?`いまは${NUE[e.form].n}：${NUE[e.form].w}`:''},
  gasha:{g:'巨',n:'巨骨',d:'体が大きすぎて、1撃で受けるダメージは20まで'},
  itsumade:{g:'空',n:'空高く',d:'急降下の前の手番は空高くにいて、攻撃の札のダメージが半分。急降下のあとは地に降りて脆になる'}
};
KZ.itachi2=KZ.itachi3=KZ.itachi1;
// 鵺の四つの姿（毎ターン、前と違う姿に）
const NUE={
  saru:{g:'猿',n:'猿の顔',w:'単体の攻撃で1.5倍',mv:{n:'わめき声',weak:2,vuln:1}},
  tanuki:{g:'狸',n:'狸の胴',w:'全体攻撃で2倍',mv:{n:'腹鼓',blk:15,str:1}},
  tora:{g:'虎',n:'虎の手足',w:'毒・式神で2倍',mv:{n:'虎の爪',atk:8,x:2}},
  hebi:{g:'蛇',n:'蛇の尾',w:'弱点はなく、攻撃の札で打つと2ダメージ返る',mv:{n:'蛇の牙',atk:6,poison:3}}
};
const kzOf=e=>e&&KZ[e.fid];
Object.assign(ST,{
  sara:{n:'皿',c:'s-arm',d:'皿の水。技の札を使うたび1こぼれ、なくなると乾いて1回動けず、脆2になる'},
  hirari:{n:'翻',c:'s-ins',d:'このターン、最初に受ける攻撃の札の1撃をかわす'},
  dive:{n:'潜',c:'s-arm',d:'水に潜っている。ダメージを受けない'},
  sky:{n:'空',c:'s-ins',d:'空高くにいる。攻撃の札のダメージが半分になる'},
  mawari:{n:'回',c:'s-weak',d:'このターンに攻撃の札で打たれた回数。3回で目を回して次の行動ができない'},
  gulp:{n:'呑',c:'s-weak',d:'丸呑みにした札の数。倒せば吐き出す'},
  ito:{n:'糸',c:'s-weak',d:'次の手番、手札の札1枚に糸がからみ、その札の気が1増える'},
  wrap:{n:'巻',c:'s-weak',d:'次の手番、札は3枚までしか使えない'},
  wrapped:{n:'巻',c:'s-weak',d:'巻きつかれている。このターン、札はあとこの枚数しか使えない'},
  yomi:{n:'読',c:'s-yomi',d:'覚の読み（攻＝攻撃・技＝技）。このターン最初に使う札がこの種類なら、その札は覚に効かない。違えば覚は怯んで脆2'}
});

/* ---- 妖怪の行動の書き換え（癖に合わせて） ---- */
{
  const wrap=(id,f)=>{const a=FOES[id].ai;FOES[id].ai=e=>f(e,a)};
  FOES.kappa.st={sara:3};
  wrap('kappa',(e,a)=>{if(!e.st.sara)e.st.sara=3;return a(e)});
  wrap('tanuki',(e,a)=>{e.hide=1;return a(e)});
  FOES.kumo.ai=e=>e.t%2===0?{n:'毒牙',atk:6,poison:2}:{n:'糸',blk:7,weak:1,ito:1};
  FOES.kasha.ai=e=>e.t===0?{n:'業火を纏う',ritual:2}:{n:'轢く',atk:6};
  FOES.nurikabe.st={};
  FOES.gaki.st={};
  FOES.gaki.ai=e=>e.t%2===0?{n:'喰らう',atk:9,leech:1}:{n:'貪る',atk:4,x:2,leech:1};
  FOES.nozuchi.ai=e=>e.t%2===0?{n:'大口',atk:5,shred:8,gulp:1}:{n:'体当たり',atk:9};
  FOES.amanojaku.st={};
  FOES.ittan.ai=e=>e.t%2===0?{n:'巻きつく',atk:4,bind:1,wrap:1}:{n:'締め上げる',atk:8};
  wrap('rokuro',(e,a)=>{const m=a(e);if(m.n==='伸びる首')e.st.vuln=Math.max(e.st.vuln||0,1);return m});
  wrap('nureonna',(e,a)=>{if(!e.dived&&e.hp*2<=e.max){e.dived=1;return {n:'水に潜る',dive:1}}return a(e)});
  FOES.hone.st={};
  FOES.wanyudo.ai=e=>[{n:'魂を抜く',atk:5,drain:1},{n:'回り出す',blk:8},{n:'轢き潰す',atk:20,brk:Math.round(14*((CB&&CB.mul)||1))}][e.t%3];
  FOES.kageonna.ai=()=>({n:'影縛り',bind:1,weak:1});
  wrap('gyuki',(e,a)=>{if(e.stuck){delete e.stuck;return {n:'角が刺さった',stun:1,lbl:'刺',sd:'角が地面に刺さって、次の行動ができない'}}const m=a(e);return m.n==='突進'?{...m,horn:1}:m});
  FOES.yuki.ai=e=>[{n:'吹雪',atk:7,weak:1},{n:'氷の衣',blk:12,str:2},{n:'凍える息',atk:12,vuln:1,curse:1}][e.t%3];
  FOES.nue.ai=e=>{const ks=Object.keys(NUE).filter(k=>k!==e.form);e.form=ks[rnd(ks.length)];return {...NUE[e.form].mv}};
  FOES.gasha.st={};
  // 以津真天：空高くにいるぶん、攻撃は少し控えめに
  FOES.itsumade.ai=e=>{const m=[{n:'いつまで',atk:5,x:3},{n:'怨嗟の声',drain:1,bind:1,weak:1},{n:'急降下',atk:15,land:1}][e.t%3];if(m.land)e.st.sky=1;return m};
}
// 新しい妖怪：覚（第一の山の中盤から）
FOES.satori={n:'覚',g:'覚',hp:[34,38],ai:e=>[{n:'見透かす',atk:6,weak:1},{n:'爪',atk:10},{n:'先回り',blk:8,str:1}][e.t%3]};
ENC.mid.push(['satori']);
ENC.deep.push(['satori','onibi']);
// 塗壁は、通せんぼの相手がいる組み合わせで出る
{const i=ENC.deep.findIndex(x=>x.length===1&&x[0]==='nurikabe');if(i>=0)ENC.deep.splice(i,1,['nurikabe','onibi']);ENC.deep.push(['nurikabe','kasa'])}

/* ---- 印と説明 ---- */
function kzChip(e){const K=kzOf(e);if(!K)return '';const g=e.fid==='nue'&&e.form&&NUE[e.form]?NUE[e.form].g:K.g;return `<b class="kz" aria-label="癖 ${K.n}">${g}</b>`}
function kzText(e,fid){
  const K=KZ[fid||e.fid];if(!K)return '';
  let t=K.d;
  if((fid||e.fid)==='nue')t+='（猿：単体の攻撃で1.5倍／狸：全体攻撃で2倍／虎：毒・式神で2倍／蛇：攻撃の札で打つと2ダメージ返る）';
  if(e&&K.now){const s=K.now(e);if(s)t+=`。${s}`}
  return t;
}
const kzLine=e=>{const K=kzOf(e);return K?`<div class="dsec"><span class="dk kz">癖</span><b class="kzt">〔${K.g}〕${K.n}</b> ${kzText(e)}</div>`:''};
// はじめて出会った癖は、戦闘の始めに説明を出しておく
function kzIntro(){
  if(DRY||!CB||!C)return;
  if(coachOff())gaugeIntro();else coachCombat();
  const seen=store.get('kzseen',[]),e=CB.foes.find(f=>KZ[f.fid]&&!seen.includes(KZ[f.fid].n));
  if(!e)return;
  seen.push(KZ[e.fid].n);store.set('kzseen',seen);
  C.info=e;
}

/* ---- 札を使う前後 ---- */
// 塗壁の通せんぼ：単体の札は塗壁に向かう
function kzTarget(T,d){
  if(!CB||!d||d.tg!=='e')return T;
  if(T&&T.fid==='nurikabe')return T;
  const w=foes().find(f=>f.fid==='nurikabe');
  if(w)return w;
  // 大天狗の隠れ蓑：烏天狗がいるあいだは烏天狗に向かう
  if(T&&T.fid==='daitengu'){const k=foes().find(f=>f.fid==='karasu');if(k)return k}
  return T;
}
// 使う直前：覚の読み（このターン最初の札）
function kzBefore(c,d){
  CUR={c,d,miss:new Set(),said:new Set()};
  gBefore(c,d);
  if(!CB||CB.kzFirst)return;
  CB.kzFirst=1;
  const ty=d.t==='a'?'a':'s';
  for(const e of foes()){
    if(e.fid!=='satori'||!e.yomi)continue;
    if(e.yomi===ty){CUR.miss.add(e.key);pop(e,'読まれた','buf')}
    else{addSt(e,'vuln',2);pop(e,'怯んだ 脆2','deb')}
    delete e.yomi;
  }
}
// 使ったあと：河童のお辞儀・影女の影写し・破戒僧・巻きつかれた残り枚数
function kzAfter(c,d){
  const cur=CUR;CUR=null;
  if(!CB)return;
  gAfter(c,d,cur);
  if(P.st.wrapped)addSt(P,'wrapped',-1);
  for(const e of foes()){
    const stun=e.move&&e.move.stun;
    if(e.fid==='kappa'&&d.t==='s'&&e.st.sara>0){
      addSt(e,'sara',-1);pop(e,'お辞儀','deb');
      if(!e.st.sara){e.move={n:'皿が乾いた',stun:1,lbl:'乾',sd:'皿の水がこぼれて、次の行動ができない'};addSt(e,'vuln',2);pop(e,'皿が乾いた','deb')}
    }else if(e.fid==='kageonna'&&!stun){
      if(d.t==='a'){const v=vals(c),n=Math.max(4,typeof v[0]==='number'?v[0]:6);e.move={n:'影の刃',atk:n,copy:1}}
      else e.move={n:'影縛り',bind:1,weak:1};
    }else if(e.fid==='hakaisou'&&d.t==='p'){addSt(e,'str',2);pop(e,'破戒 力+2','buf')}
  }
}
function kzSaid(T,t){if(CUR&&!CUR.said.has(T.key)){CUR.said.add(T.key);pop(T,t,'blk')}}

/* ---- 攻撃を受ける前後 ---- */
// 攻撃の札の1撃：潜る・読まれた札・ひらり。true なら当たらない
function kzDodge(T){
  if(T.st.dive){pop(T,'潜っている','blk');return true}
  if(CUR&&CUR.miss.has(T.key)){kzSaid(T,'見切られた');return true}
  if(T.st.hirari){delete T.st.hirari;pop(T,'ひらり','blk');return true}
  return false;
}
// 1撃のダメージの増減：鵺の弱点・大百足の甲殻・がしゃどくろの上限・空高く
function kzHitMul(T,d){
  if(T.fid==='nue'){if(T.form==='saru'&&CUR&&CUR.d.tg==='e')d=Math.floor(d*1.5);else if(T.form==='tanuki'&&CUR&&CUR.d.tg==='all')d*=2}
  else if(T.fid==='oomukade')d=Math.max(0,d-2);
  else if(T.fid==='gasha')d=Math.min(20,d);
  if(T.st.sky)d=Math.floor(d/2);
  return bossMul(T,d,'hit');
}
const kzZapMul=(T,d)=>bossMul(T,T.fid==='nue'&&T.form==='tora'?d*2:d,'zap');
const kzThorns=T=>(T.st.thorns||0)+(T.fid==='nue'&&T.form==='hebi'?2:0);
// 受けたあと：溜めの崩し・天狗の鼻・一つ目小僧・化け狸の見破り・濡れ女が潜る支度
function kzHurt(T,d,src){
  T.dmgT=(T.dmgT||0)+d;
  if(T.hp<=0)return;
  const m=T.move;
  if(m&&m.brk&&T.dmgT>=m.brk){T.move={n:'転んだ',stun:1,lbl:'転',sd:'転んで、轢き潰すが不発になった'};addSt(T,'vuln',1);pop(T,'転んだ','deb')}
  if(src==='hit'){
    if(T.hide){delete T.hide;pop(T,'見破った','buf')}
    if(T.fid==='tengu'&&d>=12&&!T.nose){T.nose=1;delete T.st.str;T.move={n:'鼻が折れた',stun:1,lbl:'折',sd:'鼻を折られて、次の行動ができない'};pop(T,'鼻が折れた','deb')}
    if(T.fid==='hitotsume'){addSt(T,'mawari',1);if(T.st.mawari>=3&&!(T.move&&T.move.stun)){T.move={n:'目を回した',stun:1,lbl:'回',sd:'目を回して、次の行動ができない'};pop(T,'目を回した','deb')}}
  }
  if(T.fid==='nureonna'&&!T.dived&&T.hp*2<=T.max){T.dived=1;T.move={n:'水に潜る',dive:1};pop(T,'潜ろうとしている','buf')}
}
// 状態を受けるとき：読まれた札は覚に効かず、狂骨に毒は効かない。false なら与えない
function kzCanApply(T,k){
  if(CUR&&CUR.miss.has(T.key)){kzSaid(T,'見切られた');return false}
  if(k==='poison'&&T.fid==='kyoukotsu'){pop(T,'毒が効かない','blk');return false}
  return true;
}
// 妖怪の攻撃の上乗せ：鬼婆・般若・三匹の鎌鼬（tgt は見込みでは状態だけの写しのこともある）
function kzAtk(e,m,tgt){return kzAtk0(e,m,tgt)+gTaken(tgt)}
function kzAtk0(e,m,tgt){
  if(e.fid==='onibaba'){const u=tgt&&tgt.max?tgt:P;return u&&u.hp*2<=u.max?5:0}
  if(e.fid==='hannya'){const pc=tgt&&tgt.pc?tgt.pc:C;return pc?2*[...pc.draw,...pc.hand,...pc.disc].filter(c=>c.id==='kegare').length:0}
  if(/^itachi/.test(e.fid)&&CB&&['itachi1','itachi2','itachi3'].every(k=>foes().some(f=>f.fid===k)))return 1;
  return 0;
}

/* ---- 倒れるとき ---- */
function kzRevive(e){
  if(e.fid==='nekomata'&&!e.lives){e.lives=1;e.hp=Math.max(8,Math.round(e.max*.3));e.block=0;pop(e,'起き上がった','buf');anim(e,'act');return true}
  return false;
}
function killFoe(e){if(kzRevive(e))return false;onFoeDeath(e);return true}
// 倒れたとき：火車・犬神が反応し、野槌は札を吐き出し、骸骨は骨の山になり、鬼火は爆ぜる
function kzDeath(e){
  if(!CB)return;
  const live=foes().filter(f=>f!==e);
  for(const f of live){
    if(f.fid==='kasha'){const h=Math.min(10,f.max-f.hp);if(h)f.hp+=h;addSt(f,'str',2);pop(f,'亡骸をさらった','buf')}
    else if(f.fid==='inugami'){addSt(f,'str',2);pop(f,'怒り 力+2','buf')}
  }
  if(e.gulpC&&e.gulpC.length){
    if(!DRY){e.gulpC.forEach(g=>{const pl=PL[g.pi];if(pl&&pl.pc)pl.pc.disc.push(g.c)});toast(`${e.n}が丸呑みにした札を吐き出した`)}
    e.gulpC=[];
  }
  if(e.fid==='hone'&&!e.rebuilt&&live.length){e.rebuilt=1;e.pile=2}
  if(e.fid==='onibi'){
    const cur=P;
    for(const pl of DRY?[P]:PL.filter(alive)){if(!DRY)setActive(pl);playerHitFx(damage(P,4))}
    if(!DRY)setActive(cur);
    pop(e,'爆ぜた','dmg');
    live.forEach(f=>zap(f,4));
  }
  bossDeath(e);
}

/* ---- 手番の始めと終わり ---- */
// 全員が引いたあと：鬼火などのその手番の数え直し、唐傘のひらり、覚の読み
function kzTurnStart(first){
  if(!CB)return;
  CB.kzFirst=0;
  for(const e of foes()){
    e.dmgT=0;delete e.st.mawari;
    if(e.fid==='kasa')e.st.hirari=1;
  }
  const fc=first&&first.pc;
  if(fc&&foes().some(e=>e.fid==='satori')){
    const h=fc.hand.filter(c=>def(c).t!=='x'),a=h.filter(c=>def(c).t==='a').length;
    for(const e of foes())if(e.fid==='satori')e.yomi=e.move&&e.move.stun?null:(a>=h.length-a?'a':'s');
  }
  bossTurnStart();
}
// 各自が引いたあと：蜘蛛の糸・巻きつき
function kzPlStart(){
  [...C.draw,...C.disc,...C.exh].forEach(c=>{delete c.web});
  C.lim=0;gPlStart();
  if(P.st.ito){const cs=C.hand.filter(c=>def(c).t!=='x'&&!c.web);if(cs.length){pick(cs).web=1;pop(P,'糸がからんだ','deb')}delete P.st.ito}
  if(P.st.wrap){delete P.st.wrap;C.lim=3;P.st.wrapped=3}
}
// 妖怪の手番の始め（式神が動いたあと）：潜っていた妖怪が浮かぶ
function kzFoeStart(){for(const e of foes())if(e.st.dive)delete e.st.dive}
const kzKeepBlock=e=>e.fid==='yuki';
// 妖怪の手番の終わり：骨の山が組み直す（ほかの妖怪が残っていれば）
function kzFoeEnd(){
  if(!CB)return;
  bossFoeEnd();
  const up=[];
  for(const e of CB.foes){
    if(e.hp>0||!e.pile)continue;
    if(--e.pile>0||!foes().length)continue;
    e.hp=Math.ceil(e.max/2);e.block=0;e.st={...(FOES[e.fid].st||{})};e.t=0;e.move=FOES[e.fid].ai(e);up.push(e);
  }
  if(!up.length)return;
  if(!DRY)buildFoes();
  up.forEach(e=>{pop(e,'組み直した','buf');LOG.add(e,'組み直した')});
}

/* ---- 札の気：天邪鬼のあべこべと蜘蛛の糸 ---- */
const baseCost=c=>Math.max(0,(c.up&&def(c).cu!=null?def(c).cu:def(c).c)-(c.dc||0))+(c.web?1:0);
function costMod(c){
  if(!CB||!C||!c)return 0;
  let m=c.web?1:0;
  if(foes().some(e=>e.fid==='amanojaku')&&C.hand.includes(c)&&def(c).t!=='x'){
    const h=C.hand.filter(x=>def(x).t!=='x');
    if(h.length>=2){
      const w=h.map(baseCost);let hi=0,lo=0;
      w.forEach((v,i)=>{if(v>w[hi])hi=i;if(v<w[lo])lo=i});
      if(w[hi]!==w[lo]){if(h[hi]===c)m+=w[lo]-w[hi];else if(h[lo]===c)m+=w[hi]-w[lo]}
    }
  }
  return m;
}
