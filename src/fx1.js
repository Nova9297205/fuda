
/* ---------- 演出：背景の夜景と粒子 ---------- */
const FX=(()=>{
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const cs=getComputedStyle(document.documentElement),col=k=>cs.getPropertyValue(k).trim();
  const K={};
  ['shu','shu-hi','kin','kin-hi','ai','moegi','fuji','paper','night','night2','night3'].forEach(k=>{K[k.replace('-hi','Hi')]=col('--'+k)});
  const mkC=id=>{const c=document.createElement('canvas');c.id=id;c.setAttribute('aria-hidden','true');return c};
  const bg=mkC('bgfx'),fg=mkC('fgfx');
  // 雲と光の粒は、絵を描き直さずに動かす（transform と opacity だけ。スマホでは描き直しより軽い）
  const bgm=document.createElement('div');bgm.id='bgmo';bgm.setAttribute('aria-hidden','true');
  document.body.prepend(bg);bg.after(bgm);document.body.appendChild(fg);
  const bx=bg.getContext('2d'),fx=fg.getContext('2d');
  let W=0,H=0,ridges=[];
  const rand=(a,b)=>a+Math.random()*(b-a);

  // 光の粒の下絵（色ごとに一度だけ描く）
  const sprites={};
  function sprite(c){
    if(sprites[c])return sprites[c];
    const s=document.createElement('canvas');s.width=s.height=64;
    const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,c);g.addColorStop(.22,c);g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.fillRect(0,0,64,64);return sprites[c]=s;
  }
  function makeRidges(){
    const L=[];
    for(let k=0;k<3;k++){
      const base=H*(.72+k*.085),amp=H*(.11-k*.028),ph=[rand(0,6),rand(0,6),rand(0,6)],pts=[];
      for(let x=0;x<=W+8;x+=8){const t=x/W;pts.push(base-amp*(.55*Math.sin(t*3.1+ph[0])+.3*Math.sin(t*7.3+ph[1])+.15*Math.sin(t*17+ph[2])))}
      L.push(pts);
    }
    return L;
  }
  function size(){
    // 背景はぼかした夜景なので、画素の細かさを抑えて描く手間を減らす（段階4：スマホでの引っかかり対策）。前景の火花も 1.5 倍まで（全画面の絵を毎コマ送る手間が半分近くになる）
    const d=Math.min(1.5,devicePixelRatio||1),db=Math.min(1.25,d);W=innerWidth;H=innerHeight;
    for(const [c,x,k] of [[bg,bx,db],[fg,fx,d]]){c.width=W*k;c.height=H*k;x.setTransform(k,0,0,k,0,0)}
    ridges=makeRidges();bgDirty=true;buildMoving();
  }

  /* 背景：月・雲・山並み・人魂 */
  let mood='night',lastBg=0,bgDirty=true;const t0=performance.now();
  // 文字の多い画面では月を薄くする（月の明るさの上に文字が重なって読みにくくならないように）
  let moonT=1,moonA=1;
  function moonDim(on){moonT=on?.25:1}
  const moteColor=()=>mood==='boss'?(Math.random()<.7?K.shu:K.kin):mood==='yomi'?(Math.random()<.6?K.fuji:K.moegi):mood==='dawn'?(Math.random()<.5?K.kin:K.paper):(Math.random()<.75?K.ai:K.moegi);
  // 雲2つと光の粒（22、主の戦いでは40）を作り直す。大きさか気分が変わったときだけ
  function buildMoving(){
    if(!W)return;
    bgm.textContent='';
    const mr=Math.min(W,H)*.085,mx=W*.8,my=H*.12,still=RM.matches,fr=document.createDocumentFragment(),Q=[];
    for(let i=0;i<2;i++){
      const c=document.createElement('i');c.className='bgcl';
      c.style.cssText=`width:${mr*4.4}px;height:${mr*.52}px;top:${my+(i?mr*.55:-mr*.25)-mr*.26}px;left:${-mr*2.2}px;background:${K.night2}`;
      fr.appendChild(c);
      const span=W+mr*5,dur=span/(5+i*4)*1000,from=-mr*2.5,to=W+mr*2.5;
      if(still)c.style.transform=`translateX(${(i*W*.6)%span+from}px)`;
      else Q.push([c,[{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:dur,iterations:Infinity,delay:-((i*W*.6)/span)*dur}]);
    }
    const n=mood==='boss'?40:22,boost=mood==='boss'?2.2:1;
    for(let k=0;k<n;k++){
      const r=rand(2,6),s=r*6,x=rand(0,W),vy=rand(.15,.5),sw=rand(.3,.9),a=rand(.3,.8),c=moteColor();
      const o=document.createElement('i');o.className='bgmt';
      const q=document.createElement('b');q.style.cssText=`width:${s}px;height:${s}px;margin:${-s/2}px 0 0 ${-s/2}px;background:radial-gradient(closest-side,${c} 22%,transparent);opacity:${a}`;
      o.appendChild(q);fr.appendChild(o);
      if(still){o.style.transform=`translate(${x}px,${rand(0,H)}px)`;continue}
      // 上へ昇る（前の描き方と同じ速さ：1コマ vy×2 を毎秒30コマ）
      const dur=(H+40)/(vy*60*boost)*1000;
      Q.push([o,[{transform:`translate(${x}px,${H+20}px)`},{transform:`translate(${x}px,-20px)`}],{duration:dur,iterations:Infinity,delay:-rand(0,dur)}]);
      // 左右のゆれと、またたき
      const A=Math.min(40,15/sw),sd=Math.PI/sw*1000;
      Q.push([q,[{transform:`translateX(${-A}px)`},{transform:`translateX(${A}px)`}],{duration:sd,iterations:Infinity,direction:'alternate',easing:'ease-in-out',delay:-rand(0,sd*2)}]);
      Q.push([q,[{opacity:a*.2},{opacity:a}],{duration:1571,iterations:Infinity,direction:'alternate',easing:'ease-in-out',delay:-rand(0,3142)}]);
    }
    bgm.appendChild(fr);for(const [el,kf,op] of Q)el.animate(kf,op);
    if(bgOff)runMoving(false);
  }
  function setMood(m){if(m===mood)return;mood=m;bgDirty=true;buildMoving()}
  function drawBg(now){
    const t=(now-t0)/1000,still=RM.matches;
    bx.clearRect(0,0,W,H);
    const mx=W*.8,my=H*.12,mr=Math.min(W,H)*.085,mc=mood==='boss'?K.shu:mood==='yomi'?K.fuji:K.paper;
    moonA+=(moonT-moonA)*(still?1:.12);
    bx.globalAlpha=(mood==='boss'?.22:.13)*moonA;bx.drawImage(sprite(mc),mx-mr*4,my-mr*4,mr*8,mr*8);
    bx.globalAlpha=(mood==='boss'?.42:.4)*moonA;bx.fillStyle=mc;bx.beginPath();bx.arc(mx,my,mr,0,6.283);bx.fill();
    bx.globalAlpha=(mood==='boss'?.22:.3)*moonA;bx.beginPath();bx.arc(mx-mr*.08,my-mr*.06,mr*.82,0,6.283);bx.fill();
    const rc=[K.night3,K.night2,K.night],ra=[.45,.78,.96];
    ridges.forEach((pts,k)=>{const top=Math.min(...pts),g=bx.createLinearGradient(0,top,0,top+H*.22);g.addColorStop(0,'rgba(10,11,16,.25)');g.addColorStop(.35,rc[k]);g.addColorStop(1,rc[k]);bx.globalAlpha=ra[k];bx.fillStyle=g;bx.beginPath();bx.moveTo(0,H);pts.forEach((y,i)=>bx.lineTo(i*8,y));bx.lineTo(W,H);bx.closePath();bx.fill()});
    bx.globalAlpha=1;
  }

  /* 前景の粒子 */
  const parts=[];
  function add(p){
    if(RM.matches&&p.type!=='ring')return;
    if(parts.length<360)parts.push(Object.assign({life:0,vx:0,vy:0,g:0,drag:1,rot:0,vr:0,a:1,delay:0},p));
  }
  const DRAW={
    dot(p,k){fx.globalAlpha=(1-k)*p.a;fx.fillStyle=p.c;fx.beginPath();fx.arc(p.x,p.y,p.r*(1-k*.5),0,6.283);fx.fill()},
    glow(p,k){fx.globalCompositeOperation='lighter';fx.globalAlpha=(1-k)*p.a;const s=p.r*6;fx.drawImage(sprite(p.c),p.x-s/2,p.y-s/2,s,s);fx.globalCompositeOperation='source-over'},
    scrap(p,k){fx.globalAlpha=Math.min(1,(1-k)*1.6)*p.a;fx.save();fx.translate(p.x,p.y);fx.rotate(p.rot);fx.fillStyle=p.c;fx.fillRect(-p.r,-p.r*.6,p.r*2,p.r*1.2);fx.restore()},
    ring(p,k){fx.globalAlpha=(1-k)*p.a;fx.strokeStyle=p.c;fx.lineWidth=p.w*(1-k)+.5;fx.beginPath();fx.arc(p.x,p.y,p.r+(p.R-p.r)*(1-(1-k)**3),0,6.283);fx.stroke()},
    bubble(p,k){fx.globalAlpha=(1-k)*p.a;fx.strokeStyle=p.c;fx.lineWidth=1.5;fx.beginPath();fx.arc(p.x,p.y,p.r*(.6+k*.6),0,6.283);fx.stroke()},
    twinkle(p,k){fx.globalAlpha=Math.sin(k*Math.PI)*p.a;fx.fillStyle=p.c;const s=p.r*(1-k*.3);fx.save();fx.translate(p.x,p.y);fx.rotate(p.rot);fx.fillRect(-s,-s*.16,s*2,s*.32);fx.fillRect(-s*.16,-s,s*.32,s*2);fx.restore()},
    // 筆の斬撃：先端が伸びながら走り、細って消える
    slash(p,k){
      const rev=Math.min(1,k/.32),fade=k<.32?1:1-(k-.32)/.68;
      const dx=Math.cos(p.ang),dy=Math.sin(p.ang),nx=-dy,ny=dx,N=16,up=[],dn=[];
      for(let i=0;i<=N;i++){
        const t=i/N*rev,s=(t-.5)*p.L,sag=p.sag*(1-(2*t-1)**2),w=p.w*Math.sin(Math.PI*t)*(.35+.65*(1-k));
        const cx=p.x+dx*s+nx*sag,cy=p.y+dy*s+ny*sag;
        up.push([cx+nx*w/2,cy+ny*w/2]);dn.push([cx-nx*w/2,cy-ny*w/2]);
      }
      fx.globalAlpha=fade;fx.fillStyle=p.c;fx.shadowColor=p.glow;fx.shadowBlur=16;
      fx.beginPath();up.forEach(([x,y],i)=>i?fx.lineTo(x,y):fx.moveTo(x,y));
      for(let i=dn.length-1;i>=0;i--)fx.lineTo(dn[i][0],dn[i][1]);
      fx.closePath();fx.fill();fx.shadowBlur=0;
    },
    // とどめの一閃：筆の形を、引くように現してから薄れさせる
    brush(p,k){
      const g=p.g,r=Math.min(1,k/p.rev),f=k<p.rev+p.hold?1:1-(k-p.rev-p.hold)/(1-p.rev-p.hold);
      fx.save();fx.translate(g.x0,g.y0);fx.rotate(g.ang);fx.beginPath();fx.rect(-40,-600,40+g.L*(1-(1-r)**3)+8,1200);fx.clip();
      fx.rotate(-g.ang);fx.translate(-g.x0,-g.y0);
      fx.globalAlpha=f;fx.shadowColor=p.glow;fx.shadowBlur=p.blur;fx.fillStyle=p.c;fx.fill(g.path);fx.restore();
    }
  };
  function drawFg(){
    fx.clearRect(0,0,W,H);
    for(let i=parts.length-1;i>=0;i--){
      const p=parts[i];
      if(p.delay>0){p.delay-=16*SPD;continue}
      p.life+=16*SPD;const k=p.life/p.max;
      if(k>=1){parts.splice(i,1);continue}
      p.vx*=p.drag;p.vy=p.vy*p.drag+p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;
      DRAW[p.type](p,k);
    }
    fx.globalAlpha=1;
  }
  let fgOn=false,bgOff=false;
  // 表題画面では自前の背景（#tbg）が夜景を覆うので、夜景は描かずに休ませる
  // 隠した要素の動きも止める（止めないと、見えないのに毎コマ計算が走る）
  const runMoving=v=>{for(const a of bgm.getAnimations({subtree:true}))v?a.play():a.pause()};
  function pauseBg(v){bgOff=!!v;bgm.style.display=v?'none':'';runMoving(!v);if(!v)bgDirty=true}
  function loop(now){
    if(!document.hidden){
      // 和紙の画面では夜景は見えないので描かない
      // 月と山並みは動かないので、変わったとき（大きさ・気分・月を薄くする途中）だけ描く
      if(!bgOff&&(bgDirty||Math.abs(moonA-moonT)>.01)&&!document.body.classList.contains('washi')&&now-lastBg>33){drawBg(now);lastBg=now;bgDirty=false}
      if(parts.length){drawFg();fgOn=true}else if(fgOn){fx.clearRect(0,0,W,H);fgOn=false}
    }
    requestAnimationFrame(loop);
  }

  /* 発生させる関数 */
  function center(u){
    const el=PL.includes(u)?unitEl(u):(CB&&CB.els[u.key]&&CB.els[u.key].querySelector('.face'));
    if(!el)return null;
    const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
  }
  function sparks(x,y,c,n,spd=5,delay=0){for(let i=0;i<n;i++){const a=rand(0,6.283),v=rand(spd*.3,spd);add({type:'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:.9,g:.08,r:rand(1.2,2.8),c,max:rand(350,650),delay})}}
  function scraps(x,y,c,n,delay=0){for(let i=0;i<n;i++){const a=rand(0,6.283),v=rand(1.5,4.5);add({type:'scrap',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,drag:.96,g:.12,r:rand(2.5,5),rot:rand(0,6),vr:rand(-.3,.3),c,max:rand(700,1100),delay})}}
  function embers(x,y,n,w=40){for(let i=0;i<n;i++)add({type:'glow',x:x+rand(-w,w),y:y+rand(-w*.6,w*.6),vx:rand(-.6,.6),vy:rand(-2.6,-.8),drag:.98,r:rand(1.5,3.5),c:Math.random()<.6?K.shu:K.kin,max:rand(700,1300),a:.9})}
  function ring(x,y,c,R=60,w=4,delay=0){add({type:'ring',x,y,r:R*.3,R,w,c,max:520,a:.9,delay})}
  function rise(x,y,c,n,type='twinkle',w=36){for(let i=0;i<n;i++)add({type,x:x+rand(-w,w),y:y+rand(-10,14),vx:rand(-.3,.3),vy:-rand(.6,1.8),drag:.99,r:rand(3,6),rot:rand(0,1),c,max:rand(600,1000),a:.9,delay:i*35})}
  // 連続攻撃は少しずつずらして描く
  const queue={};
  function slot(key,gap){const now=performance.now(),d=Math.max(0,(queue[key]||0)-now);queue[key]=now+d+gap;return d}
  function slash(x,y,key,c,glow,size=1){
    const d=slot(key,90),ang=(Math.random()<.5?-1:1)*rand(.35,.95);
    add({type:'slash',x,y,ang,L:110*size,w:16*size,sag:rand(-14,14),c,glow,max:330,delay:d});
    return d;
  }
  function claw(p){
    const d=slot('me',130);
    for(let i=-1;i<=1;i++)add({type:'slash',x:p.x+i*16,y:p.y+i*4,ang:rand(.9,1.1),L:Math.min(110,p.h*1.7),w:7,sag:4,c:K.shuHi,glow:K.shu,max:380,delay:d+(i+1)*30});
    return d;
  }
  // 筆の形：中心線から太さの変わる胴と、かすれ（毛）を作る
  function brushPath(x0,y0,x1,y1,w,curv,dry){
    const L=Math.hypot(x1-x0,y1-y0),dx=(x1-x0)/L,dy=(y1-y0)/L,nx=-dy,ny=dx,cx=(x0+x1)/2+nx*curv*L,cy=(y0+y1)/2+ny*curv*L;
    const N=Math.max(28,Math.round(L/5)),P=[],Nm=[];
    for(let i=0;i<=N;i++){const t=i/N,a=(1-t)*(1-t),b=2*(1-t)*t,c=t*t;P.push([a*x0+b*cx+c*x1,a*y0+b*cy+c*y1])}
    for(let i=0;i<=N;i++){const p=P[Math.max(0,i-1)],q=P[Math.min(N,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;Nm.push([-(q[1]-p[1])/l,(q[0]-p[0])/l])}
    const ph=rand(0,6),wob=i=>1+.12*Math.sin(i*.45+ph)+.06*Math.sin(i*1.3+ph*2);
    const prof=t=>(t<.07?Math.pow(t/.07,.5):1)*(t>.3?Math.pow(Math.max(0,(1-t)/.7),.55):1)*(1+.1*Math.sin(Math.PI*Math.min(1,t/.4)));
    const path=new Path2D(),iD=Math.round(N*(1-dry));
    const band=(i0,i1,hw,off)=>{const up=[],dn=[];for(let i=i0;i<=i1;i++){const o=off?off(i):0,h=hw(i);up.push([P[i][0]+Nm[i][0]*(o+h),P[i][1]+Nm[i][1]*(o+h)]);dn.push([P[i][0]+Nm[i][0]*(o-h),P[i][1]+Nm[i][1]*(o-h)])}
      const pts=up.concat(dn.reverse());path.moveTo(pts[0][0],pts[0][1]);for(let k=1;k<pts.length;k++)path.lineTo(pts[k][0],pts[k][1]);path.closePath()};
    const half=i=>w*prof(i/N)*wob(i)/2;
    band(0,iD,i=>half(i)*(i>iD-6?Math.max(.1,(iD-i)/6):1));
    const Kb=Math.max(8,Math.round(w*1.3)),iS=Math.max(0,iD-Math.round(N*.08));
    for(let k=0;k<Kb;k++){const u=(k+.5)/Kb-.5+rand(-.25,.25)/Kb,edge=Math.abs(u)*2,iE=Math.min(N,iD+Math.round((N-iD)*Math.max(.15,rand(.3,1)*(1-.5*edge*edge))));if(iE<=iS+2)continue;
      const bw=w/Kb*rand(.55,1.25)/2,sp=i=>w*prof(Math.min(i,iD)/N)*1.1;
      band(iS,iE,i=>bw*Math.min(1,(iE-i)/((iE-iS)*.35)),i=>u*sp(i))}
    return {path,x0,y0,ang:Math.atan2(dy,dx),L,P,N};
  }
  // 札でとどめ：大きな白い一閃に朱の芯、白と朱の飛沫、白い光と揺れ
  function finisher(u){
    const p=center(u);if(!p)return;
    SFX.play('zan');
    const a=$('app').getBoundingClientRect(),ang=-.62,L=Math.min(Math.hypot(a.width,a.height*.55),900)*.95;
    const x0=p.x-Math.cos(ang)*L*.55,y0=p.y-Math.sin(ang)*L*.55,x1=p.x+Math.cos(ang)*L*.45,y1=p.y+Math.sin(ang)*L*.45;
    const g=brushPath(x0,y0,x1,y1,30,.05,.5),core=brushPath(x0+6,y0+2,x1-30,y1+18,8,.05,.55);
    add({type:'brush',x:0,y:0,g,c:K.paper,glow:'rgba(239,227,200,.7)',blur:18,rev:.14,hold:.32,max:950});
    add({type:'brush',x:0,y:0,g:core,c:K.shu,glow:'rgba(220,74,48,.6)',blur:8,rev:.16,hold:.32,max:920,delay:30});
    for(let i=0;i<30;i++){const q=g.P[Math.round(rand(.35,1)*g.N)],an=g.ang+rand(-.5,.5),v=rand(2,8.4);
      add({type:'dot',x:q[0],y:q[1],vx:Math.cos(an)*v,vy:Math.sin(an)*v,drag:.93,g:.18,r:Math.pow(Math.random(),2.2)*4+.6,c:Math.random()<.2?K.shu:K.paper,max:rand(420,760),delay:rand(40,140)})}
    if(!RM.matches&&!OPT.fx){const fl=document.createElement('div');fl.className='ciflash';fl.setAttribute('aria-hidden','true');document.body.appendChild(fl);fl.animate([{opacity:0},{opacity:.55,offset:.15},{opacity:0}],{duration:280/SPD}).onfinish=()=>fl.remove()}
    shake(10);
  }
  function shake(px){
    if(RM.matches||OPT.fx)return;
    $('app').animate([{transform:'none'},{transform:`translate(${-px}px,${px*.4}px)`},{transform:`translate(${px*.8}px,${-px*.5}px)`},{transform:`translate(${-px*.5}px,${px*.3}px)`},{transform:'none'}],{duration:280/SPD,easing:'ease-out'});
  }
  function impact(u,lost){
    const p=center(u);if(!p)return;
    if(u===P){
      const d=claw(p);
      if(lost){sparks(p.x,p.y,K.shuHi,10,5,d);shake(lost>=20?10:lost>=10?6:3)}
    }else{
      const d=slash(p.x,p.y,u.key,K.paper,lost?K.shu:K.ai,lost>=15?1.3:1);
      sparks(p.x,p.y,lost?K.shuHi:K.ai,6+Math.min(14,lost>>1),6,d);
      if(lost)scraps(p.x,p.y,K.paper,3,d);
      if(lost>=15){ring(p.x,p.y,K.kin,90,5,d);shake(7)}
    }
  }
  function onPop(u,cls){
    const p=center(u);if(!p)return;
    if(cls==='blk')ring(p.x,p.y,K.ai,u===P?70:60,4);
    else if(cls==='heal')rise(p.x,p.y,K.moegi,8);
    else if(cls==='poi')rise(p.x,p.y+10,K.moegi,6,'bubble',26);
    else if(cls==='deb')rise(p.x,p.y,K.fuji,5,'glow',30);
    else if(cls==='buf')rise(p.x,p.y,K.kin,7);
  }
  function death(e){
    const p=center(e);if(!p)return;
    embers(p.x,p.y,24,p.w*.5);scraps(p.x,p.y,K.paper,10);ring(p.x,p.y,K.shu,p.w,5);
    FX.stamp(p.x,p.y);
  }
  function petals(n=70){for(let i=0;i<n;i++)add({type:'scrap',x:rand(0,W),y:rand(-H*.5,-10),vx:rand(-.6,.6),vy:rand(1,2.2),r:rand(3,5.5),rot:rand(0,6),vr:rand(-.08,.08),c:[K.kin,K.paper,K.shuHi][Math.floor(Math.random()*3)],max:rand(3500,5500),a:.9,delay:rand(0,1500)})}

  size();addEventListener('resize',size);requestAnimationFrame(loop);
  return {K,center,sparks,scraps,embers,ring,rise,slash,impact,onPop,shake,death,petals,setMood,moonDim,finisher,brushPath,pauseBg};
})();
