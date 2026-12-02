
/* ---------- 旅の状態と地図 ---------- */
let P=null,MAP=null,C=null,SHOP=null,busy=false,uidN=0,CW=70,lastEnc=null,LASTRUN=null;
let rec=store.get('rec',{wins:0,best:0,asc:0});
let ASC=rec.asc;
const ROWS=12,COLS=5,FLOORS=ROWS+1;

const mk=(id,up=false)=>({uid:++uidN,id,up});
const def=c=>CARDS[c.id];
const vals=c=>c.up?def(c).u:def(c).v;
// dc：このターンだけの値引き（占星・反魂）
// 癖：天邪鬼のあべこべ・蜘蛛の糸でも変わる（costMod）
const cost=c=>Math.max(0,(c.up&&def(c).cu!=null?def(c).cu:def(c).c)-(c.dc||0)+costMod(c));
const cname=c=>def(c).n+(c.up?'＋':'');
const fill=(s,v)=>s.replace(/\{(\d)\}/g,(_,i)=>v[i]);
const ctext=c=>fill(def(c).d,vals(c))+(c.seal&&SEALS[c.seal]?`【${SEALS[c.seal].n}】${SEALS[c.seal].d}`:'');
const cshort=c=>fill(def(c).sh,vals(c));
const has=r=>P.relics.includes(r);
const atkBonus=()=>Math.floor(ASC/2);

function mkPlayer(ch,daily){
  const CH=CHARS[ch],S=styleOf(ch,daily),hp=CH.hp+(S.hp||0);
  const pl={hp,max:hp,gold:99,deck:[],relics:[styleRelic(ch,S)],ch,style:S.id,pots:[],block:0,st:{},rests:0,potsUsed:0,pc:null,down:0};
  styleDeck(ch,S).forEach(id=>pl.deck.push(mk(id)));
  return linkPl(pl);
}
// opts: {party:[主人公...]} / {ch} / {daily:true}
function newRun(opts={}){
  LASTRUN={...opts,party:opts.party?[...opts.party]:undefined};
  uidN=0;lastEnc=null;document.body.classList.remove('fallen');
  const dl=opts.daily?dailyInfo():null;
  if(dl)ASC=0;
  // 通信の協力では、全員が同じ種で始める（opts.seed）
  seedRng(dl?dl.seed:opts.seed!=null?opts.seed:(Math.random()*4294967296)>>>0);
  const party=dl?[dl.ch]:(opts.party||[opts.ch||'onmyoji']);
  ASC=dl?0:Math.min(ASC_SEL,...party.map(ascMax));
  RUN={floor:0,pos:null,path:[],act:1,seenEv:[],daily:dl?{key:dl.key,label:dl.label,mods:dl.mods.map(m=>m[0])}:null,kills:0,elites:0,merit0:META.merit,cleared1:0,unlockedAsc:0,seq:null,vote:null,chest:null,keys:{}};
  PL=party.map(ch=>mkPlayer(ch,!!dl));
  if(opts.nicks)PL.forEach((pl,i)=>{if(opts.nicks[i])pl.nick=opts.nicks[i]});
  forAll(()=>{
    if(asc(5))P.deck.push(mk('tatari'));
    if(asc(6))P.hp=Math.round(P.max*.9);
    if(dmod('cursed')){P.deck.push(mk('tatari'));const r=rollRelic();if(r)gainRelic(r)}
    if(dmod('frail')){P.max-=10;P.hp=Math.min(P.hp,P.max);P.gold+=100}
    masteryBoons();
  });
  setActive(PL[0]);
  MAP=genMap();SHOP=null;endCombat();
  // はじめての旅は出立の儀を飛ばして、すぐ地図へ（段階5）
  if(opts.first){toMap();return}
  startSeq('boon',{opts:PL.map(()=>boonOpts())});
}

