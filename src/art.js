/* ---------- 主人公の絵 ----------
   小さな顔（大きな絵から切り抜いた丸）・主人公選びの掛け軸（墨のにじみで現れる）・札でとどめを刺したときのカットイン。
   絵そのものは artdata.js（art/mkart.py が作る）の ART にある */
(()=>{
  const st=document.createElement('style');
  st.textContent=Object.entries(ART.face).map(([k,v])=>`.fc-${k}.fc-${k}{background-image:url(${v})}`).join('')+
    `.pt.kyu::before{background-image:url(${ART.frame})}.pt.kug::after{background-image:url(${ART.doll})}`;
  (document.body||document.head).appendChild(st);
})();
// 顔の鍵：妖狐が化けているあいだは九尾の姿
const faceKey=pl=>!pl?'onmyoji':pl.ch==='yoko'&&pl.st&&pl.st.bake?'yoko9':(pl.ch||'onmyoji');
// 顔の丸。九尾には尾の枠、傀儡師には右下に朱の人形（顔が影で見えないので見分けの印）
const faceHTML=(k,cls)=>`<span class="pt fc-${k}${k==='yoko9'?' kyu':''}${k==='kugutsu'?' kug':''}${cls?' '+cls:''}" aria-hidden="true"></span>`;
// 入れ物の中の顔を差し替える（同じ顔なら作り直さない）
function setFace(el,k){if(!el||el.dataset.k===k)return;el.dataset.k=k;el.innerHTML=faceHTML(k)}

