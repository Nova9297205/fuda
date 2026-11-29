
/* ---------- 元からの3人の固有ゲージ ----------
   巫女「神楽」：技の札を使うたび・妖怪の攻撃を守りで防ぎきるたびに1たまる（最大6）。満ちると「神降ろし」：守り+6、守りと同じダメージを敵全体に
   侍「構え」：上段（攻撃+2・受ける1撃+3）／中段（守り+3。ターンの始めと中段に構えたときに得て、構えを変えると消える）／下段（攻撃-2・守りで受けた1撃ごとに3の反撃）。1ターンに1回切り替えられる
   陰陽師「五行」：札ごとに木・火・土・金・水。前の札から相生の順（木→火→土→金→水→木）に出すと、攻撃+3か守り+3と「巡」1。巡4で五行円環：式神+1、1枚引く */
const KG_MAX=6,MEG_MAX=4,KAMI_BLK=6;
const ELS=['木','火','土','金','水'];
const KAMAE={
  jo:{n:'上段',d:'攻撃の札のダメージ+2。妖怪の攻撃は1撃ごとに+3'},
  chu:{n:'中段',d:'守り+3（ターンの始めと、中段に構えたときに得る）。ほかの構えに変えると、この守りは消える'},
  ge:{n:'下段',d:'攻撃の札のダメージ-2。守りで受けた1撃ごとに、その妖怪へ3の反撃'}
};
Object.assign(ST,{
  kagura:{n:'楽',c:'s-ins',d:`神楽。技の札を使うたび、妖怪の攻撃を守りで防ぎきるたびに1たまる（最大${KG_MAX}）。満ちると「神降ろし」で、守り+${KAMI_BLK}と守りと同じダメージを敵全体に`},
  meguri:{n:'巡',c:'s-ins',d:`五行の巡り。相生の順に札を出すたび1たまる。${MEG_MAX}で五行円環（式神+1、1枚引く）`},
  soseijin:{n:'陣',c:'s-arm',d:'相生で札を出すたび、守りをこの値だけ得る'}
});
const isMiko=()=>!!(P&&P.ch==='miko'),isSam=()=>!!(P&&P.ch==='samurai'),isOnmyo=()=>!!(P&&P.ch==='onmyoji');
const elOf=c=>c.el!=null?c.el:((c.uid||0)%5);
const kamaeOf=u=>{const pc=u&&u.pc?u.pc:C;return (pc&&pc.kamae)||'chu'};
// その札を今出すと相生になるか（陰陽師だけ）
const soseiOk=c=>!!(isOnmyo()&&CB&&C&&def(c).t!=='x'&&(C.nextSosei||(C.lastEl!=null&&elOf(c)===(C.lastEl+1)%5)));

/* ---- 神楽 ---- */
function addKagura(n,quiet){
  if(!n||!P||P.hp<=0||!isMiko())return 0;
  const a=P.st.kagura||0,b=Math.min(KG_MAX,a+n);if(b===a)return 0;
  P.st.kagura=b;if(!quiet)pop(P,'神楽+'+(b-a),'buf');
  if(b>=KG_MAX&&a<KG_MAX&&!DRY){SFX.play('full');const k=store.get('kamitip',0);if(k<3){store.set('kamitip',k+1);toast('神楽が満ちた。「神降ろし」で守りを力に変えられる')}}
  return b-a;
}
const canKami=()=>!!(C&&CB&&!busy&&!C.done&&CB.phase==='me'&&P.hp>0&&isMiko()&&(P.st.kagura||0)>=KG_MAX);
async function kamioroshi(){
  if(!canKami())return;
  busy=true;C.sel=null;CB.info=null;C.pot=null;endArmT=0;
  delete P.st.kagura;
  C.kamiN=(C.kamiN||0)+1;if(C.kamiN>=2)stamp('kami2');
  LOG.begin(who()+'神降ろし');
  SFX.play('bake');kamiFx();
  gainBlock(KAMI_BLK);
  const n=P.block;
  render();
  await FX.banner('神降ろし','fox',`守り+${KAMI_BLK} ・ 敵全体に${n}ダメージ`);
  foes().forEach(e=>zap(e,n));
  LOG.end();
  busy=false;render();
  await afterAction();
}
function kamiFx(){
  if(DRY)return;
  anim(P,'bakein');
  const p=FX.center(P);if(!p)return;
  FX.ring(p.x,p.y,FX.K.kinHi,140,6);FX.rise(p.x,p.y,FX.K.kinHi,14,'glow',p.w*.45);
}

