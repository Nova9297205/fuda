
/* ---------- 傀儡師：場に人形を置いて戦う主人公（後から解放） ----------
   人形は3体まで（からくり屋敷で4体。いっぱいのときに置くと、いちばん古い人形が崩れる）。ターンの終わり（式神のあと）にそれぞれ動く。
   からくり武者・大からくり：体力のいちばん低い妖怪を打つ／呪い人形：ランダムな妖怪に毒／身代わり人形：妖怪の攻撃を代わりに受ける。
   身代わりは協力プレイでは仲間もかばう（狙われた本人の人形が先、なければ仲間の人形）。
   人形は戦闘ごとに C.dolls（戦闘の写しでも壊れないよう、書き換えるときは新しい配列にする） */
const DOLL_MAX=3;
const DOLL={
  musha:{g:'武',n:'からくり武者',d:a=>`ターンの終わりに、体力のいちばん低い妖怪へ${a}ダメージ`},
  kawari:{g:'代',n:'身代わり人形',d:()=>'妖怪の攻撃を代わりに受ける'},
  noroi:{g:'呪',n:'呪い人形',d:a=>`ターンの終わりに、ランダムな妖怪へ毒${a}`},
  oo:{g:'大',n:'大からくり',d:a=>`ターンの終わりに、体力のいちばん低い妖怪へ${a}ダメージ`},
  yumi:{g:'弓',n:'弓からくり',d:a=>`ターンの終わりに、敵全体へ${a}ダメージ`}
};
Object.assign(ST,{
  kgtAtk:{n:'魂',c:'s-str',d:'人形の攻撃と毒がこの値だけ増える'},
  kgtBun:{n:'文',c:'s-str',d:'人形がターンの終わりに2回動く'},
  kgtSen:{n:'千',c:'s-ins',d:'ターンの始めに、からくり武者（体力4・撃3）を置く（人形がいっぱいのときは置かない）'},
  kgtKek:{n:'結',c:'s-arm',d:'人形が攻撃を代わりに受けるたび、守りをこの値だけ得る'},
  kgtDraw:{n:'遣',c:'s-ins',d:'人形を置くたび、この値だけ札を引く'},
  kgtKaeshi:{n:'返',c:'s-str',d:'人形が攻撃を代わりに受けるたび、その妖怪にこの値のダメージ'},
  dollMax:{n:'屋',c:'s-ins',d:'人形を置ける数が、この値だけ増える'}
});
const isKgt=()=>!!(P&&P.ch==='kugutsu');
const dolls=(pc=C)=>(pc&&pc.dolls)||[];
// 置ける人形の数（からくり屋敷で4体）
const dollMax=(ow=P)=>DOLL_MAX+((ow&&ow.st&&ow.st.dollMax)||0);
// 人形を置く（体力は胡粉の顔料で+3）
function putDoll(k,hp,a){
  if(!C)return;
  hp+=has('gofun')?3:0;
  let L=[...dolls()];
  if(L.length>=dollMax()){const old=L.shift();pop(P,DOLL[old.k].n+'が崩れた','deb');C.dollBroken=(C.dollBroken||0)+1;if(has('joruri'))foes().forEach(e=>zap(e,5))}
  C.dollN=(C.dollN||0)+1;
  L.push({k,hp,max:hp,a:a||0,id:C.dollN});
  C.dolls=L;
  pop(P,DOLL[k].n,'buf');
  if(L.length>=DOLL_MAX)achieve('ningyo3');
  if(P.st.kgtDraw)draw(P.st.kgtDraw);
}
function setDolls(L){C.dolls=L}
// 人形の数・人形すべてを書き換える
const dollN=()=>dolls().length;
function healDolls(n){setDolls(dolls().map(d=>({...d,hp:d.hp+n,max:Math.max(d.max,d.hp+n)})));if(n)pop(P,'人形 体力+'+n,'heal')}
// 人形が壊れる（浄瑠璃本：敵全体に5）
function breakDoll(id,pc=C,ow=P){
  if(!pc)return;
  const d=dolls(pc).find(x=>x.id===id);if(!d)return;
  pc.dolls=dolls(pc).filter(x=>x.id!==id);
  pc.dollBroken=(pc.dollBroken||0)+1;
  if(ow&&ow.relics&&ow.relics.includes('joruri'))foes().forEach(e=>zap(e,5));
  return d;
}
// 人形1体が動く
function dollAct(d){
  const live=foes();if(!live.length)return;
  const a=d.a+(P.st.kgtAtk||0);
  if(d.k==='musha'||d.k==='oo'){const T=live.reduce((m,e)=>e.hp<m.hp?e:m,live[0]);zap(T,a)}
  else if(d.k==='yumi')live.forEach(e=>zap(e,a));
  else if(d.k==='noroi')apply(pick(live),'poison',a);
  if(has('karakuridokei')&&d.k!=='kawari')gainBlock(1);
}
function dollsActAll(){const n=P.st.kgtBun?2:1;for(let i=0;i<n;i++)for(const d of dolls())if(d.k!=='kawari')dollAct(d)}
// 妖怪の手番の始め（式神のあと）：人形が動く
async function kgtPhase(){
  for(const pl of PL){
    if(!alive(pl)||!pl.pc||!dolls(pl.pc).some(d=>d.k!=='kawari'))continue;
    setActive(pl);
    if(!foes().length)break;
    await sleep(220);LOG.begin(who()+'人形');dollsActAll();LOG.end();render();
  }
}
// 妖怪の攻撃1撃を、身代わり人形が代わりに受ける（狙われた人の人形が先、なければ仲間の人形）。残りのダメージを返す
function dollGuard(d,e){
  if(d<=0)return d;
  const owners=[P,...PL.filter(pl=>pl!==P&&alive(pl))];
  for(const ow of owners){
    const pc=ow===P?C:ow.pc;
    const g=dolls(pc).find(x=>x.k==='kawari');if(!g)continue;
    const take=Math.min(g.hp,d);d-=take;
    pc.dolls=dolls(pc).map(x=>x===g?{...x,hp:x.hp-take}:x);
    pc.guardN=(pc.guardN||0)+1;if(pc.guardN>=5)achieve('migawari5');
    pop(ow,'身代わり -'+take,'blk');
    if(ow.st.kgtKek)ow.block+=ow.st.kgtKek;
    if(ow.st.kgtKaeshi&&e&&e.hp>0)zap(e,ow.st.kgtKaeshi);
    if(ow.relics&&ow.relics.includes('karakuridokei'))ow.block+=1;
    if(g.hp-take<=0){breakDoll(g.id,pc,ow);pop(ow,'身代わり人形が壊れた','deb')}
    break;
  }
  return d;
}
// 見込み用：いまの身代わりで防げる量（自分と仲間の身代わり人形の体力の合計）
const guardHP=()=>[P,...PL.filter(pl=>pl!==P&&alive(pl))].reduce((t,ow)=>t+dolls(ow===P?C:ow.pc).filter(x=>x.k==='kawari').reduce((s,x)=>s+x.hp,0),0);

