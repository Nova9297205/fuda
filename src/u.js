
/* ---------- 使いやすさ：見込み・用語・長押し・戦いの記録・地図の先読み・設定 ---------- */

/* 名前（同じ妖怪が並ぶときは ①② をつける） */
const CIRC='①②③④⑤';
function fName(e){
  if(!CB||!CB.foes)return e.n;
  const same=CB.foes.filter(x=>x.n===e.n);
  return same.length>1?e.n+CIRC[same.findIndex(x=>x.key===e.key)]:e.n;
}
const uName=u=>PL.includes(u)?(coop()?plName(u):'自分'):fName(u);
const who=()=>coop()?plName(P)+'の':'';

/* ---------- 戦いの記録 ---------- */
function logAdd(s,cls){if(DRY||!CB)return;const L=CB.log||(CB.log=[]);L.push(cls?[s,cls]:s);if(L.length>150)L.splice(0,L.length-150)}
// 札や妖怪の行動ひとつを1行にまとめる。途中に出た数字（ダメージ・守り・状態）を相手ごとに集める
const LOG={c:null,
  // actor：その行の主（札を使った人）。妖怪の行動では null
  begin(label,actor=P){this.c=DRY||!CB?null:{label,actor,u:new Map()}},
  add(u,t){
    if(DRY||!CB)return;
    t=String(t).replace(/-(\d)/g,'−$1');
    if(this.c){const n=u===this.c.actor&&coop()?'自分':uName(u);if(!this.c.u.has(n))this.c.u.set(n,[]);this.c.u.get(n).push(t)}
    else logAdd(`${uName(u)} ${t}`);
  },
  end(){const c=this.c;this.c=null;if(!c||DRY||!CB)return;const parts=[...c.u].map(([n,ts])=>`${n} ${ts.join(' ')}`);logAdd(c.label+(parts.length?' ▸ '+parts.join('、'):''))}
};
function openLog(){
  const L=(CB&&CB.log)||[];
  openPanel({title:'戦いの記録',cls:'logp',html:L.length?`<ol class="log">${L.map(x=>Array.isArray(x)?`<li class="${x[1]}">${x[0]}</li>`:`<li>${x}</li>`).join('')}</ol>`:'<p class="lead">まだ記録がない。</p>'});
  const b=$('ovB');b.scrollTop=b.scrollHeight;
}

/* ---------- 用語の説明 ---------- */
const GLOSS=[
  [/(^|[^体])力(\+|の効果)/,'力',()=>ST.str.d],
  [/弱\d|弱・|弱と/,'弱',()=>ST.weak.d],
  [/脆/,'脆',()=>ST.vuln.d],
  [/毒/,'毒',()=>ST.poison.d],
  [/式[+＋]|式があれば|式の値/,'式',()=>ST.shiki.d],
  [/消滅/,'消滅',()=>'使うと、この戦闘のあいだは取り除かれる（戦闘が終わればデッキに戻る）'],
  [/鍛え/,'鍛える',()=>'札が強くなり、名前に＋がつく'],
  [/使えない札|穢れ/,'呪い',()=>'穢れや祟りなど、使えない札。手札をふさぐ'],
  [/妖力/,'妖力',()=>ST.youki.d],
  [/九尾|化ける/,'九尾の姿',()=>`妖力が10たまったとき「化ける」でなる姿。化けたターンを含めて${BAKE_T}ターン、化けたとき守り+${BAKE_BLK}、攻撃の札のダメージ+${BAKE_ATK}、毎ターン1枚多く引く`],
  [/惑/,'惑',()=>ST.confuse.d],
  [/加護/,'加護',()=>ST.buffer.d]
];
// 札の説明に出てくる新しい言葉（長押しの用語集）
GLOSS.push(
  [/神楽/,'神楽',()=>ST.kagura.d],
  [/上段|中段|下段|構え/,'構え',()=>Object.values(KAMAE).map(k=>`${k.n}：${k.d}`).join('／')+'。自分の番に1回だけ変えられる'],
  [/相生|五行/,'五行と相生',()=>'札にはそれぞれ木・火・土・金・水がある。前の札から 木→火→土→金→水→木 の順に出すと相生（攻撃+3か守り+3、巡がたまる）'],
  [/人形|からくり武者/,'人形',()=>`場に${DOLL_MAX}体まで置ける。からくり武者・大からくりは打ち、呪い人形は毒を撒き、身代わり人形は妖怪の攻撃を代わりに受ける。ターンの終わり（式神のあと）に動く`],
  [/譜|一節/,'譜と一節',()=>`譜は攻と技の${FU_LEN}音の並び。合う札を出すと進み、そろうと一節（敵全体へのダメージと守り）。外すと1音戻る`],
  [/サイコロ|目が|割り振った目|丁|ゾロ目/,'サイコロ',()=>'博徒は手番の始めにサイコロを振り、目を札に割り振る。攻撃の札はダメージ+目、技の札は守り+目。丁は偶数、半は奇数、ゾロ目は同じ目がそろうこと']
);