/* ---- 構え ---- */
const canKamae=()=>!!(C&&CB&&!busy&&!C.done&&CB.phase==='me'&&P.hp>0&&isSam()&&C.kamaeT!==CB.turn);
const KM_SUM={jo:'攻+2 被+3',chu:'守+3',ge:'攻−2 返3'};
function setKamae(k){
  if(!KAMAE[k]||kamaeOf(P)===k)return;
  if(!canKamae()){toast(C&&C.kamaeT===CB.turn?'構えを変えられるのは1ターンに1回':'いまは構えを変えられない');return}
  const was=kamaeOf(P);
  C.kamae=k;C.kamaeT=CB.turn;
  C.kamaeSeen=[...new Set([...(C.kamaeSeen||['chu']),k])];if(C.kamaeSeen.length>=3)stamp('kamae3');
  pop(P,KAMAE[k].n+'の構え','buf');if(!DRY){SFX.play('kamae');logAdd(`${who()}${KAMAE[k].n}の構え`);C.kmAnim=k}
  if(was==='chu')chuGuard(false);
  if(k==='chu')chuGuard(true);
  render();
}
// 札の効果で構える（踏み込み）。1ターン1回の切り替えとは別で、このあとも自分で1回変えられる
function forceKamae(k){
  if(!isSam()||!C||!KAMAE[k])return;
  const was=kamaeOf(P);if(was===k)return;
  C.kamae=k;
  C.kamaeSeen=[...new Set([...(C.kamaeSeen||['chu']),k])];if(C.kamaeSeen.length>=3)stamp('kamae3');
  pop(P,KAMAE[k].n+'の構え','buf');if(!DRY){logAdd(`${who()}${KAMAE[k].n}の構え`);SFX.play('kamae');C.kmAnim=k}
  if(was==='chu')chuGuard(false);
  if(k==='chu')chuGuard(true);
}
// 中段の守り+3：ターンの始めと、中段に構えたときに得る。中段からほかの構えに変えると、残っている分は消える
function chuGuard(on){
  if(!C)return;
  if(on){const b0=P.block;gainBlock(3);C.kamaeBlk=(C.kamaeBlk||0)+Math.max(0,P.block-b0);return}
  const n=Math.min(C.kamaeBlk||0,P.block);C.kamaeBlk=0;
  if(n>0){P.block-=n;pop(P,'守-'+n,'deb')}
}

/* ---- 札を使う前後（kzBefore・kzAfter から） ---- */
function gBefore(c,d){
  if(!CUR)return;
  if(isBiwa())CUR.onbeat=onBeat(c);
  bakBefore(c,d);
  CUR.sosei=soseiOk(c);
  if(CUR.sosei&&C.nextSosei)delete C.nextSosei;
}
// 構えと相生で変わる、攻撃の札のダメージ（cardBonus から）
function gBonus(d){
  if(d.t!=='a')return 0;
  let b=(CUR&&CUR.sosei?3:0)+(has('zouge')&&CUR&&CUR.onbeat?2:0)+dieBonus(d);
  if(isSam()){const k=kamaeOf(P);if(k==='jo')b+=2;else if(k==='ge')b-=2}
  return b;
}
function gAfter(c,d,cur){
  biwaAfter(c,d,cur);bakAfter(c,d,cur);
  if(isMiko()&&d.t==='s')addKagura(1,true);
  if(isOnmyo()&&d.t!=='x'){
    if(cur&&cur.sosei){
      if(d.t!=='a')gainBlock(3);
      if(P.st.soseijin)gainBlock(P.st.soseijin);
      const m=(P.st.meguri||0)+1;
      if(m>=MEG_MAX){delete P.st.meguri;addSt(P,'shiki',1);pop(P,'五行円環 式+1','buf');draw(1);C.enkanN=(C.enkanN||0)+1;if(C.enkanN>=3)stamp('enkan3')}
      else{P.st.meguri=m;pop(P,'相生','buf')}
    }
    C.lastEl=elOf(c);
  }
}
// 各自の手番の始め：五行は流れを切る、構えはまた変えられる、中段は守り+3
function gPlStart(){
  C.lastEl=null;C.kamaeT=0;C.kamaeBlk=0;
  if(isSam()&&kamaeOf(P)==='chu')chuGuard(true);
  if(isBak())rollTurn();
  if(P.st.kgtSen&&dollN()<dollMax())putDoll('musha',4,3);
}
// 妖怪の攻撃1撃を受けたあと（act から）
function gHurt(e,r){
  if(isMiko()&&!r.lost&&r.b)addKagura(1,true);
  if(isSam()&&kamaeOf(P)==='ge'&&r.b&&e.hp>0){zap(e,3);pop(P,'返し','buf')}
}
// 上段は受ける1撃+2（atkDmg から。見込みでは状態だけの写しのこともある）
const gTaken=tgt=>{const u=tgt&&tgt.pc?tgt:P;return u&&u.ch==='samurai'&&kamaeOf(u)==='jo'?3:0};

