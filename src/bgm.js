
/* ---------- 曲（Web Audio で合成。琴・三味線・笛・太鼓・おりん。音源ファイルは使わない） ----------
   場面ごとに曲を変える：
     表題「月の山」／道中「山道」／黄泉路／休み処「茶屋」／立ち合い（大妖は太鼓と鉦が増える）／山の主／暁（踏破）／散華（倒れた）
   どれも五つの音の音階（都節・陽音階）。旋律は書いたものを使い、伴奏の細かいところは毎回少しずつ変えて鳴らす。
   設定の「曲」で なし／小／中／大。画面を離れているあいだは止め、同じ場面に戻ったら続きの区切りから */
const BGM=(()=>{
  const VOL=[0,.22,.4,.62];
  const lv=()=>OPT.bgm==null?(OPT.snd===0?0:2):OPT.bgm;
  const SC={in:[0,1,5,7,8],yo:[0,2,5,7,9]};
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  // 旋律の書き方：「度数:拍」を並べる。r は休み、| は小節の区切り（読みやすさのためだけ）
  const mel=s=>s.split(/\s+/).filter(x=>x&&x!=='|').map(x=>{const [a,b]=x.split(':');return [a==='r'?null:+a,+b]});
  let G=null,live=[],want=null,pend=0,timer=0,hidden=false,offline=false,gest=false;
  const pos={};
  function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

  /* ----- 音の通り道：曲ごとの音量 → 全体の音量 → やわらかい圧縮。残響は合成した響きで ----- */
  function graph(c){
    const g={c,kb:new Map(),db:{}};
    g.bus=c.createGain();g.bus.gain.value=0;
    const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.01;comp.release.value=.25;
    g.bus.connect(comp);comp.connect(c.destination);
    g.rv=c.createConvolver();g.rv.buffer=ir(c);const rg=c.createGain();rg.gain.value=.9;g.rv.connect(rg);rg.connect(g.bus);
    const n=c.sampleRate*2;g.nz=c.createBuffer(1,n,c.sampleRate);const d=g.nz.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    return g;
  }
  function ir(c){
    const sr=c.sampleRate,L=Math.floor(sr*2.4),b=c.createBuffer(2,L,sr);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;
      for(let i=0;i<L;i++){const t=i/sr,k=Math.max(.04,.55-t*.22);lp+=k*((Math.random()*2-1)-lp);d[i]=t<.015?0:lp*Math.exp(-t*2.6)}}
    return b;
  }

  /* ----- 楽器 ----- */
  // 弦を弾く音（Karplus-Strong）。琴（k）と三味線（s）。音の高さごとに一度だけ作って取っておく
  function pluckBuf(m,kind){
    // 作った音は最近使った64個まで取っておく（スマホの記憶を食いすぎない）。琴・三味線は高い倍音を切るので 16kHz で十分
    const key=kind+m,hit=G.kb.get(key);if(hit){G.kb.delete(key);G.kb.set(key,hit);return hit}
    const sr=16000,f=mtof(m),N=Math.max(2,Math.round(sr/f)),sh=kind==='s';
    const T60=sh?Math.max(.45,1.25-(m-48)*.022):Math.max(1,2.9-(m-45)*.05);
    const len=Math.floor(sr*Math.min(3.4,T60*1.15)),buf=G.c.createBuffer(1,len,sr),d=buf.getChannelData(0);
    const fb=Math.exp(Math.log(.001)/(f*T60));
    const ring=new Float32Array(N);let lp=0;const br=sh?.85:.5;
    for(let i=0;i<N;i++){lp+=br*((Math.random()*2-1)-lp);ring[i]=lp}
    // 弾く位置：駒に近いほど倍音が多い（三味線はより駒寄り）
    const pp=Math.max(1,Math.round(N*(sh?.1:.16))),r0=ring.slice();for(let i=0;i<N;i++)ring[i]=r0[i]-.8*r0[(i+pp)%N];
    let idx=0;
    for(let i=0;i<len;i++){const a=ring[idx],b=ring[idx+1<N?idx+1:0];ring[idx]=fb*(.5*a+.5*b);d[i]=a;idx=idx+1<N?idx+1:0}
    // 爪・撥が当たる音
    const ck=Math.floor(sr*(sh?.012:.006));for(let i=0;i<ck;i++)d[i]+=(Math.random()*2-1)*(sh?.5:.3)*(1-i/ck);
    let pk=0;for(let i=0;i<len;i++)pk=Math.max(pk,Math.abs(d[i]));
    const g=pk?.9/pk:1,fl=Math.floor(sr*.06),th=Math.tanh(1.8);
    for(let i=0;i<len;i++){let v=d[i]*g;if(sh)v=Math.tanh(v*1.8)/th;if(i>len-fl)v*=(len-i)/fl;d[i]=v}   // 三味線は「さわり」で少しだけ歪ませる
    const out={buf,rate:f/(sr/N)};G.kb.set(key,out);if(G.kb.size>64)G.kb.delete(G.kb.keys().next().value);
    return out;
  }
  function panTo(T,node,p){
    if(G.c.createStereoPanner){const pn=G.c.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,p));node.connect(pn);return pn}
    return node;
  }
  function string(T,t,m,v,kind,o={}){
    const c=G.c,b=pluckBuf(m,kind),s=c.createBufferSource();s.buffer=b.buf;s.playbackRate.setValueAtTime(b.rate,t);
    // 押し手：弾いたあとに弦を押して音を上げる（琴）
    if(o.bend){s.playbackRate.setValueAtTime(b.rate,t+o.bend[0]);s.playbackRate.linearRampToValueAtTime(b.rate*Math.pow(2,o.bend[1]/12),t+o.bend[0]+.14)}
    const g=c.createGain();g.gain.value=v*(kind==='s'?.75:1.15);s.connect(g);
    panTo(T,g,o.pan!=null?o.pan:(T.R()-.5)*.6).connect(kind==='s'?T.sin:T.kin);
    s.start(t);s.stop(t+b.buf.duration/b.rate+.05);
  }
  // 笛：篠笛（shino・明るい）と尺八（shaku・息が多い）。下からすくい上げて入り、伸ばす音には揺れ
  function fue(T,t,m,dur,v,o={}){
    const c=G.c,f=mtof(m),sh=o.kind==='shaku';
    const pk=v*(sh?.17:.15),a=sh?.12:.07,D=Math.max(dur,a+.16),end=t+D,rel=Math.min(.22,D*.35),hold=Math.max(t+a+.1,end-rel);
    const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk*1.12,t+a);g.gain.linearRampToValueAtTime(pk,t+a+.1);g.gain.setValueAtTime(pk,hold);g.gain.linearRampToValueAtTime(0,end);
    const o1=c.createOscillator(),o2=c.createOscillator(),g2=c.createGain();g2.gain.value=sh?.12:.22;
    const sl=o.slide!=null?o.slide:(sh?-70:-30),k=Math.pow(2,sl/1200),ts=t+(sh?.1:.05);
    o1.frequency.setValueAtTime(f*k,t);o1.frequency.exponentialRampToValueAtTime(f,ts);
    o2.frequency.setValueAtTime(2*f*k,t);o2.frequency.exponentialRampToValueAtTime(2*f,ts);
    const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=sh?4.8:5.8;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(o.vib!=null?o.vib:(dur>.5?16:5),t+Math.min(.7,dur*.7));
    lfo.connect(lg);lg.connect(o1.detune);lg.connect(o2.detune);
    o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(T.fin);
    // 息の音（尺八は多め。むら息＝強く吹き込む音は旋律の頭に）
    const ns=c.createBufferSource();ns.buffer=G.nz;ns.loop=true;
    const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f*(sh?1:2);bp.Q.value=sh?2.2:5;
    const ng=c.createGain(),nb=pk*(sh?1.1:.5);ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(nb*(o.mur?2.4:1),t+a*.7);ng.gain.linearRampToValueAtTime(nb*.35,Math.min(t+a+.18,hold));ng.gain.setValueAtTime(nb*.35,hold);ng.gain.linearRampToValueAtTime(0,end);
    ns.connect(bp);bp.connect(ng);ng.connect(T.fin);
    [o1,o2,lfo].forEach(x=>{x.start(t);x.stop(end+.05)});ns.start(t,Math.random()*1.5);ns.stop(end+.05);
  }
  function tone(T,dest,t,type,f0,f1,a,d,peak){
    const c=G.c,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+a+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);o.connect(g);g.connect(dest);o.start(t);o.stop(t+a+d+.05);
  }

  // 太鼓など：od 大太鼓／sh 締太鼓／hy 拍子木／ka 当たり鉦
  //   一度だけ波形を作っておき、打つたびに少しだけ高さを揺らして鳴らす（音ごとに部品をたくさん作らないので軽い）
  const DRV={od:.62,sh:.3,hy:.24,ka:.15};
  function drumBuf(k){
    if(G.db[k])return G.db[k];
    const sr=G.c.sampleRate,dur={od:1,sh:.16,hy:.06,ka:.4}[k],L=Math.floor(sr*dur),b=G.c.createBuffer(1,L,sr),d=b.getChannelData(0);
    let ph=0,ph2=0,ph3=0,l1=0,l2=0,pk=0;const TAU=2*Math.PI;
    for(let i=0;i<L;i++){
      const t=i/sr,w=Math.random()*2-1;let v=0;
      if(k==='od'){const f=46+46*Math.exp(-t/.12);ph+=f/sr;const fc=180+920*Math.exp(-t/.05);l1+=(1-Math.exp(-TAU*fc/sr))*(w-l1);
        v=Math.sin(TAU*ph)*Math.exp(-t/.3)*Math.min(1,t/.004)+l1*1.6*Math.exp(-t/.045)}
      else if(k==='sh'){const f=240+90*Math.exp(-t/.03);ph+=f/sr;const tri=4*Math.abs(ph%1-.5)-1;l1+=.55*(w-l1);l2+=.2*(l1-l2);
        v=tri*.9*Math.exp(-t/.028)+(l1-l2)*1.4*Math.exp(-t/.012)}
      else if(k==='hy'){ph+=1900/sr;ph2+=2950/sr;l1+=.5*(w-l1);v=Math.sin(TAU*ph)*Math.exp(-t/.009)+.55*Math.sin(TAU*ph2)*Math.exp(-t/.006)+(w-l1)*.8*Math.exp(-t/.0025)}
      else{ph+=1180/sr;ph2+=2650/sr;ph3+=4100/sr;v=Math.sin(TAU*ph)*Math.exp(-t/.07)+.5*Math.sin(TAU*ph2)*Math.exp(-t/.04)+.3*Math.sin(TAU*ph3)*Math.exp(-t/.022)}
      d[i]=v;const a=v<0?-v:v;if(a>pk)pk=a;
    }
    const g=pk?1/pk:1,fl=Math.floor(sr*.01);for(let i=0;i<L;i++){d[i]*=g;if(i>L-fl)d[i]*=(L-i)/fl}
    return G.db[k]=b;
  }
  function drum(T,t,k,v){
    const c=G.c,b=drumBuf(k),s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=1+(T.R()-.5)*.04;
    g.gain.value=v*DRV[k];s.connect(g);g.connect(T.din);s.start(t);s.stop(t+b.duration+.02);
  }
  // おりん：長く伸びる澄んだ音（少しうなる）
  function rin(T,t,m,v){const f=mtof(m);[[1,1,3.6],[1.004,.5,3.2],[2.71,.35,1.7],[5.12,.16,.8]].forEach(([r,a,d])=>tone(T,T.fin,t,'sine',f*r,f*r,.004,d,v*.16*a))}
  // 笙のような持続音
  function pad(T,t,dur,ms,v){
    const c=G.c,lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;const g=c.createGain(),at=Math.min(2,dur*.3);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.1,t+at);g.gain.setValueAtTime(v*.1,t+dur-at);g.gain.linearRampToValueAtTime(0,t+dur);lp.connect(g);g.connect(T.fin);
    ms.forEach(m=>[-6,6].forEach(dt=>{const o=c.createOscillator();o.type='triangle';o.frequency.value=mtof(m);o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+dur+.05)}));
  }
  // 山の風
  function wind(T,t,dur,v){
    const c=G.c,s=c.createBufferSource();s.buffer=G.nz;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.9;
    f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(900,t+dur*.5);f.frequency.linearRampToValueAtTime(450,t+dur);
    const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.06,t+dur*.4);g.gain.linearRampToValueAtTime(0,t+dur);
    s.connect(f);f.connect(g);g.connect(T.fin);s.start(t,Math.random());s.stop(t+dur+.05);
  }

  /* ----- 曲 ----- */
  const M={
    // 月の山（都節 D）：尺八
    t1:mel('3:2 4:1 3:1 | 2:3 r:1 | 3:1 4:1 5:2 | 6:1 5:1 4:1 3:1'),
    t2:mel('2:1.5 3:.5 4:2 | 3:1 2:1 1:2 | 0:3 r:1 | r:4'),
    t2b:mel('5:1.5 4:.5 3:2 | 4:1 3:1 2:2 | 1:2 0:2 | r:4'),
    // 山道（陽音階 G）：篠笛と琴の旋律
    m1:mel('7:1 8:.5 9:.5 10:1 9:1 | 8:2 7:1 6:1 | 7:1 8:1 9:1 8:.5 7:.5 | 5:3 r:1'),
    m1b:mel('7:1 8:.5 9:.5 10:1 11:1 | 10:2 9:1 8:1 | 9:1 8:.5 7:.5 6:1 7:1 | 5:4'),
    m2:mel('10:1.5 11:.5 10:1 9:1 | 8:1 9:1 10:2 | 11:1 10:1 9:1 8:1 | 7:2 5:2'),
    mk:mel('5:1 4:1 3:1 2:1 | 3:2 4:2 | 5:1 6:1 5:1 3:1 | 2:4'),
    // 黄泉路（都節 E）：尺八
    y1:mel('8:3 9:1 | 8:2 7:2 | 6:1 7:1 6:2 | 5:4'),
    y2:mel('10:2 9:1 8:1 | 9:3 8:1 | 7:2 6:1 7:1 | 8:4'),
    // 茶屋（陽音階 A。黄泉では都節 E）：琴と篠笛
    c1:mel('5:1 6:1 7:.5 6:.5 5:1 | 4:1.5 5:.5 3:2 | 4:1 5:1 6:1 7:1 | 6:3 r:1'),
    c1b:mel('7:1 6:.5 5:.5 4:1 5:1 | 6:2 5:1 4:1 | 3:1 2:1 3:1 4:1 | 2:4'),
    c2:mel('3:1 4:1 5:2 | 6:1 5:.5 4:.5 3:2 | 2:1 3:1 4:1 5:1 | 3:4'),
    // 立ち合い（都節 D）：篠笛
    f1:mel('10:.5 10:.5 11:.5 10:.5 9:1 8:1 | 9:.5 8:.5 7:1 8:2 | 10:.5 11:.5 12:1 11:.5 10:.5 9:1 | 8:4'),
    f2:mel('13:1 12:.5 11:.5 10:1 9:1 | 10:.5 9:.5 8:1 7:2 | 8:.5 9:.5 10:.5 11:.5 10:1 8:1 | 6:2 5:2'),
    f2b:mel('12:1 13:1 12:.5 11:.5 10:1 | 11:1 10:1 9:2 | 8:.5 9:.5 10:1 9:.5 8:.5 7:1 | 8:4'),
    // 山の主（都節 C#）：叫ぶ尺八
    s1:mel('10:2 11:1 10:1 | 9:3 r:1 | 10:1 11:1 12:2 | 11:2 10:2'),
    s2:mel('12:1.5 11:.5 10:1 9:1 | 10:2 8:2 | 9:1 10:1 9:1 8:1 | 7:4'),
    // 暁（陽音階 F）：篠笛
    v1:mel('8:2 9:1 10:1 | 11:3 10:1 | 9:1 10:1 11:1 12:1 | 10:4 | 9:2 8:1 7:1 | 8:3 7:1 | 6:2 7:1 6:1 | 5:4'),
    v2:mel('10:2 9:1 8:1 | 7:2 8:2 | 9:1 10:1 11:2 | 10:4 | 11:1 10:1 9:1 8:1 | 9:3 8:1 | 7:2 6:2 | 5:4'),
    // 散華（都節 D）：尺八
    d1:mel('8:3 7:1 | 6:2 5:2 | 4:1 5:1 6:2 | 5:4 | r:4 | 7:2 6:2 | 5:4 | r:4'),
    d2:mel('9:2 8:1 7:1 | 8:4 | 7:1 6:1 5:2 | 6:4 | r:4 | 5:1 6:1 7:2 | 6:2 5:2 | r:4')
  };
  const TR={
    // 表題「月の山」：琴の分散和音に、尺八が時々こたえる。区切りでおりんと風
    title:{bpm:66,beats:4,bars:16,root:50,scale:'in',vol:1.2,gen(b,c,R,X){
      const ce=[0,0,3,2,0,2,3,0,0,3,2,1,2,3,1,0][b],fl=(b>=4&&b<8)||b>=12;
      if(b===0){X.gl(0,0,10,.75,.3);X.rin(0,10,.34)}else X.kk(0,ce,.4);
      if(b%8===0)X.wind(0,32,.26);
      X.k(1,ce+5,.34);X.k(1.5,ce+6,.28);X.k(2,ce+7,.36);
      if(fl)X.k(3,ce+5,.26);else{if(R()<.75)X.k(3,ce+6,.3);if(R()<.5)X.k(3.5,ce+5,.24)}
      if(b===4)X.mel(0,M.t1,{kind:'shaku',v:.55,oct:5,mur:1});
      if(b===12)X.mel(0,c%2?M.t2b:M.t2,{kind:'shaku',v:.55,oct:5});
      if(b===8&&c%2===1)X.pad(0,32,[5,8,10],.2);
    }},
    // 道中「山道」：歩く速さの琴の刻みと篠笛、拍子木
    michi:{bpm:92,beats:4,bars:16,root:55,scale:'yo',vol:1.2,gen(b,c,R,X){
      const ce=[0,0,2,1,0,3,2,0,2,2,3,1,0,2,1,0][b],full=b<4;
      const pat=full?[[0,0,.42],[.5,5,.24],[1,7,.3],[1.5,5,.22],[2,3,.38],[2.5,5,.24],[3,7,.3],[3.5,8,.26]]
                    :[[0,0,.4],[1,5,.26],[2,3,.34],[3,5,.26],[3.5,7,.2]];
      for(const [bt,dd,v] of pat)X.k(bt,ce+dd,v);
      if(b%2===1)X.dr('......x.','hy',.5,0,.5);
      if(b===4)X.mel(0,c%2?M.m1b:M.m1,{kind:'shino',v:.5});
      if(b===8)X.mel(0,M.mk,{inst:'koto',v:.4,oct:5});
      if(b===12)X.mel(0,M.m2,{kind:'shino',v:.5});
      if(b===15)X.gl(3.5,5,10,.4,.26);
    }},
    // 黄泉路：低い琴と遠い大太鼓、尺八。持続音と風
    yomi:{bpm:70,beats:4,bars:16,root:52,scale:'in',vol:1.1,gen(b,c,R,X){
      const ce=[0,0,1,0,3,3,2,0,0,1,2,3,4,3,1,0][b];
      if(b%4===0)X.wind(0,16,.32);
      if(b%8===0)X.pad(0,32,[-5,-2],.18);
      X.kk(0,ce-5,.38);
      if(R()<.8)X.k(1.5,ce+1,.26);
      X.k(2,ce,.3);
      if(R()<.55)X.k(3,ce+2,.22);
      if(b%4===2&&R()<.6)X.k(2.5,ce+3,.24,{bend:[.3,1]});
      if(b%4===0)X.dr('X','od',.36);
      if(b===4)X.mel(0,M.y1,{kind:'shaku',v:.55,mur:1});
      if(b===12)X.mel(0,M.y2,{kind:'shaku',v:.55});
    }},
    // 休み処「茶屋」：琴ひとりと、時々篠笛。黄泉では都節で
    yasumi:{bpm:80,beats:4,bars:16,root:57,scale:'yo',deep:{root:52,scale:'in'},vol:1.5,gen(b,c,R,X){
      const bs=[-5,-5,-3,-4,-5,-3,-2,-5,-5,-4,-3,-2,-3,-4,-5,-5][b];
      X.k(0,bs,.36);X.k(2,bs+3,R()<.5?.26:.2);if(R()<.5)X.k(3.5,bs+7,.16);
      if(b===0){X.mel(0,c%2?M.c1b:M.c1,{inst:'koto',v:.42});if(c%2===0)X.rin(0,10,.28)}
      if(b===4)X.mel(0,M.c2,{inst:'koto',v:.42});
      if(b===8)X.mel(0,M.c1,{kind:'shino',v:.4});
      if(b===12)X.mel(0,M.c2,{inst:'koto',v:.4});
    }},
    // 立ち合い：締太鼓と大太鼓、三味線の刻み、篠笛。大妖は速く、太鼓と鉦が増える
    tatakai:{bpm:120,ebpm:126,beats:4,bars:16,root:50,scale:'in',deep:{root:48,bpm:116},vol:.72,gen(b,c,R,X,o){
      const ce=[0,0,1,0,0,0,3,2,3,3,4,3,2,1,1,0][b],fl=(b>=4&&b<8)||b>=12;
      X.dr(b%2?'X.x.x.X.x.x.X.xx':'X.x.x.X.x.xxX.x.','sh',.5);
      X.dr(b%8===7?'X.X.X.XXX.X.XXXX':b%4===3?'X.......X.X.X.X.':'X.......X..X....','od',o.elite?.8:.62);
      if(o.elite)X.dr('....X.......X...','ka',.38);
      const sv=fl?.8:1;
      for(const [bt,dd,v] of [[0,0,.5],[.5,5,.3],[1,7,.34],[1.5,5,.28],[2,6,.4],[2.5,5,.28],[3,7,.34],[3.5,8,.3]])X.s(bt,ce+dd,v*sv);
      if(b===0||b===8)X.gl(0,5,13,.5,.3);
      if(b===4)X.mel(0,M.f1,{kind:'shino',v:.55});
      if(b===12)X.mel(0,c%2?M.f2b:M.f2,{kind:'shino',v:.55});
    }},
    // 山の主：重い大太鼓と途切れない締太鼓、三味線の早弾き、叫ぶ尺八、琴の打ち鳴らし
    nushi:{bpm:132,beats:4,bars:16,root:49,scale:'in',deep:{root:45,bpm:124},vol:.6,gen(b,c,R,X,o){
      const ce=[0,0,0,1,0,0,3,4,3,3,2,1,0,1,1,0][b];
      X.dr(b%2?'X.xxX.x.X.xxX.xx':'X.xxX.xxX.x.X.xx','sh',.45);
      X.dr(b%4===3?'X.X..XX.X..X.XXX':'X..X..X.X..X.X..','od',.85);
      if(b%2===1)X.dr('X.......X.......','ka',.3);
      for(const [bt,dd,v] of [[0,0,.55],[.25,0,.3],[.5,0,.3],[.75,1,.35],[1,5,.5],[1.5,0,.35],[2,3,.45],[2.5,2,.35],[3,1,.4],[3.5,0,.35]])X.s(bt,ce+dd,v);
      if(b%8===0)X.gl(0,0,12,.4,.38);
      if(b===4)X.mel(0,M.s1,{kind:'shaku',v:.62,mur:1});
      if(b===12)X.mel(0,M.s2,{kind:'shaku',v:.62,mur:1});
      if(o.deep&&b%8===0)X.pad(0,32,[0,1],.14);
    }},
    // 暁（踏破）：琴が波のように上り、篠笛が歌う
    kachi:{bpm:72,beats:4,bars:8,root:53,scale:'yo',vol:1.1,gen(b,c,R,X){
      const ce=[0,2,3,0,2,3,1,0][b];
      X.gl(0,ce,ce+5,.6,.3);X.k(2,ce+7,.28);X.k(3,ce+6,.24);
      if(b===0){X.rin(0,10,.32);X.mel(0,c%2?M.v2:M.v1,{kind:'shino',v:.5})}
    }},
    // 散華（倒れた）：間の多い尺八と琴
    make:{bpm:58,beats:4,bars:8,root:50,scale:'in',vol:1.1,gen(b,c,R,X){
      const ce=[0,1,0,3,2,1,1,0][b];
      X.k(0,ce,.34);if(R()<.6)X.k(2.5,ce+5,.22);
      if(b===0){X.mel(0,c%2?M.d2:M.d1,{kind:'shaku',v:.5});if(c===0)X.rin(0,10,.3)}
    }}
  };

  /* ----- 曲を鳴らす仕組み：少し先までを1小節ずつ予約する ----- */
  const keyOf=(n,o)=>n+(o&&o.deep?'2':'')+(o&&o.elite?'e':'');
  function mkTrack(n,o){
    const c=G.c,d=TR[n],dp=o.deep&&d.deep||{};
    const T={n,o,d,key:keyOf(n,o),R:rng((Math.random()*1e9)|0),bar:0,cyc:0,alive:true,
      root:dp.root!=null?dp.root:d.root,scale:dp.scale||d.scale,bpm:dp.bpm||(o.elite&&d.ebpm)||d.bpm};
    T.out=c.createGain();T.out.gain.value=0;T.out.connect(G.bus);
    T.wet=c.createGain();T.wet.gain.value=0;T.wet.connect(G.rv);
    const chain=(hz,send,peak)=>{
      const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=hz;let head=lp;
      if(peak){const pk=c.createBiquadFilter();pk.type='peaking';pk.frequency.value=peak;pk.gain.value=3;pk.Q.value=.9;pk.connect(lp);head=pk}
      const vg=c.createGain();vg.gain.value=d.vol||1;lp.connect(vg);vg.connect(T.out);
      const sg=c.createGain();sg.gain.value=send;vg.connect(sg);sg.connect(T.wet);return head;
    };
    T.kin=chain(5200,.38,380);T.sin=chain(6000,.22,520);T.fin=chain(4800,.55);T.din=chain(8000,.14);
    return T;
  }
  function bar(T){
    const spb=60/T.bpm,t0=T.next,sc=SC[T.scale],n=sc.length;
    const nt=dg=>{const o=Math.floor(dg/n);return T.root+12*o+sc[dg-o*n]};
    const hum=()=>(T.R()-.5)*.014;
    const X={
      k:(b,dg,v=.5,op)=>string(T,t0+b*spb+hum(),nt(dg),v*(.92+T.R()*.16),'k',op),
      kk:(b,dg,v=.5)=>{const t=t0+b*spb+hum();string(T,t,nt(dg),v,'k');string(T,t+.014,nt(dg+5),v*.75,'k')},
      gl:(b,a,z,span=.5,v=.4)=>{const k=Math.abs(z-a)||1,st=z>a?1:-1;for(let i=0;i<=Math.abs(z-a);i++)string(T,t0+(b+span*i/k)*spb,nt(a+i*st),v*(.55+.45*i/k),'k',{pan:-.4+.8*i/k})},
      s:(b,dg,v=.5)=>string(T,t0+b*spb+hum()*.5,nt(dg),v*(.92+T.R()*.16),'s'),
      mel:(b,ns,op={})=>{let x=b;for(const [dg,l] of ns){if(dg!=null){const m=nt(dg+(op.oct||0));if(op.inst==='koto')string(T,t0+x*spb+hum(),m,op.v||.45,'k');else fue(T,t0+x*spb,m,l*spb*(op.leg||.97),op.v||.55,{kind:op.kind,mur:op.mur&&x===b})}x+=l}},
      dr:(pat,k,v=1,b0=0,stp=.25)=>{for(let i=0;i<pat.length;i++){const ch=pat[i];if(ch==='.')continue;drum(T,t0+(b0+i*stp)*spb+hum()*.4,k,(ch==='X'?1:ch==='x'?.55:.3)*v)}},
      rin:(b,dg,v=.5)=>rin(T,t0+b*spb,nt(dg),v),
      pad:(b,lb,dgs,v=.3)=>pad(T,t0+b*spb,lb*spb,dgs.map(nt),v),
      wind:(b,lb,v=.3)=>wind(T,t0+b*spb,lb*spb,v)
    };
    try{T.d.gen(T.bar,T.cyc,T.R,X,T.o)}catch(e){}
    T.next+=T.d.beats*spb;if(++T.bar>=T.d.bars){T.bar=0;T.cyc++}
  }
  function tick(){
    if(!G||hidden||offline)return;
    const now=G.c.currentTime;
    for(const T of live){if(!T.alive)continue;if(T.next<now-.25)T.next=now+.05;let k=0;while(T.next<now+.45&&k++<4)bar(T)}
  }
  function setVol(){if(!G||offline)return;G.bus.gain.setTargetAtTime(hidden?0:VOL[lv()]||0,G.c.currentTime,.08)}
  function hold(p,now){if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);else{const v=p.value;p.cancelScheduledValues(now);p.setValueAtTime(v,now)}}
  function stopAll(fo){
    if(!G||offline)return;const now=G.c.currentTime;
    for(const T of live){
      if(!T.alive)continue;T.alive=false;pos[T.key]={bar:T.bar,cyc:T.cyc,at:Date.now()};
      for(const g of [T.out,T.wet]){hold(g.gain,now);g.gain.linearRampToValueAtTime(0,now+fo)}
      setTimeout(()=>{try{T.out.disconnect();T.wet.disconnect()}catch(e){}},(fo+2.5)*1000);
    }
    live=[];
  }
  function apply(){
    pend=0;if(!want||offline)return;
    if(!lv()){stopAll(.6);return}
    const c=SFX.ac(gest);if(!c)return;      // まだ一度も画面に触れていない：最初に触れたときに鳴らす
    if(!G||G.c!==c)G=graph(c);
    setVol();
    const [n,o]=want,key=keyOf(n,o);
    if(live.some(T=>T.alive&&T.key===key))return;
    stopAll(o.fo||1.2);
    const T=mkTrack(n,o),p=pos[key];
    if(p&&Date.now()-p.at<240000){T.bar=Math.ceil(p.bar/4)*4%T.d.bars;T.cyc=p.cyc+(T.bar===0&&p.bar>0?1:0)}
    const st=c.currentTime+.12+(o.delay||0),fi=o.fi||(n==='tatakai'||n==='nushi'?.5:1.6);
    T.next=st;for(const g of [T.out,T.wet]){g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(1,st+fi)}
    live.push(T);
    if(!timer)timer=setInterval(tick,90);
    tick();
  }
  // 場面の曲を選ぶ（同じ一瞬に何度呼ばれても、最後のものだけ鳴らす）
  function scene(n,o){if(!n||!TR[n])return;want=[n,o||{}];if(!pend)pend=setTimeout(apply,40)}
  function fade(s){clearTimeout(pend);pend=0;want=null;stopAll(s||1)}
  function refresh(){if(!lv()){stopAll(.5);return}gest=true;setVol();if(want)apply()}
  // 最初に触れたときに鳴らし始める（スマホのブラウザの決まり）
  const touch=()=>{gest=true;if(want&&lv()&&!live.some(T=>T.alive))apply()};
  addEventListener('pointerdown',touch,{passive:true});addEventListener('keydown',touch);
  // 画面を離れたら止める。戻ったら続きから
  document.addEventListener('visibilitychange',()=>{
    if(!G||offline)return;
    if(document.hidden){hidden=true;setVol();setTimeout(()=>{if(hidden&&G.c.state==='running')G.c.suspend().catch(()=>{})},400)}
    else{hidden=false;if(G.c.state!=='running')G.c.resume().catch(()=>{});setVol();const t=G.c.currentTime+.1;live.forEach(T=>{if(T.alive&&T.next<t)T.next=t})}
  });
  // 確認用：曲を画面に出さずに合成して、大きさを測る（波形も返す）
  async function render(n,o={},secs=20,sr=44100){
    const keepG=G,keepLive=live;offline=true;live=[];
    try{
      const oc=new OfflineAudioContext(2,Math.floor(sr*secs),sr);G=graph(oc);G.bus.gain.value=VOL[2];
      const T=mkTrack(n,o);T.out.gain.value=1;T.wet.gain.value=1;T.next=.05;
      let k=0;while(T.next<secs&&k++<600)bar(T);
      const buf=await oc.startRendering();
      let pk=0,ss=0;const L=buf.length;for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<L;i++){const v=d[i],a=v<0?-v:v;if(a>pk)pk=a;ss+=v*v}}
      return {buf,peak:pk,rms:Math.sqrt(ss/(2*L)),bars:k};
    }finally{G=keepG;live=keepLive;offline=false}
  }
  const state=()=>({want:want&&keyOf(want[0],want[1]),now:(live.find(T=>T.alive)||{}).key||null,ctx:G?G.c.state:null,vol:G?+G.bus.gain.value.toFixed(3):null,lv:lv()});
  return {scene,fade,refresh,render,state,tracks:Object.keys(TR)};
})();
