/* ---------- 通信で協力（GitHub 版）：2〜4人が、それぞれの端末で同じ旅をする ----------
   しくみ（ずれない協力の作り方）
   ・全員が同じゲームを、同じ乱数の種・同じ記録（META）で動かす。ゲームの乱数は種つきなので、同じ操作をすれば同じ展開になる
   ・送るのは「どこを押したか」だけ。押した人の端末から部屋の人（親）に送り、親が番号をふって全員に配る。全員が番号の順に、同じ場所を押す
   ・押すのは、どの端末も「止まっている（演出が終わった）」ときだけ。押した時点の状態の番号も添え、古い画面で押したものは親が断る
   ・念のため、親が操作のたびに状態の指紋を配る。指紋が合わなければ、親の状態をまるごと受け取って合わせ直す
   ・つなぎ方：誰でも使える公開の「取り次ぎ」（MQTT の中継）を通して、言付けを送り合う。端末どうしを直接つながないので、
     学校などの Wi-Fi（端末どうしの直接の通信を止めている）でもつながりやすい。サーバーは要らない
     取り次ぎは3つに同時につなぎ、同じ言付けをすべてに出す（どれか1つでも共通につながっていれば届く。重なりは言付けの印で捨てる）
     いちばん目は、学校などでも通りやすい普通の口（443番）の取り次ぎ
     （部屋ごとに「fudanet/v1/合言葉/…」の宛先を使う。親あては …/h、子あては …/g/端末の印）
   Claude 上の版（window.claude がある）では出さない（つなぐ先が使えないため）                                       */
const NET={on:false,host:false,seat:-1,code:'',mq:null,mqs:[],conns:{},cconn:{},seats:[],seq:0,applied:0,q:[],hashes:{},canon:0,inRun:false,
  qt:0,needCanon:false,lastOwner:null,localT:0,backup:null,pend:0,cid:'',lastHashSent:-1,waitSnap:false,viewSeat:0,viewDirty:false,lock:null,lastSeat:0,hid:'',hostHid:''};
const NET_OK=!window.claude&&typeof WebSocket!=='undefined';
const NET_MAX=4;
const NET_CODE_CH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const netNick=()=>(store.get('nick','')||'').trim();
const cleanNick=s=>String(s||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,8)||'旅人';
const rid=n=>Math.random().toString(36).slice(2,2+n);
NET.cid=store.get('cid','')||(()=>{const c=rid(8);store.set('cid',c);return c})();

/* --- 取り次ぎ（MQTT）の部品を読み込む（初めて使うときだけ） --- */
let MQ_LOAD=null;
function loadMq(){
  if(window.mqtt)return Promise.resolve();
  if(MQ_LOAD)return MQ_LOAD;
  return MQ_LOAD=new Promise((ok,ng)=>{
    const s=document.createElement('script');s.src='https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';s.async=true;
    s.onload=()=>window.mqtt?ok():ng(new Error('mqtt'));s.onerror=()=>{MQ_LOAD=null;ng(new Error('load'))};
    document.head.appendChild(s);
  });
}
// 公開の取り次ぎ（試験では ?mqtt=ws://… で手元のものだけに）
const NET_BROKERS=[
  {url:'wss://public.cloud.shiftr.io',username:'public',password:'public'},  // 443番：学校などの Wi-Fi でも通りやすい
  {url:'wss://broker.emqx.io:8084/mqtt'},
  {url:'wss://broker.hivemq.com:8884/mqtt'},
];
const brokerList=()=>{const u=new URLSearchParams(location.search).get('mqtt');return u?u.split(',').map(url=>({url})):NET_BROKERS};
const topicBase=code=>'fudanet/v1/'+code;
// 取り次ぎにすべて同時につなぐ。onReady(client) はつながるたび（つなぎ直しも）に呼ぶ。ひとつでもつながれば進む
async function mqOpen(onReady){
  try{await loadMq()}catch(e){return null}
  const list=brokerList(),all=[];NET.mqs=all;
  return await new Promise(res=>{
    let done=false;
    const fin=v=>{if(!done){done=true;res(v)}};
    list.forEach(b=>{
      let c;try{c=window.mqtt.connect(b.url,{clientId:'fuda_'+NET.cid+'_'+rid(4),username:b.username,password:b.password,keepalive:20,reconnectPeriod:2000,connectTimeout:8000,clean:true})}catch(e){return}
      all.push(c);c.on('error',()=>{});
      c.on('connect',()=>{try{onReady&&onReady(c)}catch(e){}fin(all)});
    });
    setTimeout(()=>fin(all.some(c=>c.connected)?all:null),9000);
  });
}
// 言付けの印：同じ言付けが複数の取り次ぎから届いても、1度だけ受け取る
const NET_SEEN=new Set(),NET_SEENQ=[];
function mqSeen(mid){if(!mid)return false;if(NET_SEEN.has(mid))return true;NET_SEEN.add(mid);NET_SEENQ.push(mid);if(NET_SEENQ.length>800)NET_SEEN.delete(NET_SEENQ.shift());return false}
// 宛先ひとつ分の「つなぎ口」。wrap で包んで、つながっているすべての取り次ぎに出す
function mqConn(topic,wrap){
  return {open:true,topic,send(m){
    if(!this.open)return;
    const body=JSON.stringify({...(wrap?wrap(m):m),mid:rid(10)});
    for(const c of NET.mqs)if(c.connected)try{c.publish(topic,body,{qos:1})}catch(e){}
  },close(){this.open=false}};
}
const mqUp=()=>NET.mqs.some(c=>c.connected);
function mqClose(){const l=NET.mqs;NET.mqs=[];NET.mq=null;for(const c of l)try{c.end(true)}catch(e){}}
function mqParse(buf){let x;try{x=JSON.parse(buf.toString())}catch(e){return null}if(!x||typeof x!=='object'||mqSeen(x.mid))return null;return x}

/* --- 送る --- */
function netSend(conn,m){try{if(conn&&conn.open)conn.send(m)}catch(e){}}
function netAll(m){for(const k in NET.conns)netSend(NET.conns[k],m)}
function netToHost(m){netSend(NET.conns.host,m)}

