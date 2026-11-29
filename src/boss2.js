
/* ---------- 山の主の専用ギミック（伝説に沿った仕掛け） ----------
   酒呑童子：大盃の前に「神便鬼毒酒」が届く／九尾：玉藻前の化けの皮／大天狗：隠れ蓑／八岐大蛇：八つの首
   ぬらりひょん：居座り（霊薬を飲む）／大嶽丸：三明の剣／黄泉津大神：千引の岩と桃の実
   癖（kuse.js）と同じ仕組みに乗せる。授かりの札（sp）は報酬や図鑑の共通の札には出ない */
Object.assign(KZ,{
  shuten:{g:'酒',n:'神便鬼毒酒',d:'大盃で酒を呷る手番の前に、手札に「神便鬼毒酒」が届く。飲ませれば酔いつぶれて大盃は不発になり、脆1'},
  kyubi:{g:'化',n:'化けの皮',d:'はじめは玉藻前に化けていて、攻撃の札のダメージが半分。弱・脆・毒・惑を与えるとその数だけ化けの皮が剥がれ、手番ごとにも1剥がれる。剥がれきると正体を現して猛り狂う'},
  daitengu:{g:'蓑',n:'隠れ蓑',d:'烏天狗がいるあいだは隠れ蓑で姿を隠し、単体の札は烏天狗に向かう（全体攻撃・式神・毒は届く）'},
  orochi:{g:'首',n:'八つの首',d:'首が別々に襲ってくる。首を落とすと、手番の終わりに控えの首が1本ずつ生えてくる。胴を討てば首もすべて倒れる'},
  nurarihyon:{g:'茶',n:'居座り',d:'茶をすする手番に、あなたの霊薬を1つ勝手に飲んで体力16を回復する（霊薬がなければ8回復）'},
  ootakemaru:{g:'剣',n:'三明の剣',d:'体力が半分を切ると、三本の剣（大通連・小通連・顕明連）を放つ。剣が舞っているあいだ、大嶽丸の受けるダメージは半分'},
  yomotsu:{g:'岩',n:'千引の岩と桃',d:'前半は千引の岩に守られ、1ターンに受けるダメージに上限がある。黄泉醜女を倒すと「桃の実」が手に入る（黄泉の者すべてに10ダメージ。守りも岩も越える）'}
});
Object.assign(ST,{
  kawa:{n:'化',c:'s-ins',d:'化けの皮。攻撃の札のダメージが半分。弱・脆・毒・惑を与えるとその数だけ剥がれ、手番ごとにも1剥がれる。剥がれきると正体を現す'},
  kubi:{n:'首',c:'s-arm',d:'控えの首。首が落ちると、手番の終わりに控えから1本ずつ生えてくる'},
  ken:{n:'剣',c:'s-arm',d:'舞っている剣の数。剣が残っているあいだ、大嶽丸の受けるダメージは半分'},
  iwa:{n:'岩',c:'s-arm',d:'千引の岩。このターン、あとこれだけしかダメージが通らない（手番の始めに戻る）'}
});

/* ---- 授かりの札 ---- */
Object.assign(CARDS,{
  shinben:{g:'酒',n:'神便鬼毒酒',t:'s',r:'s',sp:1,tmp:1,ex:1,c:1,tg:'s',v:[],u:[],d:'酒呑童子に飲ませる。酔いつぶれて大盃は不発（次の行動ができない）、脆1。消滅。使わなければターンの終わりに消える。',sh:'酔わせる',
    fx:()=>{const e=foes().find(f=>f.fid==='shuten');if(!e)return;e.move={n:'酔いつぶれた',stun:1,lbl:'酔',sd:'神便鬼毒酒で酔いつぶれて、次の行動ができない'};addSt(e,'vuln',1);pop(e,'酔いつぶれた','deb')}},
  momo:{g:'桃',n:'桃の実',t:'s',r:'s',sp:1,ex:1,c:0,tg:'s',v:[10],u:[10],d:'黄泉の者すべてに{0}ダメージ（守りも千引の岩も越える）。消滅。',sh:'全{0}',
    fx:v=>{for(const e of foes()){if(!YOMI.has(e.fid))continue;fxHit(e,pierceDmg(e,v[0]));if(e.hp<=0)killFoe(e)}}}
});
const YOMI=new Set(['yomotsu','shikome']);

