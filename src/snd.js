
/* ---------- 効果音（Web Audio で合成。音源ファイルは使わない） ----------
   和の響きを意識して、太鼓・拍子木・鈴・琴の爪弾きに寄せた短い音。設定の「音」で なし／小／中／大 */
const SFX=(()=>{
  let ac=null,master=null,nbuf=null;const last={};
  const vol=()=>[0,.32,.6,.9][OPT.snd==null?2:OPT.snd]||0;
  function ctx(force){
    if(!vol()&&!force)return null;
    if(!ac){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();master=ac.createGain();const comp=ac.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=6;master.connect(comp);comp.connect(ac.destination)}catch(e){ac=null;return null}}
    if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});
    master.gain.value=vol();
    return ac;
  }
  // 最初に触れたときに音を出せるようにする（スマホのブラウザの決まり）
  addEventListener('pointerdown',()=>{if(vol()||OPT.bgm)ctx(true)},{passive:true});
  function env(g,t,a,d,peak){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
  function osc(c,type,f0,f1,t,a,d,peak){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+a+d);env(g,t,a,d,peak);o.connect(g);g.connect(master);o.start(t);o.stop(t+a+d+.05)}
  function noise(c){if(nbuf)return nbuf;const n=c.sampleRate;nbuf=c.createBuffer(1,n,c.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return nbuf}
  function nz(c,t,a,d,peak,type,f0,f1,q=1){const s=c.createBufferSource();s.buffer=noise(c);const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+a+d);f.Q.value=q;const g=c.createGain();env(g,t,a,d,peak);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+a+d+.05)}
  function pluck(c,f,t,p=.16){osc(c,'triangle',f,f,t,.002,.5,p);osc(c,'sine',f*2,f*2,t,.002,.25,p*.3);nz(c,t,.001,.03,p*.4,'bandpass',f*3,f*3,4)}
  const S={
    tap(c,t){osc(c,'sine',1700,1150,t,.002,.05,.07)},
    card(c,t){nz(c,t,.01,.12,.16,'bandpass',1400,4200,.8)},
    hit(c,t,big){nz(c,t,.003,.09,big?.32:.22,'highpass',2400,900,.7);osc(c,'sine',150,55,t,.004,.14,big?.5:.35)},
    crit(c,t){S.hit(c,t,1);osc(c,'triangle',880,860,t+.02,.004,.35,.12);osc(c,'triangle',1320,1300,t+.02,.004,.3,.08)},
    kamae(c,t){nz(c,t,.002,.06,.2,'highpass',3200,1800,.9);osc(c,'square',980,940,t+.01,.002,.06,.05);osc(c,'triangle',1960,1900,t+.01,.002,.32,.09);osc(c,'triangle',2640,2600,t+.05,.002,.25,.05)},
    clank(c,t){osc(c,'square',620,600,t,.002,.05,.05);osc(c,'triangle',1240,1200,t,.002,.14,.08)},
    block(c,t){osc(c,'triangle',540,470,t,.002,.08,.22);nz(c,t,.001,.03,.07,'bandpass',2000,1500,2)},
    hurt(c,t){osc(c,'sine',120,45,t,.004,.25,.55);nz(c,t,.002,.16,.25,'lowpass',900,300,.7)},
    poison(c,t){[0,.06,.12].forEach((d,i)=>osc(c,'sine',300+i*90,500+i*90,t+d,.004,.06,.11))},
    buff(c,t){[587,698,784].forEach((f,i)=>osc(c,'sine',f,f,t+i*.06,.005,.25,.12))},
    debuff(c,t){osc(c,'triangle',440,430,t,.005,.12,.11);osc(c,'triangle',330,320,t+.08,.005,.18,.11)},
    heal(c,t){osc(c,'sine',659,659,t,.01,.5,.12);osc(c,'sine',988,988,t+.03,.01,.45,.07)},
    turn(c,t){osc(c,'sine',95,52,t,.004,.3,.55);nz(c,t,.002,.08,.14,'lowpass',600,200,.8);osc(c,'sine',1046,1046,t+.12,.005,.35,.05)},
    foeTurn(c,t){[0,.16].forEach(d=>{osc(c,'sine',80,45,t+d,.004,.28,.5);nz(c,t+d,.002,.07,.13,'lowpass',500,150,.8)})},
    kill(c,t){[1046,1568,2093].forEach((f,i)=>osc(c,'sine',f,f*.995,t+i*.02,.003,.6-i*.1,.08));nz(c,t,.005,.4,.07,'highpass',5000,7000,.5)},
    win(c,t){[440,587,659,880].forEach((f,i)=>pluck(c,f,t+i*.11))},
    lose(c,t){[440,349,330,294].forEach((f,i)=>osc(c,'triangle',f,f*.98,t+i*.28,.01,.6,.11))},
    step(c,t){nz(c,t,.002,.05,.17,'bandpass',900,600,1.2);osc(c,'sine',220,160,t,.002,.07,.11)},
    // 同じ手番に攻撃の札を続けて使うと、鈴が1音ずつ上がっていく（五音の音階）
    chain(c,t,n){const sc=[523,587,659,784,880,1047,1175,1319,1568,1760,2093],f=sc[Math.min(sc.length-1,Math.max(0,n-2))];osc(c,'sine',f,f,t+.04,.003,.32,.09);osc(c,'triangle',f*2,f*2,t+.04,.003,.18,.03)},
    coin(c,t){osc(c,'sine',1318,1318,t,.003,.14,.11);osc(c,'sine',1760,1760,t+.08,.003,.2,.11)},
    // 妖狐：妖力が満ちた鈴の音と、化けるときの立ち昇る音
    full(c,t){[1568,2093].forEach((f,i)=>osc(c,'sine',f,f,t+i*.07,.003,.35,.07))},
    bake(c,t){nz(c,t,.15,.45,.14,'bandpass',500,3800,1.4);osc(c,'sawtooth',150,600,t,.2,.35,.05);[784,988,1175,1568].forEach((f,i)=>pluck(c,f,t+.32+i*.07,.12));osc(c,'sine',58,40,t+.3,.01,.7,.4)},
    // 札でとどめ：帯が走る風の音と太鼓、大きく斬る音
    cutin(c,t){nz(c,t,.05,.24,.15,'bandpass',500,2600,1.2);osc(c,'sine',92,46,t+.03,.004,.42,.5)},
    zan(c,t){nz(c,t,.004,.3,.24,'highpass',5600,1100,.7);osc(c,'sine',190,48,t,.004,.34,.42);osc(c,'triangle',1480,1440,t+.03,.004,.6,.07);osc(c,'triangle',2210,2190,t+.03,.004,.45,.04)},
    // 表題の出立：大太鼓の「ドンッ」（低い胴鳴りと、皮を打つ音）
    don(c,t){osc(c,'sine',120,50,t,.003,.7,.64);osc(c,'sine',182,84,t,.003,.24,.2);nz(c,t,.002,.14,.26,'lowpass',1000,160,.8);nz(c,t,.001,.03,.1,'bandpass',2300,1700,1.6)},
    boss(c,t){osc(c,'sine',62,40,t,.01,1.4,.65);[210,317,468,631].forEach((f,i)=>osc(c,'sine',f,f*.99,t+.05,.01,1.6-i*.2,.07));nz(c,t,.005,.5,.18,'lowpass',400,120,.7)}
  };
  // 同じ音が一度に重なりすぎないよう、短い間隔は1回にまとめる
  // 振動：音量が0でも、大事な場面では震える（設定の「振動」で切れる。対応していない端末では何もしない）
  const BUZZ={hit:[14],crit:[30,20,30],hurt:[40],kill:[30,30,60],win:[40,40,40,80],lose:[120,60,160],boss:[80,40,120],bake:[20,30,60]};
  let bzT=0;
  function buzz(name){
    const p=BUZZ[name];if(!p||OPT.buzz===0||document.hidden)return;
    const n=performance.now();if(n-bzT<120)return;bzT=n;
    try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}
  }
  function play(name,...a){
    if(DRY||!S[name])return;buzz(name);const c=ctx();if(!c)return;
    const n=performance.now();if(last[name]&&n-last[name]<(name==='hit'||name==='crit'?45:35))return;last[name]=n;
    try{S[name](c,c.currentTime+.005,...a)}catch(e){}
  }
  // 数字が浮かぶ演出に合わせて鳴らす
  function pop(u,cls,t){
    const me=PL.includes(u);
    if(cls.startsWith('dmg'))play(me?'hurt':(cls.includes('crit')?'crit':'hit'));
    else if(cls==='blk')play(/防いだ/.test(t)?'clank':'block');
    else if(cls==='heal')play('heal');
    else if(cls==='poi')play('poison');
    else if(cls==='deb')play('debuff');
    else if(cls==='buf')play('buff');
  }
  // 確認用：それぞれの音を画面に出さずに合成して、大きさと長さを測る
  async function test(){
    const out={};
    for(const k of Object.keys(S)){
      const oc=new OfflineAudioContext(1,44100*2,44100),keep=master,kb=nbuf;master=oc.createGain();master.connect(oc.destination);nbuf=null;
      try{S[k](oc,.01);const d=(await oc.startRendering()).getChannelData(0);let pk=0,end=0;for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v;if(v>.001)end=i}out[k]=[+pk.toFixed(2),+(end/44100).toFixed(2)]}
      catch(e){out[k]='error: '+e.message}
      master=keep;nbuf=kb;
    }
    return out;
  }
  // 曲（bgm.js）と同じ音の場を使う。mk のときだけ新しく作る（画面に触れたあとでないと作れない）
  return {play,pop,test,ac:mk=>ac||mk?ctx(true):null};
})();
// ボタンを押したときの小さな音
// 表題の出立・はじめから・続きから・おみくじの「挑む」は太鼓（ttl.js）を鳴らすので、ふつうの「ぽん」は重ねない
document.addEventListener('click',e=>{if(e.target.closest('button:not(:disabled)')&&!e.target.closest('#s-title #go,#s-title #cont,#kujiGo'))SFX.play('tap')},true);