function glossFor(c){
  const d=def(c),t=ctext(c),out=[];
  if(d.t==='p')out.push(['秘術','一度使えば、この戦闘のあいだ効果が続く']);
  GLOSS.forEach(([re,n,f])=>{if(re.test(t))out.push([n,f()])});
  return out;
}

/* ---------- ダメージの見込み ----------
   札を使う前に、盤面の写しで札の効果を試し、妖怪ごとの減り方と、次に受けるダメージを出す。
   試すあいだは演出・記録・称号を止め、乱数の位置も元に戻す */
const NOPV=new Set(['kagura','shorai','bokusen','chougou','taizan','senshou','katatagae','hangon','ekisen','fumikomi']);
function dryRun(c,T){
  const d=def(c),s0={P,C,CB,rng:rngS,uid:uidN,pn:pickN};
  let out=null;DRY=true;
  try{
    const cb={...CB,foes:CB.foes.map(e=>({...e,st:{...e.st}}))};
    const p2=linkPl({...P,st:{...P.st},pots:[...P.pots]});
    const c2=linkPc({...C,draw:[...C.draw],hand:C.hand.filter(x=>x!==c),disc:[...C.disc],exh:[...C.exh],fresh:{...C.fresh}});
    p2.pc=c2;CB=cb;P=p2;C=c2;
    C.energy-=cost(c);
    // 癖（塗壁の通せんぼ・覚の読み・河童のお辞儀など）と五行・構えも本番と同じに試す
    kzBefore(c,d);
    C.bonus=cardBonus(d);
    if(d.t==='a')C.nextAtk=0;
    const T2=kzTarget(T?cb.foes.find(e=>e.key===T.key):null,d);
    d.fx(vals(c),T2);
    if(d.t==='a'&&P.st.kensei&&C.atkN===0&&foes().length)d.fx(vals(c),T2&&T2.hp>0?T2:(d.tg==='e'?foes()[0]:null));
    C.bonus=0;
    if(d.t==='a'&&has('tsuba'))gainBlock(1);
    kzAfter(c,d);
    out={foes:cb.foes,hp:p2.hp,block:p2.block,st:p2.st,energy:c2.energy,hand:c2.hand,dolls:c2.dolls||[],rand:pickN!==s0.pn};
  }catch(err){out=null}
  finally{DRY=false;CUR=null;P=s0.P;C=s0.C;CB=s0.CB;rngS=s0.rng;uidN=s0.uid;pickN=s0.pn}
  return out;
}
// 妖怪の番の見込み：実際の順番どおりに1体ずつ数える（妖怪の手番の始めに毒で倒れる・人形と式神が先に打つ・
//   先に動いた妖怪の「脆」や「力+」が後の攻撃に乗る・身代わり人形は1撃に1体・鬼火は倒れると爆ぜる・守り削り・反撃で倒れる）。
//   me は札を使ったあとの自分（使わないときはいまの自分）、fs はそのときの妖怪、dl は自分の人形。
//   式神の狙いはランダムなので、相手が1体のときと晴明（全体）のときだけ数える。呪い人形の毒もランダムなので数えない
function foeSim(fs,me,dl){
  const R={raw:0,t:0,lost:0,poison:0,unknown:false};
  let blk=me.block+(me.st.armor||0)+(has('juzu')?me.energy*3:0),buf=me.st.buffer||0;
  const st={...me.st};
  const F=fs.filter(e=>e.hp>0).map(e=>({e,hp:e.hp,block:e.block,str:e.st.str||0}));
  const live=()=>F.filter(f=>f.hp>0);
  // 身代わり人形：自分の人形が先、なければ仲間の人形（1撃に1体だけ受ける）
  const D=[...dl.filter(x=>x.k==='kawari'),...PL.filter(pl=>pl!==P&&alive(pl)).flatMap(pl=>dolls(pl.pc).filter(x=>x.k==='kawari'))].map(x=>({hp:x.hp}));
  const hurtMe=(d,pierce)=>{if(pierce){R.lost+=d;return 0}const b=Math.min(blk,d);blk-=b;R.lost+=d-b;return b};
  // 妖怪が直接ダメージを受ける（守りから。脆なら1.5倍）。倒れたら鬼火は爆ぜる
  const zapF=(f,n)=>{
    if(f.hp<=0||f.e.st.dive)return;
    const d=kzZapMul(f.e,f.e.st.vuln?Math.floor(n*1.5):n),b=Math.min(f.block,d);f.block-=b;f.hp-=d-b;
    if(f.hp<=0)died(f);
  };
  const died=f=>{
    if(f.e.fid==='nekomata'&&!f.e.lives&&!f.rev){f.rev=1;f.hp=Math.max(8,Math.round(f.e.max*.3));f.block=0;return}
    // 仲間が倒れると、火車は亡骸をさらって体力+10・力+2、犬神は怒って力+2
    live().forEach(o=>{if(o===f)return;if(o.e.fid==='kasha'){o.hp=Math.min(o.e.max,o.hp+10);o.str+=2}else if(o.e.fid==='inugami')o.str+=2});
    if(f.e.fid==='onibi'){hurtMe(4);live().forEach(o=>{if(o!==f)zapF(o,4)})}
  };
  const keep=DRY;DRY=true;
  try{
    // 式神（相手が1体か、晴明で全体のときだけ）
    const sk=me.st.shiki||0;
    if(sk)for(let i=0;i<1+(me.st.seiryu||0);i++){const L=live();if(!L.length)break;if(me.st.seimei)L.forEach(f=>zapF(f,sk));else if(L.length===1)zapF(L[0],sk);if(me.st.byakko)blk+=me.st.byakko}
    // 人形：からくり武者・大からくりは体力のいちばん低い妖怪を打つ（からくり時計は動くたび守り+1）
    for(let r=0;r<(me.st.kgtBun?2:1);r++)for(const d of dl){
      if(d.k==='kawari')continue;
      const L=live();if(!L.length)break;
      if(d.k==='musha'||d.k==='oo')zapF(L.reduce((m,f)=>f.hp<m.hp?f:m,L[0]),d.a+(me.st.kgtAtk||0));
      else if(d.k==='yumi')L.forEach(f=>zapF(f,d.a+(me.st.kgtAtk||0)));
      else if(d.k==='noroi'&&L.length===1){const f=L[0],a=d.a+(me.st.kgtAtk||0);f.poi=(f.poi||0)+a;if(f.e.fid==='kyubi'&&f.e.st.kawa&&f.e.st.kawa<=a+(f.kawaHit||0))R.unknown=true;f.kawaHit=(f.kawaHit||0)+a}
      if(has('karakuridokei'))blk+=1;
    }
    for(const f of F){
      const e=f.e,m=e.move;
      if(f.hp<=0)continue;
      if(!kzKeepBlock(e))f.block=0;
      const poi=(e.st.poison||0)+(f.poi||0);
      if(poi&&e.fid!=='kyoukotsu'){f.hp-=kzZapMul(e,poi);if(f.hp<=0){died(f);if(f.hp<=0)continue}}
      if(e.hide){R.unknown=true;continue}
      if(!m||m.stun||m.dive||m.flee)continue;
      const cf=m.atk!=null&&e.st.confuse>0;
      if(m.shred&&!cf)blk=Math.max(0,blk-m.shred);
      if(cf){
        const others=live().filter(o=>o!==f);
        if(others.length<=1){const T=others[0]||f;for(let i=0;i<(m.x||1)&&f.hp>0&&T.hp>0;i++){const d=dmgCalc(atkB(m)+e.ab,{...e,st:{...e.st,str:f.str}},T.e),b=m.pierce?0:Math.min(T.block,d);T.block-=b;T.hp-=d-b;if(T.hp<=0)died(T)}}
      }
      if(m.atk!=null&&!cf){
        const ep={...e,st:{...e.st,str:f.str}},trio=k=>k.every(x=>F.some(o=>o.e.fid===x&&o.hp>0));
        for(let i=0;i<(m.x||1)&&f.hp>0;i++){
          const tr=['itachi1','itachi2','itachi3'],lessOne=/^itachi/.test(e.fid)&&tr.every(x=>foes().some(o=>o.fid===x))&&!trio(tr);
          let d=atkDmg(ep,lessOne?{...m,atk:m.atk-1}:m,{st});R.raw+=d;
          if(buf>0){buf--;continue}
          R.t+=d;
          const g=D.find(x=>x.hp>0);
          let kb=0;
          if(g&&d>0){const k=Math.min(g.hp,d);g.hp-=k;d-=k;if(has('karakuridokei'))blk+=1;if(me.st.kgtKek)blk+=me.st.kgtKek;kb=me.st.kgtKaeshi||0}
          const before=R.lost,b=hurtMe(d,m.pierce);
          // 反撃：小手・反撃・下段（守りで受けると3）・撥・返し糸（身代わりで受けたとき）
          let back=kb+(has('kogote')?3:0)+(me.st.counter||0)+(me.st.bachi&&b?b*me.st.bachi:0);
          if(isSam()&&kamaeOf(P)==='ge'&&b)back+=3;
          if(m.leech&&R.lost>before)f.hp=Math.min(e.max,f.hp+R.lost-before);
          if(back)zapF(f,back);
        }
      }
      if(f.hp<=0)continue;
      if(m.str)f.str+=m.str;
      if(m.strAll)live().forEach(o=>o.str+=m.strAll);
      if(!cf){if(m.vuln)st.vuln=(st.vuln||0)+m.vuln;if(m.poison)R.poison+=m.poison}
    }
  }finally{DRY=keep}
  return R;
}
let PV=null;
function renderPreview(){
  PV=null;
  if(!CB||!C)return;
  for(const e of CB.foes){const el=CB.els[e.key];if(!el)continue;const pv=el.querySelector('.pv'),gh=el.querySelector('.gh');if(pv)pv.hidden=true;if(gh)gh.hidden=true;el.classList.remove('lethal')}
  const mg=$('meBar').querySelector('.gh'),inc=$('meInc');
  const on=!busy&&!C.done&&CB.phase==='me'&&CB.turn>0&&P.hp>0;
  if(!on){mg.hidden=true;inc.innerHTML='';return}
  const s=C.sel,d=s&&def(s),map={};
  let base=null;
  if(s&&d.t!=='x'&&d.t!=='p'&&!NOPV.has(s.id)){
    const live=foes();
    if(d.tg==='e'&&live.length>1){
      // 相手を選ぶ札は、妖怪ごとに「その妖怪に使ったら」を試す
      for(const e of live){const r=dryRun(s,e);if(!r)continue;map[e.key]=r.foes.find(x=>x.key===e.key);if(!base)base={...r,foes:null}}
    }else{
      const r=dryRun(s,d.tg==='e'?live[0]:null);
      if(r){base=r;r.foes.forEach(f=>{map[f.key]=f})}
    }
  }
  PV={rand:!!(base&&base.rand)};
  if(!PV.rand)for(const e of foes()){
    const f=map[e.key],el=CB.els[e.key];if(!f||!el)continue;
    const lost=e.hp-Math.max(0,f.hp),bl=e.block-Math.max(0,f.block),pv=el.querySelector('.pv'),gh=el.querySelector('.gh');
    if(f.hp<=0){pv.textContent='討';pv.className='pv kill';pv.hidden=false;el.classList.add('lethal')}
    else if(lost>0){pv.textContent='−'+lost;pv.className='pv';pv.hidden=false}
    else if(bl>0){pv.textContent='守−'+bl;pv.className='pv blk';pv.hidden=false}
    if(lost>0){gh.style.left=(Math.max(0,f.hp)/e.max*100)+'%';gh.style.width=(lost/e.max*100)+'%';gh.hidden=false}
  }
  // 自分：妖怪の番に受けるダメージ（守り・鎧・数珠を差し引く）と、穢れ・毒
  const me=base||{hp:P.hp,block:P.block,st:P.st,energy:C.energy,hand:C.hand};
  const ia=foeSim(base&&base.foes||CB.foes,me,base?base.dolls:dolls()),lost=ia.lost;
  const kg=me.hand.filter(c=>c.id==='kegare').length*2,poi=(me.st.poison||0)+ia.poison;
  const total=Math.max(0,lost+kg+poi+(P.hp-me.hp)),after=Math.max(0,P.hp-total);
  if(total>0){mg.style.left=(after/P.max*100)+'%';mg.style.width=((P.hp-after)/P.max*100)+'%';mg.hidden=false}else mg.hidden=true;
  const parts=[ia.raw?`妖怪の攻撃 ${ia.raw}${me.st.buffer?`（加護${me.st.buffer}）`:''} → ${lost?`被害 <b>${lost}</b>`:`<b class="ok">${ia.t?'防げる':'加護で防げる'}</b>`}`:lost?`被害 <b>${lost}</b>`:'妖怪の攻撃なし'];
  if(kg)parts.push(`穢れ <b>${kg}</b>`);
  if(ia.unknown)parts.push('？ 見えない行動あり');
  if(poi)parts.push(`毒 <b>${poi}</b>`);
  // 無傷の褒美：まだ体力が減っていない戦いでは、守り切れば金+10。この手番で減る見込みなら薄く
  const nh=CB&&CB.kind!=='boss'&&C&&C.hp0!=null&&P.hp>=C.hp0;
  inc.innerHTML=(nh?`<span class="nh${total>0?' lose':''}" title="このまま体力を減らさずに勝つと金+${NOHIT_GOLD}">無傷</span>`:'')+(base?'<i>使うと</i>':'')+parts.join(' ・ ')+(after<=0?' <b class="ko">倒れる</b>':'');
}

