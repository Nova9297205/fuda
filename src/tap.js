/* ---------- 決める前の確かめ（誤タップ防止） ----------
   道・出来事や投票の選択肢・札や報酬の受け取り・焚き火・茶屋の買い物は、1回目のタップで「選んだ」印だけをつけ、
   同じものをもう一度タップしたら決まる。ほかをタップすれば選び直し。設定「決める前の確かめ」で切れる。
   （通信の協力では、決まったタップだけが仲間に送られる。この仕掛けは通信の仕掛けより先に動く） */
// 既定は「する」。自動の確認（window.__NOFIRST をつけて動かす試験）では切っておく
if(OPT.tap2==null)OPT.tap2=window.__NOFIRST?0:1;
const TAP2_SEL=['#mapNodes .node.reach','#eventBody .opt:not([disabled])','#eventBody .vlist button:not([disabled])','#eventBody .cell','#rewardBody .cell','#rewardBody .rrow button','#rewardBody .btn','#restBody .svc:not([disabled])','#shopBody .cell:not(.poor):not(.sold)','#shCells .cell'].join(',');
let TAP2=null;
function tap2Clear(){if(TAP2){TAP2.el.classList.remove('armed');const t=TAP2.el.querySelector(':scope > .armtag');if(t)t.remove();TAP2=null}}
document.addEventListener('click',e=>{
  if(!e.isTrusted||e.defaultPrevented||!OPT.tap2)return;
  const el=e.target.closest(TAP2_SEL);
  if(!el){tap2Clear();return}
  if(TAP2&&TAP2.el===el&&Date.now()-TAP2.t<6000&&document.contains(el)){tap2Clear();return} // 2回目：そのまま決める
  // 1回目：印をつけるだけ
  e.preventDefault();e.stopImmediatePropagation();
  tap2Clear();
  TAP2={el,t:Date.now()};el.classList.add('armed');
  const tag=mkEl('span','armtag','もう一度タップで決定');el.appendChild(tag);
  // 画面の端からはみ出すときは、内側に寄せる
  {const r=tag.getBoundingClientRect(),over=r.right-(innerWidth-6),under=6-r.left;
   if(over>0)tag.style.transform=`translateX(calc(-50% - ${over}px))`;else if(under>0)tag.style.transform=`translateX(calc(-50% + ${under}px))`}
  SFX.play&&SFX.play('tap');
},true);
// 画面が描き直されたら、印は消える（古い印に2回目が入らないように）
setInterval(()=>{if(TAP2&&(!document.contains(TAP2.el)||Date.now()-TAP2.t>6000))tap2Clear()},500);
