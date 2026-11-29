
/* ---------- 妖狐：妖力をためて九尾の姿に化ける主人公 ----------
   妖力：人の姿で札を使うたび1たまる（最大10）。札の効果でもたまる。10で「化ける」が押せる。
   九尾の姿（4ターン、化けたターンを含む）：攻撃の札のダメージ+4、毎ターン1枚多く引く。
     化けているあいだは、札を使っても妖力はたまらない（札の効果ではたまるので、解けてすぐ化け直すこともできる）。
   惑：妖怪の次の攻撃が、ほかの妖怪に向かう（1体だけなら自分を打つ）。その攻撃に伴う呪いも外れる */
const YK_MAX=10,BAKE_T=4,BAKE_ATK=4,BAKE_BLK=6;
Object.assign(ST,{
  youki:{n:'妖',c:'s-weak',d:'人の姿で札を使うたび1たまる（最大10）。10たまると「化ける」で九尾の姿になれる'},
  bake:{n:'尾',c:'s-str',d:`九尾の姿（残りのターン数）。化けたとき守り+${BAKE_BLK}。攻撃の札のダメージ+${BAKE_ATK}、毎ターン1枚多く引く。このあいだは札を使っても妖力がたまらない`},
  confuse:{n:'惑',c:'s-weak',d:'次に攻撃するとき、狙いがそれてほかの妖怪を打つ（1体だけなら自分を打つ）。その攻撃に伴う呪いも外れる'},
  longbake:{n:'解',c:'s-str',d:'九尾の姿でいられるターンが、この値だけ長くなる'},
  sennen:{n:'年',c:'s-weak',d:'ターン開始時、妖力がこの値だけたまる'},
  bakeE:{n:'艶',c:'s-str',d:'化けたとき、また九尾の姿で手番を始めるたび、気がこの値だけ増える'},
  keikoku:{n:'傾',c:'s-weak',d:'化けるたび、敵全体に惑をこの値だけ与える'}
});
const isFox=()=>!!(P&&P.ch==='yoko');
// 妖力を足す。quiet は数字を浮かべない（札を使ったときの自然なたまり）
function addYouki(n,quiet){
  if(!n||!P||P.hp<=0)return 0;
  const a=P.st.youki||0,b=Math.min(YK_MAX,a+n);
  if(b===a)return 0;
  P.st.youki=b;
  if(!quiet)pop(P,'妖力+'+(b-a),'buf');
  if(b>=YK_MAX&&a<YK_MAX&&!P.st.bake&&!DRY){
    SFX.play('full');
    const k=store.get('foxtip',0);if(k<3){store.set('foxtip',k+1);toast('妖力が満ちた。「化ける」で九尾の姿になれる')}
  }
  return b-a;
}
function spendYouki(n){
  const a=P.st.youki||0,k=Math.min(a,n);
  if(k){if(a-k)P.st.youki=a-k;else delete P.st.youki;pop(P,'妖力-'+k,'deb')}
  return k;
}
const canBake=()=>!!(C&&CB&&!busy&&!C.done&&CB.phase==='me'&&P.hp>0&&!P.st.bake&&(P.st.youki||0)>=YK_MAX);
// 化ける：妖力10をすべて使って九尾の姿に
async function bakeru(){
  if(!canBake())return;
  busy=true;C.sel=null;C.info=null;C.pot=null;endArmT=0;
  delete P.st.youki;
  P.st.bake=BAKE_T+(P.st.longbake||0);
  C.bakeN=(C.bakeN||0)+1;if(C.bakeN>=3)achieve('bake3');
  const s=rs();if(s)s.bake=(s.bake||0)+1;bump(STATS.ch,P.ch,'bake');saveStats();
  LOG.begin(who()+'化ける');
  SFX.play('bake');foxFx();render();
  await FX.banner('九尾の姿','fox',`守り+${BAKE_BLK} ・ 攻撃+${BAKE_ATK} ・ 引く札+1 ・ ${P.st.bake}ターン`);
  gainBlock(BAKE_BLK);
  if(P.st.bakeE){C.energy+=P.st.bakeE;pop(P,'気+'+P.st.bakeE,'buf')}
  if(P.st.keikoku)foes().forEach(e=>apply(e,'confuse',P.st.keikoku));
  if(has('andon'))foes().forEach(e=>zap(e,6));
  LOG.end();
  busy=false;render();
  // 狐火の行灯で倒しきったときの勝ちも、ここで確かめる
  await afterAction();
}
// 化けたときの光：金と藤色の狐火が立ち昇る
function foxFx(){
  if(DRY)return;
  anim(P,'bakein');
  const p=FX.center(P);if(!p)return;
  FX.ring(p.x,p.y,FX.K.kinHi,130,6);FX.ring(p.x,p.y,FX.K.fuji,90,4,140);
  FX.rise(p.x,p.y,FX.K.kinHi,12,'glow',p.w*.4);FX.rise(p.x,p.y,FX.K.fuji,10,'glow',p.w*.3);
}
// 惑わされた妖怪の攻撃：ほかの妖怪を1体選んで打つ（いなければ自分）。守りは効き、力・弱・脆も乗る
async function foxStrike(e,m){
  const others=foes().filter(f=>f!==e),T=others.length?pick(others):e,n=m.x||1;
  for(let i=0;i<n;i++){
    if(e.hp<=0||T.hp<=0)break;
    const d=dmgCalc(atkB(m)+e.ab,e,T),r=m.pierce?pierceDmg(T,d):damage(T,d);
    fxHit(T,r);
    if(T.hp<=0){if(killFoe(T))achieve('doushi');render();break}
    render();
    if(n>1)await sleep(180);
  }
}
// 自分の枠の妖力ゲージと「化ける」
function renderFox(){
  const row=$('meFox'),on=isFox()||!!P.st.youki||!!P.st.bake;
  row.hidden=!on;$('me').classList.toggle('bake',!!P.st.bake);
  if(!on)return;
  const y=P.st.youki||0,b=P.st.bake||0,bar=$('foxBar');
  if(bar.children.length!==YK_MAX)bar.innerHTML='<i></i>'.repeat(YK_MAX);
  [...bar.children].forEach((x,i)=>x.classList.toggle('on',i<y));
  bar.classList.toggle('full',y>=YK_MAX);
  const ready=y>=YK_MAX&&!b&&CB&&CB.phase==='me'&&!C.done&&P.hp>0;
  const bt=$('bakeBtn');bt.hidden=!ready;bt.disabled=busy;
  $('foxT').hidden=!!ready;
  $('foxT').innerHTML=b?`<b>九尾</b> 残り<b>${b}</b>ターン`:`妖力 <b>${y}</b>/${YK_MAX}`;
  row.setAttribute('aria-label',b?`九尾の姿、残り${b}ターン、妖力${y}`:`妖力${y}/${YK_MAX}`);
}
function foxTip(){
  openPanel({title:'妖力と九尾の姿',cls:'tip',html:`<ul class="gloss"><li><b>妖力</b>${ST.youki.d}。札の効果でもたまる</li><li><b>九尾の姿</b>化けたターンを含めて${BAKE_T}ターン。化けたとき守り+${BAKE_BLK}、攻撃の札のダメージ+${BAKE_ATK}、毎ターン1枚多く引く。解けたら、また妖力をためて化けられる</li><li><b>惑</b>${ST.confuse.d}</li></ul>`});
}