/* ---- 妖怪の書き換えと、首・剣 ---- */
FOES.shuten.hp=[150,150];
FOES.kyubi.hp=[120,120];
FOES.kyubi.st={kawa:3};
FOES.kyubi.ai=e=>{
  if(e.st.kawa&&e.t>0){addSt(e,'kawa',-1);if(!e.st.kawa)return kzReveal(e)}
  if(!e.ph)return [{n:'誘惑',weak:2,vuln:1},{n:'扇の一閃',atk:9},{n:'宮中の歌',curse:1,blk:10}][e.t%3];
  // 正体：（尾撃）→妖気→幻術→狐火→尾撃…。幻術は弱と守りだけ（以前は脆2で、力の上がった狐火の3連撃と
  // 続く尾撃に1.5倍が乗り、2手番で70〜90削られることがあった。並びを変える案も試したが、脆をなくすのが一番倒されにくかった）
  return [{n:'狐火',atk:6,x:3},{n:'尾撃',atk:18},{n:'妖気',str:2,poison:4},{n:'幻術',weak:2,blk:10}][e.p2++%4];
};
FOES.orochi.hp=[130,130];
FOES.orochi.st={kubi:5};
FOES.orochi.ai=e=>[{n:'とぐろを巻く',blk:14},{n:'八塩折の酒',strAll:1},{n:'尾の薙ぎ払い',atk:14}][e.t%3];
FOES.kubi={n:'大蛇の首',g:'首',hp:[22,24],minion:1,ai:e=>[{n:'牙',atk:5},{n:'毒の息',atk:3,poison:1},{n:'睨み',weak:1}][(e.t+parseInt(e.key.slice(1)))%3]};
{
  const a=FOES.nurarihyon.ai;
  FOES.nurarihyon.ai=e=>{const m=a(e);return m.n==='茶をすする'?{n:'茶をすする',blk:12,sip:1}:m};
}
FOES.ootakemaru.hp=[140,140];
FOES.ootakemaru.ai=e=>{
  if(!e.ph&&e.hp*2<=e.max){e.ph=1;e.p2=0;return {n:'三明の剣',say:'大嶽丸が三本の剣を放った',str:2,cleanse:1,summon:['tsuren','shotsuren','kenmyo']}}
  if(e.ph)return [{n:'鬼神の構え',blk:12,strAll:1},{n:'通力',atk:12,dispel:1},{n:'鬼神の剣',atk:7,x:2}][e.p2++%3];
  // 通力→鬼神の剣→鬼神の構え（はじめの手番に3連撃が来ないように）
  return [{n:'通力',atk:11,dispel:1},{n:'鬼神の剣',atk:6,x:3},{n:'鬼神の構え',blk:15,str:1}][e.t%3];
};
FOES.tsuren={n:'大通連',g:'剣',hp:[22,22],minion:1,ai:()=>({n:'大通連',atk:8,pierce:1})};
FOES.shotsuren={n:'小通連',g:'剣',hp:[18,18],minion:1,ai:()=>({n:'小通連',atk:3,x:2})};
FOES.kenmyo={n:'顕明連',g:'剣',hp:[20,20],minion:1,ai:()=>({n:'顕明連',atk:6,shred:8})};
const SWORDS=new Set(['tsuren','shotsuren','kenmyo']);
const swordsUp=()=>foes().filter(f=>SWORDS.has(f.fid)).length;