/* ---------- 重ねて開く板（説明・記録・設定） ---------- */
let PANEL_CB=null;
function openPanel({title,html,cls='',ok='閉じる',onClose=null}){
  $('ovB').onclick=null;
  $('ovT').textContent=title;$('ovB').innerHTML=html;$('ovX').textContent=ok;PANEL_CB=onClose;
  $('ovl').className='ovl '+cls;$('ovl').hidden=false;$('ovB').scrollTop=0;
}
function closePanel(){$('ovl').hidden=true;const f=PANEL_CB;PANEL_CB=null;if(f)f()}
$('ovX').onclick=closePanel;
// 説明の板は、どこを触っても閉じる
$('ovl').onclick=e=>{if(e.target===$('ovl')||$('ovl').classList.contains('tip'))closePanel()};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('ovl').hidden)closePanel();else if(!$('sheet').hidden)$('shX').click()}});

/* ---------- 詳しい説明（長押し） ---------- */
const RAR={b:'初期',c:'並',u:'珍',r:'稀',x:'呪い'};
const glossHTML=gl=>gl.length?`<ul class="gloss">${gl.map(([n,t])=>`<li><b>${n}</b>${t}</li>`).join('')}</ul>`:'';
function cardTip(c){
  const d=def(c);
  let h=`<div class="tiprow"><div class="tipcard"></div><div><p class="tipmeta">${TYPE[d.t]}${d.t==='x'?'':'・気'+cost(c)}・${RAR[d.r]||''}${d.ch&&CHARS[d.ch]?'・'+CHARS[d.ch].n+'の札':''}</p><p>${ctext(c)}</p></div></div>`+glossHTML(glossFor(c));
  if(!c.up&&d.t!=='x'){const u={...c,up:true};h+=`<p class="upv"><b>鍛えると</b>${cost(u)!==cost(c)?`気${cost(u)}・`:''}${ctext(u)}</p>`}
  openPanel({title:cname(c),html:h,cls:'tip'});
  $('ovB').querySelector('.tipcard').appendChild(cardEl(c));
}
function foeTip(e){
  const F=FOES[e.fid],m=e.move,ks=Object.keys(e.st);
  const bk=bossArtKey(e),ta=bk?'ba-'+bk:dexArtCls(e.fid);
  let h=(ta?`<div class="tipart ${ta}" role="img" aria-label="${fName(e)}"></div>`:'')+`<p class="tipmeta">体力 ${e.hp}/${e.max}${e.block?' ・ 守り'+e.block:''}</p>`;
  if(m)h+=`<p><b>次の行動「${e.hide?'？':m.n}」</b><br>${moveDesc(m,e)}</p>`;
  const K=kzOf(e);if(K)h+=`<p class="kzp"><b>癖〔${K.g}〕${K.n}</b><br>${kzText(e)}</p>`;
  if(FOE_LORE[e.fid])h+=`<p class="lore">${FOE_LORE[e.fid]}</p>`;
  h+=ks.length?`<ul class="gloss">${ks.map(k=>`<li><b>${ST[k].n}${e.st[k]}</b>${ST[k].d}</li>`).join('')}</ul>`:'<p class="tipmeta">状態の変化はない</p>';
  openPanel({title:fName(e)+(F.boss?'（主）':F.elite?'（大妖）':''),html:h,cls:'tip'});
}
function relicTip(r){
  const R=RELICS[r];if(!R)return;
  openPanel({title:R.n,html:`<div class="tiprow"><span class="relic big">${R.g}</span><div>${R.ch&&CHARS[R.ch]?`<p class="tipmeta">${CHARS[R.ch].n}の御守${R.start?'（初期）':''}</p>`:''}<p>${R.d}</p></div></div>`,cls:'tip'});
}
function potTip(i){
  const k=P&&P.pots[i],T=k&&POTS[k];if(!T)return;
  openPanel({title:T.n,html:`<div class="tiprow"><span class="pot big">${T.g}</span><div><p>${T.d}</p><p class="tipmeta">${T.ch&&CHARS[T.ch]?CHARS[T.ch].n+'の霊薬・':''}${T.any?'いつでも使える':'戦闘中に使える'}。札と同じく、タップで選んでもう一度タップで使う</p></div></div><div class="potdrop"><button class="btn" id="potDrop">この霊薬を捨てる</button></div>`,cls:'tip'});
  const b=$('potDrop');let armed=0;
  b.onclick=e=>{
    e.stopPropagation();
    if(!armed){armed=1;b.textContent='もう一度押すと捨てる';b.classList.add('warn');return}
    closePanel();dropPot(i,k);
  };
}
function stTip(el){
  const k=el.dataset.k;
  if(k==='pwr'){const ks=stKeys(P).filter(x=>ST_PWR.has(x));openPanel({title:'札の力（'+ks.length+'）',cls:'tip',html:`<ul class="gloss">${ks.map(x=>`<li><b>${ST[x].n} ${P.st[x]}</b>${ST[x].d}</li>`).join('')}</ul>`});return}
  const S=ST[k];if(!S)return;
  openPanel({title:S.n+'（'+el.textContent+'）',html:`<p>${S.d}</p>`,cls:'tip'});
}

