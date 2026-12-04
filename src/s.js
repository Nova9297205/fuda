
/* ---------- 中断と再開 ---------- */
const SAVE_V=2;
// 保存の鍵：1人用は 'run'、みんなで遊ぶ旅は 'mrun'（別々に持つ）
function runKey(){return NET.inRun?'mrun':'run'}
function save(scr,extra){
  if(!P||!RUN)return;
  const pl=PL.map(p=>({...p,pc:p.pc?{...p.pc,shown:undefined,sel:null,pot:null}:null}));
  // みんなで遊ぶ旅は、いまの席の人（端末の印）を添えて、同じ人だけが再開できるようにする
  const seats=NET.inRun?NET.seats.map(x=>({cid:x.cid,nick:x.nick,ch:x.ch})):null;
  store.set(runKey(),{v:SAVE_V,RUN,PL:pl,CB:CB?{...CB,els:undefined}:null,active:PL.indexOf(P),MAP,SHOP,ASC,lastEnc,uidN,rng:rngS,scr,extra:extra||{},seats});
  saveMeta();
}
function clearSave(k){try{localStorage.removeItem('fuda-'+(k||runKey()))}catch(e){}}
// 1人用だった頃の保存（v1）は一行1人の形に移す
function loadSave(k='run'){
  let s=store.get(k,null);
  if(s&&s.v===1&&s.P&&s.MAP){
    const RUN0={seq:null,vote:null,chest:null},pl={...s.P};
    SHARED.forEach(k=>{RUN0[k]=s.P[k];delete pl[k]});
    let CB0=null;pl.pc=null;
    if(s.C){CB0={};pl.pc={...s.C};CSHARED.forEach(k=>{CB0[k]=s.C[k];delete pl.pc[k]})}
    s={...s,v:2,RUN:RUN0,PL:[pl],CB:CB0,active:0};
  }
  return s&&s.v===2&&s.RUN&&s.PL&&s.MAP?s:null;
}
function resume(k='run'){
  const s=loadSave(k);if(!s){title();return}
  RUN=s.RUN;PL=s.PL.map(linkPl);CB=s.CB;if(CB)CB.els={};
  PL.forEach(pl=>{if(pl.pc){linkPc(pl.pc);pl.pc.shown=new Set(pl.pc.hand.map(c=>c.uid))}});
  ({MAP,SHOP,ASC,lastEnc,uidN}=s);if(s.rng!=null)rngS=s.rng;
  // 以前の「全員で共有の茶屋」の保存は、一人ひとりの品揃えに移す
  if(SHOP&&!SHOP.list){const o=SHOP;SHOP={list:PL.map((pl,i)=>({cards:o.cards.map(it=>({...it,c:i?mk(it.c.id,it.c.up):it.c})),relics:o.relics.map(it=>({...it})),pots:o.pots.map(it=>({...it})),rem:o.rem||(o.remBy&&o.remBy[i])?1:0,rp:o.rp||REMOVE}))}}
  setActive(PL[s.active>=0?s.active:0]);
  if(RUN.seq)setActive(PL[RUN.seq.i]);
  document.body.classList.remove('fallen');
  const x=s.extra||{};
  try{
    if(s.scr==='combat'&&CB){
      show('combat');FX.setMood(CB.kind==='boss'?'boss':P.act>=2?'yomi':'night');buildFoes();busy=false;render();return;
    }
    if(s.scr==='reward')return showReward(RUN.seq?RUN.seq.list[RUN.seq.i]:x);
    if(s.scr==='shop'&&SHOP){show('shop');renderShop();$('shopBody').scrollTop=0;return}
    if(s.scr==='rest')return openRest();
    if(s.scr==='boon')return openBoon(RUN.seq?RUN.seq.opts[RUN.seq.i]:x.opts);
    if(s.scr==='summit')return actClear();
    if(s.scr==='ura')return uraGate();
    if(s.scr==='mugen')return endlessGate();
    if(s.scr==='chest')return openChest();
    if(s.scr==='pick'&&RUN.seq)return openPick();
    if(s.scr==='event'){if(x.res){openEvent(x.ev,true);evResult(x.res)}else openEvent(x.ev);return}
    toMap();
  }catch(e){console.error(e);clearSave();title()}
}

