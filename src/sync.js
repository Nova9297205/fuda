/* ---------- 端末をまたぐ引き継ぎ（段階5） ----------
   アーティファクトのデータベースの「自分だけの場所」（data/users/<自分のid>/save）に、記録を自動で預ける。
   別の端末で開いたとき、預けた記録のほうが新しければ、読み込むかどうかを尋ねる。
   旅の途中の保存・功徳・図鑑・記録・設定を預ける（統計の細かい記録は端末に残すだけ）。 */
const SYNC_KEYS=['meta','rec','hist','run','mrun','party','opt','daily','ascsel','firstGo','coach','kzseen','stseen','spd','foxtip','gtip','kamitip'];
let RANK=null;// {db,user,uid}
const SYNC={ref:null,cloud:null,last:'',busy:false,err:'',hold:false};
const syncDev=(()=>{let d=store.get('dev',null);if(!d){d=Math.random().toString(36).slice(2,10);store.set('dev',d)}return d})();
function syncSnap(){const v={};for(const k of SYNC_KEYS){try{const s=localStorage.getItem('fuda-'+k);if(s!=null)v[k]=s}catch(e){}}return v}
const syncSum=v=>{try{const m=JSON.parse(v.meta||'{}'),r=JSON.parse(v.rec||'{}');return {runs:m.runs||0,merit:m.merit||0,wins:r.wins||0,inRun:!!v.run}}catch(e){return {runs:0,merit:0,wins:0,inRun:false}}};
async function syncUp(force){
  if(!SYNC.ref||SYNC.busy||SYNC.hold)return;
  const v=syncSnap(),s=JSON.stringify(v);if(!force&&s===SYNC.last)return;
  SYNC.busy=true;
  try{const t=Date.now();await SYNC.ref.set({t,dev:syncDev,gv:GAMEVER,v});SYNC.last=s;store.set('syncT',t);SYNC.cloud={t,dev:syncDev,v};SYNC.err=''}
  catch(e){SYNC.err=e&&e.code||'error';if(e&&(e.code==='invalid_argument'||e.code==='revoked'))SYNC.ref=null}
  finally{SYNC.busy=false}
}
// 預けた記録をこの端末に入れて、読み直す
function syncLoad(){
  const c=SYNC.cloud;if(!c||!c.v)return;
  for(const k of SYNC_KEYS){try{if(c.v[k]!=null)localStorage.setItem('fuda-'+k,c.v[k]);else localStorage.removeItem('fuda-'+k)}catch(e){}}
  store.set('syncT',c.t);location.reload();
}
function syncAsk(){
  const c=SYNC.cloud,cs=syncSum(c.v),ls=syncSum(syncSnap());
  openPanel({title:'別の端末の記録',cls:'tip',html:`<p>この画面で、別の端末に預けた記録が見つかった。</p>
    <ul class="gloss"><li><b>預けた記録</b>${fmtDate(c.t)} ・ 旅${cs.runs}回 ・ 踏破${cs.wins}回 ・ 功徳${cs.merit}${cs.inRun?' ・ 旅の途中':''}</li>
    <li><b>この端末</b>旅${ls.runs}回 ・ 踏破${ls.wins}回 ・ 功徳${ls.merit}${ls.inRun?' ・ 旅の途中':''}</li></ul>
    <p class="tipmeta">読み込むと、この端末の記録は預けた記録に置き換わる。</p>
    <div class="tbtns2"><button class="btn primary" id="syLoad">預けた記録を読み込む</button><button class="btn" id="syKeep">この端末のまま続ける</button></div>`});
  $('syLoad').onclick=syncLoad;
  $('syKeep').onclick=()=>{store.set('syncT',c.t);SYNC.hold=false;closePanel();syncUp(true)};
}
// 設定の画面に出す一行
function syncRow(){
  if(!SYNC.ref)return `<div class="orow"><div><strong>引き継ぎ</strong><span>この画面では使えない（記録はこの端末の中だけに残る）</span></div></div>`;
  const t=store.get('syncT',0);
  return `<div class="orow"><div><strong>引き継ぎ</strong><span>記録は自動で預けている${t?`（${fmtDate(t)}）`:''}。別の端末でこのページを開くと、続きから遊べる${SYNC.err?` ・ うまく預けられなかった（${SYNC.err}）`:''}</span></div>${SYNC.cloud&&SYNC.cloud.dev!==syncDev?'<button class="btn" id="oSync">読み込む</button>':''}</div>`;
}
(async()=>{
  try{
    if(!window.claude||typeof window.claude.use!=='function')return;
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const uid=user&&typeof user.id==='function'?await user.id():null;
    if(db&&uid)RANK={db,user,uid};
    if(!db||!uid)return;
    SYNC.ref=db.doc('data/users/'+uid+'/save');
    let snap=null;
    try{snap=await SYNC.ref.get()}catch(e){if(e&&e.code==='unavailable'){await new Promise(r=>setTimeout(r,1500));snap=await SYNC.ref.get().catch(()=>null)}}
    const c=snap&&snap.exists?snap.data():null;
    if(c&&c.v){SYNC.cloud=c;SYNC.last=c.dev===syncDev?JSON.stringify(c.v):''}
    // 預けた記録が、ほかの端末でこの端末より後に預けられていたら尋ねる（表題にいるときだけ）
    // それまでは、この端末の記録で上書きしない
    if(c&&c.v&&c.dev!==syncDev&&c.t>store.get('syncT',0)&&JSON.stringify(c.v)!==JSON.stringify(syncSnap())){
      SYNC.hold=true;
      const ask=()=>{if(!SYNC.hold)return;if(!$('s-title').hidden&&$('ovl').hidden)syncAsk();else setTimeout(ask,2000)};ask();
    }else syncUp();
    setInterval(()=>syncUp(),30000);
    addEventListener('visibilitychange',()=>{if(document.hidden)syncUp()});
  }catch(e){SYNC.ref=null}
})();