/* ---- 掛け軸：主人公を切り替えると、絵が墨のにじみで現れる（朱は最後に入る） ---- */
const KAKE={el:null,cv:null,x:null,id:null,P:null,anim:0,size:'',tok:0};
const INK_PAPER=[239,230,208],INK_W=.05,INK_LEAD=.08;
function inkRng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function inkNoise(w,h,seed){
  const r=inkRng(seed),out=new Float32Array(w*h);let amp=1,tot=0;
  for(const cell of [48,22,10,4]){
    const gw=Math.ceil(w/cell)+2,g=new Float32Array(gw*(Math.ceil(h/cell)+2));for(let i=0;i<g.length;i++)g[i]=r();
    for(let y=0;y<h;y++){const fy=y/cell,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty);
      for(let x=0;x<w;x++){const fx=x/cell,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),i=y0*gw+x0;
        const a=g[i]+(g[i+1]-g[i])*sx,b=g[i+gw]+(g[i+gw+1]-g[i+gw])*sx;out[y*w+x]+=(a+(b-a)*sy)*amp}}
    tot+=amp;amp*=.55}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out;
}
const inkImg={};
function inkLoad(k){return inkImg[k]||(inkImg[k]=new Promise((ok,ng)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ng;i.src=ART.big[k]}))}
function kakeEl(){
  if(KAKE.el)return KAKE.el;
  const el=mkEl('div','kake');
  el.innerHTML='<div class="kart"><canvas role="img"></canvas><p class="klock" hidden></p><div class="kcap off"><span class="kcn"></span><span class="kcm"><i></i><span></span></span></div></div>';
  KAKE.el=el;KAKE.cv=el.querySelector('canvas');KAKE.x=KAKE.cv.getContext('2d');
  return el;
}
// 絵を1枚ぶん準備：くっきりした絵・にじみ（ぼかした薄墨）・現れる時刻の地図。
// paper があれば和紙の地に「乗算」で重ね（掛け軸）、なければ透明の上に重ねる（山の主の登場：夜の上）
function inkPrep(src,mw,mh,key,paper){
  const dpr=Math.min(2,window.devicePixelRatio||1),cw=Math.round(mw*dpr),ch=Math.round(mh*dpr);
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const sharp=mk(cw,ch);sharp.getContext('2d').drawImage(src,0,0,cw,ch);
  const halo=mk(cw,ch),hx=halo.getContext('2d');hx.filter=`blur(${Math.round(7*dpr)}px)`;hx.drawImage(sharp,0,0);hx.filter='none';
  let pap=null;
  if(paper){
    pap=mk(cw,ch);const px=pap.getContext('2d');px.fillStyle=`rgb(${INK_PAPER})`;px.fillRect(0,0,cw,ch);
    const pd=px.getImageData(0,0,cw,ch),pr=inkRng(7);for(let i=0;i<pd.data.length;i+=4){const n=(pr()-.5)*10;pd.data[i]+=n;pd.data[i+1]+=n;pd.data[i+2]+=n*.8}px.putImageData(pd,0,0);
    px.strokeStyle='rgba(120,100,70,.12)';px.lineWidth=dpr*.6;for(let i=0;i<40;i++){const x=pr()*cw,y=pr()*ch,a=pr()*6.283,l=(10+pr()*30)*dpr;px.beginPath();px.moveTo(x,y);px.quadraticCurveTo(x+Math.cos(a)*l/2+(pr()-.5)*8,y+Math.sin(a)*l/2+(pr()-.5)*8,x+Math.cos(a)*l,y+Math.sin(a)*l);px.stroke()}
  }
  // 濃さと朱を読み、にじみの起点（顔のあたりの濃い所が先）から広がる時刻を決める（透明な所は白い紙として読む）
  const sm=mk(mw,mh),sx=sm.getContext('2d',{willReadFrequently:true});sx.fillStyle='#fff';sx.fillRect(0,0,mw,mh);sx.drawImage(src,0,0,mw,mh);
  const sd=sx.getImageData(0,0,mw,mh).data,seed=[...key].reduce((a,c)=>a*31+c.charCodeAt(0),7)>>>0,N=inkNoise(mw,mh,seed),T=new Float32Array(mw*mh);
  const r=inkRng(seed+11),dark=[];
  for(let y=0;y<mh;y+=3)for(let x=0;x<mw;x+=3){const i=(y*mw+x)*4,l=(sd[i]*.3+sd[i+1]*.59+sd[i+2]*.11)/255;if(l<.35)dark.push([x,y])}
  dark.sort((a,b)=>a[1]-b[1]);
  const seeds=[];
  if(dark.length){const top=dark.slice(0,Math.max(1,dark.length*.25|0));seeds.push([...top[(r()*top.length)|0],0]);for(let j=1;j<5;j++){const d=dark[(r()*dark.length)|0];seeds.push([d[0],d[1],j*.07+r()*.05])}}
  else seeds.push([mw/2,mh/2,0]);
  const diag=Math.hypot(mw,mh);let lo=1e9,hi=-1e9;
  for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){const i=y*mw+x,q=i*4;
    let b=1e9;for(const s of seeds){const v=Math.hypot(x-s[0],y-s[1])/diag*1.35+s[2];if(v<b)b=v}
    const R=sd[q],G=sd[q+1],B=sd[q+2],l=(R*.3+G*.59+B*.11)/255,red=Math.max(0,Math.min(1,(R-Math.max(G,B)-40)/80));
    const t=b+(N[i]-.5)*.42-(1-l)*.22+red*.5;T[i]=t;if(t<lo)lo=t;if(t>hi)hi=t}
  for(let i=0;i<T.length;i++)T[i]=(T[i]-lo)/(hi-lo||1);
  return {key,cw,ch,mw,mh,sharp,halo,paper:pap,T,mS:mk(mw,mh),mH:mk(mw,mh),iS:new ImageData(mw,mh),iH:new ImageData(mw,mh),oS:mk(cw,ch),oH:mk(cw,ch)};
}
// 1こま描く：t は 0（まだ何もない）→ 1（すべて現れた）
function inkFrame(P,t,ctx){
  const {T,iS,iH}=P,dS=iS.data,dH=iH.data;
  for(let i=0,q=3;i<T.length;i++,q+=4){
    let a=(t-T[i]+INK_W)/(2*INK_W);a=a<0?0:a>1?1:a*a*(3-2*a);
    let h=(t+INK_LEAD-T[i]+INK_W)/(2*INK_W);h=h<0?0:h>1?1:h*h*(3-2*h);
    dS[q]=a*255;dH[q]=h*(1-a)*255;
  }
  P.mS.getContext('2d').putImageData(iS,0,0);P.mH.getContext('2d').putImageData(iH,0,0);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  if(P.paper)ctx.drawImage(P.paper,0,0);else ctx.clearRect(0,0,P.cw,P.ch);
  for(const [src,mask,o,alpha] of [[P.halo,P.mH,P.oH,.5],[P.sharp,P.mS,P.oS,1]]){
    const ox=o.getContext('2d');ox.globalCompositeOperation='source-over';ox.clearRect(0,0,o.width,o.height);ox.drawImage(src,0,0);
    ox.globalCompositeOperation='destination-in';ox.drawImage(mask,0,0,o.width,o.height);
    ctx.globalCompositeOperation=P.paper?'multiply':'source-over';ctx.globalAlpha=alpha;ctx.drawImage(o,0,0);
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function inkStill(P,ctx){
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  if(P.paper){ctx.drawImage(P.paper,0,0);ctx.globalCompositeOperation='multiply'}else ctx.clearRect(0,0,P.cw,P.ch);
  ctx.drawImage(P.sharp,0,0);ctx.globalCompositeOperation='source-over';
}
// にじみを流す。dur ミリ秒。o.cap(t) は途中で一度呼ぶ（t>.62）、o.done は終わりに。戻り値の関数で止める
function inkRun(P,ctx,dur,o={}){
  let raf=0,shown=false,stop=false;
  const t0=performance.now(),span=1+INK_W*2;
  const step=now=>{
    if(stop)return;
    const t=Math.min(span,(now-t0)/dur*span)-INK_W;
    if(t>=1+INK_W){inkStill(P,ctx);if(!shown&&o.cap)o.cap();if(o.done)o.done();return}
    inkFrame(P,t,ctx);if(!shown&&t>.62){shown=true;if(o.cap)o.cap()}
    raf=requestAnimationFrame(step)};
  raf=requestAnimationFrame(step);
  return ()=>{stop=true;cancelAnimationFrame(raf)};
}
function inkPlay(P,instant){
  if(KAKE.stop)KAKE.stop();
  const cap=KAKE.el.querySelector('.kcap');
  if(instant){inkStill(P,KAKE.x);cap.classList.remove('off');return}
  cap.classList.add('off');
  KAKE.stop=inkRun(P,KAKE.x,1150,{cap:()=>cap.classList.remove('off')});
}
// 掛け軸に主人公を出す。o：{name, sty, hp, lock}。同じ主人公で大きさも同じなら描き直さない
async function kakeShow(k,o){
  const el=kakeEl(),art=el.querySelector('.kart');
  KAKE.o=o;
  el.querySelector('.kcap .kcn').textContent=o.name;el.querySelector('.kcap i').textContent=o.sty;el.querySelector('.kcap i').hidden=!o.sty;
  el.querySelector('.kcap .kcm>span').textContent=o.hp;
  const lk=el.querySelector('.klock');lk.hidden=!o.lock;lk.textContent=o.lock||'';art.classList.toggle('lock',!!o.lock);
  KAKE.cv.setAttribute('aria-label',o.name+'の絵');
  const r=art.getBoundingClientRect(),size=Math.round(r.width)+'x'+Math.round(r.height);
  if(!r.width)return;
  if(KAKE.id===k&&KAKE.size===size)return;
  const again=KAKE.id===k;KAKE.id=k;KAKE.size=size;const tok=++KAKE.tok;
  let P;try{const src=await inkLoad(k);P=inkPrep(src,Math.max(60,Math.round(r.width)),Math.max(80,Math.round(r.height)),k,true)}catch(e){if(tok===KAKE.tok)KAKE.id=null;return}
  if(tok!==KAKE.tok)return;
  KAKE.cv.width=P.cw;KAKE.cv.height=P.ch;KAKE.P=P;
  inkPlay(P,again||matchMedia('(prefers-reduced-motion: reduce)').matches);
}
// 画面の大きさが変わったら、同じ主人公を演出なしで描き直す
addEventListener('resize',()=>{clearTimeout(KAKE.rz);KAKE.rz=setTimeout(()=>{if(KAKE.el&&KAKE.el.isConnected&&KAKE.id&&KAKE.o){KAKE.size='';kakeShow(KAKE.id,KAKE.o)}},200)});

/* ---- 山の主の絵：紙から切り抜いた全身を、霞の中に大きく立たせる ----
   色は和紙に重ねた絵（img）、形は小さな透明度の絵（mask）。CSS の mask で重ねる（拡大してもふちがなめらか）。
   手下（八岐大蛇の首・三明の剣）の丸には、絵から切り抜いた首と剣 */
(()=>{
  if(!ART.boss)return;
  const st=document.createElement('style');
  st.textContent=Object.entries(ART.boss).map(([k,v])=>`.ba-${k}.ba-${k}{background-image:url(${v.img});-webkit-mask-image:url(${v.mask});mask-image:url(${v.mask})}`).join('')+
    (ART.heads||[]).map((u,i)=>`.mi-kubi${i}.mi-kubi${i}{background-image:url(${u})}`).join('')+
    Object.entries(ART.swords||{}).map(([k,u])=>`.mi-${k}.mi-${k}{background-image:url(${u})}`).join('')+
    Object.entries(ART.foe||{}).map(([k,v])=>`.fa-${k}.fa-${k}{background-image:url(${v.img})}`).join('');
  (document.body||document.head).appendChild(st);
})();
const BOSS_ART={shuten:'shuten',kyubi:'kyubi',orochi:'orochi',daitengu:'tengu',nurarihyon:'nura',ootakemaru:'otake',yomotsu:'yomi'};
// 絵の鍵：九尾は化けの皮があるあいだ玉藻前の姿
const bossArtKey=e=>{const k=e&&BOSS_ART[e.fid];return k&&ART.boss&&ART.boss[k]?(e.fid==='kyubi'&&e.st&&e.st.kawa?'tamamo':k):null};
// 道中の妖怪の絵（あるものだけ）
const foeArt=e=>e&&ART.foe&&ART.foe[e.fid]&&!bossArtKey(e)?e.fid:null;
// 図鑑・説明用：その妖怪の絵のクラス（道中の妖怪は .fa-、山の主は .ba-）。なければ空
const dexArtCls=id=>ART.foe&&ART.foe[id]?'fa-'+id:BOSS_ART[id]&&ART.boss&&ART.boss[BOSS_ART[id]]?'ba-'+BOSS_ART[id]:'';
const miniArt=e=>e.fid==='kubi'&&ART.heads?'mi-kubi'+((parseInt(String(e.key).slice(1))||0)%ART.heads.length):ART.swords&&ART.swords[e.fid]?'mi-'+e.fid:'';
// 戦闘の「顔」の中身：山の主は絵、手下は絵の丸、ほかは漢字一字。九尾が正体を現したときは、にじむように現れる
function foeFaceHTML(e){
  const k=bossArtKey(e);
  if(k){const bloom=e.artK&&e.artK!==k;e.artK=k;bossFlatten(k);return `<div class="face bart ba-${k}${bossFlat[k]?' flat':''}${bloom?' bloom':''}" style="--ar:${ART.boss[k].ar}" role="img" aria-label="${fName(e)}"></div>`}
  const fa=foeArt(e);
  if(fa)return `<div class="face fart fa-${fa}" style="--ar:${ART.foe[fa].ar}" role="img" aria-label="${fName(e)}"></div>`;
  const mi=miniArt(e);
  return mi?`<div class="face mimg ${mi}" role="img" aria-label="${fName(e)}"></div>`:`<div class="face">${e.g}</div>`;
}
// 山の主の姿の大きさ。ふつうは上の行動・名前・体力の残りの高さいっぱい（手下は手前に重なって並ぶ）。
// tight（背の低い画面で手下もいる）では、手下と同じ列に収まる大きさ
function bossFit(box,e,tight){
  const el=C&&C.els[e.key];if(!el)return;
  const H=box.clientHeight,W=box.clientWidth;if(!H||!W)return;
  const h=q=>(el.querySelector(q)||{}).offsetHeight||0;
  let head,room=W;
  if(tight){head=h('.intent')+h('.nm')+h('.ubar')+h('.uhp')+h('.sts')+5*4+4;room=W-[...box.children].filter(x=>x!==el).reduce((t,x)=>t+x.offsetWidth+6,0)}
  else head=h('.intent')+Math.max(h('.nm'),h('.uhp'))+h('.sts')+3*2+6;
  const ar=(ART.boss[bossArtKey(e)]||{}).ar||.89,bh=Math.round(Math.max(tight?80:110,Math.min(H-head,room/ar,460)));
  if(el._bh!==bh){el._bh=bh;el.style.setProperty('--bh',bh+'px')}
}
addEventListener('resize',()=>{if(C&&CB&&!$('s-combat').hidden)foesFit()});
// 説明の行数などで妖怪の場所の高さが変わったら、山の主の姿も合わせ直す
if(window.ResizeObserver)new ResizeObserver(()=>{if(C&&CB&&$('foes').classList.contains('stage'))foesFit()}).observe($('foes'));
// 登場の場面に出す絵（透明の上に重ねた canvas）。色の絵と形の絵を重ねて作る
const bossSrc={};
// 戦闘中の姿も、色の絵と形の絵を一枚に重ねた絵に差し替える（CSS の mask を使わない）。
// iPhone の Safari は、mask を付けた絵に透明度やぼかし（大天狗の隠れ蓑など）を重ねて切り替えると、
// 描き直されずに薄いまま残ることがあるため。できるまでの短いあいだだけ mask の絵を使う
const bossFlat={};
function bossFlatten(k){
  if(k in bossFlat||!ART.boss||!ART.boss[k])return;
  bossFlat[k]=null;
  bossCanvas(k).then(c=>new Promise(ok=>{
    const fin=u=>{
      bossFlat[k]=u;
      const st=document.createElement('style');st.textContent=`.ba-${k}.ba-${k}.flat{background-image:url(${u});-webkit-mask-image:none;mask-image:none}`;(document.body||document.head).appendChild(st);
      document.querySelectorAll('.bart.ba-'+k).forEach(el=>el.classList.add('flat'));ok();
    };
    const viaData=()=>{try{fin(c.toDataURL('image/png'))}catch(e){delete bossFlat[k];ok()}};
    if(!c.toBlob){viaData();return}
    // blob の絵が使えない場所（決まりで止められている）では data URL で
    c.toBlob(b=>{if(!b){viaData();return}const u=URL.createObjectURL(b),t=new Image();t.onload=()=>fin(u);t.onerror=()=>{URL.revokeObjectURL(u);viaData()};t.src=u},'image/png');
  })).catch(()=>{delete bossFlat[k]});
}
function bossCanvas(k){
  return bossSrc[k]||(bossSrc[k]=Promise.all([ART.boss[k].img,ART.boss[k].mask].map(u=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ng;i.src=u}))).then(([im,mk])=>{
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');
    x.drawImage(im,0,0);x.globalCompositeOperation='destination-in';x.imageSmoothingQuality='high';x.drawImage(mk,0,0,c.width,c.height);return c}));
}