/* ---- 自分の枠のゲージ ---- */
function renderGauge(){
  const row=$('meGauge');if(!row)return;
  const ch=P&&P.ch,on=!!(CB&&['miko','samurai','onmyoji','kugutsu','biwa','bakuto'].includes(ch));
  row.hidden=!on;if(!on){row.dataset.k='';return}
  const myTurn=CB.phase==='me'&&!C.done&&P.hp>0;
  let h;
  if(ch==='miko'){
    const k=P.st.kagura||0,ready=k>=KG_MAX&&myTurn;
    h=`<span class="flb" aria-hidden="true">楽</span><div class="fbar${k>=KG_MAX?' full':''}" aria-hidden="true">${[...Array(KG_MAX)].map((_,i)=>`<i class="${i<k?'on':''}"></i>`).join('')}</div>`+
      (ready?`<button class="bakebtn" data-g="kami"${busy?' disabled':''}>神降ろし</button>`:`<span class="ftx">神楽 <b>${k}</b>/${KG_MAX}</span>`);
    row.setAttribute('aria-label',`神楽${k}/${KG_MAX}`);
  }else if(ch==='samurai'){
    const k=kamaeOf(P),can=myTurn&&C.kamaeT!==CB.turn,an=C.kmAnim;C.kmAnim=null;
    // ボタンに効果のまとめ。右の札は、このターンの無料の切り替えが残っているか
    h=`<span class="flb" aria-hidden="true">構</span><div class="kamae">${Object.keys(KAMAE).map(x=>`<button class="km${x===k?' on':''}${x===an?' snap':''}" data-g="${x}" aria-pressed="${x===k}"${!can&&x!==k?' disabled':''}><span>${KAMAE[x].n}</span><small>${KM_SUM[x]}</small></button>`).join('')}</div>`+
      (myTurn?`<span class="kmleft${can?'':' used'}" aria-label="${can?'このターンはあと1回、構えを変えられる':'このターンの切り替えは使った'}">${can?'変更<b>1</b>':'済'}</span>`:'');
    row.setAttribute('aria-label',`${KAMAE[k].n}の構え：${KAMAE[k].d}`);
  }else if(ch==='kugutsu'){h=dollsHTML();row.setAttribute('aria-label',`人形 ${dollN()}体`)}
  else if(ch==='biwa'){h=biwaHTML();row.setAttribute('aria-label',`譜 ${(C.fu||[]).map(n=>NOTE[n]).join('・')}、${C.fuI||0}音目まで`)}
  else if(ch==='bakuto'){h=bakHTML();row.setAttribute('aria-label',`サイコロ ${dice().map(x=>x.v).join('・')}`)}
  else{
    const m=P.st.meguri||0,nx=C.nextSosei?'どれでも':C.lastEl==null?'':ELS[(C.lastEl+1)%5];
    h=`<span class="flb" aria-hidden="true">巡</span><div class="fbar" aria-hidden="true">${[...Array(MEG_MAX)].map((_,i)=>`<i class="${i<m?'on':''}"></i>`).join('')}</div><span class="ftx">${nx?`次は<b class="elx el${C.nextSosei?'':((C.lastEl+1)%5)}">${nx}</b>で相生`:'五行の流れ'}</span>`;
    row.setAttribute('aria-label',`巡${m}/${MEG_MAX}${nx?`、次は${nx}で相生`:''}`);
  }
  if(row.dataset.h!==h){row.dataset.h=h;row.innerHTML=h}
  row.dataset.k=ch;
}
// その主人公で初めて戦うときだけ、ゲージの見方を知らせる
function gaugeIntro(){
  const ch=P&&P.ch,G={miko:'神楽',samurai:'構え',onmyoji:'五行',kugutsu:'人形',biwa:'譜',bakuto:'サイコロ'};
  if(!G[ch])return;
  const seen=store.get('gtip',[]);if(seen.includes(ch))return;
  seen.push(ch);store.set('gtip',seen);
  toast(`自分の枠の下が「${G[ch]}」。長押しで説明が読める`);
}
function gaugeTip(){
  const ch=P&&P.ch;
  if(ch==='miko')openPanel({title:'神楽と神降ろし',cls:'tip',html:`<ul class="gloss"><li><b>神楽</b>${ST.kagura.d}</li><li><b>神降ろし</b>守り+${KAMI_BLK}。そのあと、いまの守りと同じダメージを敵全体に与える（守りは残る）</li></ul>`});
  else if(ch==='samurai')openPanel({title:'構え',cls:'tip',html:`<ul class="gloss">${Object.values(KAMAE).map(k=>`<li><b>${k.n}</b>${k.d}</li>`).join('')}<li><b>切り替え</b>自分の番に1回だけ、無償で変えられる。戦いの始めは中段</li></ul>`});
  else if(ch==='kugutsu')kgtTip();
  else if(ch==='biwa')biwaTip();
  else if(ch==='bakuto')bakTip();
  else if(ch==='onmyoji')openPanel({title:'五行',cls:'tip',html:`<ul class="gloss"><li><b>五行</b>札にはそれぞれ木・火・土・金・水のどれかがある（札の右上）</li><li><b>相生</b>前に使った札から 木→火→土→金→水→木 の順に出すと相生。攻撃の札はダメージ+3、それ以外は守り+3。光っている札が相生になる</li><li><b>五行円環</b>${ST.meguri.d}</li></ul>`});
}

