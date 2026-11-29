
/* ---------- 博徒：毎ターン振るサイコロの目を札に割り振る主人公（後から解放） ----------
   手番の始めにサイコロを2つ振る。サイコロをタップしてから札をタップすると、その目を札に割り振る（もう一度サイコロをタップで外す）。
   割り振った札を使うと：攻撃の札はダメージ+目、技の札は守り+目（目を使う専用の札は、その札の書きぶりどおり）。
   使わなかったサイコロはターンの終わりに消える。C.dice（写しでも壊れないよう、書き換えるときは新しい配列にする） */
const DICE_N=2;
Object.assign(ST,{
  tekka:{n:'鉄',c:'s-arm',d:'サイコロを割り振った札を使うたび、守りをこの値だけ得る'},
  saiUp:{n:'勝',c:'s-str',d:'振るサイコロの目がこの値だけ大きくなる（7まで）'},
  saiN:{n:'賽',c:'s-ins',d:'手番の始めに振るサイコロが、この値だけ増える'},
  tenun:{n:'天',c:'s-ins',d:'目が6以上の札を使うたび、気とこの値だけ引く'}
});
const isBak=()=>!!(P&&P.ch==='bakuto');
const dice=()=>(C&&C.dice)||[];
function rollDie(){let v=1+rnd(6);if(has('kinsai')&&v===1)v=6;if(P.st.saiUp)v=Math.min(7,v+P.st.saiUp);return v}
// サイコロを振り足す（n 個）
function addDice(n){
  const L=[...dice()];for(let i=0;i<n;i++)L.push({v:rollDie(),by:null,sp:0});
  C.dice=L;pop(P,`賽+${n}`,'buf');
}
const dieHeld=x=>x.by!=null&&!!C&&C.hand.some(c=>c.uid===x.by);
const freeDice=()=>dice().map((x,i)=>({...x,i})).filter(x=>!x.sp&&!dieHeld(x));
// 手番の始めに振る。ゾロ目なら壺皿で気+1・1枚引く
function rollTurn(){
  [...C.draw,...C.hand,...C.disc,...C.exh].forEach(c=>{delete c.die});
  const n=DICE_N+(has('oyabun')?1:0)+(C.nextDice||0)+(P.st.saiN||0);C.nextDice=0;
  C.dice=[...Array(n)].map(()=>({v:rollDie(),by:null,sp:0}));C.dieSel=null;
  const vs=C.dice.map(x=>x.v),dup=vs.some((v,i)=>vs.indexOf(v)!==i);
  if(vs.filter(v=>v>=6).length>=2)achieve('roku6');
  if(dup){pop(P,'ゾロ目','buf');if(has('tsubozara')){C.energy+=1;draw(1)}if(!DRY)SFX.play('full')}
}
// サイコロをタップ：割り振り済みなら外す、そうでなければ選ぶ
function tapDie(i){
  if(!isBak()||!CB||CB.phase!=='me'||C.done||busy)return;
  const d=dice()[i];if(!d||d.sp)return;
  if(dieHeld(d)){const c=C.hand.find(x=>x.uid===d.by);if(c)delete c.die;C.dice=dice().map((x,k)=>k===i?{...x,by:null}:x);C.dieSel=null}
  else C.dieSel=C.dieSel===i?null:i;
  C.sel=null;render();
}
// 選んだサイコロを札に割り振る（技・攻撃の札だけ）
function assignDie(c){
  const i=C.dieSel,d=dice()[i];C.dieSel=null;
  if(!d||d.sp){render();return}
  const t=def(c).t;if(t!=='a'&&t!=='s'){toast('サイコロは攻撃か技の札に割り振る');render();return}
  let L=dice().map(x=>x);
  if(c.die!=null&&L[c.die])L[c.die]={...L[c.die],by:null};
  L=L.map((x,k)=>k===i?{...x,by:c.uid}:x);
  c.die=i;C.dice=L;
  if(!DRY)SFX.play('tap');
  render();
}
// 札を使う直前（gBefore から）：割り振った目をこの札で使う
function bakBefore(c,d){
  if(!isBak()||c.die==null)return;
  const k=c.die,x=dice()[k];if(!DRY)delete c.die;
  if(!x||x.sp||x.by!==c.uid)return;
  CUR.die=x.v;C.dice=dice().map((y,i)=>i===k?{...y,sp:1,by:null}:y);
  if(has('irezumi')&&x.v>=6&&d.t==='a')CUR.dmul=2;
}
// 割り振った目のふつうの使い道（目を使う専用の札は自分で使う）
const dieBonus=d=>CUR&&CUR.die&&d.t==='a'&&!d.dieSp?CUR.die:0;
function bakAfter(c,d,cur){
  if(!cur||!cur.die)return;
  if(d.t==='s'&&!d.dieSp)gainBlock(cur.die);
  if(P.st.tekka)gainBlock(P.st.tekka);
  if(P.st.tenun&&cur.die>=6){C.energy+=P.st.tenun;draw(P.st.tenun);pop(P,'天運','buf')}
}
function bakHTML(){
  const L=dice(),sel=C.dieSel;
  const h=L.map((x,i)=>`<button class="die${x.sp?' sp':''}${dieHeld(x)?' set':''}${sel===i?' sel':''}" data-g="die" data-i="${i}"${x.sp?' disabled':''} aria-label="サイコロ ${x.v}${dieHeld(x)?'（割り振り済み）':''}">${x.v}</button>`).join('');
  const free=L.filter(x=>!x.sp&&!dieHeld(x)).length;
  return `<span class="flb" aria-hidden="true">賽</span><div class="dice">${h||'<span class="ftx">サイコロなし</span>'}</div><span class="ftx">${sel!=null?'割り振る札をタップ':free?'賽→札で割り振る':''}</span>`;
}
function bakTip(){
  openPanel({title:'サイコロ',cls:'tip',html:`<ul class="gloss"><li><b>振る</b>手番の始めにサイコロを${DICE_N}つ振る</li><li><b>割り振る</b>サイコロをタップしてから札をタップ。もう一度サイコロをタップで外す</li><li><b>使い道</b>攻撃の札はダメージ+目、技の札は守り+目。「目」と書かれた専用の札は、その札の書きぶりどおりに目を使う</li><li><b>丁と半</b>丁は偶数の目、半は奇数の目</li><li><b>ゾロ目</b>同じ目が2つ以上そろうこと</li></ul>`});
}

