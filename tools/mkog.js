// 共有したときに出るカードの絵（web/og.jpg のもと、1200×630）。dist を http://localhost:8766/ で開いた状態で node tools/mkog.js 出力.png。表題画面から操作の部品を外し、題字と一言を大きく置く
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:630}});
 await p.goto('http://localhost:8766/');await p.waitForTimeout(3000);
 await p.addStyleTag({content:`.t-corner,#dailyBtn,#wishBtn,.tbtns,p.tlead{display:none!important}
  .t-head{position:fixed!important;left:120px!important;top:150px!important;transform:scale(2.3);transform-origin:left top;margin:0!important}
  #ogcopy{position:fixed;right:110px;top:150px;writing-mode:vertical-rl;font-family:"Yuji Syuku",serif;color:#231b14;font-size:44px;line-height:1.5;letter-spacing:.12em;text-shadow:0 0 18px #efe3c8,0 0 8px #efe3c8}
  #ogcopy small{display:block;font-size:24px;color:#b93822;letter-spacing:.2em;margin-right:14px}`});
 await p.evaluate(()=>{const d=document.createElement('div');d.id='ogcopy';d.innerHTML='妖怪の山を<br>札で越えていく<small>和風デッキ構築ローグライク</small>';document.body.appendChild(d)});
 await p.waitForTimeout(600);await p.screenshot({path:process.argv[2]});await b.close()})();