/* 長押しの仕組み：0.43秒触れたままで発動。直後のクリックは打ち消す（買ったり使ったりしないように） */
const LP='.cell,#hand .card,.foe,.relic,.pot[data-i],.st[data-k],.node,#meFox,#meGauge';
let lpT=0,lpX=0,lpY=0,lpSw=false,lpNode=null;
document.addEventListener('pointerdown',e=>{
  lpSw=false;clearTimeout(lpT);lpT=0;
  const el=e.target.closest(LP);
  if(!el||(e.pointerType==='mouse'&&e.button!==0)||el.closest('#ovl'))return;
  lpX=e.clientX;lpY=e.clientY;
  lpT=setTimeout(()=>{lpT=0;lpSw=true;longPress(el)},430);
},true);
document.addEventListener('pointermove',e=>{if(lpT&&Math.hypot(e.clientX-lpX,e.clientY-lpY)>10){clearTimeout(lpT);lpT=0}},true);
let lpV=null;
const lpUp=()=>{clearTimeout(lpT);lpT=0;if(lpNode){lpNode=null;mapHoldEnd(lpV||MV.main)}};
document.addEventListener('pointerup',lpUp,true);
document.addEventListener('pointercancel',lpUp,true);
document.addEventListener('click',e=>{if(lpSw){lpSw=false;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest(LP))e.preventDefault()});
function longPress(el){
  if(el.classList.contains('node')){const v=el.closest('#mvNodes')?MV.view:MV.main;if(MAP&&(v===MV.view||!$('s-map').hidden)){lpNode=el.dataset.k;lpV=v;mapHold(lpNode,v)}return}
  try{if(navigator.vibrate)navigator.vibrate(10)}catch(err){}
  if(el.matches('#hand .card')){const c=C&&C.hand.find(x=>String(x.uid)===el.dataset.uid);if(c)cardTip(c);return}
  if(el.classList.contains('cell')){if(el._card)cardTip(el._card);return}
  if(el.classList.contains('st')){stTip(el);return}
  if(el.id==='meFox'){foxTip();return}
  if(el.id==='meGauge'){gaugeTip();return}
  if(el.classList.contains('foe')){const e=CB&&CB.foes.find(x=>CB.els[x.key]===el);if(e&&e.hp>0)foeTip(e);return}
  if(el.classList.contains('relic')){relicTip(el.dataset.r);return}
  if(el.matches('.pot[data-i]'))potTip(+el.dataset.i);
}