/* ---------- 出立の儀（旅の始めの加護） ---------- */
const BOONS={
  rare:{l:'稀な札を授かる',s:'稀な札3枚から1枚を選んでデッキに加える',go:()=>({text:'祠の奥から、古い札が差し出された。',cards:rollCards(3,false,['r'])})},
  pick:{l:'札を選ぶ',s:'珍しい札3枚から1枚を選んでデッキに加える',go:()=>({text:'祠の前に、札が3枚並んでいる。',cards:rollCards(3,false,['u'])})},
  relic:{l:'御守を授かる',s:'ランダムな御守を1つ得る',go:()=>{const r=rollRelic();if(!r)return '何も起きなかった。';gainRelic(r);return `${RELICS[r].n}を授かった。<br><small>${RELICS[r].d}</small>`}},
  hp:{l:'体を鍛える',s:'最大体力+10',go:()=>{P.max+=10;P.hp+=10;return '体に力がみなぎる。最大体力+10。'}},
  gold:{l:'路銀をもらう',s:'金+100',go:()=>{P.gold+=100;return '懐が温かくなった。金+100。'}},
  forge:{l:'札を清める',s:'ランダムな札2枚を鍛える',go:()=>{const u=upgradeRandom(2);return `${names(u)}が鍛えられた。`}},
  purge:{l:'札を祓う',s:'デッキから札を2枚取り除く',purge:1},
  pots:{l:'薬を持たされる',s:'霊薬を3つ得る',go:()=>{const g=[gainPot(),gainPot(),gainPot()].filter(Boolean).map(k=>POTS[k].n);return g.length?`${g.join('、')}を持たされた。`:'薬袋がいっぱいだった。'}}
};
const RISKS={
  curse:{l:'祟りと引き換えに',s:'祟りを受ける。御守を2つ得る',go:()=>{P.deck.push(mk('tatari'));const g=[rollRelic()];if(g[0])gainRelic(g[0]);g.push(rollRelic());if(g[1])gainRelic(g[1]);return `デッキに「祟り」が加わった。${g.filter(Boolean).map(r=>RELICS[r].n).join('と')}を授かった。`}},
  life:{l:'命を削って',s:'最大体力-8。御守を1つ得て、稀な札3枚から1枚を選ぶ',go:()=>{P.max-=8;P.hp=Math.min(P.hp,P.max);const r=rollRelic();if(r)gainRelic(r);return {text:`最大体力が8減った。${r?RELICS[r].n+'を授かった。':''}`,cards:rollCards(3,false,['r'])}}},
  blood:{l:'血を捧げて',s:'体力が半分になる。金+250',go:()=>{P.hp=Math.ceil(P.hp/2);P.gold+=250;return '体力が半分になった。金+250。'}},
  poor:{l:'路銀を捧げて',s:'金をすべて失う。ランダムな札3枚を鍛え、霊薬を2つ得る',go:()=>{P.gold=0;const u=upgradeRandom(3);gainPot();gainPot();return `${names(u)}が鍛えられた。霊薬を2つ得た。`}}
};
const boonOpts=()=>[...shuffle(Object.keys(BOONS)).slice(0,perk('boon4')?3:2),'!'+pick(Object.keys(RISKS))];
function openBoon(opts,resolved){
  if(!opts)opts=boonOpts();
  curEv='boon';show('event');if(!resolved)save('boon',{opts});
  const b=$('eventBody');
  b.innerHTML=`<div class="evg" aria-hidden="true">祠</div><h2>出立の儀</h2>${whoHTML()}<p class="lead">山の入口の祠で、旅の加護を一つだけ願える。${coop()?'加護は1人ずつ選ぶ。':''}</p>`;
  opts.forEach(id=>{
    const risk=id[0]==='!',o=risk?RISKS[id.slice(1)]:BOONS[id];
    const v=mkEl('button','opt'+(risk?' risk':''),`<strong>${o.l}</strong><span>${o.s}</span>`);
    v.onclick=()=>chooseBoon(o);if(!resolved)b.appendChild(v);
  });
  b.scrollTop=0;renderHUD();
}
function chooseBoon(o){
  if(o.purge){
    const one=(n,done)=>openSheet({title:`祓う札を選ぶ（${n}枚目）`,cards:P.deck,sort:true,onPick:c=>{P.deck=P.deck.filter(x=>x!==c);done(c)}});
    one(1,a=>one(2,c=>evResult(`「${cname(a)}」と「${cname(c)}」を祓った。`)));
    return;
  }
  evResult(o.go());
}

/* ---------- 早送り ---------- */
// 演出の速さ（×1〜×3）。設定画面で切り替える
let SPD=[1,2,3].includes(store.get('spd',1))?store.get('spd',1):1;
function setSpd(v){SPD=[1,2,3].includes(v)?v:1;store.set('spd',SPD)}
// 一度きりの CSS アニメーションも早送りに合わせる（漂う・回るなどの常時アニメは除く）
document.addEventListener('animationstart',e=>{
  if(SPD<2||!e.target.getAnimations)return;
  for(const a of e.target.getAnimations())if(a.effect&&a.effect.getTiming().iterations!==Infinity&&a.playbackRate!==SPD)a.playbackRate=SPD;
},true);
