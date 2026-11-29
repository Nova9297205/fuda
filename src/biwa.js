
/* ---------- 琵琶法師：札を出す順番で一節を奏でる主人公（後から解放） ----------
   譜：攻（攻撃）と技（それ以外）の3音の並び。譜の次の音に合う札を出すと1音進む（秘術の札と「どの音にもなる」札は何にでも合う）。
   合わない札を出すと調子が外れ、譜は1音戻る（段階1で「始めから」をやわらげた）。進み具合はターンをまたいで残る。
   3音そろうと「一節」：敵全体にダメージと守り。譜は新しくなる */
const FU_LEN=3,PHR_DMG=6,PHR_BLK=6;
Object.assign(ST,{
  gen:{n:'弦',c:'s-str',d:'一節のダメージと守りがこの値だけ増える'},
  utaE:{n:'歌',c:'s-ins',d:'一節を奏でるたび、気がこの値だけ増える'},
  heikyoku:{n:'平',c:'s-str',d:'一節の効果が2倍になる'},
  zankyou:{n:'響',c:'s-ins',d:'一節を奏でるたび、敵全体にこの値の弱を与える'},
  meishu:{n:'名',c:'s-ins',d:'新しくなる譜が2音になる'}
});
const isBiwa=()=>!!(P&&P.ch==='biwa');
const fuLen=()=>P&&P.st&&P.st.meishu?FU_LEN-1:FU_LEN;
const newFu=()=>[...Array(fuLen())].map(()=>R()<.5?'a':'s');
const noteOf=d=>d.t==='a'?'a':'s';
const NOTE={a:'攻',s:'技'};
// その札をいま出すと譜に合うか
function onBeat(c){
  if(!isBiwa()||!C||!C.fu)return false;
  const d=def(c);if(d.t==='x')return false;
  return !!(d.wild||d.t==='p'||noteOf(d)===C.fu[C.fuI||0]);
}
const fitsNext=c=>{const d=def(c);if(d.t==='x')return false;const n=(C.fu||[])[C.fuI||0];return !!(d.wild||d.t==='p'||!n||noteOf(d)===n)};
const phrDmg=()=>PHR_DMG+(P.st.gen||0),phrBlk=()=>PHR_BLK+(P.st.gen||0);
// 一節を奏でる（いまの譜は新しくなる）
function phrase(){
  const k=P.st.heikyoku?2:1;
  for(let i=0;i<k;i++){foes().forEach(e=>zap(e,phrDmg()));gainBlock(phrBlk())}
  if(P.st.zankyou)foes().forEach(e=>apply(e,'weak',P.st.zankyou));
  C.phrN=(C.phrN||0)+1;
  C.phrTN=(C.phrTurn===CB.turn?(C.phrTN||0):0)+1;C.phrTurn=CB.turn;
  if(C.phrTN>=2)achieve('ikkyoku2');if(C.phrN>=5)achieve('heike5');
  if(P.st.utaE){C.energy+=P.st.utaE;pop(P,'気+'+P.st.utaE,'buf')}
  if(has('furubiwa'))draw(1);
  if(has('kesa'))heal(1);
  pop(P,'一節','buf');
  if(!DRY){SFX.play('full');biwaFx()}
  C.fu=newFu();C.fuI=0;
  if(has('kotodama')&&!C.kotodama){C.kotodama=1;phrase()}
}
// 譜を進める（n 音）。そろえば一節
function fuStep(n){
  if(!C.fu){C.fu=newFu();C.fuI=0}
  for(let i=0;i<n;i++){C.fuI=(C.fuI||0)+1;if(C.fuI>=C.fu.length){phrase();break}}
}
function biwaFx(){const p=FX.center(P);if(!p)return;FX.ring(p.x,p.y,FX.K.kinHi,120,5);FX.rise(p.x,p.y,FX.K.fuji,8,'glow',p.w*.35)}
// 札を使ったあと（gAfter から）：合えば進み、外れれば1音戻る
function biwaAfter(c,d,cur){
  if(!isBiwa()||d.t==='x')return;
  if(!C.fu){C.fu=newFu();C.fuI=0}
  if(cur&&cur.onbeat){fuStep(d.dbl?2:1);if(C.fuI)pop(P,'♪','buf')}
  else{const was=C.fuI||0;if(was){C.fuI=was-1;pop(P,'調子外れ','deb')}}
}
function biwaHTML(){
  const fu=C.fu||[],i=C.fuI||0;
  return `<span class="flb" aria-hidden="true">琵</span><div class="fu">${fu.map((n,k)=>`<span class="note${k<i?' done':k===i?' next':''}">${NOTE[n]}</span>`).join('<i>›</i>')}</div><span class="ftx">一節 全<b>${phrDmg()}</b>・守<b>${phrBlk()}</b></span>`;
}
function biwaTip(){
  openPanel({title:'譜と一節',cls:'tip',html:`<ul class="gloss"><li><b>譜</b>攻（攻撃の札）と技（それ以外の札）の${FU_LEN}音の並び。次の音に合う札を出すと1音進む。光っている札が合う札</li><li><b>どの音にもなる</b>秘術の札と、撥などの一部の札は、どの音にも合う</li><li><b>調子外れ</b>合わない札を出すと、譜は1音戻る。進み具合はターンをまたいで残る</li><li><b>一節</b>${FU_LEN}音そろうと奏でる。敵全体に${PHR_DMG}ダメージと守り${PHR_BLK}（弦で増える）。譜は新しくなる</li></ul>`});
}

