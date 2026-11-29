
/* ---------- 日替わりの山 ---------- */
const DMODS=[
  ['poison','毒の日','毒を与えるとき+1'],['elite','大妖の日','大妖が出やすい'],['harvest','豊作','戦闘の報酬で札を4枚から選べる'],
  ['gold','金運','戦闘で得る金+50%'],['storm','荒天','妖怪の体力+15%'],['swift','早打ち','戦闘の1ターン目、気+1'],
  ['cursed','呪われた旅','祟りと御守を1つずつ持って出立'],['frail','身軽','最大体力-10、金+100で出立']
];
function dailyInfo(){
  const d=new Date(),key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  let h=2166136261;for(const ch of 'fuda'+key){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}
  // その日の「風」（変則ルール）を2つ、日付だけから決める
  let s=h>>>0;const r=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
  const a=Math.floor(r()*DMODS.length);let b=Math.floor(r()*(DMODS.length-1));if(b>=a)b++;
  const L=['onmyoji','samurai','miko','yoko','kugutsu','biwa','bakuto'],ch=L[Math.floor(r()*L.length)];
  return {key,label:`${d.getMonth()+1}/${d.getDate()}`,seed:h>>>0,mods:[DMODS[a],DMODS[b]],ch};
}
const dmod=id=>!!(P&&P.daily&&P.daily.mods.includes(id));
// 日替わりの点数：到達・退治・大妖、踏破なら残り体力も加点
function dailyEnd(won){
  const score=P.floor*10+P.kills*3+(P.elites||0)*20+(won||P.cleared1?200:0)+(won?P.hp:0)+(RUN.cleared2||won&&P.act===2?300:0)+(RUN.uraDone?300:0)+(RUN.endless?Math.max(0,P.floor-FLOORS*2)*15:0);
  let st=store.get('daily',{});if(st.key!==P.daily.key)st={key:P.daily.key,best:0,tries:0};
  st.tries++;const isBest=score>st.best;if(isBest)st.best=score;store.set('daily',st);
  if(isBest)rankPost(P.daily.key,score);
  return {score,html:`<div class="dscore">日替わりの山 ${P.daily.label}<b>${score}点</b>${isBest?'今日のベストを更新':`今日のベスト ${st.best}点`}</div>`};
}
// 漢数字（おみくじの日付と番号）
const KANJI='〇一二三四五六七八九';
function kanji(n){n=Math.floor(n);if(!n)return '〇';let s='';const h=Math.floor(n/100),t=Math.floor(n%100/10),o=n%10;if(h)s+=(h>1?KANJI[h]:'')+'百';if(t)s+=(t>1?KANJI[t]:'')+'十';if(o)s+=KANJI[o];return s}
const dailyDate=d=>{const [m,dd]=d.label.split('/').map(Number);return `${kanji(m)}月${kanji(dd)}日`};
// おみくじ（日替わりの山）：縦書きの細い紙に日付・主人公・その日の風。触れると開いて、中身と「挑む」
function dailyButton(){
  const d=dailyInfo(),st=store.get('daily',{}),today=st.key===d.key,busyRun=!!loadSave(),b=$('dailyBtn');
  b.innerHTML=`<span class="kj-h">日替わりの山</span><span class="kj-b"><span class="kj-day">${dailyDate(d)}</span><span class="kj-hero">${CHARS[d.ch].n}</span><span class="kj-mods">${d.mods.map(m=>m[1]).join('・')}</span></span>${busyRun?'<span class="kj-note">旅の途中</span>':today?`<span class="kj-note">今日 ${st.best}点</span>`:''}`;
  b.classList.toggle('busy',busyRun);b.disabled=false;
  b.setAttribute('aria-label',`日替わりの山 ${d.label}。主人公 ${CHARS[d.ch].n}。${d.mods.map(m=>m[1]+'、'+m[2]).join('。')}`);
}
// 毎日の入口（段階5）：日替わりの山と今日の願掛けを、1枚のおみくじにまとめる。絵馬から開くと願掛けのところを見せる
function openDaily(focusWish){
  const d=dailyInfo(),st=store.get('daily',{}),today=st.key===d.key,busyRun=!!loadSave();
  const t=new Date(),no=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-new Date(t.getFullYear(),0,0))/864e5);
  openPanel({title:'日替わりの山',cls:'kujiP',html:`<p class="kjs-no">${dailyDate(d)}　第${kanji(no)}番</p><p class="kjs-l">主人公</p><p class="kjs-hero">${CHARS[d.ch].n}</p><i class="kjs-rule" aria-hidden="true"></i><div class="kjs-mods">${d.mods.map(m=>`<div><b>${m[1]}</b><span>${m[2]}</span></div>`).join('')}</div><p class="kjs-best">${today?`今日のいちばん ${st.best}点（${st.tries}回）`:'今日のいちばん：まだ挑んでいない'}</p>${busyRun?'<p class="kjs-note">旅の途中は挑めない。続きの旅を終えてから</p>':''}<button class="hanko" id="kujiGo"${busyRun?' disabled':''}><span class="lbl">挑む</span></button><div class="kjs-rank" id="kjsRank"><p class="kjs-l">みんなの今日</p><p class="kjs-rk">読み込み中…</p></div><div class="kjs-wish" id="kjsWish"><p class="kjs-l">今日の願掛け</p>${wishHTML()}</div>`});
  rankShow(d.key);
  if(focusWish){const w=$('kjsWish');if(w)requestAnimationFrame(()=>w.scrollIntoView({block:'center'}))}
  const g=$('kujiGo');TTL.tex(g);
  g.onclick=()=>{if(g.disabled)return;const r=g.getBoundingClientRect();closePanel();TTL.go(r,()=>newRun({daily:true}))};
}

