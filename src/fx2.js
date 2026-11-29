
/* ---------- 演出：画面に重ねる表現 ---------- */
Object.assign(FX,(()=>{
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const layer=(cls,html)=>{const d=document.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');d.innerHTML=html;document.body.appendChild(d);return d};
  const gone=(el,ms)=>new Promise(r=>setTimeout(()=>{el.remove();r()},ms/SPD));

  // 墨の帯に文字が走る見出し。kind: me / foe / elite / win、small で小さく
  function banner(text,kind='me',sub=''){
    const el=layer('banner b-'+kind,`<div class="bn-band"></div><div class="bn-t">${text}</div>${sub?`<div class="bn-s">${sub}</div>`:''}`);
    return gone(el,RM.matches?500:1050);
  }
  // 墨の幕が横切るあいだに画面を切り替える
  function wipe(mid){
    if(RM.matches){mid();return Promise.resolve()}
    const el=layer('wipe','');
    return new Promise(r=>setTimeout(()=>{mid();el.classList.add('out');setTimeout(()=>{el.remove();r()},380/SPD)},340/SPD));
  }
  // 山の主の登場。タップで飛ばせる
  // 絵のある山の主は、大きな漢字の代わりに絵が墨のにじみで現れ、名前はそのあとに
  function bossIntro(e,sub='山の主'){
    const k=bossArtKey(e);
    const nm=[...e.n].map((ch,i)=>`<span style="animation-delay:${((k?1.05:.55)+i*.1).toFixed(2)}s">${ch}</span>`).join('');
    const el=layer('bossin'+(k?' art':''),`<div class="bi-ink"></div>${k?`<canvas class="bi-art" style="--ar:${ART.boss[k].ar}" role="img" aria-label="${e.n}"></canvas>`:`<div class="bi-g">${e.g}</div>`}<div class="bi-n">${nm}</div><div class="bi-s">${sub}</div>`);
    let stop=null;
    if(k){
      const cv=el.querySelector('canvas');
      bossCanvas(k).then(src=>{
        if(!el.isConnected)return;
        const r=cv.getBoundingClientRect(),mw=Math.round(r.width),mh=Math.round(r.height);if(!mw||!mh)return;
        const P=inkPrep(src,mw,mh,k,false),x=cv.getContext('2d');cv.width=P.cw;cv.height=P.ch;
        if(RM.matches)inkStill(P,x);else stop=inkRun(P,x,1300/SPD);
      }).catch(()=>{});
    }
    SFX.play('boss');setTimeout(()=>FX.shake(12),430/SPD);
    return new Promise(r=>{
      let fin=false;
      const end=()=>{if(fin)return;fin=true;el.classList.add('out');setTimeout(()=>{if(stop)stop();el.remove();r()},380/SPD)};
      el.addEventListener('click',end);setTimeout(end,(RM.matches?900:k?2900:2400)/SPD);
    });
  }
  function stamp(x,y,ch='祓'){const el=layer('stamp',ch);el.style.left=x+'px';el.style.top=y+'px';gone(el,950)}
  // 秘術の札を使うと、その字が金色に立ち昇る
  function glyphRise(g){
    const p=FX.center(P);if(!p)return;
    const el=layer('glyphrise',g);el.style.left=p.x+'px';el.style.top=p.y+'px';
    FX.ring(p.x,p.y,FX.K.kin,90,5);gone(el,1000);
  }
  // 手札の札が狙った先へ飛んでいく
  async function cardFly(c,T,d){
    const src=document.querySelector(`#hand .card[data-uid="${c.uid}"]`);
    if(!src||RM.matches)return;
    let tp;
    if(d.tg==='e'&&T)tp=FX.center(T);
    else if(d.tg==='all'){const f=$('foes').getBoundingClientRect();tp={x:f.left+f.width/2,y:f.top+f.height/2}}
    else tp=FX.center(P);
    if(!tp)return;
    const r=src.getBoundingClientRect(),cl=src.cloneNode(true);
    cl.classList.remove('sel','deal','no');cl.classList.add('flying');
    Object.assign(cl.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',transform:'none',zIndex:''});
    cl.style.setProperty('--cw',r.width+'px');
    document.body.appendChild(cl);src.style.visibility='hidden';
    const dx=tp.x-(r.left+r.width/2),dy=tp.y-(r.top+r.height/2),atk=d.t==='a';
    await cl.animate([
      {transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},
      {transform:`translate(${dx*.45}px,${dy*.45-40}px) scale(${atk?.92:1.06}) rotate(${atk?-10:0}deg)`,opacity:1,offset:.55},
      {transform:`translate(${dx}px,${dy}px) scale(${atk?.35:.6}) rotate(${atk?20:0}deg)`,opacity:0}
    ],{duration:300/SPD,easing:'cubic-bezier(.3,.6,.4,1)'}).finished.catch(()=>{});
    cl.remove();
    FX.scraps(tp.x,tp.y,FX.K.paper,atk?4:6);
    if(!atk)FX.ring(tp.x,tp.y,d.t==='p'?FX.K.kin:FX.K.ai,70,3);
  }
  // ターン終了で手札を捨て札へ
  function tossHand(){
    const cs=[...document.querySelectorAll('#hand .card')];
    if(!cs.length||RM.matches)return Promise.resolve();
    cs.forEach((el,i)=>{el.style.animationDelay=(i*30)+'ms';el.classList.add('toss')});
    return new Promise(r=>setTimeout(r,(280+cs.length*30)/SPD));
  }
  function burstEl(el,c){
    if(!el)return;
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    FX.rise(x,y,c,8,'twinkle',14);FX.ring(x,y,c,40,3);
  }
  return {banner,wipe,bossIntro,stamp,glyphRise,cardFly,tossHand,burstEl};
})());
