
/* ---------- 表題画面：和紙に描いた墨の山と、意味のある道具 ----------
   背景 #tbg：和紙の地に山の絵（ART.title）を乗算。横長の画面では左右に遠い山並み。墨のちりと霧がゆっくり流れる
   道具は canvas で描いて要素の ::before に敷く（大きさが変わると描き直す。文字は HTML のまま）
     おみくじ（日替わりの山）／絵馬（今日の願掛け）／朱の判（出立・続きから・挑む）／紙の札（はじめから・修羅の段）
   出立：判を押すと太鼓が鳴り、墨が広がって夜になる（TTL.go） */
const TTL=(()=>{
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>RM.matches||document.body.classList.contains('calm');
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
  const DPR=()=>Math.min(2,devicePixelRatio||1);
  function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  // なめらかな乱れ（値ノイズ）
  function vn2(seed){const r=rng(seed),T=new Float32Array(65536);for(let i=0;i<65536;i++)T[i]=r();
    return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,a=xi&255,b=(xi+1)&255,c=(yi&255)<<8,e=((yi+1)&255)<<8,su=u*u*(3-2*u),sv=v*v*(3-2*v),p=T[c|a],q=T[c|b],s=T[e|a],t=T[e|b];return (p+(q-p)*su)*(1-sv)+(s+(t-s)*su)*sv}}
  function vn1(seed){const r=rng(seed),T=new Float32Array(1024);for(let i=0;i<1024;i++)T[i]=r()*2-1;return x=>{const i=Math.floor(x),f=x-i,a=T[i&1023],b=T[(i+1)&1023],u=f*f*(3-2*f);return a+(b-a)*u}}
  const hash=(i,j,s)=>{let h=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,982451653))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
  const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

  /* ===== 紙一枚：ふちのぎざぎざ・焼け焦げ・古びた黄ばみ・しみ・繊維 ===== */
  function sheet(w,h,d,o){
    const amp=o.amp||0,p=Math.ceil(amp+2),W=Math.ceil((w+2*p)*d),H=Math.ceil((h+2*p)*d);
    const c=mk(W,H),x=c.getContext('2d'),im=x.createImageData(W,H),D=im.data;
    const N=vn2(o.seed),E=[0,1,2,3].map(k=>vn1(o.seed*7+k*13+1)),fr=o.freq||.09;
    const jl=new Float32Array(H),jr=new Float32Array(H),jt=new Float32Array(W),jb=new Float32Array(W);
    for(let j=0;j<H;j++){const y=j/d;jl[j]=amp*(.7*E[0](y*fr)+.3*E[0](y*fr*5+40));jr[j]=amp*(.7*E[1](y*fr)+.3*E[1](y*fr*5+40))}
    for(let i=0;i<W;i++){const X=i/d;jt[i]=amp*(.7*E[2](X*fr)+.3*E[2](X*fr*5+40));jb[i]=amp*(.7*E[3](X*fr)+.3*E[3](X*fr*5+40))}
    const [r0,g0,b0]=o.col,st=o.stain==null?.06:o.stain,age=o.age||0,burn=o.burn||0,gr=o.grain==null?7:o.grain,ac=o.ageCol||[176,128,62];
    for(let j=0;j<H;j++){const y=j/d-p;
      for(let i=0;i<W;i++){const X=i/d-p,k=(j*W+i)*4;
        const e=Math.min(X+jl[j],w+jr[j]-X,y+jt[i],h+jb[i]-y),a=Math.min(1,Math.max(0,e*d+.5));
        if(a<=0){D[k+3]=0;continue}
        const n=N(X*.04,y*.04)*.65+N(X*.15+31,y*.15+17)*.35,f=1-st*(n-.5)*2;
        let r=r0*f,g=g0*f,b=b0*f;
        if(age){const q=Math.max(0,1-e/age),q2=q*q*(.5+.5*n)*.62;r+=(ac[0]-r)*q2;g+=(ac[1]-g)*q2;b+=(ac[2]-b)*q2}
        if(burn){const s=Math.max(0,1-e/(burn*3.4)),s2=s*s;r*=1-.22*s2;g*=1-.4*s2;b*=1-.62*s2;
          const cw=burn*(.55+.9*n),ch=Math.min(1,Math.max(0,1-e/cw)*1.25),c2=Math.pow(ch,.8);r+=(28-r)*c2;g+=(16-g)*c2;b+=(8-b)*c2}
        const gn=(hash(i,j,o.seed)-.5)*gr;
        D[k]=r+gn;D[k+1]=g+gn;D[k+2]=b+gn;D[k+3]=a*255;
      }}
    x.putImageData(im,0,0);
    const R=rng(o.seed+5);x.save();x.globalCompositeOperation='source-atop';x.lineCap='round';
    if(o.fiber){
      const n=Math.round(w*h/o.fiber);
      for(let q=0;q<n;q++){const sx=R()*W,sy=R()*H,an=R()*6.283,L=(5+R()*16)*d,bd=(R()-.5)*8*d;
        x.strokeStyle=R()<.55?'rgba(255,252,240,.32)':'rgba(96,72,40,.12)';x.lineWidth=(.35+R()*.55)*d;
        x.beginPath();x.moveTo(sx,sy);x.quadraticCurveTo(sx+Math.cos(an)*L/2-Math.sin(an)*bd,sy+Math.sin(an)*L/2+Math.cos(an)*bd,sx+Math.cos(an)*L,sy+Math.sin(an)*L);x.stroke()}
      const sp=Math.round(w*h/(o.fiber*12));
      for(let q=0;q<sp;q++){x.fillStyle=`rgba(${120+R()*40|0},${80+R()*30|0},40,${(.06+R()*.13).toFixed(3)})`;x.beginPath();x.arc(R()*W,R()*H,(.5+R()*2)*d,0,6.283);x.fill()}
    }
    // 焦げ跡：ふちの近くに数か所
    for(let q=0;q<(o.spots||0);q++){
      const side=R()*4|0,t=.1+R()*.8,X=(side===0?R()*6:side===1?w-R()*6:t*w)+p,Y=(side===2?R()*6:side===3?h-R()*6:t*h)+p,rr=(5+R()*9)*d;
      const g=x.createRadialGradient(X*d,Y*d,0,X*d,Y*d,rr);g.addColorStop(0,'rgba(34,18,8,.75)');g.addColorStop(.4,'rgba(90,50,18,.38)');g.addColorStop(1,'rgba(140,90,40,0)');
      x.fillStyle=g;x.beginPath();x.arc(X*d,Y*d,rr,0,6.283);x.fill();
    }
    x.restore();
    return {c,p};
  }
  // 部品の canvas に紙を置く（影・傾きつき）。X,Y は紙の左上（CSS px）
  function place(x,s,X,Y,d,o={}){
    x.save();
    if(o.sh){x.shadowColor=o.sh[0];x.shadowBlur=o.sh[1]*d;x.shadowOffsetX=(o.sh[2]||0)*d;x.shadowOffsetY=(o.sh[3]||0)*d}
    if(o.rot){const cw=s.c.width,ch=s.c.height;x.translate((X-s.p)*d+cw/2,(Y-s.p)*d+ch/2);x.rotate(o.rot);x.drawImage(s.c,-cw/2,-ch/2)}
    else x.drawImage(s.c,Math.round((X-s.p)*d),Math.round((Y-s.p)*d));
    x.restore();
  }
  function canvasFor(w,h,m,d){const c=mk((w+m[1]+m[3])*d,(h+m[0]+m[2])*d);return [c,c.getContext('2d')]}

  /* ===== おみくじ：細長い紙を紐で吊るす。上に朱の帯、細い枠、二つの折り目 ===== */
  function kuji(w,h,d,seed){
    const m=[26,8,14,8],[C,x]=canvasFor(w,h,m,d);
    const s=sheet(w,h,d,{seed,col:[245,239,227],amp:.6,age:9,stain:.05,fiber:44,grain:6,ageCol:[186,150,96],freq:.11});
    const sx=s.c.getContext('2d');sx.save();sx.globalCompositeOperation='source-atop';sx.scale(d,d);sx.translate(s.p,s.p);
    sx.fillStyle='#b3301d';sx.fillRect(-3,-3,w+6,27);
    const R=rng(seed+3);sx.fillStyle='rgba(255,214,194,.16)';for(let i=0;i<70;i++){sx.beginPath();sx.arc(R()*w,R()*24,.4+R()*1.1,0,6.283);sx.fill()}
    sx.strokeStyle='rgba(150,48,26,.42)';sx.lineWidth=.8;sx.strokeRect(5.5,29.5,w-11,h-35);
    for(const f of [.46,.72]){const y=Math.round(h*f);sx.fillStyle='rgba(110,86,50,.13)';sx.fillRect(0,y-1,w,1);sx.fillStyle='rgba(255,255,255,.5)';sx.fillRect(0,y,w,1)}
    sx.restore();
    x.save();x.scale(d,d);x.translate(m[3],m[0]);x.lineCap='round';
    x.strokeStyle='rgba(60,30,10,.22)';x.lineWidth=2.4;x.beginPath();x.moveTo(w/2+1,-m[0]);x.lineTo(w/2+1,2);x.stroke();
    x.strokeStyle='#a8321f';x.lineWidth=1.6;x.beginPath();x.moveTo(w/2,-m[0]);x.lineTo(w/2,2);x.stroke();
    x.restore();
    place(x,s,m[3],m[0],d,{sh:['rgba(60,40,20,.38)',10,1,5]});
    x.save();x.scale(d,d);x.translate(m[3]+w/2,m[0]+1);
    x.strokeStyle='#a8321f';x.lineWidth=1.3;x.lineCap='round';x.beginPath();x.moveTo(-1,1);x.quadraticCurveTo(-6,6,-3.5,11);x.moveTo(1,1);x.quadraticCurveTo(6,6,4,11);x.stroke();
    x.fillStyle='#8e2414';x.beginPath();x.ellipse(0,0,3.3,2.5,0,0,6.283);x.fill();
    x.restore();
    return {c:C,m};
  }

  /* ===== 絵馬：五角の白木の板（木目・縁の陰）。穴に紅白の紐を通して吊るす ===== */
  function ema(w,h,d,seed){
    const m=[22,8,14,8],p=2,W=Math.ceil((w+2*p)*d),H=Math.ceil((h+2*p)*d);
    const s=mk(W,H),sx=s.getContext('2d'),im=sx.createImageData(W,H),D=im.data;
    const N=vn2(seed),N2=vn2(seed+7),E=vn1(seed+3);
    const P=[[w/2,0],[w,h*.26],[w,h],[0,h],[0,h*.26]];
    const sdf=(X,Y)=>{let dm=1e9,ins=true;
      for(let i=0;i<5;i++){const [ax,ay]=P[i],[bx,by]=P[(i+1)%5],ex=bx-ax,ey=by-ay,wx=X-ax,wy=Y-ay,t=Math.max(0,Math.min(1,(wx*ex+wy*ey)/(ex*ex+ey*ey))),dx=wx-ex*t,dy=wy-ey*t;dm=Math.min(dm,dx*dx+dy*dy);if(ex*wy-ey*wx<0)ins=false}
      return (ins?-1:1)*Math.sqrt(dm)};
    for(let j=0;j<H;j++){const Y=j/d-p;
      for(let i=0;i<W;i++){const X=i/d-p,k=(j*W+i)*4;
        const e=-sdf(X,Y)+.5*E((X*.8+Y*1.7)*.12),a=Math.min(1,Math.max(0,e*d+.5));
        if(a<=0){D[k+3]=0;continue}
        const warp=N(X*.012,Y*.06)*9+N(X*.05+9,Y*.3)*2.4,gy=Y+warp;
        const ring=.5+.5*Math.sin(gy*.9+N2(X*.02,Y*.03)*5),fine=N2(X*.006+3,Y*1.4+7);
        const t=.2+.32*ring*ring+.48*fine,u=sm(.25,.8,t)*.55,v=sm(.75,1,t)*.55;
        let r=219+(170-219)*u,g=182+(124-182)*u,b=128+(72-128)*u;
        r+=(150-r)*v;g+=(104-g)*v;b+=(58-b)*v;
        const rim=Math.max(0,1-e/2.2);r*=1-.25*rim;g*=1-.28*rim;b*=1-.3*rim;
        const bev=(1-Y/h)*.06;r*=1+bev;g*=1+bev;b*=1+bev;
        const gn=(hash(j,i,seed+1)-.5)*6;
        D[k]=r+gn;D[k+1]=g+gn;D[k+2]=b+gn;D[k+3]=a*255;
      }}
    sx.putImageData(im,0,0);
    const hx=w/2,hy=h*.17;
    sx.save();sx.scale(d,d);sx.translate(p,p);
    sx.fillStyle='#2a1a0c';sx.beginPath();sx.arc(hx,hy,3.1,0,6.283);sx.fill();
    sx.strokeStyle='rgba(255,236,200,.35)';sx.lineWidth=.8;sx.beginPath();sx.arc(hx,hy+.6,3.7,.25,2.9);sx.stroke();
    sx.restore();
    const [C,x]=canvasFor(w,h,m,d);
    place(x,{c:s,p},m[3],m[0],d,{sh:['rgba(60,40,20,.4)',10,1,5]});
    x.save();x.scale(d,d);x.translate(m[3],m[0]);x.lineCap='round';
    const cord=(col,lw,dx)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.moveTo(hx+dx,hy);x.bezierCurveTo(hx-7+dx,hy-11,hx+6+dx,-m[0]*.5,hx+dx,-m[0]);x.stroke()};
    cord('rgba(40,20,8,.28)',3.2,1);cord('#c33a26',2,0);cord('#f2ead8',1.1,1.3);
    x.restore();
    return {c:C,m};
  }

  /* ===== 朱の判：朱肉のむらとかすれ、欠けた縁、内側の細い枠（ところどころ途切れる） ===== */
  function hanko(w,h,d,seed){
    const m=[6,8,14,8],p=2,W=Math.ceil((w+2*p)*d),H=Math.ceil((h+2*p)*d);
    const s=mk(W,H),sx=s.getContext('2d'),im=sx.createImageData(W,H),D=im.data;
    const N=vn2(seed),E=[0,1,2,3].map(k=>vn1(seed*5+k*11+2)),amp=.9;
    for(let j=0;j<H;j++){const Y=j/d-p;
      for(let i=0;i<W;i++){const X=i/d-p,k=(j*W+i)*4;
        const e=Math.min(X+amp*E[0](Y*.15),w-X+amp*E[1](Y*.15),Y+amp*E[2](X*.15),h-Y+amp*E[3](X*.15)),a=Math.min(1,Math.max(0,e*d+.5));
        if(a<=0){D[k+3]=0;continue}
        const n=N(X*.09,Y*.09)*.6+N(X*.3+5,Y*.3+9)*.4;
        const lt=sm(.6,.92,n)*.38,dk=sm(.4,.1,n)*.22,edge=Math.max(0,1-e/3)*.22;
        let r=179+(222-179)*lt,g=48+(104-48)*lt,b=29+(80-29)*lt;const f=1-dk-edge;r*=f;g*=f;b*=f;
        const al=hash(i,j,seed)<.012?a*.35:a;
        D[k]=r;D[k+1]=g;D[k+2]=b;D[k+3]=al*255;
      }}
    sx.putImageData(im,0,0);
    sx.save();sx.scale(d,d);sx.translate(p,p);
    const R=rng(seed+9),q=5.5;sx.strokeStyle='rgba(255,228,208,.8)';sx.lineWidth=1.3;sx.lineCap='butt';
    [[q,q,w-q,q],[w-q,q,w-q,h-q],[w-q,h-q,q,h-q],[q,h-q,q,q]].forEach(([a,b,c,e])=>{sx.setLineDash([14+R()*40,1.6+R()*2.4,8+R()*44,1.2+R()*2]);sx.lineDashOffset=R()*30;sx.beginPath();sx.moveTo(a,b);sx.lineTo(c,e);sx.stroke()});
    sx.restore();
    const [C,x]=canvasFor(w,h,m,d);
    place(x,{c:s,p},m[3],m[0],d,{sh:['rgba(70,30,10,.34)',12,0,6]});
    return {c:C,m};
  }

  /* ===== 紙の札：はじめから・修羅の段 ===== */
  function tag(w,h,d,seed){
    const m=[6,8,12,8],[C,x]=canvasFor(w,h,m,d);
    const s=sheet(w,h,d,{seed,col:[244,238,226],amp:.7,age:7,stain:.06,fiber:46,grain:6,ageCol:[186,150,96],freq:.12});
    place(x,s,m[3],m[0],d,{sh:['rgba(60,40,20,.3)',8,0,4]});
    return {c:C,m};
  }

  const PAINT={kuji,ema,hanko,tag};
  function kindOf(el){
    if(el.id==='dailyBtn')return 'kuji';
    if(el.id==='wishBtn')return 'ema';
    if(el.classList.contains('hanko'))return 'hanko';
    if(el.id==='go'||el.id==='ascRow'||el.id==='recLine')return 'tag';
    return null;
  }
  const seedOf=el=>{let h=7;for(const ch of (el.id||el.className))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
  // blob の URL で画像を読めるかを最初に一度だけ確かめる（読めない所では、はじめから data URL を使う）
  const blobProbe=new Promise(res=>{try{const c=mk(1,1);if(!c.toBlob||!URL.createObjectURL)return res(false);
    c.toBlob(b=>{if(!b)return res(false);const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(true)};im.onerror=()=>{URL.revokeObjectURL(u);res(false)};im.src=u})}catch(e){res(false)}});
  const jobs=new WeakMap();
  function paint(el){
    const kind=kindOf(el),w=el.offsetWidth,h=el.offsetHeight;
    if(!kind||!w||!h||el.hidden)return;
    const d=DPR(),key=`${kind}:${w}x${h}@${d}`,j=jobs.get(el)||{};
    if(j.key===key)return;j.key=key;jobs.set(el,j);
    let r;try{r=PAINT[kind](w,h,d,seedOf(el))}catch(e){j.key=null;console.warn('ttl paint',kind,e);return}
    const drop=u=>{if(u&&u.startsWith('blob:'))URL.revokeObjectURL(u)};
    // 描き直したときは、新しい絵を読み終えてから差しかえる（差しかえの一瞬に紙や木が消えないように）
    const done=url=>{
      if(j.key!==key){drop(url);return}
      const old=j.url;j.url=url;if(old)setTimeout(()=>drop(old),1500);
      const [t,rt,b,l]=r.m,st=el.style;
      st.setProperty('--tx',`url(${url})`);st.setProperty('--mt',t+'px');st.setProperty('--mr',rt+'px');st.setProperty('--mb',b+'px');st.setProperty('--ml',l+'px');
      el.classList.add('tx','tx-on');el.dataset.tx=kind;
      fitSoon();
    };
    const tryUrl=(url,blob)=>{const im=new Image();im.src=url;
      const ok=()=>done(url),bad=()=>{if(blob){drop(url);tryUrl(r.c.toDataURL(),false)}else done(url)};
      if(im.decode)im.decode().then(ok,bad);else{im.onload=ok;im.onerror=bad}};
    blobProbe.then(ok=>ok?r.c.toBlob(b=>b?tryUrl(URL.createObjectURL(b),true):tryUrl(r.c.toDataURL(),false)):tryUrl(r.c.toDataURL(),false));
  }
  let ro=null;const extra=new Set();
  function targets(){return [...document.querySelectorAll('#dailyBtn,#wishBtn,#cont,#go,#ascRow,#recLine'),...[...extra].filter(e=>e.isConnected)]}
  let pend=0;const queue=new Set();
  function schedule(el){queue.add(el);if(pend)return;pend=requestAnimationFrame(()=>{pend=0;const L=[...queue];queue.clear();L.forEach(paint)})}
  function watch(el){if(!ro&&window.ResizeObserver)ro=new ResizeObserver(es=>es.forEach(e=>schedule(e.target)));if(ro)ro.observe(el);schedule(el)}
  function refresh(){targets().forEach(watch);layout()}
  // 表題の外（おみくじを開いた板の「挑む」など）にも判の質感を
  function tex(el){extra.forEach(e=>{if(!e.isConnected){extra.delete(e);ro&&ro.unobserve(e)}});extra.add(el);watch(el)}

  /* ===== 背景：和紙の地に墨の山、横長の画面では左右に遠い山並み ===== */
  const bg=document.createElement('div');bg.id='tbg';bg.setAttribute('aria-hidden','true');
  bg.innerHTML='<canvas class="tb-far"></canvas><div class="tb-art"></div><div class="tb-fx"></div><div class="tb-vig"></div>';
  (document.getElementById('bgfx')||document.body.firstChild).after(bg);
  const fl=document.createElement('div');fl.id='tflood';fl.setAttribute('aria-hidden','true');document.body.appendChild(fl);
  const T=ART.title,art=bg.querySelector('.tb-art'),fxc=bg.querySelector('.tb-fx'),far=bg.querySelector('.tb-far');
  art.style.backgroundImage=`url(${T.img})`;bg.style.setProperty('--tar',T.ar);
  // 和紙の目（細かな繊維）：表題の背景と、おみくじを開いた紙に使う。継ぎ目が出ないよう、端をまたぐ繊維は反対側にも描く
  (()=>{const S=220,c=mk(S,S),x=c.getContext('2d'),R=rng(41);x.lineCap='round';
    for(let q=0;q<420;q++){const sx=R()*S,sy=R()*S,an=R()*6.283,L=4+R()*14,bd=(R()-.5)*6,light=R()<.5;
      x.strokeStyle=light?'rgba(255,250,236,.32)':'rgba(70,52,30,.16)';x.lineWidth=.35+R()*.6;
      for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const a=sx+ox,b=sy+oy;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(an)*L/2-Math.sin(an)*bd,b+Math.sin(an)*L/2+Math.cos(an)*bd,a+Math.cos(an)*L,b+Math.sin(an)*L);x.stroke()}}
    for(let q=0;q<160;q++){x.fillStyle=R()<.5?'rgba(60,44,26,.12)':'rgba(255,248,230,.18)';x.beginPath();x.arc(R()*S,R()*S,.4+R()*1.1,0,6.283);x.fill()}
    const set=u=>document.documentElement.style.setProperty('--grain',`url(${u})`);
    blobProbe.then(ok=>ok?c.toBlob(b=>set(b?URL.createObjectURL(b):c.toDataURL())):set(c.toDataURL()));
  })();
  // 遠い山並み：薄墨を段ごとに重ね、裾は和紙に溶かす
  const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const pal=st=>{const S=st.map(([t,c])=>[t,hex(c)]);return t=>{let i=0;while(i<S.length-2&&t>S[i+1][0])i++;const [t0,a]=S[i],[t1,b]=S[i+1],u=Math.min(1,Math.max(0,(t-t0)/(t1-t0)));return a.map((v,k)=>Math.round(v+(b[k]-v)*u))}};
  const RIDGE=pal([[0,'#a8a198'],[.5,'#807970'],[1,'#4f4840']]);
  function ridges(x,W,H){
    for(const [yb,A,k,seed] of [[.4,.07,.16,3],[.5,.08,.2,5],[.62,.08,.24,8],[.75,.075,.28,13],[.9,.06,.3,21]]){
      const n=vn1(seed),Y0=H*(yb-A*1.05),Y1=H*Math.min(1.05,yb+A*2.4),g=x.createLinearGradient(0,Y0,0,Y1);
      for(let i=0;i<=8;i++){const f=i/8,y=Y0+(Y1-Y0)*f,q=RIDGE(y/H),a=k*Math.pow(1-f,1.4);g.addColorStop(f,`rgba(${q.join(',')},${a.toFixed(3)})`)}
      x.fillStyle=g;x.beginPath();x.moveTo(0,Y1);
      for(let X=0;X<=W+6;X+=6){const u=X/170+seed,r=1-Math.abs(n(u)),v=.64*r*r+.26*n(u*3.1+7)+.1*n(u*9+3);x.lineTo(X,H*yb-H*A*v)}
      x.lineTo(W,Y1);x.closePath();x.fill();
    }
  }
  let W=0,H=0;
  function layout(){
    if(!bg.classList.contains('on'))return;
    W=innerWidth;H=innerHeight;const d=DPR(),aw=H*T.ar,wide=W>aw+4;
    far.width=wide?W*d:1;far.height=wide?H*d:1;
    if(wide){const fx2=far.getContext('2d');fx2.setTransform(d,0,0,d,0,0);ridges(fx2,W,H)}
    fxInit();
  }

  /* ===== 動き：墨のちり（空）と、妖怪のあたりをゆっくり流れる霧 ===== */
  const rnd=Math.random;
  // 霧6つと墨のちり20粒。絵は描き直さず、transform と opacity だけで動かす（毎コマ全画面を描き直すとスマホで重い）
  const mistBg='radial-gradient(closest-side,rgba(255,255,255,1),rgba(255,255,255,.45) 50%,rgba(255,255,255,0))';
  function fxInit(){
    fxc.textContent='';if(!W)return;
    const st=still(),fr=document.createDocumentFragment(),Q=[],A=(el,kf,o)=>{if(!st)Q.push([el,kf,Object.assign({iterations:Infinity},o)])};
    for(let i=0;i<6;i++){
      const w=Math.max(260,W*(.5+rnd()*.5)),h=50+rnd()*80,y=H*(.4+rnd()*.38),v=(.08+rnd()*.15)*60,dir=rnd()<.5?-1:1,x0=rnd()*W;
      const m=document.createElement('i');m.className='tb-mist';m.style.cssText=`width:${w}px;height:${h}px;top:${y-h/2}px;left:${-w}px;opacity:${.16+rnd()*.14};background:${mistBg}`;
      // 左端の外（-w）から右端の外（W）まで流れて、また反対側から現れる
      const span=W+w,dur=span/v*1000,ph=((x0+w/2)/span);
      m.style.transform=`translateX(${x0+w/2}px)`;
      A(m,dir>0?[{transform:'translateX(0)'},{transform:`translateX(${span}px)`}]:[{transform:`translateX(${span}px)`},{transform:'translateX(0)'}],{duration:dur,delay:-(dir>0?ph:1-ph)*dur});
      fr.appendChild(m);
    }
    for(let i=0;i<20;i++){
      const r=.5+rnd()*1.2,a=.14+rnd()*.3,x=rnd()*W,y0=H*(.5+rnd()*.25),v=(.05+rnd()*.14)*60;
      const o=document.createElement('i');o.className='tb-mote';const q=document.createElement('b');
      q.style.cssText=`width:${r*2}px;height:${r*2}px;margin:${-r}px 0 0 ${-r}px;opacity:${a}`;o.appendChild(q);fr.appendChild(o);
      if(st){o.style.transform=`translate(${x}px,${rnd()*H*.7}px)`;continue}
      const dur=(y0+6)/v*1000;
      A(o,[{transform:`translate(${x}px,${y0}px)`},{transform:`translate(${x+(rnd()-.5)*.08*60*dur/1000}px,-6px)`}],{duration:dur,delay:-rnd()*dur});
      A(q,[{transform:'translateX(-5px)'},{transform:'translateX(5px)'}],{duration:4500,direction:'alternate',easing:'ease-in-out',delay:-rnd()*9000});
      A(q,[{opacity:a*.4},{opacity:a}],{duration:2400,direction:'alternate',easing:'ease-in-out',delay:-rnd()*4800});
    }
    // 画面に置いてから動かす（置く前に動かすと、軽い道に乗らない）
    fxc.appendChild(fr);for(const [el,kf,op] of Q)el.animate(kf,op);fxRun(bg.classList.contains('on'));
  }
  // 表題を離れているあいだは止めておく
  function fxRun(v){for(const a of fxc.getAnimations({subtree:true}))v?a.play():a.pause()}
  // 同じ位置のまま掛け直す
  function fxKick(){for(const a of fxc.getAnimations({subtree:true})){const e=a.effect,t=a.currentTime,kf=e.getKeyframes().map(k=>{const o={...k};delete o.computedOffset;return o}),tm=e.getTiming();a.cancel();const n=e.target.animate(kf,{...tm,delay:0});n.currentTime=t-(tm.delay||0)}}
  function drawFx(){fxInit()}
  function anim(){fxRun(true)}

  /* ===== 出立：判を押す太鼓と、墨が広がって夜になる移り変わり ===== */
  let going=false;
  function go(target,fn){
    if(going)return;going=true;
    SFX.play('don');
    const run=()=>{try{fn()}finally{going=false}};
    if(still()||!target){run();return}
    const r=target.getBoundingClientRect?target.getBoundingClientRect():target,cx=r.left+r.width/2,cy=r.top+r.height/2;
    const far=Math.max(Math.hypot(cx,cy),Math.hypot(innerWidth-cx,cy),Math.hypot(cx,innerHeight-cy),Math.hypot(innerWidth-cx,innerHeight-cy));
    const s=(far/(20*.56)+2).toFixed(1);
    fl.innerHTML=`<i style="left:${cx}px;top:${cy}px;--s:${s}"></i><i style="left:${cx-26}px;top:${cy-14}px;--s:${s}"></i>`;
    fl.className='on';
    setTimeout(()=>{run();requestAnimationFrame(()=>{fl.className='on off';setTimeout(()=>{if(fl.classList.contains('off')){fl.className='';fl.innerHTML=''}},400)})},400);
  }
  // 絵馬とおみくじは、触れると紐の先で揺れる
  ['wishBtn','dailyBtn'].forEach(id=>document.getElementById(id).addEventListener('click',e=>{const b=e.currentTarget;b.classList.remove('sway');void b.offsetWidth;b.classList.add('sway')}));

  // 部品の絵が付くと余白や文字の大きさが変わるので、付いたあとにもう一度測る
  let fitPend=0;const fitSoon=()=>{if(!fitPend)fitPend=requestAnimationFrame(()=>{fitPend=0;fit()})};
  // 遊んだことのある人は、画面に収まらないときだけ説明文（さらに記録の行）を畳む
  function fit(){
    const st=document.getElementById('s-title');if(!st||st.hidden)return;
    st.classList.remove('fold','fold2');if(!st.classList.contains('vet'))return;
    const over=()=>st.scrollHeight>st.clientHeight+2;
    if(over()){st.classList.add('fold');if(over())st.classList.add('fold2')}
  }
  let firstShow=true,fxT=0;
  function on(v){
    bg.classList.toggle('on',v);FX.pauseBg&&FX.pauseBg(v);
    if(v){
      // はじめて開いたときだけ：墨がにじんで山が現れ、題字を書いて落款を押す
      if(firstShow&&!still()){const st=document.getElementById('s-title');bg.classList.add('first');st.classList.add('first');setTimeout(()=>{bg.classList.remove('first');st.classList.remove('first')},2600)}
      firstShow=false;
      fit();requestAnimationFrame(()=>{refresh();anim()});
      // 表題が透明なうちに始めた動きは、ブラウザが「見えない」と判断して軽い道に乗せないことがある。現れきったあとで掛け直す
      clearTimeout(fxT);fxT=setTimeout(()=>{if(bg.classList.contains('on'))fxKick()},1200);
    }else fxRun(false);
  }
  addEventListener('resize',()=>{if(bg.classList.contains('on')){fit();layout();anim()}});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(bg.classList.contains('on')){fit();refresh()}});
  RM.addEventListener&&RM.addEventListener('change',()=>{if(bg.classList.contains('on')){drawFx(0);anim()}});
  return {on,refresh,layout,go,tex,fit};
})();
