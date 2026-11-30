
/* ---------- 戦闘の描画と操作 ---------- */
// 妖力と九尾の姿は、自分の枠のゲージに出すので札（状態の小札）には並べない
const GAUGE_ST=new Set(['youki','bake','kagura','meguri']);
// 状態の向き：持ち主にとって悪いもの（▼）・癖や仕掛け（◆）・それ以外はよいもの（▲）
const ST_DEB=new Set(['weak','vuln','poison','drain','bind','confuse','ito','wrap','wrapped','mawari']);
const ST_NEU=new Set(['sara','hirari','dive','sky','gulp','kawa','kubi','ken','iwa','loot','fury','yomi']);
// 数の意味：手番ごとに1減る（T）・回数で消える（回）・そのほかは量や強さ
const ST_TURN=new Set(['weak','vuln']),ST_CNT=new Set(['buffer']);
const stPol=k=>ST_DEB.has(k)?'deb':ST_NEU.has(k)?'neu':'buf';
const stUnit=k=>ST_TURN.has(k)?'T':ST_CNT.has(k)?'回':'';
const stMark={buf:'▲',deb:'▼',neu:'◆'};
const stKeys=u=>{const ks=Object.keys(u.st).filter(k=>ST[k]&&u.st[k]&&!(GAUGE_ST.has(k)&&PL.includes(u)));const o={buf:0,deb:1,neu:2};return ks.sort((a,b)=>o[stPol(a)]-o[stPol(b)])};
function stChip(k,v){const p=stPol(k),un=stUnit(k);return `<span class="st ${p} ${ST[k].c}" data-k="${k}"><i aria-hidden="true">${stMark[p]}</i>${ST[k].n}<b>${v}</b>${un?`<small>${un}</small>`:''}</span>`}
// 札や御守で付いた「ずっと効く力」は、主人公の側では2つ以上あると1つの札「札の力」にまとめる（長押しで一覧）
const ST_PWR=new Set(['venom','mushi','kuyou','thorns','dex','raijin','ikki','norito','ama','tenshou','zanshin','musou','kensei','bachi','chihaya','tokoyo','tousha','byakko','seimei','seiryu','longbake','sennen','bakeE','keikoku','soseijin','kgtAtk','kgtBun','kgtSen','kgtKek','kgtDraw','kgtKaeshi','dollMax','gen','utaE','heikyoku','zankyou','meishu','tekka','saiUp','saiN','tenun','armor','barricade','insight']);
function stsHTML(u){
  let ks=stKeys(u),pw='';
  if(!u.fid){const ps=ks.filter(k=>ST_PWR.has(k));if(ps.length>=2){ks=ks.filter(k=>!ST_PWR.has(k));pw=`<span class="st buf s-str pwr" data-k="pwr" data-u="me"><i aria-hidden="true">▲</i>札の力<b>${ps.length}</b></span>`}}
  return bossSts(u)+(u.yomi?`<span class="st neu s-yomi" data-k="yomi"><i aria-hidden="true">◆</i>読${u.yomi==='a'?'攻':'技'}</span>`:'')+ks.map(k=>stChip(k,u.st[k])).join('')+pw}
