
/* ---------- 調整用の記録（統計） ----------
   端末内（localStorage）に集計を持ち、旅が終わるたびに旅の要約をアーティファクトのデータベース（runs）へ送る。
   集計：主人公別の踏破率・妖怪別の勝率と被害・札の提示/採用/購入/使用回数と、入っていたデッキの踏破率・御守・出来事の選択など */
const GAMEVER='v31';
let STATS=Object.assign({v:1,runs:0,ch:{},foes:{},enc:{},cards:{},relics:{},events:{},death:{}},store.get('stats',{}));
STATS.pots=STATS.pots||{};
let statT=0;
function saveStats(now){clearTimeout(statT);if(now)store.set('stats',STATS);else statT=setTimeout(()=>store.set('stats',STATS),2500)}
addEventListener('pagehide',()=>saveStats(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveStats(true)});
const bump=(o,k,f,n=1)=>{const x=o[k]||(o[k]={});x[f]=(x[f]||0)+n};
const rs=()=>RUN&&(RUN.stat||(RUN.stat={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),fights:[],picks:[],plays:{},ev:[]}));

// 戦闘の始めと終わり（終わりは勝っても負けても）
function statFightStart(ids,kind){const s=rs();if(s)s.cur={f:[...ids],k:kind,fl:P.floor,a:P.act||1}}
function statFightEnd(won){
  const s=rs();if(!s||!CB)return;
  const cur=s.cur||{f:CB.foes.map(e=>e.fid),k:CB.kind,fl:P.floor,a:P.act||1};
  const fids=[...new Set(CB.foes.map(e=>e.fid))];
  const d=PL.reduce((t,pl)=>t+Math.max(0,((pl.pc&&pl.pc.hp0)||pl.hp)-Math.max(0,pl.hp)),0);
  const t=CB.turn||0,key=cur.f.join('+');
  // b：この戦闘で化けた回数（妖狐）
  const bk=PL.reduce((n,pl)=>n+((pl.pc&&pl.pc.bakeN)||0),0);
  // fu：荒ぶる大妖、u：根の国の主
  // h0：戦闘の始めの体力（全員の合計）、sp：1回の妖怪の手番でひとりが受けたいちばん大きいダメージ
  const h0=PL.reduce((t,pl)=>t+((pl.pc&&pl.pc.hp0)||pl.hp),0);
  s.fights.push({f:cur.f,x:fids.filter(f=>!cur.f.includes(f)),k:cur.k,fl:cur.fl,a:cur.a,w:won?1:0,t,d,h0,sp:CB.spike||0,...(cur.k!=='fight'&&CB.tr?{tr:CB.tr}:{}),n:PL.length,...(bk?{b:bk}:{}),...(CB.fury?{fu:1}:{}),...(RUN.ura?{u:1}:{})});
  s.cur=null;
  fids.forEach(f=>{bump(STATS.foes,f,'n');if(won)bump(STATS.foes,f,'w');bump(STATS.foes,f,'d',d);bump(STATS.foes,f,'t',t)});
  if(!won)foes().forEach(e=>bump(STATS.foes,e.fid,'kill'));
  bump(STATS.enc,key,'n');if(won)bump(STATS.enc,key,'w');bump(STATS.enc,key,'d',d);bump(STATS.enc,key,'t',t);
  saveStats(true);
}
// 札の提示と採用（報酬・出来事）。picked が null なら「選ばずに進む」
function statPick(cards,picked,src){
  const s=rs();if(!s)return;
  s.picks.push({c:P.ch,o:cards.map(c=>c.id),p:picked?picked.id:null,s:src||'r'});
  cards.forEach(c=>bump(STATS.cards,c.id,'off'));
  if(picked)bump(STATS.cards,picked.id,'pick');else bump(STATS.cards,'_skip','n');
  saveStats();
}
function statShopOffer(shop){(shop.cards||[]).forEach(it=>bump(STATS.cards,it.c.id,'soff'));(shop.relics||[]).forEach(it=>bump(STATS.relics,it.r,'soff'));saveStats()}
function statBuy(kind,id){bump(kind==='card'?STATS.cards:STATS.relics,id,'buy');saveStats()}
function statPlay(c){const s=rs();if(s)s.plays[c.id]=(s.plays[c.id]||0)+1;bump(STATS.cards,c.id,'play');saveStats()}
// 霊薬を使った回数（どの霊薬がよく使われるか）
function statPot(k){const s=rs();if(s){s.pots=s.pots||{};s.pots[k]=(s.pots[k]||0)+1}bump(STATS.pots,k,'use');saveStats()}
function statEvent(id,idx){const s=rs();if(s)s.ev.push([id,idx]);bump(STATS.events,id,String(idx));saveStats()}