// マスの種類の出やすさ（1階は妖怪、7階は宝箱、山の主の前の12階は焚き火で、ここでは決めない）
// 焚き火は4〜9階だけ（10階に置くと、12階の焚き火と1つ置きになる）。
// 並べ方の決まりで外れるぶん、焚き火そのものは前より出やすくして、1つの地図の数は前と同じくらいにしてある
function nodeRoll(r){
  const x=R(),e=asc(1)||dmod('elite')?.17:.12,re=e+(.25-e)*1.65;
  if(x<e)return r>=5?'elite':'fight';
  if(x<re)return r>=3&&r<=ROWS-4?'rest':'fight';
  if(x<re+.1)return r>=2?'shop':'event';
  if(x<re+.28)return 'event';
  return 'fight';
}
// 並べてよいか：焚き火・茶屋・大妖は、ひとつ前のマスと同じにしない（続けない）。分かれ道の先にも同じものを並べない。
// 焚き火はさらに、ふたつ前のマスとも同じにしない（休・何か・休にしない）、同じ階の隣にも並べない
function nodeOk(nodes,par,k,t){
  if(t!=='rest'&&t!=='shop'&&t!=='elite')return true;
  const ps=par[k]||[],n=nodes[k];
  if(ps.some(p=>nodes[p].k===t))return false;
  if(ps.some(p=>nodes[p].next.some(s=>s!==k&&nodes[s]&&nodes[s].k===t)))return false;
  if(t!=='rest')return true;
  if(ps.some(p=>(par[p]||[]).some(g=>nodes[g].k==='rest')))return false;
  return ![n.c-1,n.c+1].some(c=>{const q=nodes[n.r+','+c];return q&&q.k==='rest'});
}
function genMap(){
  const nodes={},edges=new Set(),key=(r,c)=>r+','+c;
  const starts=[rnd(COLS)];
  while(starts.length<4){const s=rnd(COLS);if(starts.length>1||s!==starts[0])starts.push(s)}
  for(const s of starts){
    let c=s;
    for(let r=0;r<ROWS;r++){
      const k=key(r,c);
      if(!nodes[k])nodes[k]={r,c,k:null,next:[]};
      if(r===ROWS-1){if(!nodes[k].next.includes('boss'))nodes[k].next.push('boss');break}
      // 道が交差しないよう、逆向きの斜め線がある方向は避ける
      const opts=[c-1,c,c+1].filter(n=>n>=0&&n<COLS&&(n===c||!edges.has(r+':'+n+'>'+c)));
      const n=pick(opts);
      edges.add(r+':'+c+'>'+n);
      const nk=key(r+1,n);if(!nodes[k].next.includes(nk))nodes[k].next.push(nk);
      c=n;
    }
  }
  // 道を引き終えてから、下の階から順にマスの種類を決める（前のマス・分かれ道の先を見て、焚き火などが続かないように）
  const par={};for(const k in nodes)for(const x of nodes[k].next)(par[x]=par[x]||[]).push(k);
  for(const k of Object.keys(nodes).sort((a,b)=>nodes[a].r-nodes[b].r||nodes[a].c-nodes[b].c)){
    const n=nodes[k],r=n.r;
    if(r===0)n.k='fight';
    else if(r===6)n.k='chest';
    else if(r===ROWS-1)n.k='rest';
    else{let t='fight';for(let i=0;i<8;i++){const x=nodeRoll(r);if(nodeOk(nodes,par,k,x)){t=x;break}}n.k=t}
  }
  nodes.boss={r:ROWS,c:2,k:'boss',next:[]};
  // 荒ぶる大妖：各山に1つ（大妖のマスがなければ、7〜11階の妖怪のマスを1つ変える。妖怪のマスもなければ出来事・茶屋のマス）
  const el=Object.keys(nodes).filter(k=>nodes[k].k==='elite');
  let fk=el.length?pick(el):null;
  if(!fk){
    const mid=ts=>Object.keys(nodes).filter(k=>ts.includes(nodes[k].k)&&nodes[k].r>=6&&nodes[k].r<=10);
    const fs=mid(['fight']).length?mid(['fight']):mid(['event','shop']);
    if(fs.length){fk=pick(fs);nodes[fk].k='elite'}
  }
  if(fk)nodes[fk].fury=1;
  for(const k in nodes){
    const n=nodes[k],j=k!=='boss';
    n.x=(n.c+.5)/COLS*100+(j?(R()-.5)*8:0);
    n.y=(ROWS-n.r)*72+64+(j?(R()-.5)*16:0);
  }
  return {nodes,boss:pick(P&&P.act>=3?[...ENC.boss,...ENC2.boss]:P&&P.act===2?ENC2.boss:ENC.boss)};
}
function reachable(){
  if(!P.pos)return Object.keys(MAP.nodes).filter(k=>MAP.nodes[k].r===0);
  return [...MAP.nodes[P.pos].next];
}