/* ---- 札（並7・珍6・稀4） ---- */
const dieV=()=>(CUR&&CUR.die)||0;
const isChou=()=>dieV()>0&&dieV()%2===0,isHan=()=>dieV()%2===1;
Object.assign(CARDS,{
  saime:{g:'賽',n:'賽の目斬り',t:'a',r:'c',ch:'bakuto',c:1,tg:'e',dieSp:1,v:[3,4],u:[4,5],d:'割り振った目×{0}ダメージ（目がなければ{1}ダメージ）。',sh:'目×{0}',fx:(v,T)=>hit(T1(T),dieV()?dieV()*v[0]:v[1])},
  chouhan:{g:'丁',n:'丁半',t:'a',r:'c',ch:'bakuto',c:1,tg:'e',dieSp:1,v:[6],u:[8],d:'{0}ダメージ。目が丁（偶数）なら、もう{0}ダメージ。半（奇数）なら1枚引く。',sh:'撃{0} 丁で×2',fx:(v,T)=>{T=T1(T);hit(T,v[0]);if(isChou()&&T&&T.hp>0)hit(T,v[0]);if(isHan())draw(1)}},
  futaake:{g:'蓋',n:'蓋開け',t:'s',r:'c',ch:'bakuto',c:0,tg:'s',v:[1],u:[2],d:'サイコロを{0}つ振り足す。',sh:'賽+{0}',fx:v=>addDice(v[0])},
  ikasama:{g:'詐',n:'イカサマ',t:'s',r:'c',ch:'bakuto',c:1,cu:0,tg:'s',v:[],u:[],d:'割り振っていないサイコロのうち、いちばん小さい目を6にする。',sh:'小さい目を6に',
    fx:()=>{const f=freeDice();if(!f.length){toast('割り振れるサイコロがない');return}const m=f.reduce((a,b)=>b.v<a.v?b:a);C.dice=dice().map((x,i)=>i===m.i?{...x,v:Math.max(6,x.v)}:x);pop(P,'目を6に','buf')}},
  kakekin:{g:'銭',n:'賭け金',t:'s',r:'c',ch:'bakuto',c:0,tg:'s',dieSp:1,v:[12,1],u:[18,2],d:'目が丁なら金{0}を得て2枚引く。半なら{1}枚引く（目がなければ何もしない）。',sh:'丁 金+{0}',
    fx:v=>{if(isChou()){P.gold+=v[0];pop(P,'金+'+v[0],'buf');draw(2);if(!DRY)renderHUD()}else if(isHan())draw(v[1])}},
  nagadosu:{g:'刃',n:'長ドス',t:'a',r:'c',ch:'bakuto',c:2,tg:'e',v:[14],u:[18],d:'{0}ダメージ。',sh:'撃{0}',fx:(v,T)=>hit(T1(T),v[0])},
  pinbari:{g:'張',n:'ピン張り',t:'s',r:'c',ch:'bakuto',c:1,tg:'s',dieSp:1,v:[7],u:[9],d:'守り{0}を得る。目が1か6なら、気+1。',sh:'守{0} 1・6気+1',fx:v=>{gainBlock(v[0]);const x=dieV();if(x===1||x>=6){C.energy++;pop(P,'気+1','buf')}}},
  tekkaba:{g:'鉄',n:'鉄火場',t:'p',r:'u',ch:'bakuto',c:1,tg:'s',v:[2],u:[3],d:'サイコロを割り振った札を使うたび、守り{0}を得る。',sh:'割り振りで守{0}',fx:v=>{addSt(P,'tekka',v[0]);pop(P,'鉄+'+v[0],'buf')}},
  ittenbari:{g:'一',n:'一点張り',t:'a',r:'u',ch:'bakuto',c:2,tg:'e',dieSp:1,v:[30,8],u:[38,11],d:'目が6なら{0}ダメージ。それ以外は{1}ダメージ。',sh:'六で撃{0}',fx:(v,T)=>{const x=dieV();hit(T1(T),x>=6?v[0]:v[1]);if(x>=6&&!DRY)achieve('ittenbari')}},
  soudori:{g:'総',n:'総取り',t:'a',r:'u',ch:'bakuto',c:1,cu:0,tg:'all',v:[],u:[],d:'割り振っていないサイコロをすべて使い、その目の合計ダメージを敵全体に。',sh:'全 残りの目',
    fx:()=>{const f=freeDice(),n=f.reduce((t,x)=>t+x.v,0);C.dice=dice().map((x,i)=>f.some(y=>y.i===i)?{...x,sp:1}:x);if(n)hitAll(n)}},
  ookubo:{g:'博',n:'大博打',t:'a',r:'u',ch:'bakuto',c:1,tg:'e',v:[3],u:[4],d:'サイコロを1つ振り、その目×{0}ダメージ。',sh:'振って×{0}',fx:(v,T)=>{const x=rollDie();pop(P,'出目'+x,'buf');hit(T1(T),x*v[0])}},
  furinaoshi:{g:'振',n:'振り直し',t:'s',r:'u',ch:'bakuto',c:0,tg:'s',v:[1],u:[2],d:'割り振っていないサイコロをすべて振り直す。{0}枚引く。',sh:'振り直し 引{0}',
    fx:v=>{const f=freeDice();C.dice=dice().map((x,i)=>f.some(y=>y.i===i)?{...x,v:rollDie()}:x);draw(v[0])}},
  tehon:{g:'手',n:'手本引き',t:'s',r:'u',ch:'bakuto',c:1,tg:'s',v:[7],u:[10],d:'守り{0}を得る。次のターン、サイコロを1つ多く振る。',sh:'守{0} 次賽+1',fx:v=>{gainBlock(v[0]);C.nextDice=(C.nextDice||0)+1}},
  shoubushi:{g:'勝',n:'勝負師',t:'p',r:'r',ch:'bakuto',c:2,cu:1,tg:'s',v:[],u:[],d:'手番の始めに振るサイコロ+1。これから振るサイコロの目がすべて+1（7まで）。',sh:'賽+1 目+1',fx:()=>{addSt(P,'saiUp',1);addSt(P,'saiN',1);pop(P,'勝負師','buf')}},
  pinzoro:{g:'揃',n:'六のゾロ目',t:'s',r:'r',ch:'bakuto',c:0,tg:'s',ex:1,v:[2],u:[3],d:'割り振っていないサイコロ{0}つを6にする（足りなければ振り足す）。気+1。消滅。',sh:'六×{0} 気+1',
    fx:v=>{const k=v[0];let f=freeDice();if(f.length<k){addDice(k-f.length);f=freeDice()}const ids=f.slice(0,k).map(x=>x.i);C.dice=dice().map((x,i)=>ids.includes(i)?{...x,v:Math.max(6,x.v)}:x);pop(P,'六のゾロ目','buf');C.energy++;pop(P,'気+1','buf')}},
  arigane:{g:'金',n:'有り金勝負',t:'a',r:'r',ch:'bakuto',c:2,tg:'e',v:[40],u:[60],d:'持っている金の4分の1のダメージ（最大{0}）。',sh:'金÷4 撃',fx:(v,T)=>hit(T1(T),Math.min(v[0],Math.floor(P.gold/4)))},
  kiriharai:{g:'切',n:'切った張った',t:'a',r:'r',ch:'bakuto',c:1,tg:'e',dieSp:1,v:[3],u:[4],d:'{0}ダメージを、割り振った目の数だけ繰り返す（目がなければ1回）。',sh:'撃{0}×目',fx:(v,T)=>{T=T1(T);const n=Math.max(1,dieV());for(let i=0;i<n&&T&&T.hp>0;i++)hit(T,v[0])}},
  // 追加の札（並3・珍3・稀2）
  tsubofuri:{g:'壺',n:'ツボ振り',t:'s',r:'c',ch:'bakuto',c:1,tg:'s',v:[6],u:[8],d:'守り{0}を得る。サイコロを1つ振り足す。',sh:'守{0} 賽+1',fx:v=>{gainBlock(v[0]);addDice(1)}},
  saigage:{g:'投',n:'賽投げ',t:'a',r:'c',ch:'bakuto',c:1,tg:'all',v:[4],u:[6],d:'敵全体に{0}ダメージ（割り振った目は、どの妖怪にも足される）。',sh:'全{0}',fx:v=>hitAll(v[0])},
  demeyomi:{g:'読',n:'出目読み',t:'s',r:'c',ch:'bakuto',c:0,tg:'s',dieSp:1,v:[1],u:[2],d:'{0}枚引く。割り振った目が丁（偶数）なら、さらに1枚。',sh:'引{0} 丁+1',fx:v=>draw(v[0]+(dieV()&&dieV()%2===0?1:0))},
  tobaarashi:{g:'荒',n:'賭場荒らし',t:'a',r:'u',ch:'bakuto',c:2,tg:'all',dieSp:1,v:[2,4],u:[3,5],d:'割り振った目×{0}のダメージを敵全体に（目がなければ{1}）。',sh:'全 目×{0}',fx:v=>hitAll(dieV()?dieV()*v[0]:v[1])},
  mizeni:{g:'身',n:'身銭を切る',t:'s',r:'u',ch:'bakuto',c:0,tg:'s',v:[15],u:[10],d:'金{0}を払って気+1。1枚引く（金が足りなければ引くだけ）。',sh:'金{0}で気+1',fx:v=>{if(P.gold>=v[0]){P.gold-=v[0];C.energy++;pop(P,'気+1','buf')}draw(1)}},
  sainokawara:{g:'河',n:'賽の河原',t:'s',r:'u',ch:'bakuto',c:1,tg:'s',v:[3],u:[6],d:'守り{0}を得る。割り振っていないサイコロをすべて使い、その目の合計だけ守りを足す。',sh:'守{0}+残りの目',fx:v=>{const f=freeDice(),n=f.reduce((t,x)=>t+x.v,0);C.dice=dice().map((x,i)=>f.some(y=>y.i===i)?{...x,sp:1}:x);gainBlock(v[0]+n)}},
  tenun:{g:'運',n:'天運',t:'p',r:'r',ch:'bakuto',c:2,cu:1,tg:'s',v:[],u:[],d:'目が6以上の札を使うたび、気+1、1枚引く。',sh:'6の目で気+1',fx:()=>{addSt(P,'tenun',1);pop(P,'天運','buf')}},
  isseichidai:{g:'世',n:'一世一代',t:'a',r:'r',ch:'bakuto',c:2,tg:'e',ex:1,dieSp:1,v:[4],u:[5],d:'割り振った目×{0}ダメージ。目が6以上なら2倍（目がなければ{0}ダメージ）。消滅。',sh:'目×{0} 6で×2',fx:(v,T)=>{const x=dieV();hit(T1(T),x?x*v[0]*(x>=6?2:1):v[0])}}
});