// 旅の終わり：主人公・札・御守の踏破率をまとめ、旅の要約をデータベースへ送る
function statFinish(result){
  const s=rs();if(!s||s.done)return;s.done=1;
  const win=result!=='dead';// 第一の山を越えていれば「踏破」
  STATS.runs++;
  if(!win)bump(STATS.death,`${P.act||1}-${P.floor}`,'n');
  // 終盤（二山を越えたあと）：根の国の主への挑戦と、無間の山で登った階
  if(RUN.endless||RUN.ura||RUN.uraDone)STATS.end=STATS.end||{};
  if(RUN.ura)bump(STATS.end,'ura','n');if(RUN.uraDone){bump(STATS.end,'ura','n');bump(STATS.end,'ura','w')}
  if(RUN.endless){bump(STATS.end,'mugen','n');bump(STATS.end,'mugen','fl',Math.max(0,P.floor-FLOORS*2))}
  PL.forEach(pl=>{
    const ch=pl.ch||'onmyoji';
    bump(STATS.ch,ch,'runs');if(win)bump(STATS.ch,ch,'wins');if(result==='clear2')bump(STATS.ch,ch,'yomi');bump(STATS.ch,ch,'fl',P.floor);
    [...new Set(pl.deck.map(c=>c.id))].forEach(id=>{bump(STATS.cards,id,'runs');if(win)bump(STATS.cards,id,'wins')});
    [...new Set(pl.relics)].forEach(r=>{bump(STATS.relics,r,'runs');if(win)bump(STATS.relics,r,'wins')});
  });
  saveStats(true);
  const doc={v:1,gv:GAMEVER,id:s.id,t:Date.now(),r:result==='dead'&&P.cleared1?'dead2':result,party:PL.map(pl=>pl.ch||'onmyoji'),asc:ASC,daily:P.daily?P.daily.key:null,act:P.act||1,fl:P.floor,kills:P.kills||0,
    pl:PL.map(pl=>({ch:pl.ch||'onmyoji',hp:Math.max(0,pl.hp),max:pl.max,deck:pl.deck.map(c=>c.id+(c.up?'+':'')),relics:[...pl.relics]})),
    fights:s.fights,picks:s.picks,plays:s.plays,ev:s.ev,pots:s.pots||{},
    end:{keys:Object.keys(RUN.keys||{}).length,c2:RUN.cleared2?1:0,ura:RUN.uraDone?1:RUN.ura?-1:0,mugen:RUN.endless?Math.max(0,P.floor-FLOORS*2):0}};
  const L=store.get('rlog',[]);L.push(doc);store.set('rlog',L.slice(-30));
  const q=store.get('upq',[]);q.push(doc);store.set('upq',q.slice(-40));
  flushUploads();
}

/* アーティファクトのデータベース（使えない画面では端末内だけ） */
let STDB=null,flushing=false;
(async()=>{try{if(window.claude&&typeof window.claude.use==='function')STDB=await window.claude.use('db')}catch(e){STDB=null}if(STDB)flushUploads()})();
async function flushUploads(){
  if(!STDB||flushing)return;flushing=true;
  try{
    let q=store.get('upq',[]);
    while(q.length){
      const d=q[0];
      try{await STDB.collection('runs').doc(d.id).set(d);q.shift();store.set('upq',q)}
      catch(e){
        const c=e&&e.code;
        if(c==='invalid_argument'||c==='quota_exceeded'){q.shift();store.set('upq',q);continue}// 送れない記録は捨てる
        if(c==='unavailable'){await new Promise(r=>setTimeout(r,1500+Math.random()*1500));try{await STDB.collection('runs').doc(d.id).set(d);q.shift();store.set('upq',q);continue}catch(e2){}}
        break;// それ以外（権限・一時的な不調）は次の機会に
      }
    }
  }finally{flushing=false}
}