// 癖の状態（皿・化けの皮など）は癖の説明と重なるので、詳しい説明では省く
const KZ_ST=new Set(['sara','hirari','dive','sky','mawari','gulp','kawa','kubi']);
const stVal=(k,v)=>ST_TURN.has(k)?`残り${v}ターン`:ST_CNT.has(k)?`あと${v}回`:`${v}`;
function stsDesc(u){
  const ks=stKeys(u).filter(k=>!(kzOf(u)&&KZ_ST.has(k)));
  if(!ks.length)return '';
  const lab={buf:'よい効果',deb:'悪い効果',neu:'仕掛け'};
  return `<div class="dsec dsts">${ks.map(k=>{const p=stPol(k);return `<div class="dst ${p}"><span class="st ${p} ${ST[k].c}"><i aria-hidden="true">${stMark[p]}</i>${ST[k].n}<b>${u.st[k]}</b>${stUnit(k)?`<small>${stUnit(k)}</small>`:''}</span><span class="dstx"><em class="sr">${lab[p]}：</em>${ST[k].d}${ST_TURN.has(k)||ST_CNT.has(k)?`（${stVal(k,u.st[k])}）`:''}</span></div>`}).join('')}</div>`;
}
function intentHTML(e){
  const m=e.move;if(!m)return '';
  const p=[];
  if(m.stun)return `<span class="i-deb">${m.lbl||'縛'}</span>`;
  // 化け狸：攻撃を当てるまで行動が見えない。覚：読みを添える
  if(e.hide)return '<span class="i-unk">？</span>';
  if(m.dive)return '<span class="i-def">潜</span>';
  // 惑わされていれば、攻撃はほかの妖怪へ向かい、崩し・盗み・呪いも外れる
  const cf=m.atk!=null&&e.st.confuse>0;
  if(m.shred&&!cf)p.push('<span class="i-deb">崩</span>');
  if(cf)p.push(`<span class="i-cf">惑 攻${m.x>1?m.x+'回':''}</span>`);
  else if(m.atk!=null){const n=atkDmg(e,m,P),b0=Math.max(0,atkB(m)+e.ab+kzAtk0(e,m,P)),dv=n>b0?'up':n<b0?'dn':'';
    p.push(`<span class="i-atk">攻 ${dv?`<b class="lv ${dv}">${dv==='up'?'▲':'▼'}${n}</b>`:n}${m.x>1?'×'+m.x:''}${m.pierce?' 貫':''}</span>`)}
  if(m.blk)p.push('<span class="i-def">守</span>');
  if(m.healAlly||m.heal)p.push('<span class="i-def">癒</span>');
  if(m.cleanse||m.cleanseAll)p.push('<span class="i-def">浄</span>');
  if(m.summon)p.push('<span class="i-buf">召</span>');
  if(m.str||m.strAll||m.ritual)p.push('<span class="i-buf">強</span>');
  if(m.steal&&!cf)p.push('<span class="i-buf">盗</span>');
  if(m.flee)p.push('<span class="i-buf">逃</span>');
  if(!cf&&(m.weak||m.vuln||m.poison||m.curse||m.drain||m.bind||m.dispel||m.ito||m.wrap))p.push('<span class="i-deb">呪</span>');
  if(m.gulp&&!cf)p.push('<span class="i-deb">呑</span>');
  if(m.sip)p.push('<span class="i-deb">茶</span>');
  if(m.brk)p.push(`<span class="i-brk">崩${Math.max(0,m.brk-(e.dmgT||0))}</span>`);
  return p.join('');
}
// 予告の数字が増減している理由（妖怪の力・弱、あなたの脆・構えなど）
function atkWhy(e,m){
  const n=atkDmg(e,m,P),b0=Math.max(0,atkB(m)+e.ab+kzAtk0(e,m,P));if(n===b0)return '';
  const r=[];
  if(e.st.str)r.push(`妖怪の力${e.st.str>0?'+':''}${e.st.str}`);
  if(gTaken(P))r.push(`上段の構え+${gTaken(P)}`);
  if(e.st.weak)r.push('妖怪の弱で×0.75');
  if(P.st.vuln)r.push('あなたの脆で×1.5');
  if(P.st.tokoyo)r.push(`常世−${P.st.tokoyo}`);
  return `<span class="why">（もとは${b0}${r.length?'。'+r.join('・'):''}）</span>`;
}
// 手札の攻撃の札：力・弱・構え・相生などで変わったダメージを、札の数字に▲▼で出す（相手の脆は1体のときだけ）
const SH_DMG=/^(撃|全|乱)\{0\}/,SH_SKIP=new Set(['gou']);
function shLive(c){
  const d=def(c),v=vals(c);
  if(!CB||!C||C.done||d.t!=='a'||v[0]==null||!SH_DMG.test(d.sh||'')||SH_SKIP.has(c.id))return cshort(c);
  const f=foes(),T=f.length===1?f[0]:{st:{}},sv=C.bonus;let n;
  try{C.bonus=cardBonus(d);n=dmgCalc(v[0],P,T)}catch(err){n=v[0]}finally{C.bonus=sv}
  if(n===v[0])return cshort(c);
  return fill(d.sh.replace('{0}',`<b class="lv ${n>v[0]?'up':'dn'}">${n}</b>`),v);
}
function moveDesc(m,e){
  const p=[];
  if(m.stun)return m.sd||'影縫いで動けない';
  if(e&&e.hide)return '何をするか分からない（攻撃の札を当てると見破れる）';
  if(m.dive)return '水に潜る（次のあなたの手番のあいだ、ダメージを受けない）';
  const cf=m.atk!=null&&e.st.confuse>0;
  if(cf){
    const alone=!CB||foes().filter(f=>f!==e).length===0;
    p.push(`惑わされていて、攻撃${m.x>1?m.x+'回':''}は${alone?'自分':'ほかの妖怪'}に向かう（崩し・盗み・呪いも外れる）`);
  }
  if(m.shred&&!cf)p.push(`守りを${m.shred}崩す`);
  if(m.atk!=null&&!cf)p.push(`${atkDmg(e,m,P)}ダメージ${m.x>1?'を'+m.x+'回':''}${m.pierce?'（守りを貫く）':''}${atkWhy(e,m)}`);
  if(m.steal&&!cf)p.push(`金を${m.steal}盗む`);
  if(m.flee)p.push('盗んだ金を持って逃げる');
  if(m.blk)p.push(`守り${m.blk}を得る`);
  if(m.str)p.push(`力+${m.str}`);
  if(m.ritual)p.push(`以後、手番ごとに力+${m.ritual}`);
  if(m.strAll)p.push(`仲間全員の力+${m.strAll}`);
  if(m.healAlly)p.push(`仲間の体力を${m.healAlly}回復`);
  if(m.heal)p.push(`体力を${m.heal}回復`);
  if(m.cleanse)p.push('自分の毒・弱・脆を消す');
  if(m.cleanseAll)p.push('仲間全員の毒・弱・脆を消す');
  if(m.summon)p.push(`${m.summon.map(id=>FOES[id].n).join('と')}を呼ぶ`);
  if(m.copy)p.push('（あなたが最後に使った札の影）');
  if(m.sip)p.push('霊薬を1つ勝手に飲んで16回復（なければ8回復）');
  if(m.leech)p.push('削った体力のぶん回復する');
  if(m.horn)p.push('守りで防ぎきると角が刺さり、次は動けない');
  if(m.land)p.push('このあと地に降りて脆になる');
  if(m.brk)p.push(`このターンに${m.brk}以上のダメージを与えると転んで不発（いま${e.dmgT||0}）`);
  if(!cf){
    if(m.drain)p.push(`次の手番の気を${m.drain}減らす`);
    if(m.bind)p.push(`次の手番に引く札を${m.bind}枚減らす`);
    if(m.dispel)p.push('式と力を半分にする');
    if(m.weak)p.push(`弱${m.weak}を与える`);
    if(m.vuln)p.push(`脆${m.vuln}を与える`);
    if(m.poison)p.push(`毒${m.poison}を与える`);
    if(m.curse)p.push(`捨て札に穢れを${m.curse}枚混ぜる`);
    if(m.ito)p.push('次の手番、手札の1枚に糸がからむ（その札の気+1）');
    if(m.wrap)p.push('次の手番、札は3枚までしか使えない');
    if(m.gulp)p.push('捨て札から一番気の重い札を丸呑みにする');
  }
  return p.join('、');
}
function cardEl(c,tag='div'){
  const d=def(c),el=document.createElement(tag);seen('card',c.id);
  // 陰陽師の札には五行。いま出すと相生になる札は光らせる
  const gy=isOnmyo()&&CB&&C&&C.hand.includes(c)&&d.t!=='x';
  // 琵琶法師：譜に合う札も光らせる。博徒：サイコロを選んでいれば、割り振れる札を示す
  const inHand=!!(CB&&C&&C.hand.includes(c));
  const lit=gy&&soseiOk(c)||inHand&&onBeat(c),dt=inHand&&isBak()&&C.dieSel!=null&&(d.t==='a'||d.t==='s');
  el.className='card '+{a:'atk',s:'skl',p:'pow',x:'cur'}[d.t]+(d.r==='u'?' r-u':d.r==='r'?' r-r':'')+(c.up?' up':'')+(c.seal?' sealed':'')+(c.web?' web':'')+(lit?' sosei':'')+(dt?' dietgt':'');
  // 気が変わっている札：値引きは緑、糸やあべこべで重くなったら赤
  const cm=costMod(c);
  const dv=inHand&&c.die!=null&&dice()[c.die]&&dice()[c.die].by===c.uid?dice()[c.die].v:0;
  el.innerHTML=`${dv?`<span class="dieb" aria-label="目${dv}">${dv}</span>`:''}${c.seal&&SEALS[c.seal]?`<span class="seal s-${c.seal}" aria-hidden="true">${SEALS[c.seal].g}</span>`:''}${gy?`<span class="el el${elOf(c)}" aria-label="${ELS[elOf(c)]}">${ELS[elOf(c)]}</span>`:''}<span class="cost${c.dc||cm<0?' down':cm>0?' heavy':''}">${d.t==='x'?'－':cost(c)}</span><span class="ty" aria-hidden="true">${{a:'攻',s:'技',p:'秘',x:'呪'}[d.t]}</span><span class="gl">${d.g}</span><span class="sh">${inHand?shLive(c):cshort(c)}</span>`;
  el.setAttribute('aria-label',`${cname(c)}、気${cost(c)}、${ctext(c)}`);
  return el;
}
// 妖怪が横一列に収まらないときは、少し小さく並べる（山の主と手下で4体など）
function foesFit(){
  const box=$('foes'),fs=C.foes.filter(e=>e.hp>0||e.pile);
  // 絵のある山の主は後ろに大きく（stage）。横一列に並ぶのは手下だけ
  // 背の低い画面で手下もいるとき（tight）は、山の主も手下と同じ列に小さく並べる
  const art=fs.find(e=>bossArtKey(e)),row=art?fs.filter(e=>e!==art):fs;
  const tight=!!art&&row.length>0&&box.clientHeight>0&&box.clientHeight<300;
  box.classList.toggle('stage',!!art);box.classList.toggle('tight',tight);
  const need=row.reduce((t,e)=>t+(FOES[e.fid].boss?150:104),0)+(tight?130:0)+6*Math.max(0,row.length-(tight?0:1));
  box.classList.toggle('crowd',row.length+(tight?1:0)>=3&&need>(box.clientWidth||innerWidth));
  if(art)bossFit(box,art,tight);
}
function buildFoes(){
  const box=$('foes');box.innerHTML='';C.els={};
  for(const e of C.foes){
    // 骨の山（組み直しを待つ骸骨）は、倒れたまま場に残す
    if(e.hp<=0&&!e.pile)continue;
    const F=FOES[e.fid],el=document.createElement('div');seen('foe',e.fid);
    el.className='foe'+(F.elite?' elite':'')+(F.boss?' boss':'')+(bossArtKey(e)?' art':'')+(foeArt(e)?' fart':'');
    el.innerHTML=`<div class="intent"></div><div class="fw" style="--d:${(-Math.random()*3).toFixed(2)}s">${foeFaceHTML(e)}<span class="pv" hidden></span></div><div class="nm">${fName(e)}${kzChip(e)}</div><div class="ubar"><i></i><b class="gh" hidden></b></div><div class="uhp"></div><div class="sts"></div>`;
    el.onclick=ev=>{ev.stopPropagation();tapFoe(e)};
    box.appendChild(el);C.els[e.key]=el;
  }
  foesFit();
}
// 中身が変わったときだけ書き換える（同じ中身で作り直すと、そのたびに見た目の計算がやり直しになり、スマホで引っかかる）
function setH(el,h){if(el&&el.__h!==h){el.__h=h;el.innerHTML=h}}
function render(){
  renderHUD();
  if(!C)return;
  setFace($('me').querySelector('.lb'),faceKey(P));
  const s=C.sel;
  const tgt=!!(s&&def(s).tg==='e'&&canPlay(s));
  $('foes').classList.toggle('targeting',tgt);
  for(const e of C.foes){
    const el=C.els[e.key];if(!el)continue;
    el.classList.toggle('dead',e.hp<=0);
    el.classList.toggle('bones',e.hp<=0&&!!e.pile);
    // 塗壁の通せんぼ：単体の札で選べない妖怪は薄く
    el.classList.toggle('shut',tgt&&e.hp>0&&kzTarget(e,def(s))!==e);
    const nm=el.querySelector('.nm'),nh=fName(e)+kzChip(e);if(nm.dataset.h!==nh){nm.dataset.h=nh;nm.innerHTML=nh}
    el.classList.toggle('info',C.info===e&&e.hp>0);
    if(e.hp<=0&&e.pile){el.querySelector('.uhp').innerHTML=`<span>骨の山 ・ あと${e.pile}</span>`;const it=el.querySelector('.intent');it.innerHTML='';it.dataset.ih='';el.querySelector('.sts').innerHTML='';continue}
    // 行動の表示が変わったときだけ、ぽんと出し直す
    const it=el.querySelector('.intent'),ih=e.hp>0?intentHTML(e):'';
    if(it.dataset.ih!==ih){it.dataset.ih=ih;it.innerHTML=ih;it.classList.remove('inew');void it.offsetWidth;it.classList.add('inew')}
    el.querySelector('.ubar i').style.width=(e.hp/e.max*100)+'%';
    el.querySelector('.ubar').classList.toggle('shield',e.block>0);
    setH(el.querySelector('.uhp'),(e.block?`<span class="blk">守${e.block}</span>`:'')+`<span>${e.hp}/${e.max}</span>`);
    setH(el.querySelector('.sts'),stsHTML(e));
    // 大天狗：烏天狗がいるあいだは隠れ蓑で姿が透ける
    if(e.fid==='daitengu')el.classList.toggle('cloak',e.hp>0&&C.foes.some(f=>f.fid==='karasu'&&f.hp>0));
  }
  $('meBar').firstElementChild.style.width=(P.hp/P.max*100)+'%';
  $('meBar').classList.toggle('shield',P.block>0);
  setH($('meHp'),(P.block?`<span class="blk">守${P.block}</span>`:'')+`<span>${P.hp}/${P.max}</span>`);
  setH($('meSts'),stsHTML(P));
  renderFox();renderGauge();
  const mgN=Math.min(6,Math.max(3,C.energy));
  setH($('energy'),`${C.energy}<small>/3</small><span class="mgs" aria-hidden="true">${[...Array(mgN)].map((_,i)=>`<i class="mg${i<C.energy?'':' off'}${i>=3?' ex':''}"></i>`).join('')}</span>`);
  // 構えの気配：上段は朱、下段は藍の縁（中段はいつもの枠）
  const kmk=typeof isSam==='function'&&isSam()?kamaeOf(P):'';$('me').classList.toggle('km-jo',kmk==='jo');$('me').classList.toggle('km-ge',kmk==='ge');
  $('energy').classList.toggle('empty',C.energy===0);
  setH($('pDraw'),`山 <b>${C.draw.length}</b>`);
  setH($('pDisc'),`捨 <b>${C.disc.length}</b>`);
  $('endTurn').disabled=busy||C.done;
  // ターン終了の確認：1回目のタップから2.5秒は「もう一度で終える」
  const armed=Date.now()-endArmT<2500&&!busy&&!C.done;
  $('endTurn').textContent=armed?'もう一度で終える':coop()&&PL.some(pl=>pl!==P&&alive(pl)&&pl.pc&&!pl.pc.done)?'番を終える':'ターン終了';
  $('endTurn').classList.toggle('arm',armed);
  $('endTurn').classList.toggle('ready',!armed&&!busy&&!C.done&&C.turn>0&&!C.hand.some(canPlay));
  renderPreview();renderDetail();renderHand();
  // 山の主の姿の大きさは、下の欄や説明の高さが決まってから合わせる
  if($('foes').classList.contains('stage'))foesFit();
}
// 手札の要素の控え。保存には入れない（数えない持ち物にする）
function setHandEls(m){Object.defineProperty(C,'handEls',{value:m,writable:true,configurable:true,enumerable:false})}
function renderHand(){
  const h=$('hand'),old=C.handEls instanceof Map?C.handEls:new Map(),keep=new Map(),nodes=[];h.className='hand'+(frameOf(P.ch)?' fr-'+frameOf(P.ch):'');
  const n=C.hand.length,prev=C.shown||new Set(),now=new Set();
  if(!n){h.replaceChildren();setHandEls(keep);C.shown=now;return}
  // 扇形に広げる。新しく引いた札だけ、山札から配られる動きをつける
  const W=h.clientWidth,gap=n>1?Math.min(6,(W-n*CW)/(n-1)):0,mid=(n-1)/2,spread=Math.min(3.5,20/n);
  let k=0;
  C.hand.forEach((c,i)=>{
    const el=cardEl(c,'button');el.dataset.uid=c.uid;now.add(c.uid);
    if(!canPlay(c))el.classList.add('no');
    if(C.sel===c)el.classList.add('sel');
    if(!prev.has(c.uid)){el.classList.add('deal');el.style.animationDelay=(k++*70)+'ms'}
    if(i)el.style.marginLeft=gap+'px';
    const off=i-mid;
    el.style.setProperty('--rot',(off*spread).toFixed(2)+'deg');
    el.style.setProperty('--ty',(off*off*spread*.35).toFixed(1)+'px');
    el.style.zIndex=C.sel===c?30:i+1;
    // 前と同じ見た目なら、前の要素をそのまま使う（配られる動きは付け直さない）
    const key=el.outerHTML.replace(/ deal|animation-delay:[^;]*;/g,''),o=old.get(c.uid);
    if(o&&o.key===key&&prev.has(c.uid)&&!o.el.classList.contains('fly')){o.el.classList.remove('deal');o.el.style.animationDelay='';keep.set(c.uid,o);nodes.push(o.el);return}
    el.onclick=ev=>{ev.stopPropagation();tapCard(c)};
    keep.set(c.uid,{key,el});nodes.push(el);
  });
  if(nodes.length!==h.children.length||nodes.some((x,i)=>h.children[i]!==x))h.replaceChildren(...nodes);setHandEls(keep);
  C.shown=now;
}
function renderDetail(){
  const real=$('detail'),el={set innerHTML(v){setH(real,v)}};
  if(C.pot!=null&&P.pots[C.pot]){
    const T=POTS[P.pots[C.pot]];
    el.innerHTML=`<b>${T.n}</b>〔霊薬〕${T.d}<span class="hint">もう一度タップで使う・長押しで捨てられる</span>`;
  }else if(C.sel){
    const c=C.sel,d=def(c);
    const how=d.t==='x'?'この札は使えない':C.lim&&C.played>=C.lim?'巻きつかれていて、このターンはもう札を使えない':!canPlay(c)?'気が足りない':(d.tg==='e'&&tgtList(d).length>1?'使う相手をタップ':'もう一度タップで使う');
    // 札に出てくる用語の説明（多いときは2つまで。すべては長押しで）
    const gl=glossFor(c).slice(0,2).map(([n,t])=>`<small class="gl1"><b>${n}</b>${t}</small>`).join('');
    el.innerHTML=`<b>${cname(c)}</b>〔気${cost(c)}・${TYPE[d.t]}〕${ctext(c)}${gl}<span class="hint">${how}${PV&&PV.rand?' ・ 当たる敵はランダム':''}</span>`;
  }else if(C.info==='me'){
    el.innerHTML=`<div class="dhead"><b>${coop()?plName(P):'あなた'}</b><span>体力${P.hp}/${P.max}${P.block?'・守り'+P.block:''}</span></div>${stsDesc(P)||'<div class="dsec">状態の変化はない</div>'}`;
  }else if(C.info&&C.info.hp>0){
    const e=C.info;
    el.innerHTML=`<div class="dhead"><b>${fName(e)}</b><span>体力${e.hp}/${e.max}${e.block?'・守り'+e.block:''}</span></div><div class="dsec"><span class="dk">次</span><b>「${e.hide?'？':e.move.n}」</b> ${moveDesc(e.move,e)}</div>${kzLine(e)}${stsDesc(e)}`;
  }else el.innerHTML=busy?(C.turn&&CB.phase==='foe'?'妖怪の手番…':''):(coop()?(NET.inRun?(C.done?'<b>番を終えた</b>。仲間が終えるのを待っている<br>':'<b>あなたの番</b>（仲間も同時に動いている）<br>'):`<b>${plName(P)}の番</b>（上の名前の札で交代）<br>`):'')+'札をタップで選ぶ・長押しで説明。妖怪をタップで次の行動。';
}
function tapCard(c){
  // 博徒：サイコロを選んでいれば、その札に割り振る
  if(isBak()&&C.dieSel!=null&&!busy){assignDie(c);return}
  if(busy||C.done)return;
  C.info=null;C.pot=null;
  if(C.sel!==c){C.sel=c;render();return}
  if(!canPlay(c)){toast(def(c).t==='x'?'この札は使えない':C.lim&&C.played>=C.lim?'巻きつかれていて、もう札を使えない':'気が足りない');return}
  const f=tgtList(def(c));
  if(def(c).tg==='e'&&f.length>1){toast('使う相手の妖怪をタップ');return}
  playCard(c,f[0]);
}
// 単体の札を向けられる妖怪（塗壁が通せんぼしていれば塗壁だけ）
const tgtList=d=>{const f=foes();return d.tg==='e'?f.filter(e=>kzTarget(e,d)===e):f};
function tapFoe(e){
  if(busy||!C||C.done||e.hp<=0)return;
  const c=C.sel;
  if(c&&def(c).tg==='e'){
    if(!canPlay(c)){toast(C.lim&&C.played>=C.lim?'巻きつかれていて、もう札を使えない':'気が足りない');return}
    if(kzTarget(e,def(c))!==e){toast('塗壁が通せんぼしている。単体の札は塗壁にしか使えない');return}
    playCard(c,e);return;
  }
  C.sel=null;C.pot=null;C.info=C.info===e?null:e;render();
}
// 協力プレイでは、操作中でない人や妖怪の番の演出は上の名前の札に出す
function unitEl(u){
  if(PL.includes(u))return coop()&&(u!==P||(CB&&CB.phase==='foe'))?$('pt'+PL.indexOf(u)):$('me');
  return CB&&CB.els[u.key];
}
function pop(u,t,cls){
  if(DRY)return;
  // 戦いの記録：札や行動の途中なら、その行に。単独ではダメージだけ残す
  if(LOG.c||/^(dmg|poi)/.test(cls))LOG.add(u,t);
  SFX.pop(u,cls,t);
  const el=unitEl(u);if(!el)return;
  const s=document.createElement('span');s.className='pop '+cls;s.textContent=t;
  s.style.marginLeft=(Math.random()*40-20).toFixed(0)+'px';
  el.appendChild(s);setTimeout(()=>s.remove(),1000);
  FX.onPop(u,cls.split(' ')[0]);
}
function anim(u,cls){
  if(DRY)return;
  const el=unitEl(u);if(!el)return;
  const f=PL.includes(u)?el:el.querySelector('.face');
  f.classList.remove(cls);void f.offsetWidth;f.classList.add(cls);
  f.addEventListener('animationend',()=>f.classList.remove(cls),{once:true});
}
function fxHit(u,r){
  if(DRY)return;
  trackDmg(u,r);
  // 札でとどめを刺して戦いが終わる一撃（カットインのあと）は、大きな一閃と朱の大きな数字
  const fin=FIN&&!PL.includes(u)&&u.hp<=0&&!foes().length;
  pop(u,r.lost?'-'+r.lost:(r.b?'防いだ':'0'),r.lost?'dmg'+(fin?' crit fin':r.lost>=15?' crit':''):'blk');
  anim(u,'hit');
  if(fin){FINHIT=1;FX.finisher(u)}else FX.impact(u,r.lost);
}
function playerHitFx(r){
  if(DRY)return;
  fxHit(P,r);
  if(r.lost&&!OPT.fx){const a=$('app');a.classList.remove('hurt');void a.offsetWidth;a.classList.add('hurt')}
}
let toastT=0;
function toast(m,ms=2400){if(DRY)return;const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},ms)}
// はじめて見る状態は、付いたときに一度だけ一言で説明する（手ほどきを切っていれば出さない）
const ST_FIRST=new Set(['str','weak','vuln','poison','thorns','regen','ritual','armor','buffer','confuse','drain','bind','enrage','barricade']);
function stFirst(k){
  if(!ST_FIRST.has(k)||typeof coachOff!=='function'||coachOff())return;
  const seen=store.get('stseen',[]);if(seen.includes(k))return;
  seen.push(k);store.set('stseen',seen);
  const p=stPol(k);setTimeout(()=>toast(`${stMark[p]}${ST[k].n}（${p==='deb'?'悪い効果':'よい効果'}）：${ST[k].d}`,4200),350);
}