/* --- 部屋を作る（親） --- */
// 旅の途中で止まった旅を、前の人たちで続ける（部屋の人は前の旅の1番目の人。NET.resume に前の旅の席を持つ）
async function netCreate(){
  netStatus('つないでいます…');
  const code=Array.from({length:4},()=>NET_CODE_CH[Math.floor(Math.random()*NET_CODE_CH.length)]).join(''),base=topicBase(code);
  const onMsg=(t,buf)=>{
    if(t!==base+'/h')return;
    const x=mqParse(buf);
    if(!x||typeof x.from!=='string'||!x.m||typeof x.m!=='object')return;
    let c=NET.cconn[x.from];
    if(!c){c=mqConn(base+'/g/'+x.from,m=>({...m,hid:NET.hid}));NET.cconn[x.from]=c}
    hostRecv(c,x.m,x.from);
  };
  NET.hid=rid(6);NET.cconn={};
  const mq=await mqOpen(c=>{c.subscribe(base+'/h',{qos:1});if(!c.__fuda){c.__fuda=1;c.on('message',onMsg)}});
  if(!mq){mqClose();netStatus('通信の取り次ぎにつながらなかった。電波を確かめて、もう一度');return}
  NET.mq=mq;
  NET.on=true;NET.host=true;NET.seat=0;NET.viewSeat=0;NET.code=code;NET.seq=0;NET.applied=0;NET.q=[];NET.conns={};
  NET.seats=[{nick:cleanNick(netNick()),ch:store.get('netch','samurai'),cid:NET.cid,on:true}];
  // 前の旅を続けるときは、前の席の並びのまま。部屋の人は前の旅の1番目の人（いまの端末）
  if(NET.resume){NET.seats=NET.resume.seats.map((x,i)=>({nick:cleanNick(x.nick),ch:x.ch,cid:x.cid,on:i===0}))}
  NET_STATUS='';lobbyRender();netBar();
}
// 言付けが途絶えた子は「いない」にする（電波が切れたり、アプリを切り替えたりしたとき）。言付けが届けば戻す
function seatLost(c){
  const s=NET.seats.findIndex(x=>x.conn===c);if(s<=0||!NET.seats[s].on)return;
  NET.seats[s].on=false;
  toast(`${NET.seats[s].nick}が抜けた。${NET.inRun?'戻るまで旅は止まる':''}`);lobbySync();lobbyRender();netBar();
}
// 生きているかの確かめ：親は2秒ごとに呼びかける。子は15秒、親は45秒返事がなければ「いない」とみなす
// （スマホでほかのアプリを見ているあいだは、ゲームの画面が止まるため。戻れば続きに合わせ直す）
setInterval(()=>{
  if(!NET.on)return;
  const now=Date.now();
  if(NET.host){
    netAll({t:'ping'});
    NET.seats.forEach((x,i)=>{if(i>0&&x.conn&&x.on&&now-(x.last||now)>15000)seatLost(x.conn)});
  }else if(NET.lastHost){
    const gap=now-NET.lastHost;
    if(gap>45000)guestLost();
    else if(gap>8000&&!NET.hostQuiet){NET.hostQuiet=1;toast('部屋の人の応答を待っている…（部屋の人の画面が開いているか確かめて）',4000)}
    else if(gap<4000)NET.hostQuiet=0;
  }
},2000);
// 画面に戻ってきたら、止まっていたあいだの分を親から受け取り直す
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible'||!NET.on)return;
  if(!NET.host&&NET.inRun){NET.waitSnap=false;netToHost({t:'need'})}
  if(NET.host)netAll({t:'ping'});
});
function hostRecv(c,m,from){
  if(!m||typeof m!=='object')return;
  {const i=NET.seats.findIndex(x=>x.conn===c);if(i>0){const S=NET.seats[i];S.last=Date.now();
    // 応答のなかった人から言付けが届いた：戻ってきた
    if(!S.on&&m.t!=='hello'){S.on=true;toast(`${S.nick}が戻ってきた`);lobbySync();lobbyRender();netBar();if(NET.inRun){hostSnapTo(i,false);if(NET.viewSeat===i){NET.viewSeat=NET.seat;NET.viewDirty=true}}}}}
  if(m.t==='pong')return;
  if(m.t==='hello'){
    if(m.ver!==GAMEVER){netSend(c,{t:'no',why:'ゲームの版がちがう。どちらもページを開き直して'});return}
    // 同じ端末が入り直したら、同じ席に戻す
    let s=NET.seats.findIndex(x=>x.cid===m.cid);
    if(s<0){
      if(NET.inRun){netSend(c,{t:'no',why:'旅の途中なので入れない（入っていた人だけ戻れる）'});return}
      if(NET.resume){netSend(c,{t:'no',why:'この旅は前に一緒だった人だけが続けられる'});return}
      if(NET.seats.length>=NET_MAX){netSend(c,{t:'no',why:'部屋がいっぱい（4人まで）'});return}
      s=NET.seats.length;NET.seats.push({nick:cleanNick(m.nick),ch:m.ch||'samurai',cid:m.cid,on:true});
    }
    const S=NET.seats[s],back=NET.inRun&&S.conn;S.on=true;S.conn=c;S.last=Date.now();S.nick=cleanNick(m.nick)||S.nick;NET.conns[s]=c;
    netSend(c,{t:'seat',seat:s,code:NET.code});
    if(NET.inRun){hostSnapTo(s,true)}
    lobbySync();lobbyRender();netBar();
    if(NET.inRun){toast(`${S.nick}が${back?'戻ってきた':'入った'}`);if(NET.viewSeat===s){NET.viewSeat=NET.seat;NET.viewDirty=true}}
    return;
  }
  const s=NET.seats.findIndex(x=>x.conn===c);if(s<0)return;
  if(m.t==='hero'&&!NET.inRun){NET.seats[s].ch=m.ch;lobbySync();lobbyRender();return}
  if(m.t==='act'){
    if(!NET.inRun)return;
    if(m.base!==NET.seq){netSend(c,{t:'busy'});return}
    netIssue(s,m.path);return;
  }
  if(m.t==='need'){hostSnapTo(s,false);return}
  if(m.t==='chat'){hostChat(c,m);return}
  if(m.t==='bye'){NET.seats[s].last=0;seatLost(c);return}
}
// 親：番号をふって全員に配り、自分も並べる
function netIssue(seat,path){
  const a={t:'do',seq:++NET.seq,seat,path};
  netAll(a);NET.q.push(a);
}
function lobbySync(){if(NET.host)netAll({t:'lobby',seats:NET.seats.map(x=>({nick:x.nick,ch:x.ch,on:x.on})),inRun:NET.inRun})}