/* ---- 札（並7・珍6・稀4） ---- */
const ifBeat=()=>!!(CUR&&CUR.onbeat);
Object.assign(CARDS,{
  bachi:{g:'撥',n:'撥',t:'a',r:'c',ch:'biwa',c:1,tg:'e',wild:1,v:[7],u:[10],d:'{0}ダメージ。譜のどの音にもなる。',sh:'撃{0} 万能',fx:(v,T)=>hit(T1(T),v[0])},
  kanenokoe:{g:'鐘',n:'鐘の声',t:'s',r:'c',ch:'biwa',c:1,tg:'s',dbl:1,v:[7],u:[10],d:'守り{0}を得る。譜に合っていれば2音進む。',sh:'守{0} 2音',fx:v=>gainBlock(v[0])},
  nagare:{g:'流',n:'流れ弾き',t:'a',r:'c',ch:'biwa',c:1,tg:'e',v:[6,4],u:[8,5],d:'{0}ダメージ。譜に合っていれば+{1}。',sh:'撃{0} 合+{1}',fx:(v,T)=>hit(T1(T),v[0]+(ifBeat()?v[1]:0))},
  katari:{g:'語',n:'弾き語り',t:'s',r:'c',ch:'biwa',c:1,tg:'s',v:[6],u:[9],d:'守り{0}を得る。譜に合っていれば1枚引く。',sh:'守{0} 合で引1',fx:v=>{gainBlock(v[0]);if(ifBeat())draw(1)}},
  shogyo:{g:'無',n:'諸行無常',t:'a',r:'c',ch:'biwa',c:1,tg:'all',v:[4,3],u:[6,4],d:'敵全体に{0}ダメージ。譜に合っていれば+{1}。',sh:'全{0} 合+{1}',fx:v=>hitAll(v[0]+(ifBeat()?v[1]:0))},
  tsumabiki:{g:'爪',n:'爪弾き',t:'a',r:'c',ch:'biwa',c:0,tg:'e',v:[4],u:[6],d:'{0}ダメージ。',sh:'撃{0}',fx:(v,T)=>hit(T1(T),v[0])},
  hayabiki:{g:'早',n:'早弾き',t:'s',r:'c',ch:'biwa',c:0,tg:'s',v:[1],u:[2],d:'{0}枚引く。譜に合っていれば、さらに1枚。',sh:'引{0} 合+1',fx:v=>draw(v[0]+(ifBeat()?1:0))},
  gen:{g:'弦',n:'琵琶の弦',t:'p',r:'u',ch:'biwa',c:1,tg:'s',v:[3],u:[4],d:'一節のダメージと守り+{0}。',sh:'一節+{0}',fx:v=>{addSt(P,'gen',v[0]);pop(P,'弦+'+v[0],'buf')}},
  dannoura:{g:'壇',n:'壇ノ浦',t:'a',r:'u',ch:'biwa',c:2,tg:'all',v:[8],u:[11],d:'敵全体に{0}ダメージ。このターンに一節を奏でていれば2回。',sh:'全{0} 一節で×2',fx:v=>{hitAll(v[0]);if(C.phrTurn===CB.turn)hitAll(v[0])}},
  kakikae:{g:'改',n:'譜の書き換え',t:'s',r:'u',ch:'biwa',c:0,tg:'s',v:[1],u:[2],d:'譜の残りの音を新しくする（進んだところはそのまま）。{0}枚引く。',sh:'新しい譜 引{0}',fx:v=>{if(C.fu){const nf=newFu();C.fu=C.fu.map((n,i)=>i<(C.fuI||0)?n:nf[i])}draw(v[0])}},
  seija:{g:'衰',n:'盛者必衰',t:'a',r:'u',ch:'biwa',c:1,tg:'e',v:[7],u:[10],d:'{0}ダメージ。相手の体力が半分以下なら2倍。',sh:'撃{0} 半分で×2',fx:(v,T)=>{T=T1(T);if(T)hit(T,T.hp*2<=T.max?v[0]*2:v[0])}},
  miminashi:{g:'耳',n:'耳なし芳一',t:'s',r:'u',ch:'biwa',c:2,tg:'s',ex:1,v:[8],u:[12],d:'守り{0}を得る。加護1（次に受ける攻撃1回を防ぐ）。消滅。',sh:'守{0} 加護1',fx:v=>{gainBlock(v[0]);addSt(P,'buffer',1);pop(P,'加護+1','buf')}},
  ikkyoku:{g:'曲',n:'一曲',t:'s',r:'u',ch:'biwa',c:1,cu:0,tg:'s',wild:1,dbl:1,v:[],u:[],d:'譜を2音進める（どの音にもなる）。1枚引く。',sh:'2音進む 引1',fx:()=>draw(1)},
  biwauta:{g:'歌',n:'琵琶歌',t:'p',r:'r',ch:'biwa',c:1,cu:0,tg:'s',v:[1],u:[1],d:'一節を奏でるたび、気+{0}。',sh:'一節で気+{0}',fx:v=>{addSt(P,'utaE',v[0]);pop(P,'歌+'+v[0],'buf')}},
  gionnokane:{g:'祇',n:'祇園の鐘',t:'s',r:'r',ch:'biwa',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'いますぐ一節を奏でる。消滅。',sh:'一節',fx:()=>phrase()},
  heikyoku:{g:'平',n:'平曲',t:'p',r:'r',ch:'biwa',c:3,cu:2,tg:'s',v:[],u:[],d:'一節の効果が2倍になる。',sh:'一節×2',fx:()=>{P.st.heikyoku=1;pop(P,'平曲','buf')}},
  // 追加の札（並3・珍3・稀2）
  bachisabaki:{g:'捌',n:'撥さばき',t:'a',r:'c',ch:'biwa',c:1,tg:'e',v:[4],u:[5],d:'{0}ダメージを2回。譜に合っていれば3回。',sh:'撃{0}×2 合×3',fx:(v,T)=>{const n=ifBeat()?3:2;for(let i=0;i<n;i++){const t=T1(T);if(!t)break;hit(t,v[0])}}},
  kakegoe:{g:'掛',n:'掛け声',t:'s',r:'c',ch:'biwa',c:0,tg:'s',wild:1,v:[4],u:[6],d:'守り{0}を得る。譜のどの音にもなる。',sh:'守{0} 万能',fx:v=>gainBlock(v[0])},
  yoin:{g:'韻',n:'余韻',t:'s',r:'c',ch:'biwa',c:1,tg:'s',v:[6,5],u:[8,6],d:'守り{0}を得る。このターンに一節を奏でていれば、さらに守り{1}。',sh:'守{0} 一節で+{1}',fx:v=>gainBlock(v[0]+(C.phrTurn===CB.turn&&C.phrTN?v[1]:0))},
  heikemono:{g:'物',n:'平家物語',t:'a',r:'u',ch:'biwa',c:2,tg:'e',v:[10,3],u:[13,4],d:'{0}ダメージ。この戦闘で奏でた一節1つにつき+{1}。',sh:'撃{0}+一節×{1}',fx:(v,T)=>hit(T1(T),v[0]+v[1]*(C.phrN||0))},
  zankyou:{g:'響',n:'残響',t:'p',r:'u',ch:'biwa',c:1,cu:0,tg:'s',v:[1],u:[1],d:'一節を奏でるたび、敵全体に弱{0}。',sh:'一節で全弱{0}',fx:v=>{addSt(P,'zankyou',v[0]);pop(P,'残響','buf')}},
  mimisumasu:{g:'澄',n:'耳を澄ます',t:'s',r:'u',ch:'biwa',c:0,tg:'s',v:[1],u:[2],d:'山札から、譜の次の音に合う札を{0}枚引く。',sh:'合う札を引{0}',fx:v=>drawWhere(fitsNext,v[0])},
  meishu:{g:'名',n:'琵琶の名手',t:'p',r:'r',ch:'biwa',c:3,cu:2,tg:'s',v:[],u:[],d:'これから新しくなる譜が2音になる（一節が早く奏でられる）。',sh:'譜が2音',fx:()=>{P.st.meishu=1;pop(P,'琵琶の名手','buf')}},
  mujou:{g:'風',n:'無常の風',t:'a',r:'r',ch:'biwa',c:3,cu:2,tg:'all',v:[12],u:[16],d:'敵全体に{0}ダメージ。そのあと、いますぐ一節を奏でる。',sh:'全{0} 一節',fx:v=>{hitAll(v[0]);if(foes().length)phrase()}},
  chinkon:{g:'鎮',n:'鎮魂の調べ',t:'a',r:'r',ch:'biwa',c:2,tg:'all',v:[6,6],u:[8,8],d:'敵全体に{0}ダメージ。このターンに奏でた一節1つにつき+{1}。',sh:'全{0}+一節×{1}',fx:v=>hitAll(v[0]+v[1]*(C.phrTurn===CB.turn?(C.phrTN||0):0))}
});