/* ---------- みんなの記録（日替わりの山の今日のいちばん） ----------
   daily/<自分のid> の文書に、日ごとの自分のいちばんを書く（直近7日ぶん）。読むときは全員の文書から今日の点を集めて並べる。
   名前は文書に残さず、表示のたびに user.profiles で引く */
async function rankPost(key,score){
  if(!RANK)return;
  try{
    const ref=RANK.db.doc('daily/'+RANK.uid);let cur={};
    try{const sn=await ref.get();if(sn.exists)cur=sn.data().s||{}}catch(e){}
    if(cur[key]&&cur[key].score>=score)return;
    cur[key]={score,ch:P.ch||'samurai',t:Date.now()};
    const keys=Object.keys(cur).sort().slice(-7),s={};keys.forEach(k=>s[k]=cur[k]);
    await ref.set({s});
  }catch(e){}
}
async function rankShow(key){
  const box=$('kjsRank');if(!box)return;const out=box.querySelector('.kjs-rk');
  if(!RANK){out.textContent='この画面では、みんなの記録は見られない（自分のいちばんだけを残している）';return}
  try{
    const qs=await Promise.race([RANK.db.collection('daily').get(),new Promise((_,rj)=>setTimeout(()=>rj({code:'timeout'}),10000))]);
    const rows=[];qs.docs.forEach(d=>{const x=d.data()&&d.data().s&&d.data().s[key];if(x&&typeof x.score==='number')rows.push({id:d.id,score:x.score,ch:x.ch})});
    rows.sort((a,b)=>b.score-a.score);
    if(!rows.length){out.textContent='まだ誰も挑んでいない。最初のひとりになろう';return}
    let ps={};try{ps=await RANK.user.profiles(rows.slice(0,10).map(r=>r.id))}catch(e){}
    out.innerHTML='';const ol=document.createElement('ol');ol.className='rankl';
    rows.slice(0,10).forEach((r,i)=>{const li=document.createElement('li');if(r.id===RANK.uid)li.className='me';
      const nm=r.id===RANK.uid?'あなた':(ps[r.id]&&ps[r.id].name)||'旅の人';
      li.innerHTML=`<i>${i+1}</i><span></span><em>${CHARS[r.ch]?CHARS[r.ch].n:''}</em><b>${r.score}点</b>`;li.querySelector('span').textContent=nm;ol.appendChild(li)});
    out.appendChild(ol);
    const mi=rows.findIndex(r=>r.id===RANK.uid);if(mi>=10){const p=document.createElement('p');p.className='tipmeta';p.textContent=`あなたは${mi+1}位（${rows.length}人中）`;out.appendChild(p)}
  }catch(e){out.textContent='みんなの記録を読めなかった'}
}