/* --- 合言葉で入る（子） --- */
async function netJoin(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);
  if(code.length!==4){netStatus('合言葉は4文字');return}
  netStatus('つないでいます…');
  const base=topicBase(code),mine=base+'/g/'+NET.cid;
  const onMsg=(t,buf)=>{
    if(t!==mine)return;
    const x=mqParse(buf);if(!x)return;
    // 同じ合言葉の部屋がほかにもあったときは、最初に答えた部屋だけを相手にする
    if(x.hid){if(!NET.hostHid)NET.hostHid=x.hid;else if(x.hid!==NET.hostHid)return}
    guestRecv(x);
  };
  NET.code=code;NET.hostHid='';NET.seat=-1;
  NET.conns={host:mqConn(base+'/h',m=>({from:NET.cid,m}))};
  const mq=await mqOpen(c=>{c.subscribe(mine,{qos:1});if(!c.__fuda){c.__fuda=1;c.on('message',onMsg)}});
  if(!mq){mqClose();NET.conns={};netStatus('通信の取り次ぎにつながらなかった。電波を確かめて、もう一度');return}
  NET.mq=mq;
  netStatus('部屋の人を探しています…');
  // 部屋の人が答えるまで、2秒ごとに声をかける（30秒まで）
  let tries=0;
  const hello=()=>{
    if(NET.mq!==mq)return;
    if(NET.seat>=0)return;
    if(++tries>15){netStatus('部屋が見つからなかった。合言葉と、部屋の人がゲームの画面を開いたままかを確かめて、もう一度');mqClose();NET.conns={};return}
    netToHost({t:'hello',nick:cleanNick(netNick()),ch:store.get('netch','samurai'),cid:NET.cid,ver:GAMEVER});
    setTimeout(hello,2000);
  };
  hello();
}
function guestRecv(m){
  if(!m||typeof m!=='object')return;
  NET.lastHost=Date.now();
  if(m.t==='ping'){if(NET.on)netToHost({t:'pong'});return}
  if(m.t==='no'){netStatus(m.why);netLeave(true);return}
  if(m.t==='seat'){NET.on=true;NET.host=false;NET.seat=m.seat;NET.viewSeat=m.seat;NET_STATUS='';lobbyRender();netBar();return}
  if(!NET.on)return;
  if(m.t==='lobby'){NET.seats=m.seats;if(!NET.inRun)lobbyRender();netBar();return}
  if(m.t==='start'){lobbyClose();netBegin(m);return}
  if(m.t==='do'){if(m.seq>NET.applied&&!NET.q.some(x=>x.seq===m.seq))NET.q.push(m);NET.q.sort((a,b)=>a.seq-b.seq);return}
  if(m.t==='hash'){NET.hashes[m.seq]=m.h;return}
  if(m.t==='snap'){netApplySnap(m);return}
  if(m.t==='busy'){NET.pend=0;toast('ほかの操作と重なった。もう一度');return}
  if(m.t==='chat'){netChatShow(m);return}
}
function guestLost(){
  if(!NET.on||NET.host)return;
  mqClose();
  const inRun=NET.inRun;
  netEnd();NET.on=false;NET.conns={};NET.seat=-1;
  if(inRun)openPanel({title:'接続が切れた',html:'<p>部屋の人から長いあいだ応答がない。旅はここで止まっている。</p><p class="tipmeta">同じ人たちで「みんなで遊ぶ」→「つづける」を選べば、この旅を続けられる。</p>'});
  else{lobbyRender();netStatus('部屋の人との接続が切れた')}
  netBar();
}

/* --- 旅を始める --- */
function netStartRun(){
  if(!NET.host||NET.seats.length<2)return;
  // 前の旅の続き：全員そろってから、止まっていた場面のまま渡す
  if(NET.resume){
    const rs=NET.resume;if(!NET.seats.every(x=>x.on!==false))return;
    NET.resume=null;
    const m={t:'start',party:NET.seats.map(x=>x.ch),nicks:NET.seats.map(x=>x.nick),seed:0,meta:JSON.parse(JSON.stringify(META)),asc:rs.ASC,snap:{seq:0,canon:rs.active||0,run:rs}};
    NET.seq=0;NET.applied=0;NET.q=[];NET.hashes={};
    netAll(m);lobbyClose();netBegin(m);lobbySync();
    return;
  }
  const m={t:'start',party:NET.seats.map(x=>x.ch),nicks:NET.seats.map(x=>x.nick),seed:(Math.random()*4294967296)>>>0,meta:JSON.parse(JSON.stringify(META)),asc:ASC_SEL};
  NET.seq=0;NET.applied=0;NET.q=[];NET.hashes={};
  netAll(m);lobbyClose();netBegin(m);lobbySync();
}
// 全員の記録（META）・難しさ・設定を、旅のあいだだけ親にそろえる
function netEnterSession(m){
  if(!NET.backup)NET.backup={meta:JSON.parse(JSON.stringify(META)),asc:ASC_SEL,coach:OPT.coach,confirm:OPT.confirm};
  if(!NET.host&&m.meta){for(const k of Object.keys(META))delete META[k];Object.assign(META,JSON.parse(JSON.stringify(m.meta)))}
  if(m.asc!=null)ASC_SEL=m.asc;
  OPT.coach=0;OPT.confirm=0;
}
function netEnd(){
  NET.inRun=false;NET.q=[];NET.hashes={};
  const b=NET.backup;NET.backup=null;
  if(b){
    if(!NET.host){for(const k of Object.keys(META))delete META[k];Object.assign(META,b.meta)}
    ASC_SEL=b.asc;OPT.coach=b.coach;OPT.confirm=b.confirm;
  }
}
function netBegin(m){
  netEnterSession(m);
  NET.inRun=true;NET.seq=0;NET.applied=0;NET.q=NET.q.filter(a=>a.seq>0);NET.qt=0;NET.needCanon=true;NET.lastOwner=null;NET.waitSnap=false;NET.viewSeat=NET.seat;NET.lock=null;
  if(m.snap){netApplySnap(m.snap);return}
  newRun({party:m.party,seed:m.seed,nicks:m.nicks});
  NET.canon=PL.indexOf(P);NET.viewDirty=true;netBar();
}