/* ---------- 地図の先読み（マスを長押し。マウスなら重ねるだけ） ---------- */
const MAPHINT='マスを長押しすると、その先の道を表示';
function mapHold(k,v=MV.main){
  const N=MAP&&MAP.nodes;if(!N||!N[k])return;
  const seen=new Set(),st=[k];
  while(st.length){const x=st.pop();if(seen.has(x))continue;seen.add(x);(N[x].next||[]).forEach(n=>{if(N[n])st.push(n)})}
  $(v.inner).classList.add('peek');
  document.querySelectorAll(`#${v.nodes} .node`).forEach(b=>{b.classList.toggle('pth',seen.has(b.dataset.k));b.classList.toggle('hold',b.dataset.k===k)});
  document.querySelectorAll(`#${v.svg} line`).forEach(l=>l.classList.toggle('pth',seen.has(l.dataset.a)&&seen.has(l.dataset.b)));
  const cnt={};seen.forEach(x=>{if(x!==k){const t=N[x].k;cnt[t]=(cnt[t]||0)+1}});
  const list=['fight','elite','event','rest','shop','chest'].filter(t=>cnt[t]).map(t=>`<span class="mk k-${t}"><b>${NODE[t].g}</b>${cnt[t]}</span>`).join('');
  $(v.info).innerHTML=`${NODE[N[k].k].n}から先：${list||'なし'}${cnt.boss?'<span class="mk k-boss"><b>主</b></span>':''}`;
  $(v.info).classList.add('on');
}
function mapHoldEnd(v=MV.main){
  $(v.inner).classList.remove('peek');
  document.querySelectorAll(`#${v.nodes} .node.pth,#${v.nodes} .node.hold,#${v.svg} line.pth`).forEach(x=>x.classList.remove('pth','hold'));
  $(v.info).classList.remove('on');$(v.info).textContent=MAPHINT;
}
for(const v of [MV.main,MV.view]){
  $(v.nodes).addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('.node');if(b)mapHold(b.dataset.k,v)});
  $(v.nodes).addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('.node');if(b&&!b.contains(e.relatedTarget))mapHoldEnd(v)});
}

