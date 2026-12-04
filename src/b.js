(()=>{
'use strict';
const $=id=>document.getElementById(id);
// ゲームの乱数は種つき（日替わりの山と再開で同じ展開を再現するため）。演出の乱数は Math.random のまま
let rngS=(Math.random()*4294967296)>>>0;
function R(){rngS=(rngS+0x6D2B79F5)>>>0;let t=rngS;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
const seedRng=s=>{rngS=s>>>0};
const rnd=n=>Math.floor(R()*n);
// DRY：札の見込みを写しの盤面で試算している最中（演出・記録・称号を止める）。pickN：ランダムな選択が起きた回数
let DRY=false,pickN=0;
const pick=a=>{pickN++;return a[rnd(a.length)]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sleep=ms=>new Promise(r=>setTimeout(r,ms/SPD));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const store={
  get(k,d){try{const v=localStorage.getItem('fuda-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem('fuda-'+k,JSON.stringify(v))}catch(e){}}
};
// 設定：fx 1=揺れと光を控えめ / big 1=文字を大きく / confirm 1=ターン終了の確認
// snd：音の大きさ 0なし〜3大
const OPT=Object.assign({fx:0,big:0,cvd:0,confirm:1,snd:2,buzz:1,onehand:0},store.get('opt',{}));
if(OPT.bgm==null)OPT.bgm=OPT.snd===0?0:2;
if(OPT.coach==null)OPT.coach=1;

/* 状態 */
const ST={
  str:{n:'力',c:'s-str',d:'攻撃のダメージがこの値だけ増える'},
  weak:{n:'弱',c:'s-weak',d:'与える攻撃ダメージが25%減る。手番の終わりに1減る'},
  vuln:{n:'脆',c:'s-vuln',d:'受ける攻撃ダメージが50%増える。手番の終わりに1減る'},
  poison:{n:'毒',c:'s-poi',d:'手番の開始時にこの値のダメージを受け、1減る'},
  armor:{n:'鎧',c:'s-arm',d:'ターン終了時にこの値の守りを得る'},
  insight:{n:'冴',c:'s-ins',d:'毎ターン、この枚数だけ多く引く'},
  venom:{n:'蛇',c:'s-poi',d:'ターン開始時、敵全体にこの値の毒を与える'},
  mushi:{n:'蟲',c:'s-poi',d:'毒を与えるとき、この値だけ多く与える'},
  shiki:{n:'式',c:'s-str',d:'ターン終了時（協力プレイでは全員が番を終えたとき）、ランダムな敵にこの値のダメージ'},
  kuyou:{n:'供',c:'s-ins',d:'札が消滅するたび、この枚数引く'},
  barricade:{n:'不動',c:'s-arm',d:'守りがターン開始時に消えない'},
  nextE:{n:'溜',c:'s-str',d:'次のターン開始時、気がこの値だけ増える'},
  thorns:{n:'棘',c:'s-vuln',d:'攻撃してきた相手にこの値のダメージを返す'},
  regen:{n:'再生',c:'s-poi',d:'手番の終わりにこの値だけ体力を回復する'},
  ritual:{n:'昂',c:'s-str',d:'手番の終わりに力がこの値だけ増える'},
  enrage:{n:'怒',c:'s-vuln',d:'あなたが技の札を使うたび、力がこの値だけ増える'},
  loot:{n:'盗',c:'s-str',d:'盗んだ金。逃げられる前に倒せば取り返せる'}
};
const TYPE={a:'攻撃',s:'技',p:'秘術',x:'呪い'};

/* 札 — t:a攻撃 s技 p秘術 x呪い / r:b初期 c並 u珍 r稀 x呪い / tg:e敵1体 all敵全体 s自分 / v:値 u:鍛えた後の値 cu:鍛えた後の気 / ex:使うと消滅 */
const CARDS={
  zan:{g:'斬',n:'斬撃',t:'a',r:'b',c:1,tg:'e',v:[6],u:[9],d:'{0}ダメージ。',sh:'撃{0}',fx:(v,T)=>hit(T,v[0])},
  rai:{g:'雷',n:'雷符',t:'a',r:'b',c:2,tg:'e',v:[8,2],u:[10,3],d:'{0}ダメージ。脆{1}を与える。',sh:'撃{0} 脆{1}',fx:(v,T)=>{hit(T,v[0]);apply(T,'vuln',v[1])}},
  mamori:{g:'護',n:'護符',t:'s',r:'b',c:1,tg:'s',v:[5],u:[8],d:'守り{0}を得る。',sh:'守{0}',fx:v=>gainBlock(v[0])},
  ren:{g:'連',n:'連撃',t:'a',r:'c',c:1,tg:'e',v:[5],u:[7],d:'{0}ダメージを2回。',sh:'撃{0}×2',fx:(v,T)=>{hit(T,v[0]);hit(T,v[0])}},
  nagi:{g:'薙',n:'薙ぎ払い',t:'a',r:'c',c:1,tg:'all',v:[7],u:[10],d:'敵全体に{0}ダメージ。',sh:'全{0}',fx:v=>hitAll(v[0])},
  totsu:{old:1,g:'突',n:'突き',t:'a',r:'c',c:0,tg:'e',v:[3],u:[5],d:'{0}ダメージ。1枚引く。',sh:'撃{0} 引1',fx:(v,T)=>{hit(T,v[0]);draw(1)}},
  dan:{g:'断',n:'一刀両断',t:'a',r:'c',c:2,tg:'e',v:[14],u:[19],d:'{0}ダメージ。',sh:'撃{0}',fx:(v,T)=>hit(T,v[0])},
  hari:{g:'針',n:'毒針',t:'a',r:'c',c:1,tg:'e',v:[3,4],u:[4,6],d:'{0}ダメージ。毒{1}を与える。',sh:'撃{0} 毒{1}',fx:(v,T)=>{hit(T,v[0]);apply(T,'poison',v[1])}},
  kinjutsu:{g:'禁',n:'禁術',t:'a',r:'c',c:0,tg:'e',v:[9],u:[12],d:'{0}ダメージ。捨て札に穢れを1枚加える。',sh:'撃{0} 穢+1',fx:(v,T)=>{hit(T,v[0]);C.disc.push(mk('kegare'))}},
  kabe:{g:'壁',n:'土壁',t:'s',r:'c',c:2,tg:'s',v:[12],u:[16],d:'守り{0}を得る。',sh:'守{0}',fx:v=>gainBlock(v[0])},
  sen:{old:1,g:'閃',n:'閃き',t:'s',r:'c',c:1,tg:'s',v:[4,1],u:[6,2],d:'守り{0}を得る。{1}枚引く。',sh:'守{0} 引{1}',fx:v=>{gainBlock(v[0]);draw(v[1])}},
  inori:{old:1,g:'祈',n:'祈祷',t:'s',r:'c',c:1,tg:'s',v:[2],u:[3],d:'{0}枚引く。',sh:'引{0}',fx:v=>draw(v[0])},
  kiri:{g:'霧',n:'朝霧',t:'s',r:'c',c:1,tg:'s',v:[3,1],u:[5,2],d:'守り{0}を得る。敵全体に弱{1}を与える。',sh:'守{0} 全弱{1}',fx:v=>{gainBlock(v[0]);foes().forEach(e=>apply(e,'weak',v[1]))}},
  kasumi:{g:'霞',n:'毒霞',t:'s',r:'c',c:1,tg:'all',v:[3],u:[5],d:'敵全体に毒{0}を与える。',sh:'全毒{0}',fx:v=>foes().forEach(e=>apply(e,'poison',v[0]))},
  kiai:{g:'喝',n:'気合',t:'s',r:'c',c:0,tg:'s',v:[2],u:[3],d:'このターンのみ力+{0}。1枚引く。',sh:'力+{0}/手 引1',fx:v=>{tempStr(v[0]);draw(1)}},
  nagashi:{g:'流',n:'受け流し',t:'s',r:'c',c:1,tg:'s',v:[6],u:[9],d:'守り{0}を得る。次のターン気+1。',sh:'守{0} 次気+1',fx:v=>{gainBlock(v[0]);addSt(P,'nextE',1)}},
  kiyome:{old:1,g:'清',n:'清め',t:'s',r:'c',c:0,tg:'s',v:[1],u:[2],d:'手札の使えない札をすべて消滅させる。{0}枚引く。',sh:'清 引{0}',fx:v=>{const xs=C.hand.filter(c=>def(c).t==='x');C.hand=C.hand.filter(c=>def(c).t!=='x');xs.forEach(exhaust);draw(v[0])}},
  homura:{g:'焔',n:'狐火',t:'a',r:'u',c:2,tg:'all',v:[7,1],u:[9,2],d:'敵全体に{0}ダメージ。弱{1}を与える。',sh:'全{0} 弱{1}',fx:v=>{hitAll(v[0]);foes().forEach(e=>apply(e,'weak',v[1]))}},
  kaeshi:{g:'返',n:'返し技',t:'a',r:'u',c:1,cu:0,tg:'e',v:[],u:[],d:'いまの守りと同じだけダメージ。',sh:'撃=守',fx:(v,T)=>hit(T,P.block)},
  arashi:{g:'嵐',n:'旋風',t:'a',r:'u',c:1,tg:'all',v:[3,3],u:[3,5],d:'ランダムな敵に{0}ダメージを{1}回。',sh:'乱{0}×{1}',fx:v=>{for(let i=0;i<v[1];i++){const f=foes();if(f.length)hit(pick(f),v[0])}}},
  hyaku:{g:'百',n:'百烈',t:'a',r:'u',c:1,tg:'e',v:[4],u:[6],d:'2ダメージを{0}回。力の効果は1回ごとに乗る。',sh:'撃2×{0}',fx:(v,T)=>{for(let i=0;i<v[0];i++)hit(T,2)}},
  kyuu:{g:'吸',n:'吸精',t:'a',r:'u',c:2,tg:'e',ex:1,v:[10,4],u:[13,6],d:'{0}ダメージ。体力を{1}回復。消滅。',sh:'撃{0} 癒{1}',fx:(v,T)=>{hit(T,v[0]);heal(v[1])}},
  gou:{g:'剛',n:'剛剣',t:'a',r:'u',c:2,tg:'e',v:[12],u:[14],d:'{0}ダメージ。力の効果を3倍で受ける。',sh:'撃{0} 力×3',fx:(v,T)=>hit(T,v[0],3)},
  kodoku:{g:'蠱',n:'蠱毒',t:'a',r:'u',c:1,cu:0,tg:'e',v:[],u:[],d:'敵の毒と同じだけダメージ（毒は減らない）。',sh:'撃=毒',fx:(v,T)=>{if(T)hit(T,T.st.poison||0)}},
  saisen:{g:'銭',n:'賽銭',t:'a',r:'u',c:2,tg:'e',v:[16,12],u:[20,16],d:'{0}ダメージ。これで倒すと金+{1}。',sh:'撃{0} 金{1}',fx:(v,T)=>{if(hit(T,v[0])){P.gold+=v[1];pop(P,'金+'+v[1],'buf')}}},
  noroi:{g:'呪',n:'呪詛',t:'s',r:'u',c:1,tg:'e',v:[6],u:[9],d:'毒{0}を与える。',sh:'毒{0}',fx:(v,T)=>apply(T,'poison',v[0])},
  baku:{old:1,g:'縛',n:'金縛り',t:'s',r:'u',c:1,tg:'e',v:[2],u:[3],d:'弱{0}と脆{0}を与える。',sh:'弱{0} 脆{0}',fx:(v,T)=>{apply(T,'weak',v[0]);apply(T,'vuln',v[0])}},
  shoku:{g:'蝕',n:'蝕み',t:'s',r:'u',c:1,tg:'e',v:[2],u:[3],d:'敵の毒を{0}倍にする。',sh:'毒×{0}',fx:(v,T)=>{const p=T&&T.st.poison;if(p){T.st.poison=p*v[0];pop(T,'毒'+T.st.poison,'deb')}}},
  ibuki:{g:'息',n:'息吹',t:'s',r:'u',c:0,tg:'s',ex:1,v:[1],u:[2],d:'気+{0}。1枚引く。消滅。',sh:'気+{0}',fx:v=>{C.energy+=v[0];draw(1)}},
  musubi:{g:'結',n:'結界',t:'s',r:'u',c:1,cu:0,tg:'s',v:[],u:[],d:'いまの守りを2倍にする。',sh:'守×2',fx:()=>gainBlock(P.block)},
  takiage:{old:1,g:'焚',n:'お焚き上げ',t:'s',r:'u',c:1,tg:'s',v:[5],u:[7],d:'手札の攻撃以外の札をすべて消滅させ、1枚につき守り{0}を得る。',sh:'焚 守{0}/枚',fx:v=>{const xs=C.hand.filter(c=>def(c).t!=='a');C.hand=C.hand.filter(c=>def(c).t==='a');xs.forEach(exhaust);gainBlock(v[0]*xs.length)}},
  chougou:{old:1,g:'調',n:'調合',t:'s',r:'u',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'ランダムな霊薬を1つ得る。消滅。',sh:'霊薬+1',fx:()=>{const k=gainPot();toast(k?`${POTS[k].n}を調合した`:'薬袋がいっぱいだ')}},
  chikara:{g:'力',n:'鬼神の力',t:'p',r:'u',c:1,tg:'s',v:[2],u:[3],d:'力+{0}。この戦闘のあいだ続く。',sh:'力+{0}',fx:v=>{addSt(P,'str',v[0]);pop(P,'力+'+v[0],'buf')}},
  yoroi:{g:'鎧',n:'金剛身',t:'p',r:'u',c:1,tg:'s',v:[3],u:[4],d:'毎ターン終了時に守り{0}を得る。',sh:'鎧{0}',fx:v=>{addSt(P,'armor',v[0]);pop(P,'鎧+'+v[0],'buf')}},
  mushi:{g:'蟲',n:'蟲使い',t:'p',r:'u',c:1,tg:'s',v:[2],u:[3],d:'毒を与えるとき、さらに{0}多く与える。',sh:'毒+{0}',fx:v=>{addSt(P,'mushi',v[0]);pop(P,'蟲+'+v[0],'buf')}},
  kuyou:{old:1,g:'供',n:'供養',t:'p',r:'u',c:2,cu:1,tg:'s',v:[],u:[],d:'札が消滅するたび1枚引く。',sh:'消滅で引1',fx:()=>{addSt(P,'kuyou',1);pop(P,'供+1','buf')}},
  mai:{g:'舞',n:'剣舞',t:'a',r:'r',c:1,tg:'e',v:[4,3],u:[5,4],d:'{0}ダメージ。このターン先に使った札1枚につき+{1}。',sh:'撃{0}+{1}/枚',fx:(v,T)=>hit(T,v[0]+v[1]*C.played)},
  metsu:{g:'滅',n:'破魔',t:'a',r:'r',c:3,tg:'e',v:[28],u:[36],d:'{0}ダメージ。',sh:'撃{0}',fx:(v,T)=>hit(T,v[0])},
  gouka:{g:'業',n:'業火',t:'a',r:'r',c:2,tg:'e',ex:1,v:[7],u:[10],d:'手札をすべて消滅させ、1枚につき{0}ダメージ。消滅。',sh:'撃{0}/枚',fx:(v,T)=>{const hs=C.hand;C.hand=[];hs.forEach(exhaust);for(let i=0;i<hs.length;i++)hit(T,v[0])}},
  ten:{g:'天',n:'天啓',t:'s',r:'r',c:1,tg:'s',ex:1,v:[3,2],u:[4,2],d:'{0}枚引く。気+{1}。消滅。',sh:'引{0} 気+{1}',fx:v=>{draw(v[0]);C.energy+=v[1]}},
  sae:{g:'冴',n:'明鏡止水',t:'p',r:'r',c:1,cu:0,tg:'s',v:[1],u:[1],d:'毎ターン{0}枚多く引く。',sh:'引+{0}',fx:v=>{addSt(P,'insight',v[0]);pop(P,'冴+'+v[0],'buf')}},
  hebi:{g:'蛇',n:'蛇神',t:'p',r:'r',c:2,tg:'s',v:[2],u:[3],d:'毎ターン開始時、敵全体に毒{0}を与える。',sh:'全毒{0}/手',fx:v=>{addSt(P,'venom',v[0]);pop(P,'蛇+'+v[0],'buf')}},
  fudou:{g:'不',n:'不動明王',t:'p',r:'r',c:3,cu:2,tg:'s',v:[],u:[],d:'守りがターン開始時に消えなくなる。',sh:'守り持越',fx:()=>{addSt(P,'barricade',1);pop(P,'不動','buf')}},
  shiki:{g:'式',n:'式神',t:'p',r:'r',c:2,tg:'s',v:[6],u:[9],d:'毎ターン終了時、ランダムな敵に{0}ダメージ。',sh:'式{0}/手',fx:v=>{addSt(P,'shiki',v[0]);pop(P,'式+'+v[0],'buf')}},
  kegare:{g:'穢',n:'穢れ',t:'x',r:'x',c:0,tg:'s',v:[],u:[],d:'使えない。ターン終了時に手札にあると体力-2。戦闘が終わると消える。',sh:'使用不可',fx:()=>{}},
  tatari:{g:'祟',n:'祟り',t:'x',r:'x',c:0,tg:'s',v:[],u:[],d:'使えない。デッキに残り続ける。',sh:'使用不可',fx:()=>{}}
};