/* --- 状態の指紋と、まるごとの受け渡し --- */
const NET_SKIP=new Set(['stat','els','shown','info','ms','kmAnim']); // 記録用・画面用・遊んだ時間は端末ごとにちがってよい
function netJSON(){try{return JSON.stringify({RUN,PL,CB,MAP,SHOP,ASC,lastEnc,uidN,r:rngS},function(k,v){if(NET_SKIP.has(k)||(k==='i'&&RUN&&this===RUN.seq&&RUN.seq.par))return undefined;return v instanceof Set?[...v]:v})}catch(e){return ''}}
function netHash(){
  const s=netJSON();if(!s)return 'x';
  let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
  return (h>>>0).toString(36)+':'+s.length;
}
// 親：いまの状態を、いま映っている場面のまま保存して渡す
function hostSnap(){
  const k=runKey(),last=store.get(k,null)||{};
  save(last.scr||'map',last.extra);
  return {seq:NET.applied,canon:NET.canon,run:store.get(k,null)};
}
function hostSnapTo(s,withStart){
  const go=()=>{
    if(!netIdle()||NET.q.length){setTimeout(go,150);return}
    const snap=hostSnap(),c=NET.conns[s];
    if(withStart)netSend(c,{t:'start',snap,meta:JSON.parse(JSON.stringify(META)),asc:ASC_SEL,party:NET.seats.map(x=>x.ch),nicks:NET.seats.map(x=>x.nick)});
    else netSend(c,{t:'snap',...snap});
  };go();
}
function netApplySnap(m){
  if(!m||!m.run)return;
  NET.waitSnap=false;
  closeLocalViews();
  store.set(runKey(),m.run);resume(runKey());
  NET.applied=m.seq;NET.canon=m.canon||0;NET.q=NET.q.filter(a=>a.seq>m.seq);NET.hashes={};NET.qt=0;NET.needCanon=false;NET.viewDirty=true;NET.lock=null;
  netBar();
}

/* --- 押した場所を名前にする／名前から探す --- */
function netPath(el){
  const ix=[];let e=el;
  while(e&&!e.id&&e.parentElement){ix.unshift([...e.parentElement.children].indexOf(e));e=e.parentElement}
  return e&&e.id?e.id+'>'+ix.join('.'):null;
}
function netFind(p){
  const [id,rest]=p.split('>');let e=document.getElementById(id);
  if(rest)for(const i of rest.split('.').map(Number)){if(!e)return null;e=e.children[i]}
  return e||null;
}

/* --- どこを配るか・誰の番か --- */
const NET_REP='#mapNodes,#voteBar,#s-combat,#s-reward,#s-event,#s-shop,#s-rest';
const NET_LOCAL='#pDraw,#pDisc,#pLog';
const vis=id=>!$(id).hidden;
function netShared(el){
  if(el.closest('#sheet'))return $('sheet').dataset.net==='1';
  if(el.closest('#ovl'))return $('ovl').dataset.net==='1';
  if(el.closest('#mapOv'))return false;
  if(el.closest('#party'))return false;
  if(el.closest('#pots'))return vis('s-combat')&&!!CB;
  if(el.closest(NET_LOCAL))return false;
  return !!el.closest(NET_REP);
}
// 番の人（-1 は誰でも）
// 通信の協力では、どの場面も誰でも押せる（-1）。戦い・茶屋・同時に選ぶ場面は自分の分を、投票は自分の票を（順番なし）
function netOwner(el){
  if(RUN&&RUN.seq&&!RUN.seq.par&&!vis('s-combat')&&!vis('s-shop'))return RUN.seq.i; // 1台に戻った旅の名残り（ふつうは起きない）
  return -1;
}
// 自分（または代わりに動かす人）の分がまだ動けるか。だめなら理由
// 途中で抜けた人がいるあいだは、旅は止まる（代わりに動かす決まりはない）
const netHaltWho=()=>{if(!NET.inRun||!NET.seats)return '';const s=NET.seats.find((x,i)=>i>0&&x.on===false);return s?(s.nick||'仲間'):''};
function netWhyNot(seat,el){
  const hw=netHaltWho();if(hw)return `${hw}が抜けている。戻るまで旅は止まっている`;
  const pl=PL[seat];if(!pl)return '少し待って';
  if(NET.lock&&NET.lock.seat!==seat&&!(el&&el.closest('#sheet')))return `${seatName(NET.lock.seat)}が札を選んでいる。少し待って`;
  if(vis('s-combat')&&CB){
    if(!alive(pl))return '倒れている。仲間の勝利を待とう';
    if(!pl.pc||pl.pc.done)return '番を終えた。仲間を待っている';
  }
  if(RUN&&RUN.seq&&RUN.seq.par&&RUN.seq.done[seat]&&!vis('s-combat'))return '選び終えた。仲間を待っている';
  return '';
}
const seatName=s=>s===NET.seat?'あなた':(NET.seats[s]&&NET.seats[s].nick)||NUM[s];
const seatOn=s=>s===NET.seat||(NET.seats[s]&&NET.seats[s].on!==false);
function netIdle(){return !busy&&!document.querySelector('.wipe,.bossin,#tflood.on')}
function closeLocalViews(){
  if(vis('sheet')&&$('sheet').dataset.net!=='1')$('shX').click();
  if(vis('ovl')&&$('ovl').dataset.net!=='1')$('ovX').click();
  if(vis('mapOv'))$('mvX').click();
}