/* 統計の画面（図鑑の「統計」） */
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'－';
function renderStats(b){
  const S=STATS,q=store.get('upq',[]).length;
  b.appendChild(mkEl('p','lead',`この端末の記録：旅 ${S.runs}回。${STDB?'旅の要約はデータベースにも保存している'+(q?`（未送信 ${q}件）`:'')+'。':'この画面ではデータベースに届かないので、端末内にだけ残す。'}今後の調整に使う。`));
  const sec=(t)=>b.appendChild(mkEl('h4','sec',t));
  const rows=(list)=>{const box=mkEl('div','stbox');box.innerHTML=list.length?list.join(''):'<p class="lead">まだ記録がない</p>';b.appendChild(box)};
  const row=(name,vals)=>`<div class="strow"><b>${name}</b><span>${vals}</span></div>`;
  if(META.playMs)b.appendChild(mkEl('p','lead',`遊んだ時間 ${fmtMin(META.playMs)}（旅の途中の時間の合計）`));
  sec('主人公');
  rows(Object.keys(CHARS).filter(k=>S.ch[k]).map(k=>{const c=S.ch[k];return row(CHARS[k].n,`旅 ${c.runs} ・ 踏破 ${pct(c.wins||0,c.runs)} ・ 黄泉踏破 ${pct(c.yomi||0,c.runs)} ・ 平均 ${(c.fl/c.runs).toFixed(1)}階`)}));
  sec('妖怪（戦った回数の多い順）');
  rows(Object.keys(S.foes).filter(k=>FOES[k]).sort((a,c)=>S.foes[c].n-S.foes[a].n).map(k=>{const f=S.foes[k];return row(FOES[k].n,`戦 ${f.n} ・ 勝率 ${pct(f.w||0,f.n)} ・ 平均被害 ${((f.d||0)/f.n).toFixed(1)} ・ 平均 ${((f.t||0)/f.n).toFixed(1)}手${f.kill?` ・ 倒された ${f.kill}`:''}`)}));
  const cs=Object.keys(S.cards).filter(k=>CARDS[k]&&S.cards[k].off>=3);
  sec('札の採用率（3回以上出た札）');
  rows(cs.sort((a,c)=>(S.cards[c].pick||0)/S.cards[c].off-(S.cards[a].pick||0)/S.cards[a].off).map(k=>{const c=S.cards[k];return row(cname({id:k}),`採用 ${pct(c.pick||0,c.off)}（${c.pick||0}/${c.off}）${c.runs?` ・ 入ったデッキの踏破 ${pct(c.wins||0,c.runs)}`:''} ・ 使用 ${c.play||0}`)}));
  if(S.cards._skip)b.appendChild(mkEl('p','lead',`札を選ばずに進んだ回数：${S.cards._skip.n}`));
  const ds=Object.keys(S.death).sort((a,c)=>S.death[c].n-S.death[a].n).slice(0,8);
  sec('力尽きた階（多い順）');
  rows(ds.map(k=>{const [a,f]=k.split('-');return row(`${a==='2'?'黄泉 ':''}${f}階`,`${S.death[k].n}回`)}));
  const E=S.end;
  if(E&&(E.ura||E.mugen)){sec('終盤');rows([E.ura?row('根の国の主',`挑戦 ${E.ura.n} ・ 鎮めた ${pct(E.ura.w||0,E.ura.n)}`):'',E.mugen?row('無間の山',`挑戦 ${E.mugen.n} ・ 平均 ${((E.mugen.fl||0)/E.mugen.n).toFixed(1)}階`):''].filter(Boolean))}
  const dl=mkEl('button','btn','記録を書き出す（JSON）');
  dl.onclick=async()=>{
    let D=null;try{D=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){}
    if(!D){toast('この画面では書き出せない');return}
    try{await D.save({filename:'fuda-stats.json',data:JSON.stringify({gv:GAMEVER,stats:STATS,runs:store.get('rlog',[])})});toast('書き出した')}catch(e){if(e&&e.code!=='declined')toast('書き出せなかった')}
  };
  b.appendChild(dl);
}