/* ---- 3人の新しい札（ゲージと噛み合うもの） ---- */
Object.assign(CARDS,{
  kaguramai:{g:'舞',n:'神楽舞',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[6,2],u:[9,2],d:'守り{0}を得る。神楽+{1}。',sh:'守{0} 楽+{1}',fx:v=>{gainBlock(v[0]);addKagura(v[1])}},
  kagurasuzu:{g:'鈴',n:'神楽鈴',t:'s',r:'u',ch:'miko',c:0,tg:'s',v:[2],u:[3],d:'神楽+{0}。1枚引く。',sh:'楽+{0} 引1',fx:v=>{addKagura(v[0]);draw(1)}},
  kamaenaoshi:{g:'改',n:'構え直し',t:'s',r:'c',ch:'samurai',c:0,tg:'s',v:[5],u:[8],d:'守り{0}を得る。このターン、もう一度構えを変えられる。',sh:'守{0} 構え直し',fx:v=>{gainBlock(v[0]);C.kamaeT=0}},
  kabutowari:{g:'兜',n:'兜割り',t:'a',r:'u',ch:'samurai',c:2,tg:'e',v:[11],u:[15],d:'{0}ダメージ。上段の構えなら2回。',sh:'撃{0} 上段×2',fx:(v,T)=>{T=T1(T);hit(T,v[0]);if(kamaeOf(P)==='jo'&&T&&T.hp>0)hit(T,v[0])}},
  zanshin:{g:'残',n:'残心',t:'s',r:'u',ch:'samurai',c:1,tg:'s',v:[7,7],u:[10,9],d:'守り{0}を得る。下段の構えなら、さらに守り{1}。',sh:'守{0} 下段+{1}',fx:v=>{gainBlock(v[0]);if(kamaeOf(P)==='ge')gainBlock(v[1])}},
  gogyofu:{g:'巡',n:'五行符',t:'s',r:'c',ch:'onmyoji',c:0,tg:'s',v:[1],u:[2],d:'次に使う札は、五行に関わらず相生になる。{0}枚引く。',sh:'次は相生 引{0}',fx:v=>{C.nextSosei=1;draw(v[0])}},
  soseijin:{g:'陣',n:'相生の陣',t:'p',r:'u',ch:'onmyoji',c:1,cu:0,tg:'s',v:[3],u:[3],d:'相生で札を出すたび、守り{0}を得る。',sh:'相生で守{0}',fx:v=>{addSt(P,'soseijin',v[0]);pop(P,'陣+'+v[0],'buf')}}
});

/* ---- 御朱印：ゲージの技 ---- */
{
  const base=stampList;
  stampList=function(){
    const L=base();
    L.push({id:'kami2',sec:'技',g:'楽',n:'二度の神降ろし',how:'巫女で、1つの戦いに神降ろしを2回'},
      {id:'kamae3',sec:'技',g:'構',n:'三段の構え',how:'侍で、1つの戦いに上段・中段・下段をすべて使う'},
      {id:'enkan3',sec:'技',g:'巡',n:'五行円環',how:'陰陽師で、1つの戦いに五行円環を3回'});
    return L;
  };
}