/* ---------- いつでも地図（上の「階」を押す。見るだけで、長押しの先読みはできる） ---------- */
function openMapView(){
  if(!MAP||!P)return;
  // 地図の画面では、いまの場所まで流すだけ
  if(!$('s-map').hidden){const sc=$('mapScroll'),cy=P.pos?MAP.nodes[P.pos].y:FLOORS*72+100;sc.scrollTo({top:Math.max(0,cy-sc.clientHeight*.72),behavior:'smooth'});return}
  const n=P.pos&&MAP.nodes[P.pos];
  $('mvF').textContent=`${n?'いま：'+(n.fury?'荒ぶる大妖':NODE[n.k].n):'まだ出立前'}（${$('hFloor').textContent}）`;
  $('mapOv').hidden=false;drawMap(MV.view,true);
  $('mvX').focus({preventScroll:true});
}
function closeMapView(){if($('mapOv').hidden)return;mapHoldEnd(MV.view);$('mapOv').hidden=true}
$('hMap').onclick=openMapView;$('mvX').onclick=closeMapView;
$('mapOv').addEventListener('click',e=>{if(e.target.id==='mapOv')closeMapView()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('mapOv').hidden)closeMapView()});

/* ---------- 中断して表題へ ----------
   旅は場面ごと・一手ごとに自動で残っている。表題の「つづける」で、この場面から再開できる。
   札が飛んでいる間や妖怪の番は、動きが終わってから中断する */