/* ---------- 旅の記録 ---------- */
function recordRun(won,score){
  statFinish(won?(RUN.cleared2||P.act===2?'clear2':'clear1'):'dead');
  const by=!won&&CB?CB.foes.filter(e=>e.hp>0).map(e=>e.n).join('・'):'';
  const H=store.get('hist',[]);
  const ms=RUN.ms||0;META.playMs=(META.playMs||0)+ms;
  H.push({t:Date.now(),ms,won,ch:P.ch||'onmyoji',party:PL.map(pl=>pl.ch),act:P.act||1,floor:P.floor,asc:ASC,daily:P.daily?P.daily.label:null,kills:P.kills,deck:P.deck.map(c=>[c.id,c.up?1:0]),relics:[...P.relics],by,score:score==null?null:score,c2:RUN.cleared2?1:0,ura:RUN.uraDone?1:0,mugen:RUN.endless?Math.max(0,P.floor-FLOORS*2):0});
  store.set('hist',H.slice(-30));
}
const fmtDate=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
function renderHistory(b){
  const H=store.get('hist',[]);
  b.appendChild(mkEl('p','lead',`旅 ${META.runs}回 ・ 踏破 ${rec.wins}回 ・ 最高到達 ${rec.best}階 ・ 退治 累計${META.totalKills}体`));
  if(!H.length){b.appendChild(mkEl('p','lead','まだ旅の記録がない。旅を終えるとここに残る。'));return}
  H.slice().reverse().forEach(h=>{
    const v=mkEl('button','svc hist'+(h.won?' won':''),`<span class="big">${h.won?'踏':h.floor}</span><div><strong>${h.party&&h.party.length>1?h.party.length+'人（'+h.party.map(c=>CHARS[c].g).join('')+'）':CHARS[h.ch||'onmyoji'].n} ・ ${h.won?(h.ura?'三界踏破':h.c2||h.act===2?'二山踏破':'踏破')+(h.mugen?' ・ 無間'+h.mugen+'階':''):h.floor+'階で力尽きた'}${h.daily?' ・ 日替わり'+h.daily:''}${h.asc?' ・ 修羅'+h.asc:''}</strong><span>${fmtDate(h.t)}${h.ms?` ・ ${fmtMin(h.ms)}`:''}${h.by?` ・ ${h.by}に倒された`:''} ・ 札${h.deck.length}枚 ・ 御守${h.relics.length}つ ・ 退治${h.kills}${h.score!=null?` ・ ${h.score}点`:''}</span></div>`);
    v.onclick=()=>openSheet({title:`${fmtDate(h.t)} の旅のデッキ`,cards:h.deck.filter(([id])=>CARDS[id]).map(([id,up])=>({uid:0,id,up:!!up})),sort:true});
    b.appendChild(v);
  });
}