/* ---- 御守・霊薬・主人公 ---- */
Object.assign(RELICS,{
  tsubozara:{g:'壺',n:'壺皿',ch:'bakuto',start:1,d:'ゾロ目が出たターン、気+1、1枚引く。'},
  kinsai:{g:'賽',n:'金の賽',ch:'bakuto',d:'振ったサイコロの1の目は6になる。'},
  irezumi:{g:'龍',n:'昇り龍の刺青',ch:'bakuto',d:'6の目を割り振った攻撃の札は、ダメージ2倍。'},
  oyabun:{g:'親',n:'親分の煙管',ch:'bakuto',d:'手番の始めに振るサイコロ+1。'}
});
Object.assign(POTS,{
  saifuri:{g:'振',n:'賽振りの酒',ch:'bakuto',d:'サイコロを2つ振り足す。',fx:()=>{if(isBak())addDice(2);else toast('博徒でないと効かない')}},
  namari:{g:'鉛',n:'鉛の賽',ch:'bakuto',d:'割り振っていないサイコロをすべて6にする。',fx:()=>{if(!isBak()){toast('博徒でないと効かない');return}const f=freeDice();C.dice=dice().map((x,i)=>f.some(y=>y.i===i)?{...x,v:Math.max(6,x.v)}:x)}}
});
CHARS.bakuto={n:'博徒',g:'博',hp:62,relic:'tsubozara',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','saime','chouhan'],
  d:'毎ターン振るサイコロの目を札に割り振る。攻撃の札は目の数だけ強く、技の札は目の数だけ守りが増える。専用の札は丁半・一点張り・イカサマなど。'};
TITLES.push(['roku6','六のゾロ目','サイコロで6のゾロ目を出す'],['ittenbari','一点張り','一点張りに6の目を張って打つ']);