// 九尾が正体を現す（化けの皮が剥がれきったとき）。その場で次の行動も猛々しいものに
function kzReveal(e){
  delete e.st.kawa;e.ph=1;e.p2=0;e.n='九尾';e.g='狐';addSt(e,'str',2);
  const m={n:'尾撃',atk:18};e.p2=2;
  pop(e,'正体を現した','buf');
  if(!DRY){LOG.add(e,'正体を現した');FX.banner('正体を現した','foe','玉藻前は九尾の狐だった');buildFoes();render()}
  return m;
}
// 化けの皮：弱・脆・毒・惑を与えるたびに剥がれる
function kzApplied(T,k,n){
  if(T.fid!=='kyubi'||!T.st.kawa||!['weak','vuln','poison','confuse'].includes(k))return;
  addSt(T,'kawa',-n);
  if(!T.st.kawa)T.move=kzReveal(T);
}
// 千引の岩：前半は1ターンに受けるダメージに上限
const iwaCap=()=>Math.round(50*((CB&&CB.mul)||1));
function iwaLeft(T){return T.fid==='yomotsu'&&!T.ph?Math.max(0,iwaCap()-(T.dmgT||0)):Infinity}
// 山の主のぶんのダメージの増減（kzHitMul・kzZapMul から）
function bossMul(T,d,src){
  if(T.fid==='kyubi'&&T.st.kawa&&src==='hit')d=Math.floor(d/2);
  if(T.fid==='ootakemaru'&&swordsUp())d=Math.floor(d/2);
  const left=iwaLeft(T);
  if(d>left){d=left;pop(T,'岩に阻まれた','blk')}
  return d;
}
// 戦闘の始め：九尾は玉藻前の姿、八岐大蛇は首を3本
function kzCombatStart(){
  for(const e of CB.foes){
    if(e.fid==='kyubi'&&e.st.kawa){e.n='玉藻前';e.g='玉'}
    if(e.fid==='orochi')summon(['kubi','kubi','kubi']);
  }
}
// 手番の始め：酒呑童子が大盃を呷ろうとしていれば、神便鬼毒酒が届く
function bossTurnStart(){
  const s=foes().find(e=>e.fid==='shuten'&&e.move&&e.move.n==='大盃');
  if(!s)return;
  let n=0;
  for(const pl of PL){if(!alive(pl)||!pl.pc||pl.pc.hand.length>=10)continue;pl.pc.hand.push(mk('shinben'));n++}
  if(n&&!DRY)toast('神便鬼毒酒が手札に届いた');
}
// 妖怪の手番の終わり：八岐大蛇の首が生える
function bossFoeEnd(){
  const o=foes().find(e=>e.fid==='orochi');
  if(o&&o.st.kubi&&foes().filter(f=>f.fid==='kubi').length<3){addSt(o,'kubi',-1);summon(['kubi']);pop(o,'首が生えた','buf')}
}
// 倒れたとき：八岐大蛇の胴なら首も倒れる。黄泉醜女なら桃の実
function bossDeath(e){
  if(e.fid==='orochi')for(const f of foes())if(f.fid==='kubi'&&f!==e){f.hp=0;onFoeDeath(f)}
  if(e.fid==='shikome'&&foes().some(f=>f.fid==='yomotsu')){
    // 倒した人の手札へ（先読みの写しでは写しの手札へ）
    const pl=DRY||alive(P)?P:PL.find(alive);if(!pl||!pl.pc)return;
    const c=mk('momo');(pl.pc.hand.length<10?pl.pc.hand:pl.pc.disc).push(c);
    pop(pl,'桃の実','buf');if(!DRY)seen('card','momo');
  }
}
// ぬらりひょんの茶：霊薬を1つ勝手に飲む
function nuraSip(e){
  const pls=PL.filter(pl=>alive(pl)&&pl.pots&&pl.pots.length);
  if(pls.length){
    const pl=pick(pls),i=rnd(pl.pots.length),k=pl.pots[i];pl.pots.splice(i,1);
    const h=Math.min(16,e.max-e.hp);e.hp+=h;pop(e,'+'+h,'heal');pop(pl,`${POTS[k].n}を飲まれた`,'deb');
    if(!DRY){LOG.add(e,`${POTS[k].n}を飲んだ`);renderHUD()}
  }else{const h=Math.min(8,e.max-e.hp);e.hp+=h;pop(e,'+'+h,'heal')}
}
// 状態の札に出す、山の主の様子（剣の数・岩の残り）
function bossSts(u){
  if(!CB||PL.includes(u))return '';
  if(u.fid==='ootakemaru'){const n=swordsUp();return n?stChip('ken',n):''}
  if(u.fid==='yomotsu'&&!u.ph)return stChip('iwa',iwaLeft(u));
  return '';
}
