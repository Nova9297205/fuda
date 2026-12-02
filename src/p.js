
/* ---------- 一行（1〜4人で同じ旅をする） ----------
   P は「いま操作している人」、C はその人の戦闘情報。
   階・道・退治数などの旅の情報は RUN、妖怪や手番数などの戦闘の場は CB にあり、
   各自の P・C からは同じ名前でそのまま読み書きできるようにつないでいる */
let PL=[],RUN=null,CB=null;
const SHARED=['floor','pos','path','act','seenEv','daily','kills','elites','merit0','cleared1','unlockedAsc'];
const CSHARED=['kind','foes','turn','els','info','poisonKill','phase'];
const NUM=['壱','弐','参','肆'];
function linkTo(o,keys,src){
  keys.forEach(k=>{delete o[k];Object.defineProperty(o,k,{get:()=>src()[k],set:v=>{src()[k]=v},enumerable:false,configurable:true})});
  return o;
}
const linkPl=pl=>linkTo(pl,SHARED,()=>RUN);
const linkPc=pc=>linkTo(pc,CSHARED,()=>CB);
function setActive(pl){P=pl;C=pl&&pl.pc||null}
const coop=()=>PL.length>1;
const alive=pl=>pl.hp>0;
// 通信の協力では、主人公の名の代わりに各自の名前（pl.nick）を出す
const plName=pl=>(coop()?NUM[PL.indexOf(pl)]+'・':'')+(pl.nick||CHARS[pl.ch||'onmyoji'].n);
function endCombat(){CB=null;PL.forEach(pl=>{pl.pc=null});C=null}
function forAll(fn){const cur=P;PL.forEach(pl=>{setActive(pl);fn(pl)});setActive(cur)}

/* 1人ずつ順に受け取る場面（報酬・出立の儀・焚き火・出来事・札選び）
   通信の協力では「同時に」（par）：各自が自分の分を自分の画面で選び、全員が終えたら先へ進む。
   s.i はそのとき操作している人（各端末の見せ方で変わるので、状態の比べには入れない）、s.done[人] は終えたかどうか、s.res[人] は出来事の結果 */
function startSeq(type,data){
  RUN.seq={type,i:0,...data};
  if(NET.inRun&&coop()){
    const s=RUN.seq;s.par=1;s.done=PL.map(()=>false);s.res={};
    // 報酬の金・御守・霊薬は、始めに全員分を受け取っておく（画面を開く順で状態が変わらないように）
    if(type==='reward'){const cur=P;PL.forEach((pl,i)=>{setActive(pl);applyReward(s.list[i])});setActive(cur)}
    setActive(PL[0]);netSeqRender(NET.viewSeat);return;
  }
  setActive(PL[0]);openSeq();
}
function openSeq(){
  const s=RUN.seq;
  // 同時に選ぶときは、すでに選んだ人の結果をそのまま出す
  if(s.par&&s.res&&s.res[s.i]){
    if(s.type==='boon')openBoon(s.opts[s.i],true);else openEvent(s.ev,true);
    showEvRes(s.res[s.i]);renderHUD();return;
  }
  if(s.type==='reward')openReward(s.list[s.i]);
  else if(s.type==='boon')openBoon(s.opts[s.i]);
  else if(s.type==='rest')openRest();
  else if(s.type==='event')openEvent(s.ev);
  else if(s.type==='pick')openPick();
  renderHUD();
}
function proceed(){
  const s=RUN&&RUN.seq;
  if(s&&s.par){
    s.done[s.i]=true;
    const left=s.done.findIndex(d=>!d);
    if(left>=0){
      if(NET.inRun)netSeqRender(NET.viewSeat);   // 自分の画面：まだなら自分の分、終えていれば仲間を待つ
      else{s.i=left;setActive(PL[left]);openSeq()} // 通信が切れて1台に戻ったら、残りの人を順に
      return;
    }
  }else if(s&&s.i<PL.length-1){s.i++;setActive(PL[s.i]);openSeq();return}
  if(RUN)RUN.seq=null;
  setActive(PL[0]);toMap();
}
const whoHTML=()=>coop()&&!(RUN&&RUN.seq&&RUN.seq.par)?`<p class="who">${faceHTML(faceKey(P))}${plName(P)}の番</p>`:'';
function openPick(){
  const s=RUN.seq;show('event');curEv='pick';
  const b=$('eventBody');
  b.innerHTML=`<h2>札を選ぶ</h2>${whoHTML()}<p class="lead">${s.text}</p>`;
  cardChoice(b,s.list[s.i],'選ばずに進む');
  b.scrollTop=0;renderHUD();save('pick');
}