function suspendRun(){
  closePanel();closeSheet();closeMapView();
  const go=()=>{
    if(!loadSave(runKey()))return;// 旅が終わった（倒れた・踏破した）ときは、そのまま結末の画面へ
    if(CB&&C&&!C.done&&!$('s-combat').hidden)save('combat');
    else if(!$('s-map').hidden)save('map');
    title();toast('旅を中断した。表題の「つづける」で、この場面から再開できる');
  };
  // 戦闘では、自分の手番で動きが止まっているときだけ（妖怪の番の途中なら、次の手番が来てから）
  const idle=()=>{if(busy)return false;if(CB&&!$('s-combat').hidden)return !!(C&&!C.done&&CB.phase==='me');return true};
  if(idle()){go();return}
  toast('動きが終わったら中断する');
  const t0=Date.now(),iv=setInterval(()=>{if(!idle()&&Date.now()-t0<30000&&loadSave(runKey()))return;clearInterval(iv);if(idle())go()},120);
}

/* ---------- ターン終了の確認 ---------- */
let endArmT=0,endArmTo=0;
function tapEnd(){
  if(!C||busy||C.done)return;
  if(OPT.confirm&&C.energy>0&&C.hand.some(canPlay)&&Date.now()-endArmT>=2500){
    endArmT=Date.now();render();toast(`まだ使える札がある（気が${C.energy}残っている）`);
    clearTimeout(endArmTo);endArmTo=setTimeout(()=>{if(C&&!busy&&!$('s-combat').hidden)render()},2600);
    return;
  }
  endArmT=0;endTurn();
}