/* --- 押したとき：自分の端末ではまだ動かさず、親に送る --- */
// 長押しなど、自分の画面だけの操作の目印（そのあと開いた板は配らない）
document.addEventListener('pointerdown',e=>{if(e.isTrusted)NET.localT=Date.now()},true);
document.addEventListener('click',e=>{
  if(!NET.on)return;
  // 旅の終わりの「もう一度」は、部屋に戻る
  if(e.isTrusted&&e.target.closest('#retry,#again')){e.preventDefault();e.stopImmediatePropagation();lobbyOpen();return}
  if(!NET.inRun||!e.isTrusted||e.defaultPrevented||NET.pingMode||e.target.closest('#netbar,#netchat'))return;
  const el=e.target.closest('button,.card,.foe,.node,.cell,.opt,.svc,[data-a],[data-i],[data-k],a')||e.target;
  if(!netShared(el)){NET.localT=Date.now();return}
  NET.localT=0; // 配る操作のあとに開く板は、配られた板
  e.preventDefault();e.stopImmediatePropagation();
  if(NET.pend&&Date.now()-NET.pend<2500)return;
  if(!netIdle()||NET.q.length||(NET.host&&NET.applied!==NET.seq)){toast('少し待って');return}
  // 番が決まっている場面（投票など）は、その番の人として押す（部屋の人は、切れた人の番も押せる）。そのほかは自分の画面の人として
  const own=netOwner(el);let seat=NET.viewSeat;
  if(own>=0){if(own===NET.seat||(NET.host&&!seatOn(own)))seat=own;else{toast(`${seatName(own)}の番`);return}}
  else if(seat!==NET.seat&&!(NET.host&&!seatOn(seat))){NET.viewSeat=NET.seat;netShowView();return}
  const why=netWhyNot(seat,el);if(why){toast(why);return}
  // ターン終了の確かめ（各自の設定で、送る前に1度止める）
  if(el.id==='endTurn'&&NET.backup&&NET.backup.confirm&&netAs(()=>C&&C.energy>0&&C.hand.some(canPlay))&&Date.now()-(NET.endArm||0)>=2500){NET.endArm=Date.now();toast('まだ使える札がある。もう一度押すと番を終える');return}
  NET.endArm=0;
  // 押した要素そのもの（札の中の字など）を名前にする。全員の画面の形は同じなので、同じものが押される
  const path=netPath(e.target)||netPath(el);if(!path)return;
  if(NET.host)netIssue(seat,path);
  else{NET.pend=Date.now();netToHost({t:'act',base:NET.applied,path})}
},true);