/* 投票：全員が1票ずつ入れ、多数決。同票なら抽選。
   決まるまでは「ひとつ戻す」で直前の票を取り消し、その人が選び直せる。
   全員が同じものを選べばすぐ決まる。票が割れたときは、そろったところで「これで決める」を押して決める（それまでは戻して選び直せる） */
function voter(){return PL.findIndex((pl,i)=>!(i in RUN.vote.votes))}
function voteTally(){
  const cnt={};Object.values(RUN.vote.votes).forEach(o=>{cnt[o]=(cnt[o]||0)+1});
  const max=Math.max(...Object.values(cnt));
  return {cnt,top:Object.keys(cnt).filter(k=>cnt[k]===max)};
}
// 1票入れる。そろって一致していれば決まり（{win,tie}）、そろって割れていれば決める前の確かめ（{wait:1}）、まだそろっていなければ null
// 通信の協力では、順番なしで各自が自分の票を入れる（入れ直せる）。NET.actSeat はいま押した人
const netVote=()=>NET.inRun&&coop()&&NET.actSeat!=null;
function castVote(opt){
  if(netVote()){
    RUN.vote.votes[NET.actSeat]=String(opt);
    if(voter()>=0)return null;
    return Object.keys(voteTally().cnt).length>1?{wait:1}:finishVote();
  }
  if(voter()<0)return {wait:1};
  RUN.vote.votes[voter()]=String(opt);
  if(voter()>=0)return null;
  return Object.keys(voteTally().cnt).length>1?{wait:1}:finishVote();
}
function finishVote(){
  const {top}=voteTally();RUN.vote=null;
  return {win:top.length>1?pick(top):top[0],tie:top.length>1};
}
// 直前の票を取り消す（票は壱から順に入るので、いちばん後ろの人の票）
function undoVote(){
  if(netVote()){if(RUN.vote&&NET.actSeat in RUN.vote.votes){delete RUN.vote.votes[NET.actSeat];return true}return false}
  const ks=RUN.vote?Object.keys(RUN.vote.votes).map(Number):[];if(!ks.length)return false;
  delete RUN.vote.votes[Math.max(...ks)];return true;
}
const voteCount=()=>RUN.vote?Object.keys(RUN.vote.votes).length:0;
// 票がそろって割れているときの見出し
function voteSplitText(){
  const {top}=voteTally();
  return top.length>1?'票が割れた。このままだと同票のものから抽選になる':'票が割れた。このままだと多数決で決まる';
}
function voteChips(opt){
  return RUN.vote?Object.entries(RUN.vote.votes).filter(([,o])=>o===String(opt)).map(([i])=>`<span class="vchip">${faceHTML(PL[i].ch)}</span>`).join(''):'';
}
// 選択肢の一覧で投票する。決まったら onDecide(番号)
function voteList(b,key,items,onDecide,onSave){
  if(!RUN.vote||RUN.vote.key!==key)RUN.vote={key,votes:{}};
  const wrap=mkEl('div','vlist'),ctl=mkEl('div','vctl');b.appendChild(wrap);b.appendChild(ctl);
  const decide=r=>{wrap.remove();ctl.remove();if(coop())toast(`投票で決まった${r.tie?'（同票のため抽選）':''}`);onDecide(+r.win)};
  const draw=()=>{
    const v=voter(),ready=coop()&&v<0,net=NET.inRun&&coop();
    wrap.innerHTML=coop()?(ready?`<p class="who">${voteSplitText()}${net?'（選び直すなら、ほかの選択肢をタップ）':''}</p>`:net?`<p class="who">みんなで投票（まだ：${PL.filter((pl,i)=>!(i in RUN.vote.votes)).map(plName).join('、')}）</p>`:`<p class="who">${faceHTML(PL[v].ch)}${plName(PL[v])}の投票</p>`):'';
    items.forEach((it,idx)=>{
      const ob=mkEl('button',it.cls,it.html+(coop()?`<span class="vchips">${voteChips(idx)}</span>`:''));
      if(ready)ob.classList.add('vwait');
      ob.onclick=()=>{
        if(voter()<0&&!netVote()){toast('票はそろっている。選び直すなら「ひとつ戻す」');return}
        const r=castVote(idx);
        if(r&&!r.wait)decide(r);
        else{draw();if(onSave)onSave()}
      };
      wrap.appendChild(ob);
    });
    ctl.innerHTML='';
    if(!coop()||!voteCount())return;
    if(ready)ctl.appendChild(btn('これで決める','primary',()=>decide(finishVote())));
    if(net){ctl.appendChild(btn('自分の票を取り消す','',()=>{undoVote();draw();if(onSave)onSave()}));return}
    const last=PL[Math.max(...Object.keys(RUN.vote.votes).map(Number))];
    ctl.appendChild(btn(`ひとつ戻す（${plName(last)}が選び直す）`,'',()=>{undoVote();draw();if(onSave)onSave()}));
  };
  draw();
}