/* ---------- 設定 ---------- */
function applyOpt(){document.body.classList.toggle('calm',!!OPT.fx);document.body.classList.toggle('onehand',!!OPT.onehand);document.body.classList.toggle('big',!!OPT.big);document.body.classList.toggle('cvd',!!OPT.cvd)}
function openOpt(){
  const seg=(key,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button data-o="${key}" data-v="${v}" class="${(key==='spd'?SPD:OPT[key])===v?'on':''}" aria-pressed="${(key==='spd'?SPD:OPT[key])===v}">${l}</button>`).join('')}</div>`;
  const row=(t,s,d)=>`<div class="orow"><div><strong>${t}</strong>${d?`<span>${d}</span>`:''}</div>${s}</div>`;
  // 旅の途中なら、いちばん上に「地図を見る」「中断して表題へ」
  const inRun=!!(RUN&&P&&loadSave(runKey())&&['map','combat','reward','event','shop','rest'].some(s=>!$('s-'+s).hidden));
  openPanel({title:'設定',cls:'optp',html:
    (inRun?`<div class="orun"><button class="btn" id="oMap">地図を見る</button>${NET.inRun?'':'<button class="btn osus" id="oSus">中断して表題へ</button>'}<p>${NET.inRun?'みんなの旅は、表題の「みんなで遊ぶ」から「つづける」で、同じ人たちと続けられる':'旅はいつも自動で残っている。表題の「つづける」で、この場面から再開できる'}</p></div>`:'')+
    row('曲',seg('bgm',[[0,'なし'],[1,'小'],[2,'中'],[3,'大']]),'場面ごとの曲（琴・笛・太鼓）の大きさ')+
    row('効果音',seg('snd',[[0,'なし'],[1,'小'],[2,'中'],[3,'大']]),'札や攻撃の音の大きさ')+
    row('振動',seg('buzz',[[1,'する'],[0,'しない']]),'当たった・勝った・負けたときに震える（対応している端末のみ）')+
    row('演出の速さ',seg('spd',[[1,'×1'],[2,'×2'],[3,'×3']]),'戦闘の動きや文字の流れる速さ')+
    row('揺れと光',seg('fx',[[0,'ふつう'],[1,'控えめ']]),'画面の揺れ・赤い点滅・脈打つ光を抑える')+
    row('文字の大きさ',seg('big',[[0,'ふつう'],[1,'大きめ']]),'説明やボタンの文字を大きくする')+
    row('片手で遊ぶ',seg('onehand',[[0,'ふつう'],[1,'片手']]),'下の操作（ターン終了・山・捨て札）を、右の親指で押しやすい位置に寄せる')+
    row('色の見分け',seg('cvd',[[0,'ふつう'],[1,'見分けやすく']]),'赤と緑で分けている色を、青と橙に変える（状態・札の気・増減の数字）')+
    row('ターン終了の確認',seg('confirm',[[1,'する'],[0,'しない']]),'使える札が残っているときは、もう一度押して終える')+
    row('決める前の確かめ',seg('tap2',[[1,'する'],[0,'しない']]),'道・選択肢・札の受け取り・買い物は、同じものを2回タップして決める（誤タップ防止）')+
    row('手ほどき',seg('coach',[[1,'出す'],[0,'出さない']]),'はじめての場面で、短い説明を出す')+
    syncRow()+`<div class="ohow"><button class="btn" id="oHow">遊び方を読む</button></div>`});
  if($('oSync'))$('oSync').onclick=e=>{e.stopPropagation();syncAsk()};
  $('ovB').onclick=e=>{
    const b=e.target.closest('button[data-o]');if(!b)return;
    const k=b.dataset.o,v=+b.dataset.v;
    if(k==='spd')setSpd(v);else{OPT[k]=v;store.set('opt',OPT);applyOpt();if(k==='bgm')BGM.refresh();if(C&&!$('s-combat').hidden)render()}
    const top=$('ovB').scrollTop;openOpt();$('ovB').scrollTop=top;
  };
  if($('oSus')){$('oSus').onclick=suspendRun;$('oMap').onclick=()=>{closePanel();openMapView()}}
  $('oHow').onclick=e=>{e.stopPropagation();openHow()};
}