/* ---- 自分の枠の人形 ---- */
function dollsHTML(){
  const L=dolls();
  const cells=[...Array(dollMax())].map((_,i)=>{const d=L[i];return d?`<span class="doll d-${d.k}" title="${DOLL[d.k].n}"><b>${DOLL[d.k].g}</b>${d.hp}${d.a?`<small>${d.k==='noroi'?'毒':d.k==='yumi'?'全':'撃'}${d.a+(P.st.kgtAtk||0)}</small>`:''}</span>`:'<span class="doll empty">・</span>'}).join('');
  return `<span class="flb" aria-hidden="true">傀</span><div class="dolls">${cells}</div>`;
}
function kgtTip(){
  openPanel({title:'人形',cls:'tip',html:`<ul class="gloss">${Object.keys(DOLL).map(k=>`<li><b>${DOLL[k].n}</b>${DOLL[k].d('（札による）')}</li>`).join('')}<li><b>置ける数</b>${dollMax()}体まで${dollMax()>DOLL_MAX?'（からくり屋敷）':''}。いっぱいのときに置くと、いちばん古い人形が崩れる</li><li><b>動く順</b>ターンの終わり、式神のあとに動く。身代わり人形は妖怪の攻撃を受け、協力プレイでは仲間もかばう</li></ul>`});
}

