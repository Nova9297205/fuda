
/* ---------- 報酬・茶屋・焚き火 ---------- */
function rollRarity(elite){const x=R(),c=elite?.45:.6,u=elite?.42:.33;return x<c?'c':x<c+u?'u':'r'}
// rar を渡すと、その珍しさの札だけから選ぶ
// 流派の札は、その流派で遊んでいるときだけ
// 札の出どころの共通の条件：流派の札はその流派だけ。old の札（段階1で外した共通の札）は報酬・店・出来事に出ない
const styOk=k=>!CARDS[k].old&&(!CARDS[k].sty||(P&&P.style===CARDS[k].sty));
function rollCards(n,elite,rar){
  const out=[],seen=new Set();let g=0;
  while(out.length<n&&g++<200){
    const r=rar?pick(rar):rollRarity(elite),pool=Object.keys(CARDS).filter(k=>CARDS[k].r===r&&!seen.has(k)&&isOpen('card',k)&&(!CARDS[k].ch||CARDS[k].ch===((P&&P.ch)||'onmyoji'))&&styOk(k)&&(!CARDS[k].mp||NET.inRun));
    if(!pool.length)continue;
    const id=pick(pool);seen.add(id);out.push(maybeSeal(mk(id),elite));
  }
  // 流派の札は、4回に1回くらい、選べる札のひとつに入る（まだ選んでいない札があれば）
  if(!rar&&P&&out.length&&R()<.25){const s=Object.keys(CARDS).filter(k=>CARDS[k].sty&&styOk(k)&&!seen.has(k)&&isOpen('card',k));if(s.length)out[out.length-1]=maybeSeal(mk(pick(s)),elite)}
  return out;
}
// 御守を1つ選ぶ。その主人公の専用の御守は3割の確率でそちらから
function rollRelic(){const pool=Object.keys(RELICS).filter(relicOk);if(!pool.length)return null;const own=pool.filter(k=>RELICS[k].ch),gen=pool.filter(k=>!RELICS[k].ch);return pick(own.length&&(!gen.length||R()<.3)?own:gen)}
function gainRelic(r){P.relics.push(r);if(r==='hyotan'){P.max+=10;P.hp+=10}if(r==='zenibukuro')P.gold+=150}
function mkEl(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function btn(text,cls,fn){const b=mkEl('button','btn'+(cls?' '+cls:''),text);b.onclick=fn;return b}
function svc(g,n,d,price,fn){
  const b=mkEl('button','svc',`<span class="big">${g}</span><div><strong>${n}</strong><span>${d}</span></div>${price?`<span class="price">${price}</span>`:''}`);
  b.onclick=fn;return b;
}
function gainRow(g,html,cls='relic'){return mkEl('div','gain',`<span class="${cls}">${g}</span><span>${html}</span>`)}
function cardCell(c,onTap,extra=''){
  const el=mkEl(onTap?'button':'div','cell'),d=def(c);
  el._card=c;// 長押しの説明で使う
  el.appendChild(cardEl(c));
  // 主人公の札には「侍の札」などの印をつける
  el.insertAdjacentHTML('beforeend',`<span class="nm2">${cname(c)}</span>${d.ch&&CHARS[d.ch]?`<span class="chtag">${CHARS[d.ch].n}の札</span>`:''}<span class="tx">${d.t==='x'?'':'〔気'+cost(c)+'〕'}${ctext(c)}</span>${extra}`);
  if(onTap)el.onclick=onTap;
  return el;
}
function cardChoice(b,cards,skipLabel){
  b.appendChild(mkEl('p','lead','札を1枚選んでデッキに加える'));
  const g=mkEl('div','cells');
  cards.forEach(c=>g.appendChild(cardCell(c,()=>{statPick(cards,c);P.deck.push(c);if(c.seal)wish('seal');toast(`「${cname(c)}」をデッキに加えた`);proceed()})));
  b.appendChild(g);
  b.appendChild(btn(skipLabel,'',()=>{statPick(cards,null);proceed()}));
}

// 操作中の人が報酬を受け取る（協力プレイでは1人ずつ順に）
function applyReward(o){
  if(o.applied)return;
  o.applied=1;
  if(o.gold)P.gold+=o.gold;
  if(o.relic)gainRelic(o.relic);
  o.potOk=o.pot?!!gainPot(o.pot):false;
}
function openReward(o){
  applyReward(o);
  showReward(o);
  if(o.cards&&o.cards.length)coach('reward');
}
// 獲得済みの報酬を表示する（再開時はここから）
function showReward(o){
  show('reward');save('reward',o);
  const b=$('rewardBody');
  b.innerHTML=`<h2>${o.title}</h2>`+whoHTML()+(o.lead?`<p class="lead">${o.lead}</p>`:'');
  if(o.gold)b.appendChild(gainRow('金',`金を ${o.gold} 手に入れた`+(o.nohit?`<em class="nohit">無傷の褒美 +${NOHIT_GOLD}</em>`:'')));
  if(o.relic){const R=RELICS[o.relic];b.appendChild(gainRow(R.g,`<b>${R.n}</b>${rTag(R)}を手に入れた<br><small>${R.d}</small>`))}
  if(o.pot){
    const T=POTS[o.pot];
    if(o.potOk)b.appendChild(gainRow(T.g,`<b>${T.n}</b>${rTag(T)}を手に入れた<br><small>${T.d}</small>`,'pot'));
    else{
      // 薬袋がいっぱい：上の霊薬を長押しして捨てると、ここで受け取れる（受け取らずに進むと置いていく）
      const row=gainRow(T.g,`<b>${T.n}</b>${rTag(T)}<br><small>${T.d}</small><br><small class="potfull">薬袋がいっぱい。上の霊薬を長押しして捨てると受け取れる</small>`,'pot');
      row.classList.add('potwait');
      row.appendChild(btn('受け取る','',()=>{if(P.pots.length>=maxPots()){toast('薬袋がいっぱいだ（霊薬は長押しで捨てられる）');return}gainPot(o.pot);o.potOk=true;toast(`${T.n}を手に入れた`);showReward(o)}));
      b.appendChild(row);
    }
  }
  if(o.keyTaken)b.appendChild(gainRow('奇','<b>奇魂</b>を受け取った<br><small>三つの御霊の一つ。荒魂・和魂とそろえると……</small>'));
  const more=moreSeq();
  if(o.keyChoice){
    b.appendChild(mkEl('h4','sec','箱の中身を選ぶ'));
    if(o.relicHeld){const R=RELICS[o.relicHeld];const v=svc(R.g,R.n+rTag(R),R.d,'',()=>{gainRelic(o.relicHeld);o.relic=o.relicHeld;o.relicHeld=null;o.keyChoice=0;showReward(o)});v.classList.add('keyopt');v.dataset.k='relic';b.appendChild(v)}
    const kv=svc('奇','奇魂','三つの御霊の一つ。御守は箱に残していく','',()=>{gainKey('kushi');o.relicHeld=null;o.keyChoice=0;o.keyTaken=1;showReward(o)});kv.classList.add('keyopt');kv.dataset.k='key';b.appendChild(kv);
    b.scrollTop=0;renderHUD();return;
  }
  // 荒ぶる大妖の御守：3つから1つ選んでから、札を選ぶ
  if(o.relicOpts&&o.relicOpts.length){
    b.appendChild(mkEl('h4','sec','御守を1つ選ぶ'));
    o.relicOpts.forEach(r=>{const R=RELICS[r];seen('relic',r);const v=svc(R.g,R.n+rTag(R),R.d,'',()=>{gainRelic(r);o.relic=r;o.relicOpts=null;toast(`${R.n}を手に入れた`);showReward(o)});v.classList.add('relopt');v.dataset.r=r;b.appendChild(v)});
    b.scrollTop=0;renderHUD();return;
  }
  if(o.cards&&o.cards.length)cardChoice(b,o.cards,more?'札を選ばずに次の人へ':'札を選ばずに進む');
  else b.appendChild(btn(more?'次の人へ':'先へ進む','primary',proceed));
  b.scrollTop=0;renderHUD();
}

const REMOVE=75;
// 今の人（P）向けの品揃えを1人分つくる。札はその主人公が使えるものだけ、御守はまだ持っていないものだけ
function makeShop(){
  const cards=rollCards(5,false),sale=rnd(5),pm=(asc(7)?1.2:1)*(has('mari')?.8:1),pr=n=>Math.round(n*pm);
  return {
    cards:cards.map((c,i)=>{const base=pr({c:48,u:75,r:145}[def(c).r]+rnd(11)-5+(c.seal?15:0));return {c,p:i===sale?Math.round(base/2):base,sale:i===sale,sold:0}}),
    relics:(()=>{const pool=Object.keys(RELICS).filter(relicOk),own=shuffle(pool.filter(k=>RELICS[k].ch)),gen=shuffle(pool.filter(k=>!RELICS[k].ch));return shuffle([...(own.length&&R()<.5?own.slice(0,1):[]),...gen].slice(0,3))})().map(r=>({r,p:pr(125+rnd(41)),sold:0})),
    pots:Array.from({length:3},()=>({k:potPick(),p:pr(38+rnd(21)),sold:0})),
    rem:0,rp:pr(REMOVE)
  };
}
// 茶屋は一人ひとりに別の品揃えを並べる（協力プレイでも、侍の店に巫女の札は並ばない）
function openShop(){
  SHOP={list:PL.map(pl=>{setActive(pl);return makeShop()})};
  SHOP.list.forEach(statShopOffer);
  setActive(PL[0]);
  show('shop');renderShop();$('shopBody').scrollTop=0;coach('shop');
}
const myShop=()=>SHOP.list[PL.indexOf(P)]||SHOP.list[0];
// 通信の協力：茶屋は各自が出る。全員が出たら地図へ（出たあとも、戻って買い足せる）
function leaveShop(){
  if(!(NET.inRun&&coop())){toMap();return}
  const i=PL.indexOf(P);SHOP.done=SHOP.done||PL.map(()=>false);SHOP.done[i]=!SHOP.done[i];
  if(SHOP.done.every(Boolean)){toMap();return}
  renderShop();
}
function buy(price,fn){if(P.gold<price){toast('金が足りない');return}P.gold-=price;SFX.play('coin');fn();renderShop()}
function mark(el,it){if(it.sold)el.classList.add('sold');else if(P.gold<it.p)el.classList.add('poor')}
function renderShop(){
  const b=$('shopBody'),top=b.scrollTop,S=myShop();
  b.innerHTML=`<h2>茶屋</h2>${coop()?`<p class="who">${faceHTML(faceKey(P))}${plName(P)}の買い物</p>`:''}<p class="lead">峠の茶屋に、旅の商人が品を並べている。${coop()?'品揃えは店ごと、人ごとに変わる。上の名前の札で買う人を切り替えられる。':'品揃えは店ごとに変わる。'}所持金 <b class="gold">${P.gold}</b> 金</p><h4 class="sec">札</h4>`;
  const g=mkEl('div','cells');
  S.cards.forEach(it=>{
    const tag=it.sold?'売り切れ':`${it.p} 金${it.sale?'<em>半額</em>':''}`;
    const cell=cardCell(it.c,()=>{if(!it.sold)buy(it.p,()=>{it.sold=1;statBuy('card',it.c.id);P.deck.push(it.c);if(it.c.seal)wish('seal');toast(`「${cname(it.c)}」を買った`)})},`<span class="price">${tag}</span>`);
    mark(cell,it);g.appendChild(cell);
  });
  b.appendChild(g);
  if(S.relics.length)b.appendChild(mkEl('h4','sec','御守'));
  S.relics.forEach(it=>{
    const R=RELICS[it.r];seen('relic',it.r);
    const v=svc(R.g,R.n+rTag(R),R.d,it.sold?'売り切れ':it.p+' 金',()=>{if(!it.sold)buy(it.p,()=>{it.sold=1;statBuy('relic',it.r);gainRelic(it.r);toast(`${R.n}を買った`)})});
    mark(v,it);b.appendChild(v);
  });
  b.appendChild(mkEl('h4','sec',`霊薬 <small>薬袋 ${P.pots.length}/${maxPots()}</small>`));
  S.pots.forEach(it=>{
    const T=POTS[it.k];seen('pot',it.k);
    const v=svc(T.g,T.n+rTag(T),T.d,it.sold?'売り切れ':it.p+' 金',()=>{
      if(it.sold)return;
      if(P.pots.length>=maxPots()){toast('薬袋がいっぱいだ（霊薬は長押しで捨てられる）');return}
      buy(it.p,()=>{it.sold=1;gainPot(it.k);toast(`${T.n}を買った`)});
    });
    v.classList.add('potsvc');mark(v,it);b.appendChild(v);
  });
  b.appendChild(mkEl('h4','sec','御祓い'));
  // 御祓いは1人1回
  const remd=()=>!!S.rem;
  const rp=S.rp||REMOVE;
  const rv=svc('祓','札を祓う','デッキから札を1枚取り除く。1回だけ。',remd()?'済み':rp+' 金',()=>{
    if(remd())return;
    if(P.gold<rp){toast('金が足りない');return}
    openSheet({title:'祓う札を選ぶ',cards:P.deck,sort:true,onPick:c=>buy(rp,()=>{P.deck=P.deck.filter(x=>x!==c);S.rem=1;toast(`「${cname(c)}」を祓った`)})});
  });
  if(remd())rv.classList.add('sold');else if(P.gold<rp)rv.classList.add('poor');
  b.appendChild(rv);
  if(NET.inRun&&coop()&&SHOP.done&&SHOP.done[PL.indexOf(P)]){
    const wait=PL.filter((pl,i)=>!SHOP.done[i]).map(plName).join('、');
    b.appendChild(mkEl('p','who',`茶屋の外で待っている（まだ買い物中：${wait}）`));
    b.appendChild(btn('戻って買い足す','',leaveShop));
  }else b.appendChild(btn('茶屋を出る','primary',leaveShop));
  b.scrollTop=top;renderHUD();save('shop');
}

function openRest(){
  show('rest');save('rest');coach('rest');
  const amt=Math.round(P.max*(asc(3)?.25:.3))+(has('waraji')?15:0),up=P.deck.filter(c=>!c.up&&def(c).t!=='x');
  const b=$('restBody');
  b.innerHTML=`<h2>焚き火</h2>${whoHTML()}<p class="lead">山道の途中で火を起こした。ひと休みするか、札を1枚鍛え直すか。</p>`;
  b.appendChild(svc('休','休む',`体力を${amt}回復する（いま ${P.hp}/${P.max}）`,'',()=>{if(has('kagaribi')){P.max+=3;P.hp+=3}P.hp=Math.min(P.max,P.hp+amt);P.rests=(P.rests||0)+1;toast('体力が回復した');proceed()}));
  const two=has('sara');
  const s=svc('鍛','鍛える',up.length?`札を${two?2:1}枚選んで強化する`:'強化できる札がない','',()=>{
    if(!up.length)return;
    const forge=(n,done)=>openSheet({title:`鍛える札を選ぶ${two?`（${n}枚目）`:''}`,note:'鍛えた後の効果を表示している。',cards:P.deck.filter(c=>!c.up&&def(c).t!=='x'),sort:true,preview:true,onPick:c=>{c.up=true;wish('forge');toast(`「${cname(c)}」に鍛えた`);done()},onCancel:n>1?proceed:null});
    forge(1,()=>two&&P.deck.some(c=>!c.up&&def(c).t!=='x')?forge(2,proceed):proceed());
  });
  if(!up.length)s.classList.add('sold');
  b.appendChild(s);
  if(RUN&&!(RUN.keys&&RUN.keys.nigi))b.appendChild(svc('祈','祈る','休まず鍛えず、静かに祈る。三つの御霊の一つ「和魂」を得る','',()=>{gainKey('nigi');proceed()}));
}

/* ---------- 札の一覧 ---------- */
function openSheet(o){
  if(DRY)return;
  $('shT').textContent=o.title;$('shN').textContent=o.note||'';$('shN').hidden=!o.note;
  const g=$('shCells');g.innerHTML='';
  const ord=c=>'apsx'.indexOf(def(c).t)*10+cost(c);
  const list=o.sort?[...o.cards].sort((a,b)=>ord(a)-ord(b)||(a.id<b.id?-1:a.id>b.id?1:0)||(!!a.up-!!b.up)):o.cards;
  if(!list.length)g.appendChild(mkEl('p','lead','札がない'));
  // 並べ替える一覧では、同じ札（鍛えたかどうかも同じ）を1つにまとめて枚数を出す
  const groups=[];
  list.forEach(c=>{const last=groups[groups.length-1];if(o.sort&&last&&last.c.id===c.id&&!!last.c.up===!!c.up)last.n++;else groups.push({c,n:1})});
  groups.forEach(({c,n})=>{
    const cell=cardCell(o.preview?{...c,up:true}:c,o.onPick?()=>{closeSheet();o.onPick(c)}:null);
    if(n>1)cell.insertAdjacentHTML('beforeend',`<span class="cnt">×${n}</span>`);
    g.appendChild(cell);
  });
  $('shX').textContent=o.onPick?(o.onCancel?'鍛えずに進む':'やめる'):'閉じる';
  $('shX').onclick=()=>{closeSheet();if(o.onCancel)o.onCancel()};
  $('sheet').hidden=false;g.scrollTop=0;
}
function closeSheet(){$('sheet').hidden=true}