/* ---- 妖狐の専用札（並11・珍9・稀5。狐火は共通から移す） ---- */
Object.assign(CARDS,{
  konoha:{g:'葉',n:'木の葉隠れ',t:'s',r:'c',ch:'yoko',c:1,tg:'s',v:[7,1],u:[9,2],d:'守り{0}を得る。妖力+{1}。',sh:'守{0} 妖+{1}',fx:v=>{gainBlock(v[0]);addYouki(v[1])}},
  kitsunezume:{g:'爪',n:'狐の爪',t:'a',r:'c',ch:'yoko',c:1,tg:'e',v:[6],u:[8],d:'{0}ダメージ。九尾の姿なら2回。',sh:'撃{0} 九尾×2',fx:(v,T)=>{T=T1(T);hit(T,v[0]);if(P.st.bake&&T&&T.hp>0)hit(T,v[0])}},
  houju:{g:'光',n:'宝珠の光',t:'s',r:'c',ch:'yoko',c:0,tg:'s',v:[2],u:[3],d:'妖力+{0}。',sh:'妖+{0}',fx:v=>addYouki(v[0])},
  rinka:{g:'燐',n:'燐火',t:'a',r:'c',ch:'yoko',c:1,tg:'all',v:[4,1],u:[6,1],d:'敵全体に{0}ダメージ。妖力+{1}。',sh:'全{0} 妖+{1}',fx:v=>{hitAll(v[0]);addYouki(v[1])}},
  uzu:{g:'渦',n:'狐火の渦',t:'a',r:'c',ch:'yoko',c:2,tg:'all',v:[7,3],u:[10,4],d:'敵全体に{0}ダメージ。九尾の姿なら+{1}。',sh:'全{0} 九尾+{1}',fx:v=>hitAll(v[0]+(P.st.bake?v[1]:0))},
  tenkiame:{g:'雨',n:'天気雨',t:'s',r:'c',ch:'yoko',c:1,tg:'s',v:[4,1],u:[6,2],d:'守り{0}を得る。敵全体に弱{1}を与える。',sh:'守{0} 全弱{1}',fx:v=>{gainBlock(v[0]);foes().forEach(e=>apply(e,'weak',v[1]))}},
  konnaku:{g:'鳴',n:'コンと鳴く',t:'s',r:'c',ch:'yoko',c:0,tg:'e',v:[1],u:[2],d:'弱{0}を与える。九尾の姿なら脆{0}も与える。',sh:'弱{0} 九尾脆{0}',fx:(v,T)=>{T=T1(T);apply(T,'weak',v[0]);if(P.st.bake)apply(T,'vuln',v[0])}},
  aburaage:{g:'揚',n:'油揚げ',t:'s',r:'c',ch:'yoko',c:1,tg:'s',ex:1,v:[5,2],u:[7,3],d:'体力を{0}回復する。妖力+{1}。消滅。',sh:'癒{0} 妖+{1}',fx:v=>{heal(v[0]);addYouki(v[1])}},
  kitsunetobi:{g:'跳',n:'狐跳び',t:'a',r:'c',ch:'yoko',c:1,tg:'e',v:[6],u:[9],d:'{0}ダメージ。1枚引く。',sh:'撃{0} 引1',fx:(v,T)=>{hit(T,v[0]);draw(1)}},
  shippo:{g:'房',n:'尻尾の守り',t:'s',r:'c',ch:'yoko',c:1,tg:'s',v:[6,2],u:[7,3],d:'守り{0}を得る。このターン先に使った札1枚につき+{1}。',sh:'守{0}+{1}/枚',fx:v=>gainBlock(v[0]+v[1]*C.played)},
  kitsunetsuki:{g:'憑',n:'狐憑き',t:'a',r:'c',ch:'yoko',c:1,tg:'e',v:[7,1],u:[9,2],d:'{0}ダメージ。妖力+{1}。',sh:'撃{0} 妖+{1}',fx:(v,T)=>{hit(T,v[0]);addYouki(v[1])}},

  henge:{g:'変',n:'変化の術',t:'s',r:'u',ch:'yoko',c:1,cu:0,tg:'s',ex:1,v:[5],u:[5],d:'妖力+{0}。消滅。',sh:'妖+{0}',fx:v=>addYouki(v[0])},
  youen:{g:'艶',n:'妖艶',t:'p',r:'u',ch:'yoko',c:1,cu:0,tg:'s',v:[],u:[],d:'妖力+3。化けたとき、また九尾の姿で手番を始めるたび、気+1。',sh:'妖+3 化中気+1',fx:()=>{addSt(P,'bakeE',1);pop(P,'艶+1','buf');addYouki(3)}},
  bakenokawa:{g:'皮',n:'化けの皮',t:'s',r:'u',ch:'yoko',c:1,tg:'s',v:[8],u:[11],d:'守り{0}を得る。九尾の姿なら、残りが1ターン延びる。',sh:'守{0} 九尾延長',fx:v=>{gainBlock(v[0]);if(P.st.bake){P.st.bake++;pop(P,'九尾+1ターン','buf')}}},
  shaku:{g:'灼',n:'狐火の舞',t:'a',r:'u',ch:'yoko',c:1,tg:'all',v:[5],u:[7],d:'敵全体に{0}ダメージ。妖力が3以上なら、3使ってもう一度。',sh:'全{0} 妖3で×2',fx:v=>{hitAll(v[0]);if((P.st.youki||0)>=3&&foes().length){spendYouki(3);hitAll(v[0])}}},
  bakasu:{g:'化',n:'化かす',t:'s',r:'u',ch:'yoko',c:1,cu:0,tg:'e',ex:1,v:[1],u:[1],d:'惑{0}を与える（次の攻撃がほかの妖怪に向かう。1体だけなら自分を打つ）。消滅。',sh:'惑{0}',fx:(v,T)=>apply(T1(T),'confuse',v[0])},
  genjutsu:{g:'幻',n:'幻術',t:'s',r:'u',ch:'yoko',c:2,cu:1,tg:'s',v:[7],u:[9],d:'守り{0}を得る。九尾の姿なら加護1も得る（次に受ける攻撃のダメージを0にする）。',sh:'守{0} 九尾加護1',fx:v=>{gainBlock(v[0]);if(P.st.bake){addSt(P,'buffer',1);pop(P,'加護+1','buf')}}},
  inarizushi:{g:'寿',n:'稲荷寿司',t:'s',r:'u',ch:'yoko',c:1,tg:'s',v:[2,2],u:[3,2],d:'{0}枚引く。妖力+{1}。九尾の姿なら1枚多く引く。',sh:'引{0} 妖+{1}',fx:v=>{draw(v[0]+(P.st.bake?1:0));if(isFox())addYouki(v[1])}},
  bakekurabe:{g:'比',n:'化け比べ',t:'a',r:'u',ch:'yoko',c:2,tg:'e',v:[8],u:[11],d:'{0}ダメージ。弱か惑のある敵には2倍。',sh:'撃{0} 弱惑×2',fx:(v,T)=>{T=T1(T);if(T)hit(T,T.st.weak||T.st.confuse?v[0]*2:v[0])}},

  kaihou:{g:'解',n:'九尾解放',t:'p',r:'r',ch:'yoko',c:2,cu:1,tg:'s',v:[2],u:[2],d:'九尾の姿でいられるターンが{0}長くなる。いま化けていれば、それも延びる。',sh:'九尾+{0}ターン',fx:v=>{addSt(P,'longbake',v[0]);if(P.st.bake)P.st.bake+=v[0];pop(P,'解+'+v[0],'buf')}},
  sesshouseki:{g:'石',n:'殺生石',t:'a',r:'r',ch:'yoko',c:2,tg:'e',v:[8,3],u:[10,4],d:'{0}ダメージ。妖力をすべて使い、1につき+{1}。',sh:'撃{0}+{1}/妖',fx:(v,T)=>{const k=spendYouki(99);hit(T,v[0]+v[1]*k)}},
  kouen:{g:'劫',n:'劫火',t:'a',r:'r',ch:'yoko',c:1,tg:'all',ex:1,v:[2],u:[3],d:'妖力をすべて使い、敵全体に1につき{0}ダメージ（力は乗らない）。消滅。',sh:'全{0}/妖',fx:v=>{const k=spendYouki(99);if(k)foes().forEach(e=>zap(e,k*v[0]));else pop(P,'妖力がない','deb')}},
  keikoku:{g:'傾',n:'傾国',t:'p',r:'r',ch:'yoko',c:2,cu:1,tg:'s',v:[2],u:[2],d:'化けるたび、敵全体に惑{0}を与える。',sh:'化けで全惑{0}',fx:v=>{addSt(P,'keikoku',v[0]);pop(P,'傾国','buf')}},
  sennen:{g:'年',n:'千年狐',t:'p',r:'r',ch:'yoko',c:2,tg:'s',v:[2],u:[3],d:'毎ターン開始時、妖力+{0}。',sh:'毎手 妖+{0}',fx:v=>{addSt(P,'sennen',v[0]);pop(P,'年+'+v[0],'buf')}}
});
CARDS.homura.ch='yoko';
RELICS.hoju={g:'珠',n:'狐の宝珠',d:'戦闘開始時、妖力+5（妖力は札を使うたびたまり、10で九尾の姿に化けられる）。',start:1};
CHARS.yoko={n:'妖狐',g:'狐',hp:72,relic:'hoju',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','konoha','kitsunezume'],d:'妖力をためて九尾の姿に化け、一気に攻め立てる。化かして妖怪どうしを争わせるのも得意。専用の札は狐の爪・化かす・殺生石など。'};
TITLES.push(['bake3','千変万化','1回の戦闘で3回化ける'],['doushi','同士討ち','惑わせた妖怪の攻撃で妖怪を倒す']);
{const t=TITLES.find(x=>x[0]==='allchars');if(t)t[1]='四者四様'}