/* ---- 札（並7・珍6・稀4） ---- */
Object.assign(CARDS,{
  karakuri:{g:'武',n:'からくり武者',t:'s',r:'c',ch:'kugutsu',c:1,tg:'s',v:[7,5],u:[9,7],d:'からくり武者を置く（体力{0}、ターンの終わりに{1}ダメージ）。',sh:'武者 撃{1}',fx:v=>putDoll('musha',v[0],v[1])},
  kawarimi:{g:'代',n:'身代わり人形',t:'s',r:'c',ch:'kugutsu',c:1,tg:'s',v:[10],u:[15],d:'身代わり人形を置く（体力{0}。妖怪の攻撃を代わりに受ける）。',sh:'身代わり{0}',fx:v=>putDoll('kawari',v[0])},
  itohiki:{g:'糸',n:'糸引き',t:'a',r:'c',ch:'kugutsu',c:1,tg:'e',v:[6,2],u:[8,3],d:'{0}ダメージ。人形1体につき+{1}。',sh:'撃{0}+人形',fx:(v,T)=>hit(T1(T),v[0]+v[1]*dollN())},
  ayatsuri:{g:'操',n:'操り糸',t:'s',r:'c',ch:'kugutsu',c:1,cu:0,tg:'s',v:[],u:[],d:'人形すべてが、いますぐ1回動く（身代わり人形は動かない）。',sh:'人形が動く',fx:()=>{for(const d of dolls())if(d.k!=='kawari')dollAct(d)}},
  tsukuroi:{g:'繕',n:'繕い',t:'s',r:'c',ch:'kugutsu',c:1,tg:'s',v:[3,1,4],u:[5,2,6],d:'人形すべての体力+{0}、動く人形の撃と毒+{1}。守り{2}を得る。',sh:'人形撃+{1} 守{2}',fx:v=>{healDolls(v[0]);if(v[1]&&dolls().some(d=>d.k!=='kawari')){setDolls(dolls().map(d=>d.k==='kawari'?d:{...d,a:d.a+v[1]}));pop(P,'人形 撃+'+v[1],'buf')}gainBlock(v[2])}},
  deku:{g:'偶',n:'木偶の盾',t:'s',r:'c',ch:'kugutsu',c:1,tg:'s',v:[6,4],u:[8,6],d:'守り{0}を得る。人形がいれば、さらに守り{1}。',sh:'守{0} 人形+{1}',fx:v=>{gainBlock(v[0]);if(dollN())gainBlock(v[1])}},
  kamihina:{g:'紙',n:'紙雛',t:'s',r:'c',ch:'kugutsu',c:0,tg:'s',ex:1,v:[5],u:[8],d:'身代わり人形（体力{0}）を置く。消滅。',sh:'身代わり{0}',fx:v=>putDoll('kawari',v[0])},
  noroiningyo:{g:'呪',n:'呪い人形',t:'s',r:'u',ch:'kugutsu',c:1,tg:'s',v:[5,3],u:[7,4],d:'呪い人形を置く（体力{0}、ターンの終わりにランダムな妖怪へ毒{1}）。',sh:'呪い 毒{1}',fx:v=>putDoll('noroi',v[0],v[1])},
  ningyomai:{g:'舞',n:'人形の舞',t:'a',r:'u',ch:'kugutsu',c:2,tg:'all',v:[4],u:[6],d:'人形1体につき、敵全体に{0}ダメージ。',sh:'全{0}×人形',fx:v=>{for(let i=0;i<dollN();i++)hitAll(v[0])}},
  jibaku:{g:'爆',n:'自爆からくり',t:'a',r:'u',ch:'kugutsu',c:1,tg:'e',v:[3],u:[4],d:'いちばん古い人形を壊し、その残り体力の{0}倍のダメージ。',sh:'人形を壊し×{0}',fx:(v,T)=>{const d=dolls()[0];if(!d)return;breakDoll(d.id);hit(T1(T),d.hp*v[0])}},
  sentai:{g:'千',n:'千体人形',t:'p',r:'u',ch:'kugutsu',c:2,cu:1,tg:'s',v:[],u:[],d:'ターンの始めに、からくり武者（体力4・撃3）を置く（人形がいっぱいのときは置かない）。',sh:'毎ターン武者',fx:()=>{addSt(P,'kgtSen',1);pop(P,'千体人形','buf')}},
  itokekkai:{g:'結',n:'糸の結界',t:'p',r:'u',ch:'kugutsu',c:1,tg:'s',v:[3],u:[5],d:'人形が攻撃を代わりに受けるたび、守り{0}を得る。',sh:'身代わりで守{0}',fx:v=>{addSt(P,'kgtKek',v[0]);pop(P,'結+'+v[0],'buf')}},
  tamaire:{g:'魂',n:'魂入れ',t:'s',r:'u',ch:'kugutsu',c:1,tg:'s',ex:1,v:[2],u:[3],d:'人形の攻撃と毒+{0}（この戦闘のあいだ）。消滅。',sh:'人形+{0}',fx:v=>{addSt(P,'kgtAtk',v[0]);pop(P,'魂+'+v[0],'buf')}},
  bunraku:{g:'文',n:'文楽',t:'p',r:'r',ch:'kugutsu',c:2,cu:1,tg:'s',v:[],u:[],d:'人形がターンの終わりに2回動く。',sh:'人形2回',fx:()=>{P.st.kgtBun=1;pop(P,'文楽','buf')}},
  ookarakuri:{g:'大',n:'大からくり',t:'s',r:'r',ch:'kugutsu',c:3,cu:2,tg:'s',v:[18,9],u:[24,12],d:'大からくりを置く（体力{0}、ターンの終わりに{1}ダメージ）。',sh:'大人形 撃{1}',fx:v=>putDoll('oo',v[0],v[1])},
  ningyokuyo:{g:'供',n:'人形供養',t:'s',r:'r',ch:'kugutsu',c:1,tg:'s',ex:1,v:[8],u:[11],d:'人形をすべて壊し、壊した数×{0}ダメージを敵全体に。消滅。',sh:'全{0}×人形',fx:v=>{const n=dollN();dolls().forEach(d=>breakDoll(d.id));if(n)foes().forEach(e=>zap(e,v[0]*n))}},
  hinamatsuri:{g:'雛',n:'雛祭り',t:'s',r:'r',ch:'kugutsu',c:2,tg:'s',v:[6],u:[9],d:'置ける数いっぱいまで、身代わり人形（体力{0}）を置く。',sh:'身代わり満',fx:v=>{while(dollN()<dollMax())putDoll('kawari',v[0])}},
  // 追加の札（並3・珍3・稀2）
  itokuri:{g:'繰',n:'糸繰り',t:'s',r:'c',ch:'kugutsu',c:1,tg:'s',v:[6],u:[8],d:'守り{0}を得る。いちばん新しい動く人形が、いますぐ1回動く。',sh:'守{0} 人形1動',fx:v=>{gainBlock(v[0]);const L=dolls().filter(d=>d.k!=='kawari');if(L.length)dollAct(L[L.length-1])}},
  kozou:{g:'童',n:'からくり小僧',t:'s',r:'c',ch:'kugutsu',c:0,tg:'s',v:[3,2],u:[5,3],d:'からくり武者を置く（体力{0}、ターンの終わりに{1}ダメージ）。',sh:'小武者 撃{1}',fx:v=>putDoll('musha',v[0],v[1])},
  itokarame:{g:'絡',n:'糸絡め',t:'a',r:'c',ch:'kugutsu',c:1,tg:'e',v:[5,1],u:[7,2],d:'{0}ダメージ。脆{1}を与える（人形の攻撃も1.5倍になる）。',sh:'撃{0} 脆{1}',fx:(v,T)=>{hit(T,v[0]);if(T&&T.hp>0)apply(T,'vuln',v[1])}},
  yumikarakuri:{g:'弓',n:'弓からくり',t:'s',r:'u',ch:'kugutsu',c:1,tg:'s',v:[6,3],u:[8,4],d:'弓からくりを置く（体力{0}、ターンの終わりに敵全体へ{1}ダメージ）。',sh:'弓 全{1}',fx:v=>putDoll('yumi',v[0],v[1])},
  ningyotsukai:{g:'遣',n:'人形遣い',t:'p',r:'u',ch:'kugutsu',c:1,cu:0,tg:'s',v:[],u:[],d:'人形を置くたび、1枚引く。',sh:'人形で引1',fx:()=>{addSt(P,'kgtDraw',1);pop(P,'人形遣い','buf')}},
  kaeshiito:{g:'返',n:'返し糸',t:'p',r:'u',ch:'kugutsu',c:1,tg:'s',v:[4],u:[6],d:'人形が攻撃を代わりに受けるたび、その妖怪に{0}ダメージ。',sh:'受けて返{0}',fx:v=>{addSt(P,'kgtKaeshi',v[0]);pop(P,'返し糸','buf')}},
  karakuriyashiki:{g:'屋',n:'からくり屋敷',t:'p',r:'r',ch:'kugutsu',c:2,cu:1,tg:'s',v:[],u:[],d:'人形を置ける数が1つ増える（4体まで）。',sh:'人形4体まで',fx:()=>{if(!P.st.dollMax)addSt(P,'dollMax',1);pop(P,'からくり屋敷','buf')}},
  souodori:{g:'踊',n:'総踊り',t:'s',r:'r',ch:'kugutsu',c:1,tg:'s',ex:1,v:[2],u:[3],d:'動く人形すべてが、いますぐ{0}回動く。消滅。',sh:'人形{0}回動',fx:v=>{for(let i=0;i<v[0];i++)for(const d of dolls())if(d.k!=='kawari')dollAct(d)}}
});