/* ---- 札でとどめ：使った人の絵の帯が走り、札の名を見せてから大きく斬る ----
   戦いを終わらせる一撃が、使った札によるときだけ（毒・式神の手番の攻撃・反撃などでは出さない）。
   見込みは盤面の写しで確かめる。速さの設定に合わせて縮み、タップで飛ばせる */
let FIN=false,FINHIT=0,LASTKILL=null;
// 戦闘の始めに、一行の絵を先に読み込んでおく（カットインで絵が遅れて出ないように）
function artWarm(){if(DRY||!PL)return;for(const pl of PL){inkLoad(pl.ch).catch(()=>{});if(pl.ch==='yoko')inkLoad('yoko9').catch(()=>{})}}
function finWill(c,T){
  if(DRY||SPD>99||!CB||!C||CB.phase!=='me'||!foes().length)return false;
  const d=def(c);if(d.t==='x')return false;
  const r=dryRun(c,T);
  return !!(r&&r.foes.every(e=>e.hp<=0)&&r.hp>0);
}
function cutIn(pl,c){
  if(DRY||SPD>99)return Promise.resolve();
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,k=faceKey(pl),nm=def(c).n;
  const el=mkEl('div','cutin','<div class="ci-veil"></div><div class="ci-col"><div class="ci-band"><div class="ci-art"></div><div class="ci-waza"><b></b><i></i></div></div></div>');
  el.setAttribute('aria-hidden','true');
  el.querySelector('.ci-waza b').textContent=nm;el.querySelector('.ci-waza i').textContent=k==='yoko9'?'尾':CHARS[pl.ch].g;
  document.body.appendChild(el);
  const veil=el.querySelector('.ci-veil'),band=el.querySelector('.ci-band'),art=el.querySelector('.ci-art'),waza=el.querySelector('.ci-waza'),r=band.getBoundingClientRect();
  // 絵の置き方：顔の高さを帯の半分ほどに、顔の中心を左寄りに（右には札の名）
  const bx=ART.box[k]||[.35,.15,.6,.35],IH=r.height*.52/(bx[3]-bx[1]),IW=IH*.75;
  Object.assign(art.style,{backgroundImage:`url(${ART.big[k]})`,backgroundSize:`${IW.toFixed(1)}px ${IH.toFixed(1)}px`,backgroundPosition:`${(r.width*.36-(bx[0]+bx[2])/2*IW).toFixed(1)}px ${(r.height*.47-(bx[1]+bx[3])/2*IH).toFixed(1)}px`});
  waza.querySelector('b').style.fontSize=Math.min(54,(r.height*.75-34)/Math.max(2,[...nm].length)).toFixed(1)+'px';
  SFX.play('cutin');
  const S=t=>t/SPD;
  veil.animate([{opacity:0},{opacity:1}],{duration:S(140),fill:'forwards'});
  if(RM)band.animate([{opacity:0},{opacity:1}],{duration:S(160),fill:'forwards'});
  else{
    band.animate([{transform:'translateX(-105%)'},{transform:'translateX(0)'}],{duration:S(240),easing:'cubic-bezier(.2,.9,.2,1)',fill:'forwards'});
    art.animate([{transform:'translateX(-6%)'},{transform:'translateX(4%)'}],{duration:S(820),easing:'linear',fill:'forwards'});
    waza.animate([{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)'}],{duration:S(200),delay:S(150),easing:'cubic-bezier(.3,1.6,.5,1)',fill:'both'});
  }
  return new Promise(res=>{
    let out=false;
    const leave=()=>{
      if(out)return;out=true;
      band.animate([{transform:'translateX(0)',opacity:1},{transform:RM?'none':'translateX(105%)',opacity:0}],{duration:S(170),easing:'ease-in',fill:'forwards'});
      veil.animate([{opacity:1},{opacity:0}],{duration:S(220),fill:'forwards'}).onfinish=()=>el.remove();
      setTimeout(res,S(150));
    };
    el.addEventListener('click',e=>{e.stopPropagation();leave()});
    setTimeout(leave,S(700));
  });
}