document.addEventListener('click',e=>{
  if(!NET.inRun||!e.isTrusted)return;
  const b=e.target.closest('#party [id^="pt"],#party .pt');if(!b&&!e.target.closest('#party'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const ix=[...$('party').children].indexOf(e.target.closest('#party > *'));const pl=PL[ix];if(!pl)return;
  if(ix===NET.seat){if(NET.viewSeat!==NET.seat){NET.viewSeat=NET.seat;netShowView()}return}
  if(!seatOn(ix)){toast(`${seatName(ix)}が抜けている。戻るまで旅は止まっている`);return}
  toast(`${plName(pl)}：体力${pl.hp}/${pl.max}${pl.pc&&pl.pc.done?'・番を終えた':''}`);
},true);

/* --- 配られた操作を、止まっているときに順に押す ---
   押した人の画面と同じ形にしてから押す：その人を操作中にして、その人の分の画面を出してから同じ場所を押し、すぐ自分の画面に戻す
   （同じ一瞬のうちなので、ほかの人の画面がちらつくことはない） */
function netApply(a){
  closeLocalViews();
  const seat=a.seat,mine=NET.viewSeat;NET.lastSeat=seat;
  if(PL&&PL[NET.canon])setActive(PL[NET.canon]);
  if(netPerSeat()&&PL[seat]){setActive(PL[seat]);NET.viewSeat=seat;netShowView(true)}
  const el=netFind(a.path);
  if(!el){NET.viewSeat=mine;netResync();return}
  const sh=$('sheet').hidden,ov=$('ovl').hidden;
  NET.applying=true;NET.actSeat=seat;
  try{el.click()}catch(err){console.error(err)}
  NET.applying=false;NET.actSeat=null;
  NET.viewSeat=mine;
  if(sh&&!$('sheet').hidden){$('sheet').dataset.net='1';netLockSheet(seat)}
  if(ov&&!$('ovl').hidden)$('ovl').dataset.net='1';
  // 止まっていれば、すぐ自分の画面に戻す（戦いの演出中は、描き直しのたびに自分の分が映る）
  if(!busy){NET.canon=P&&PL?Math.max(0,PL.indexOf(P)):0;NET.needCanon=false;netShowView()}
  else{NET.needCanon=true;NET.viewDirty=true;if(CB&&vis('s-combat'))render()}
}
// 人ごとに画面がちがう場面（戦い・茶屋・同時に選ぶ場面）
const netPerSeat=()=>(vis('s-combat')&&!!CB)||vis('s-shop')||!!(RUN&&RUN.seq&&RUN.seq.par);
// 自分の画面（NET.viewSeat の人の分）を出し直す。forSeat=true は「押す前に、押した人の画面にする」
function netShowView(forSeat){
  NET.viewDirty=false;
  const v=PL&&PL[NET.viewSeat];if(!v)return;
  if(vis('s-combat')&&CB){render();return}
  if(vis('s-shop')&&SHOP){setActive(v);renderShop();return}
  if(RUN&&RUN.seq&&RUN.seq.par){netSeqRender(NET.viewSeat);return}
  if(!forSeat)renderHUD();
}
// 同時に選ぶ場面：その人がまだなら、その人の分を開く。終えていれば仲間を待つ
function netSeqRender(i){
  const s=RUN.seq;if(!s)return;
  if(s.done&&s.done[i]){
    show('event');curEv='wait';
    const left=PL.map((pl,j)=>s.done[j]?null:plName(pl)).filter(Boolean);
    setActive(PL[i]);
    $('eventBody').innerHTML=`<div class="evg" aria-hidden="true">待</div><h2>仲間を待っている</h2><p class="lead">${left.length?`まだ選んでいる：${left.join('、')}`:'まもなく先へ進む'}</p>`;
    renderHUD();return;
  }
  s.i=i;setActive(PL[i]);openSeq();
}
// 誰かが札を選んでいるあいだ（札の一覧が開いている）は、ほかの人の画面ではその一覧を隠す
function netLockSheet(seat){
  NET.lock={seat};
  const mine=seat===NET.viewSeat;
  $('sheet').classList.toggle('nethide',!mine);
  if(!mine)toast(`${seatName(seat)}が札を選んでいる`);
}
function netResync(){
  if(NET.host||NET.waitSnap)return;
  if(window.__NORESYNC){console.warn('net: resync (off)');return} // 試験で、ずれの中身を調べるとき
  NET.waitSnap=true;netToHost({t:'need'});
}
setInterval(()=>{
  if(!NET.on||!NET.inRun)return;
  // 旅が終わったら、部屋に戻る
  if(vis('s-end')||vis('s-title')){if(vis('s-end')){netEnd();netBar();lobbySync()}return}
  // 開いた板（札の一覧・お知らせ）が、配られた操作で開いたものかどうか
  for(const id of ['sheet','ovl']){const d=$(id).dataset;if($(id).hidden)delete d.net;else if(d.net==null){d.net=Date.now()-NET.localT>400?'1':'0';if(id==='sheet'&&d.net==='1')netLockSheet(NET.lastSeat)}}
  if(NET.lock&&$('sheet').hidden){NET.lock=null;$('sheet').classList.remove('nethide')}
  if(NET.pend&&Date.now()-NET.pend>2500)NET.pend=0;
  if(!netIdle()){NET.qt=0;return}
  if(!NET.qt){NET.qt=Date.now();return}
  if(Date.now()-NET.qt<150)return;
  if(NET.needCanon){NET.canon=P&&PL?Math.max(0,PL.indexOf(P)):0;NET.needCanon=false}
  const a=NET.q[0];
  if(a&&a.seq===NET.applied+1){NET.q.shift();NET.pend=0;netApply(a);NET.applied=a.seq;NET.needCanon=true;NET.qt=0;return}
  if(a&&a.seq<=NET.applied){NET.q.shift();return}
  if(a&&a.seq>NET.applied+1&&!NET.host){netResync();return}
  // すべて押し終えて、しばらく（0.7秒）止まっている：指紋を合わせる（画面の切り替えの途中で比べないように）
  if(NET.viewDirty)netShowView();
  netBar();
  if(Date.now()-NET.qt<700)return;
  if(NET.host){if(NET.lastHashSent!==NET.applied){NET.lastHashSent=NET.applied;if(window.__NET){(window.__NETH=window.__NETH||{})[NET.applied]=netJSON()}netAll({t:'hash',seq:NET.applied,h:netHash()})}}
  else if(NET.hashes[NET.applied]){const h=NET.hashes[NET.applied];NET.hashes={};if(h!==netHash()){if(window.__NET)window.__NETBAD={seq:NET.applied,json:netJSON()};console.warn('net: resync at',NET.applied);netResync()}}
},60);

/* --- 自分の画面には、自分（NET.viewSeat）の分を映す ---
   戦いの中身（だれが札を使っているか P）はそのままにして、描くあいだだけ自分に切り替える */
const _render=render,_renderHUD=renderHUD,_unitEl=unitEl,_achieve=achieve;
let NET_VIEWING=false;
function netAs(fn){
  const v=NET.inRun&&PL&&PL[NET.viewSeat];
  if(!v||v===P||NET_VIEWING||(CB&&!v.pc&&vis('s-combat')))return fn();
  const p=P;NET_VIEWING=true;setActive(v);
  try{return fn()}finally{setActive(p);NET_VIEWING=false}
}
render=function(){return netAs(_render)};
renderHUD=function(){return netAs(_renderHUD)};
// 演出（数字・揺れ）の行き先：自分の人なら下の欄、仲間なら上の名前の札
unitEl=function(u){
  if(NET.inRun&&PL.includes(u)){const v=PL[NET.viewSeat];return coop()&&(u!==v||(CB&&CB.phase==='foe'))?$('pt'+PL.indexOf(u)):$('me')}
  return _unitEl(u);
};
// 自分の画面のために描いているあいだは、称号などを数えない（数えるのは本当に操作している人の分だけ）
achieve=function(...a){if(NET_VIEWING)return;return _achieve(...a)};

/* --- 画面の上の小さな札：つながっている人数と、誰の番か --- */
function netBar(){
  let b=$('netbar');
  if(!NET.on){if(b)b.hidden=true;return}
  if(!b){b=mkEl('div','netbar');b.id='netbar';b.setAttribute('aria-live','polite');document.body.appendChild(b)}
  const n=NET.host?NET.seats.filter((x,i)=>i===0||x.on).length:NET.seats.filter(x=>x.on!==false).length;
  let turn='';
  if(NET.inRun&&!vis('s-end')&&!vis('s-title')&&PL&&PL.length){
    const o=netOwner(null),why=netWhyNot(NET.viewSeat,null);
    const k=o>=0?'s'+o:why?'w':'me';
    turn=o>=0?(o===NET.seat?'<b class="nmy">あなたの番</b>':`<b>${seatName(o)}</b>の番`):why?`<b>${why.replace(/。.*$/,'')}</b>`:'<b class="nmy">あなたの番</b>（みんな同時に）';
    if(NET.viewSeat!==NET.seat)turn=`<b>${seatName(NET.viewSeat)}</b>の代わり ・ `+turn;
    if(k!==NET.lastOwner){if(NET.lastOwner!=null&&(k==='me'||o===NET.seat)&&vis('s-combat'))toast('あなたの番');NET.lastOwner=k}
  }
  b.innerHTML=`<i class="${mqUp()?'ok':''}"></i>通信 ${n}人${turn?' ・ '+turn:''}<em class="nbsay" aria-hidden="true">合図</em>`;
  b.setAttribute('role','button');b.setAttribute('aria-label','仲間への合図を開く');
  b.classList.toggle('hudon',!$('hud').hidden);b.hidden=false;
}

/* --- 部屋の画面 --- */
let NET_STATUS='';
function netStatus(t){NET_STATUS=t;const s=document.querySelector('#netov .nst');if(s)s.textContent=t}
function lobbyOpen(){
  if(!NET_OK){toast('この画面では通信の協力は使えない');return}
  let o=$('netov');
  if(!o){o=mkEl('div','netov');o.id='netov';o.setAttribute('role','dialog');o.setAttribute('aria-label','みんなで遊ぶ');document.body.appendChild(o)}
  o.hidden=false;lobbyRender();
}
function lobbyClose(){const o=$('netov');if(o)o.hidden=true}
function lobbyRender(){
  const o=$('netov');if(!o||o.hidden)return;
  const heroes=Object.entries(CHARS);
  let h='<div class="netp"><h3>みんなで遊ぶ<small>それぞれの端末で、同じ旅を協力して進める（2〜4人）</small></h3>';
  if(!NET.on){
    const code=(new URLSearchParams(location.search).get('room')||'').toUpperCase().slice(0,4);
    // 前の旅（みんなで遊ぶ用の保存）が残っていて、自分もその一行なら「つづける」「はじめから」
    const mr=loadSave('mrun');
    if(mr&&Array.isArray(mr.seats)&&mr.seats.some(x=>x&&x.cid===NET.cid))
      h+=`<div class="nold"><b>前の旅が残っている</b><span>${mr.seats.map(x=>cleanNick(x.nick)).join('、')}</span><div class="nbtns"><button class="btn primary" id="netCont">つづける</button><button class="btn" id="netNew">はじめから</button></div><small>続けるのは、前の旅で最初に部屋を作った人（${cleanNick(mr.seats[0].nick)}）。ほかの人は、その人が作った部屋に同じ合言葉で入る。</small></div>`;
    h+=`<label class="nrow">あなたの名前<input id="netNick" maxlength="8" value="${cleanNick(netNick()||'')}" placeholder="旅人"></label>
      <div class="nbtns"><button class="btn primary" id="netMake">部屋を作る</button></div>
      <div class="nor">または</div>
      <label class="nrow">合言葉<input id="netCode" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${code}" placeholder="ABCD"></label>
      <div class="nbtns"><button class="btn" id="netEnter">合言葉で入る</button></div>
      <p class="nst">${NET_STATUS}</p>
      <p class="tipmeta">部屋を作った人が「部屋の人」になります。部屋の人の端末が旅を進める中心になるので、電波のよいところで。</p>`;
  }else{
    const link=location.origin+location.pathname+'?room='+NET.code;
    h+=`<div class="ncode"><span>合言葉</span><b>${NET.code}</b><button class="btn" id="netShare">誘う</button></div>`;
    h+='<ol class="nseats">'+NET.seats.map((s,i)=>`<li class="${s.on===false?'off':''}${i===NET.seat?' nme':''}">${faceHTML(s.ch)}<span><b>${NUM[i]}・${s.nick}</b>${i===0?'<em>部屋の人</em>':''}${i===NET.seat?'<em>あなた</em>':''}${s.on===false?'<em>切断</em>':''}<small>${CHARS[s.ch]?CHARS[s.ch].n:''}</small></span></li>`).join('')+'</ol>';
    if(!NET.inRun){
      const mine=NET.seats[NET.seat];
      h+='<p class="nlab">あなたの主人公</p><div class="nheroes">'+heroes.map(([k,c])=>`<button class="nh${mine&&mine.ch===k?' on':''}" data-h="${k}">${faceHTML(k)}<span>${c.n}</span></button>`).join('')+'</div>';
      const rsOn=NET.resume&&NET.seats.every(x=>x.on!==false);
      const goLbl=NET.resume?(rsOn?'そろった。この旅を続ける':'前の仲間がそろうのを待っています…'):(NET.seats.length<2?'仲間を待っています…':'この顔ぶれで出立する');
      h+=NET.host?`<div class="nbtns"><button class="btn primary" id="netGo" ${(NET.resume?!rsOn:NET.seats.length<2)?'disabled':''}>${goLbl}</button></div>`
        :'<p class="nwait">部屋の人が出立するのを待っています…</p>';
    }else h+='<p class="nwait">旅の途中です。</p><div class="nbtns"><button class="btn primary" id="netBack">旅に戻る</button></div>';
    h+=`<p class="nst">${NET_STATUS}</p><div class="nbtns"><button class="btn" id="netLeave">部屋を出る</button></div>`;
    o.dataset.link=link;
  }
  h+='<button class="netx" id="netX" aria-label="閉じる">×</button></div>';
  o.innerHTML=h;
}
document.addEventListener('click',e=>{
  const o=$('netov');if(!o||o.hidden||!o.contains(e.target))return;
  const t=e.target.closest('button');if(!t)return;
  const nickIn=$('netNick');if(nickIn)store.set('nick',cleanNick(nickIn.value));
  if(t.id==='netX'||t.id==='netBack'){lobbyClose();if(t.id==='netBack'&&vis('s-title')&&loadSave(runKey()))resume(runKey());return}
  if(t.id==='netCont'){
    const mr=loadSave('mrun');if(!mr||!mr.seats)return;
    if(mr.seats[0].cid!==NET.cid){netStatus(`続けるのは、前の旅で最初に部屋を作った人（${cleanNick(mr.seats[0].nick)}）`);return}
    netStatus('');NET.resume=mr;netCreate();return;
  }
  if(t.id==='netNew'){clearSave('mrun');netStatus('前の旅はなくなった');lobbyRender();return}
  if(t.id==='netMake'){netStatus('');netCreate();return}
  if(t.id==='netEnter'){netStatus('');netJoin($('netCode').value);return}
  if(t.id==='netGo'){netStartRun();return}
  if(t.id==='netLeave'){netLeave(false);return}
  if(t.id==='netShare'){
    const link=o.dataset.link,text=`札 -FUDA- を一緒に遊ぼう。合言葉は ${NET.code}`;
    if(navigator.share)navigator.share({title:'札 -FUDA-',text,url:link}).catch(()=>{});
    else{try{navigator.clipboard.writeText(text+'\n'+link);toast('誘う文を写した')}catch(err){toast(link)}}
    return;
  }
  if(t.dataset.h){
    const ch=t.dataset.h;store.set('netch',ch);
    if(NET.host){NET.seats[0].ch=ch;lobbySync()}else{netToHost({t:'hero',ch});if(NET.seats[NET.seat])NET.seats[NET.seat].ch=ch}
    lobbyRender();
  }
});
function netLeave(quiet){
  if(NET.inRun)netEnd();
  NET.resume=null;
  if(NET.on&&!NET.host)netToHost({t:'bye'});
  const l=NET.mqs;NET.mqs=[];NET.mq=null;setTimeout(()=>{for(const c of l)try{c.end(true)}catch(e){}},300);
  Object.assign(NET,{on:false,host:false,seat:-1,code:'',conns:{},cconn:{},seats:[],q:[],inRun:false,hostHid:''});
  if(!quiet)netStatus('');
  lobbyRender();netBar();
}
// 表題の入口（GitHub 版だけ）。?room=ABCD つきで開いたら、そのまま部屋の画面を出す
if(NET_OK){
  const b=mkEl('button','btn netgo','<span>みんなで遊ぶ</span><small>通信で協力</small>');b.id='netBtn';
  b.onclick=()=>lobbyOpen();
  const tb=document.querySelector('#s-title .tbtns');if(tb)tb.appendChild(b);
  if(new URLSearchParams(location.search).get('room'))setTimeout(lobbyOpen,600);
}
// 試験用（手元の取り次ぎにつないだときだけ）
if(/[?&]mqtt=/.test(location.search))window.__NET={NET,netOwner,netHash,netJSON,netIdle,seatName,vis,netWhyNot};

/* ---------- 仲間との合図（言葉と印） ----------
   ・上の「通信」の札を押すと、合図の板が開く：よく使う言葉・好きな言葉（20字まで）・印をつける
   ・言葉は、送った人の名前の札（上の欄）の下に吹き出しで出る
   ・印：「印をつける」のあと、妖怪・地図のマス・選択肢をタップすると、全員の画面のそこに、その人の色の印が出る
   ・合図はゲームの進み方には関わらない（順番待ちもしない） */
const NET_COL=['#e0603f','#4a86e8','#3fae6a','#d9a62e'];
const NET_SAY=['いいね！','ありがとう','待って','急いで','任せて','守りを固める','攻める','回復したい','この妖怪を先に','この道に行きたい','ごめん','助けて'];
const NET_LOG=[];
NET.pingMode=false;NET.lastSay=0;
function netChatSend(m){
  if(!NET.on)return;
  if(Date.now()-NET.lastSay<700){toast('少し間をあけて');return}
  NET.lastSay=Date.now();
  m={t:'chat',seat:NET.seat,...m};
  netChatShow(m);
  if(NET.host)netAll(m);else netToHost(m);
}
// 親：子の合図をほかの全員に回す
function hostChat(c,m){
  const s=NET.seats.findIndex(x=>x.conn===c);if(s<0)return;
  m={t:'chat',seat:s,kind:m.kind,text:cleanSay(m.text),path:typeof m.path==='string'?m.path.slice(0,80):undefined};
  netChatShow(m);
  for(const k in NET.conns)if(+k!==s)netSend(NET.conns[k],m);
}
const cleanSay=t=>String(t||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,20);
function netChatShow(m){
  const who=m.seat===NET.seat?'あなた':seatName(m.seat),col=NET_COL[m.seat%4];
  if(m.kind==='ping'){
    const el=m.path&&netFind(m.path);
    NET_LOG.push({seat:m.seat,text:'（印）'});
    if(el){
      el.classList.remove('netping');void el.offsetWidth;
      el.style.setProperty('--npc',col);el.classList.add('netping');
      const tag=mkEl('span','netptag',who);tag.style.background=col;el.appendChild(tag);
      setTimeout(()=>{el.classList.remove('netping');tag.remove()},3200);
    }else toast(`${who}が印をつけた`);
    SFX.play&&SFX.play('tap');
  }else{
    const text=cleanSay(m.text);if(!text)return;
    NET_LOG.push({seat:m.seat,text});
    netBubble(m.seat,text,col);
  }
  while(NET_LOG.length>12)NET_LOG.shift();
  if($('netchat')&&!$('netchat').hidden)netChatRender();
}
// 吹き出し：送った人の名前の札の下（札が見えないときは、短いお知らせ）
function netBubble(seat,text,col){
  const chip=$('pt'+seat),who=seat===NET.seat?'あなた':seatName(seat);
  if(!chip||!chip.offsetParent){toast(`${who}：${text}`,2600);return}
  document.querySelectorAll(`.netbub[data-s="${seat}"]`).forEach(x=>x.remove());
  const r=chip.getBoundingClientRect(),b=mkEl('div','netbub');b.dataset.s=seat;b.style.setProperty('--npc',col);
  b.textContent=text;document.body.appendChild(b);
  const w=b.offsetWidth,x=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2));
  b.style.left=x+'px';b.style.top=(r.bottom+6)+'px';
  b.style.setProperty('--ax',(r.left+r.width/2-x)+'px');
  setTimeout(()=>b.classList.add('out'),3200);setTimeout(()=>b.remove(),3700);
}
// 合図の板
function netChatOpen(){
  let o=$('netchat');
  if(!o){o=mkEl('div','netchat');o.id='netchat';o.setAttribute('role','dialog');o.setAttribute('aria-label','仲間への合図');document.body.appendChild(o)}
  o.hidden=false;netChatRender();
}
function netChatClose(){const o=$('netchat');if(o)o.hidden=true}
function netChatRender(){
  const o=$('netchat');if(!o)return;
  const keep=$('ncTxt')&&$('ncTxt').value||'';
  const log=NET_LOG.slice(-6).map(x=>`<li><b style="color:${NET_COL[x.seat%4]}">${x.seat===NET.seat?'あなた':seatName(x.seat)}</b>${x.text}</li>`).join('');
  o.innerHTML=`<div class="ncp"><div class="nchead"><b>仲間への合図</b><button class="ncx" id="ncX" aria-label="閉じる">×</button></div>
    ${log?`<ul class="nclog">${log}</ul>`:''}
    <div class="ncsay">${NET_SAY.map(t=>`<button data-say="${t}">${t}</button>`).join('')}</div>
    <div class="ncrow"><input id="ncTxt" maxlength="20" placeholder="ひとこと（20字まで）" enterkeyhint="send"><button class="btn primary" id="ncGo">送る</button></div>
    <button class="btn ncpin" id="ncPin">印をつける<small>妖怪・地図のマス・選択肢をタップ</small></button></div>`;
  $('ncTxt').value=keep;
}
document.addEventListener('click',e=>{
  if(!NET.on)return;
  // 上の「通信」の札で、合図の板を開く
  if(e.target.closest('#netbar')){e.preventDefault();e.stopImmediatePropagation();netChatOpen();return}
  const o=$('netchat');
  if(o&&!o.hidden&&o.contains(e.target)){
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='ncX'){netChatClose();return}
    if(b.dataset.say){netChatSend({kind:'say',text:b.dataset.say});netChatClose();return}
    if(b.id==='ncGo'){const t=cleanSay($('ncTxt').value);if(t){netChatSend({kind:'say',text:t});$('ncTxt').value='';netChatClose()}return}
    if(b.id==='ncPin'){netChatClose();NET.pingMode=true;document.body.classList.add('netpinging');toast('印をつけたい所をタップ（やめるときは上の「通信」）',3000);return}
    return;
  }
  // 印をつける：次にタップした妖怪・マス・選択肢に印（ゲームの操作にはしない）
  if(NET.pingMode&&e.isTrusted){
    const t=e.target.closest('#foes .foe,#mapNodes .node,.opt,.cell,.svc');
    NET.pingMode=false;document.body.classList.remove('netpinging');
    e.preventDefault();e.stopImmediatePropagation();
    if(!t){toast('印をやめた');return}
    const path=netPath(t);if(path)netChatSend({kind:'ping',path});
  }
},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='ncTxt'){e.preventDefault();$('ncGo').click()}});