/* ---- 御守・霊薬・主人公 ---- */
Object.assign(RELICS,{
  furubiwa:{g:'琵',n:'古びた琵琶',ch:'biwa',start:1,d:'一節を奏でるたび、1枚引く。'},
  zouge:{g:'象',n:'象牙の撥',ch:'biwa',d:'譜に合った攻撃の札のダメージ+2。'},
  kesa:{g:'袈',n:'法師の袈裟',ch:'biwa',d:'一節を奏でるたび、体力1回復。'},
  kotodama:{g:'言',n:'言霊の数珠',ch:'biwa',d:'戦闘で最初の一節は、2回奏でる。'}
});
Object.assign(POTS,{
  kyokufu:{g:'譜',n:'曲譜の香',ch:'biwa',d:'譜を2音進める。',fx:()=>{if(isBiwa())fuStep(2);else toast('琵琶法師でないと効かない')}},
  shirabe:{g:'調',n:'調べの薬',ch:'biwa',d:'いますぐ一節を奏でる。',fx:()=>{if(isBiwa())phrase();else toast('琵琶法師でないと効かない')}}
});
CHARS.biwa={n:'琵琶法師',g:'琵',hp:70,relic:'furubiwa',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','bachi','katari'],
  d:'譜（攻と技の並び）のとおりに札を出すと「一節」を奏で、敵全体を打って守りを得る。音を外すと譜は1音戻る。専用の札は撥・壇ノ浦・平曲など。'};
TITLES.push(['ikkyoku2','一曲入魂','1ターンに一節を2回奏でる'],['heike5','平家語り','1回の戦闘で一節を5回奏でる']);