// 協力プレイの名前の札（体力・守り・番を終えたか）。演出が消えないよう要素は作り直さずに更新する
function renderParty(){
  const pt=$('party');pt.hidden=!coop();
  if(!coop())return;
  if(pt.children.length!==PL.length)pt.innerHTML=PL.map((pl,i)=>`<button class="pchip" id="pt${i}" data-i="${i}"><b></b><span class="nn"></span><span class="pbar"><i class="hpf"></i><i class="bkf"></i></span><span class="hpx"></span><span class="bk"></span></button>`).join('');
  PL.forEach((pl,i)=>{
    const el=pt.children[i];
    el.classList.toggle('on',pl===P);el.classList.toggle('down',pl.hp<=0);el.classList.toggle('done',!!(pl.pc&&pl.pc.done&&pl.hp>0));el.classList.toggle('bake',!!(pl.pc&&pl.st.bake));
    setFace(el.querySelector('b'),faceKey(pl));
    el.querySelector('.hpx').textContent=`${pl.hp}/${pl.max}`;
    el.querySelector('.bk').textContent=pl.pc&&pl.block?'守'+pl.block:'';
    // 体力はバーで（守りは右から青く重ねる）。通信の協力では名前も小さく
    const r=Math.max(0,pl.hp)/pl.max,bar=el.querySelector('.pbar');
    bar.querySelector('.hpf').style.width=(r*100)+'%';
    bar.querySelector('.bkf').style.width=(pl.pc&&pl.block?Math.min(100,pl.block/pl.max*100):0)+'%';
    bar.classList.toggle('low',r<=.3);bar.classList.toggle('mid',r>.3&&r<=.6);
    el.querySelector('.nn').textContent=pl.nick||'';
    el.setAttribute('aria-label',`${plName(pl)} 体力${pl.hp}/${pl.max}`);
  });
}
function renderHUD(){
  if(!P)return;
  renderParty();
  document.body.classList.toggle('danger',P.hp>0&&P.hp*10<=P.max*3);
  setFace($('hFace'),faceKey(P));
  const hpMax=P.max;rollNum($('hHp'),P.hp,v=>`${v}/${hpMax}`); // 数字が回るあいだに操作中の人が替わっても、自分の最大値のまま
  $('hHpBar').style.width=(P.hp/P.max*100)+'%';
  {const r=P.hp/P.max,hb=$('hHpBar').parentElement;hb.classList.toggle('low',r<=.3);hb.classList.toggle('mid',r>.3&&r<=.6)}
  rollNum($('hGold'),P.gold);
  $('hFloor').textContent=RUN&&RUN.endless?`無間${Math.max(0,P.floor-FLOORS*2)}`:RUN&&RUN.ura?'根の国':`${P.floor}/${P.act>=2?FLOORS*2:FLOORS}`;
  renderKeys();
  $('hDeckN').textContent=P.deck.length;
  P.relics.forEach(r=>seen('relic',r));
  if(P.gold>=300)achieve('rich');
  if(RUN)wish('gold',P.gold);
  if(P.relics.length>=8)achieve('collector');
  $('relics').innerHTML=P.relics.map(r=>`<button class="relic" data-r="${r}" aria-label="${RELICS[r].n}">${RELICS[r].g}</button>`).join('');
  $('pots').innerHTML=Array.from({length:maxPots()},(_,i)=>{
    const k=P.pots[i];
    return k?`<button class="pot${C&&C.pot===i?' sel':''}" data-i="${i}" aria-label="${POTS[k].n}">${POTS[k].g}</button>`:'<span class="pot empty"></span>';
  }).join('');
}
// 地図の描き先：本来の地図の画面と、いつでも開ける「見るだけの地図」（上の「階」から）
const MV={main:{inner:'mapInner',svg:'mapSvg',nodes:'mapNodes',scroll:'mapScroll',info:'mapInfo'},view:{inner:'mvInner',svg:'mvSvg',nodes:'mvNodes',scroll:'mvScroll',info:'mvInfo'}};
function renderMap(){
  drawMap(MV.main,false);
  $('voteBar').hidden=!coop();
  if(coop())renderVoteBar();
}
// 協力プレイの道の投票：いまの番の人と、直前の票を取り消す・票が割れたら決めるボタン
function renderVoteBar(){
  const vb=$('voteBar'),vk=RUN.vote&&RUN.vote.key==='map',v=vk?voter():0,n=vk?voteCount():0;
  const net=NET.inRun;
  vb.innerHTML=(v<0?`<span>${voteSplitText()}</span>`:net?`<span>進む道をみんなで投票（まだ：${PL.filter((pl,i)=>!(vk&&i in RUN.vote.votes)).map(plName).join('、')}）</span>`:`<span>進む道を投票：${plName(PL[v])}</span>`)
    +(v<0?'<button class="vbtn go" data-a="go">これで決める</button>':'')
    +(n?`<button class="vbtn" data-a="undo">${net?'自分の票を取り消す':'ひとつ戻す'}</button>`:'');
  vb.onclick=e=>{
    const a=e.target.closest('[data-a]');if(!a||busy)return;
    if(a.dataset.a==='undo'){undoVote();renderMap();save('map');return}
    if(a.dataset.a==='go'&&RUN.vote&&RUN.vote.key==='map'&&voter()<0)goNode(mapDecided(finishVote()));
  };
}
const mapDecided=r=>{toast(`投票で「${NODE[MAP.nodes[r.win].k].n}」に決まった${r.tie?'（同票のため抽選）':''}`);return r.win};
// 地図の地：薄墨の山なみと霞（和紙の画面で敷く）。縦に繰り返す1枚の絵を作る
let MTN_URL='';
function mtnArt(){
  if(MTN_URL)return MTN_URL;
  let r=7;const rnd=()=>((r=(r*9301+49297)%233280)/233280);
  const W=400,Hh=900;let g='';
  // 山なみ1本＝稜線から下へ薄くなる墨の帯（下端で消えるので、絵を縦につないでも境目が出ない）
  let defs='',i=0;
  const ridge=(y0,amp,op,step)=>{const id='r'+(i++),bot=y0+170;const pts=[[-20,y0-rnd()*amp*.5]];let x=-20;while(x<W+20){x+=step*(.6+rnd()*.8);pts.push([x,y0-rnd()*amp+(rnd()<.3?amp*.4:0)])}
    let d=`M-20 ${bot}L${pts[0][0]} ${pts[0][1].toFixed(0)}`;for(let j=1;j<pts.length;j++){const [px,py]=pts[j-1],[qx,qy]=pts[j];d+=`Q${px.toFixed(0)} ${py.toFixed(0)} ${((px+qx)/2).toFixed(0)} ${((py+qy)/2).toFixed(0)}`}d+=`L${W+20} ${bot}Z`;
    defs+=`<linearGradient id="${id}" x1="0" y1="${y0-amp}" x2="0" y2="${bot}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#231b14" stop-opacity="${op}"/><stop offset="1" stop-color="#231b14" stop-opacity="0"/></linearGradient>`;return `<path d="${d}" fill="url(#${id})"/>`};
  for(const [y,a,o,st] of [[200,80,.09,44],[290,60,.12,36],[560,100,.08,50],[650,70,.12,40]])g+=ridge(y,a,o,st);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}"><defs>${defs}</defs>${g}</svg>`;
  return MTN_URL=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function drawMap(v,ro){
  const N=MAP.nodes,H=FLOORS*72+100,reach=new Set(reachable()),vk=!ro&&coop()&&RUN.vote&&RUN.vote.key==='map';
  $(v.inner).style.height=H+'px';
  if(!$(v.inner).dataset.mt){$(v.inner).dataset.mt=1;$(v.inner).style.setProperty('--mtn',mtnArt())}
  const svg=$(v.svg);svg.setAttribute('viewBox',`0 0 100 ${H}`);
  let lines='';
  for(const k in N)for(const nk of N[k].next){
    const a=N[k],b=N[nk],i=P.path.indexOf(k),taken=i>=0&&P.path[i+1]===nk,next=P.pos===k&&reach.has(nk);
    // 山道：二点のあいだを少しうねらせ、下に薄墨の道の幅を敷く
    const bend=((k.length*7+nk.length*13+Math.round(a.x+b.y))%7-3)*1.1,cx=(a.x+b.x)/2+bend,cy=(a.y+b.y)/2,dd=`M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`;
    lines+=`<path class="edb" d="${dd}" vector-effect="non-scaling-stroke"/><path class="ed${taken?' taken':next?' next':''}" data-a="${k}" data-b="${nk}" d="${dd}" vector-effect="non-scaling-stroke"/>`;
  }
  svg.innerHTML=lines;
  const box=$(v.nodes);box.innerHTML='';
  for(const k in N){
    const n=N[k],b=document.createElement(ro?'span':'button');
    b.className=`node k-${n.k}`+(n.fury?' fury':'')+(P.path.includes(k)?' done':'')+(P.pos===k?' cur':'')+(reach.has(k)?' reach':'');b.dataset.k=k;
    b.style.left=n.x+'%';b.style.top=n.y+'px';b.textContent=n.fury?'荒':NODE[n.k].g;
    b.setAttribute('aria-label',(n.fury?'荒ぶる大妖':NODE[n.k].n)+(reach.has(k)?'（進める）':''));
    // 進めないマスも長押しで先読みできるよう、disabled にはしない。見るだけの地図では押せない
    if(ro){b.setAttribute('role','img');if(!reach.has(k))b.classList.add('off')}
    else if(reach.has(k))b.onclick=()=>mapPick(k);else{b.classList.add('off');b.setAttribute('aria-disabled','true')}
    if(vk){const ch=voteChips(k);if(ch)b.insertAdjacentHTML('beforeend',`<span class="vchips">${ch}</span>`)}
    box.appendChild(b);
  }
  const sc=$(v.scroll),cy=P.pos?N[P.pos].y:H;
  requestAnimationFrame(()=>{sc.scrollTop=Math.max(0,cy-sc.clientHeight*.72)});
}
// 協力プレイでは道を投票で決める（多数決、同票なら抽選）
function mapPick(k){
  if(busy)return;
  if(coop()){
    if(!RUN.vote||RUN.vote.key!=='map')RUN.vote={key:'map',votes:{}};
    if(voter()<0&&!netVote()){toast('票はそろっている。「これで決める」か「ひとつ戻す」');return}
    const r=castVote(k);
    if(!r||r.wait){renderMap();save('map');return}
    k=mapDecided(r);
  }
  goNode(k);
}
function goNode(k){
  const b=document.querySelector(`#mapNodes .node[data-k="${k}"]`);
  busy=true;SFX.play('step');
  if(b){b.classList.add('go');const rr=b.getBoundingClientRect();FX.ring(rr.left+rr.width/2,rr.top+rr.height/2,FX.K.kin,54,3)}
  setTimeout(()=>{busy=false;enterNode(k)},280/SPD);
}
const fightPool=()=>P.act>=3?[...ENC2.deep,...ENC.deep]:P.act===2?(P.floor-FLOORS<=6?ENC2.mid:ENC2.deep):P.floor<=3?ENC.easy:P.floor<=7?ENC.mid:ENC.deep;
function pickEnc(pool){let e;do{e=pick(pool)}while(e===lastEnc&&pool.length>1);lastEnc=e;return e}
function enterNode(k){
  if(busy)return;
  const n=MAP.nodes[k];
  P.pos=k;P.path.push(k);P.floor=(P.act-1)*FLOORS+n.r+1;renderHUD();wish('floor',P.floor);
  if(n.k==='fight')startCombat(pickEnc(fightPool()),'fight');
  else if(n.k==='elite')startCombat(pickEnc(elitePool()),'elite',n.fury?{fury:1}:null);
  else if(n.k==='boss')startCombat(MAP.boss,'boss');
  else if(n.k==='event')openEventNode();
  else if(n.k==='rest')startSeq('rest',{});
  else if(n.k==='shop')openShop();
  else openChest();
}