/* ---- 御守・霊薬・主人公 ---- */
Object.assign(RELICS,{
  itomaki:{g:'糸',n:'操りの糸巻',ch:'kugutsu',start:1,d:'戦闘開始時、からくり武者（体力6・撃4）を1体置く。'},
  gofun:{g:'粉',n:'胡粉の顔料',ch:'kugutsu',d:'人形を置くとき、その体力+3。'},
  karakuridokei:{g:'時',n:'からくり時計',ch:'kugutsu',d:'人形が動くたび、また身代わり人形が攻撃を受けるたび、守り1を得る。'},
  joruri:{g:'浄',n:'浄瑠璃本',ch:'kugutsu',d:'人形が壊れたり崩れたりするたび、敵全体に5ダメージ。'}
});
Object.assign(POTS,{
  ningyoabura:{g:'油',n:'人形の油',ch:'kugutsu',d:'人形すべての体力+8。',fx:()=>{if(!dollN())toast('人形がいない');else healDolls(8)}},
  karakuriyaku:{g:'代',n:'からくり薬',ch:'kugutsu',d:'身代わり人形（体力12）を置く。',fx:()=>putDoll('kawari',12)}
});
CHARS.kugutsu={n:'傀儡師',g:'傀',hp:64,relic:'itomaki',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','karakuri','kawarimi'],
  d:'場に人形を3体まで置いて戦う。からくり武者が打ち、呪い人形が毒を撒き、身代わり人形が攻撃を受ける。協力プレイでは仲間もかばう。専用の札は糸引き・文楽・人形供養など。'};
TITLES.push(['ningyo3','人形遣い','人形を3体並べる'],['migawari5','身代わり地蔵','1回の戦闘で人形が5回身代わりになる']);
