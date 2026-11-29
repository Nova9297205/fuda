
/* ---------- 主人公 ---------- */
Object.assign(ST,{
  ikki:{n:'騎',c:'s-str',d:'ターン開始時、力がこの値だけ増える'},
  norito:{n:'祝',c:'s-poi',d:'妖怪の手番のあと守りが残っていれば、この値だけ体力を回復する'},
  ama:{n:'照',c:'s-str',d:'守りを得るたび、ランダムな敵にこの値のダメージ'},
  tenshou:{n:'将',c:'s-str',d:'ターン開始時、式がこの値だけ増える'}
});
// ch のついた札は、その主人公の旅でだけ報酬や茶屋に出る
Object.assign(CARDS,{
  iai:{g:'居',n:'居合',t:'a',r:'c',ch:'samurai',c:1,tg:'e',v:[7,5],u:[9,6],d:'{0}ダメージ。このターン最初に使うと+{1}。',sh:'撃{0} 初+{1}',fx:(v,T)=>hit(T,v[0]+(C.played===0?v[1]:0))},
  kesa:{g:'袈',n:'袈裟斬り',t:'a',r:'c',ch:'samurai',c:2,tg:'all',v:[8,1],u:[11,1],d:'敵全体に{0}ダメージ。脆{1}を与える。',sh:'全{0} 脆{1}',fx:v=>{hitAll(v[0]);foes().forEach(e=>apply(e,'vuln',v[1]))}},
  seriai:{g:'迫',n:'鍔迫り合い',t:'s',r:'c',ch:'samurai',c:1,tg:'s',v:[5,4,4],u:[7,6,5],d:'守り{0}を得る。次に使う攻撃のダメージ+{1}。中段の構えなら、さらに守り{2}。',sh:'守{0} 次撃+{1}',fx:v=>{gainBlock(v[0]);if(isSam()&&kamaeOf(P)==='chu')gainBlock(v[2]);C.nextAtk=(C.nextAtk||0)+v[1]}},
  tsubame:{g:'燕',n:'燕返し',t:'a',r:'u',ch:'samurai',c:1,tg:'e',v:[4],u:[5],d:'{0}ダメージを2回。脆のある敵には3回。',sh:'撃{0}×2〜3',fx:(v,T)=>{const n=T&&T.st.vuln?3:2;for(let i=0;i<n;i++)hit(T,v[0])}},
  ikki:{g:'騎',n:'一騎当千',t:'p',r:'r',ch:'samurai',c:3,cu:2,tg:'s',v:[2],u:[2],d:'毎ターン開始時、力+{0}。',sh:'毎手 力+{0}',fx:v=>{addSt(P,'ikki',v[0]);pop(P,'騎+'+v[0],'buf')}},
  harae:{g:'串',n:'祓串',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[4,1],u:[6,1],d:'守り{0}を得る。敵全体に弱{1}を与える。',sh:'守{0} 全弱{1}',fx:v=>{gainBlock(v[0]);foes().forEach(e=>apply(e,'weak',v[1]))}},
  jouka:{g:'浄',n:'浄化',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[8],u:[11],d:'自分の弱・脆・毒をすべて消す。守り{0}を得る。',sh:'浄 守{0}',fx:v=>{['weak','vuln','poison'].forEach(k=>delete P.st[k]);gainBlock(v[0])}},
  kamui:{g:'威',n:'神威',t:'a',r:'c',ch:'miko',c:1,cu:0,tg:'all',v:[],u:[],d:'いまの守りの半分のダメージを敵全体に与える。',sh:'全=守÷2',fx:()=>hitAll(Math.floor(P.block/2))},
  norito:{g:'祝',n:'祝詞',t:'p',r:'u',ch:'miko',c:1,tg:'s',v:[2],u:[3],d:'妖怪の手番のあと守りが残っていれば、体力を{0}回復する。',sh:'残守で癒{0}',fx:v=>{addSt(P,'norito',v[0]);pop(P,'祝+'+v[0],'buf')}},
  amaterasu:{g:'照',n:'天照',t:'p',r:'r',ch:'miko',c:2,tg:'s',v:[3],u:[4],d:'守りを得るたび、ランダムな敵に{0}ダメージ。',sh:'守る毎 照{0}',fx:v=>{addSt(P,'ama',v[0]);pop(P,'照+'+v[0],'buf')}},
  // 陰陽師：式神を育てる・占いで札を選ぶ・一行を癒やす（kw の状態は、札を選んだとき説明を添える）
  katashiro:{g:'形',n:'形代',t:'s',r:'c',ch:'onmyoji',c:1,tg:'s',kw:['shiki'],v:[4,1],u:[6,2],d:'守り{0}を得る。式+{1}（毎ターン終了時に敵を撃つ）。',sh:'守{0} 式+{1}',fx:v=>{gainBlock(v[0]);addSt(P,'shiki',v[1]);pop(P,'式+'+v[1],'buf')}},
  kyuukyuu:{g:'急',n:'急急如律令',t:'a',r:'c',ch:'onmyoji',c:1,tg:'e',kw:['shiki'],v:[6],u:[9],d:'{0}ダメージ。式があれば、同じ敵に式の値のダメージを追加。',sh:'撃{0}+式',fx:(v,T)=>{T=T&&T.hp>0?T:foes()[0];hit(T,v[0]);if(P.st.shiki&&T&&T.hp>0)zap(T,P.st.shiki)}},
  bokusen:{g:'卜',n:'卜占',t:'s',r:'c',ch:'onmyoji',c:0,tg:'s',v:[3],u:[5],d:'山札の上から{0}枚を見て、1枚を手札に加える。残りは捨て札へ。',sh:'見{0} 選1',fx:v=>{
    const me=C;
    if(me.draw.length<v[0]&&me.disc.length){me.draw=[...shuffle(me.disc),...me.draw];me.disc=[];onReshuffle()}
    const top=me.draw.slice(-v[0]).reverse();
    if(!top.length){toast('山札に札がない');return}
    openSheet({title:`山札の上から${top.length}枚`,note:'手札に加える札を1枚選ぶ。残りは捨て札へ（やめると山札に戻す）',cards:top,onPick:c=>{
      me.draw=me.draw.filter(x=>!top.includes(x));
      (me.hand.length<10?me.hand:me.disc).push(c);
      me.disc.push(...top.filter(x=>x!==c));
      if(C===me)render();save('combat');
    }});
  }},
  taizan:{g:'泰',n:'泰山府君祭',t:'s',r:'u',ch:'onmyoji',c:1,tg:'s',ex:1,v:[8],u:[11],d:'自分と仲間の体力を{0}回復する。倒れた仲間も起き上がり、この手番から戦いに戻る。消滅。',sh:'皆癒{0} 蘇',fx:v=>{
    // 操作中の人を切り替えずに回復する（回復の数字がそれぞれの名前の札に出るように）
    PL.forEach(pl=>{
      if(pl.down||pl.hp<=0){
        pl.down=0;pl.hp=0;
        // 起き上がった人には、この手番の分の気と手札を配る（守りなしで妖怪の番を迎えないように）
        const pc=pl.pc;
        if(pc){const cur=P;pc.done=false;pc.energy=3;pc.played=0;pc.atkN=0;pc.sklN=0;pl.block=0;setActive(pl);draw(5);setActive(cur)}
        toast(`${plName(pl)}が起き上がった。この手番から戦いに戻る`);
      }
      const h=Math.min(v[0],pl.max-pl.hp);if(h>0){pl.hp+=h;pop(pl,'+'+h,'heal')}
    });
  }},
  tenshou:{g:'将',n:'十二天将',t:'p',r:'r',ch:'onmyoji',c:3,cu:2,tg:'s',kw:['shiki'],v:[2],u:[2],d:'毎ターン開始時、式+{0}（式：毎ターン終了時に敵を撃つ）。',sh:'毎手 式+{0}',fx:v=>{addSt(P,'tenshou',v[0]);pop(P,'将+'+v[0],'buf')}}
});
Object.assign(RELICS,{
  tsuba:{g:'鍔',n:'名刀の鍔',d:'攻撃の札を使うたび、守り1を得る。',start:1},
  sakaki:{g:'榊',n:'榊',d:'毎ターン開始時、守り2を得る。',start:1}
});
const CHARS={
  onmyoji:{n:'陰陽師',g:'陰',hp:72,relic:'magatama',deck:['zan','zan','zan','zan','zan','mamori','mamori','mamori','katashiro','rai'],d:'式神を育てて戦う。札の五行を相生の順（木→火→土→金→水）に出すと強まり、巡りが一周すると式神が増える。専用の札は形代・五行符・十二天将など。'},
  samurai:{n:'侍',g:'侍',hp:80,relic:'tsuba',deck:['zan','zan','zan','zan','zan','mamori','mamori','mamori','mamori','iai'],d:'攻撃を重ねて押し切る。上段・中段・下段の「構え」を毎ターン選べる。専用の札は居合・兜割り・一騎当千など。'},
  miko:{n:'巫女',g:'巫',hp:60,relic:'sakaki',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','mamori','harae'],d:'守りで耐えて祓う。技の札で「神楽」がたまり、満ちると「神降ろし」で守りを敵全体へのダメージに変える。専用の札は神威・神楽舞・天照など。'}
};
const chOf=()=>CHARS[(P&&P.ch)||'onmyoji'];
// 巫女は守りで耐える分かりやすい主人公なので、最初から選べる（段階1で解放の条件を外した）
TITLES.push(['yomi','黄泉帰り','黄泉の主を祓う'],['allchars','三人三様','すべての主人公で踏破する']);

// 一行の編成：人数（1〜4人）と、それぞれの主人公を選ぶ。
// 上に掛け軸の大きな絵（切り替えると墨のにじみで現れる）、その下に主人公の一覧と説明。出立は別のボタンで決める
let PARTY=store.get('party',{n:1,slots:['samurai'],cur:0});
let CVIEW=null;// 掛け軸に出している主人公（まだ解放していない主人公も眺められる）
function openChars(){
  // 開くたびに、掛け軸の絵は墨のにじみから見せる
  if($('s-char').hidden){show('char');CVIEW=null;KAKE.id=null}
  const n=PARTY.n;
  PARTY.slots=PARTY.slots.slice(0,n).map(c=>c&&CHARS[c]&&isOpen('char',c)?c:null);
  while(PARTY.slots.length<n)PARTY.slots.push(null);
  if(PARTY.cur>=n)PARTY.cur=0;
  if(!CVIEW||!CHARS[CVIEW])CVIEW=PARTY.slots[PARTY.cur]||PARTY.slots.find(x=>x)||'samurai';
  const id=CVIEW,c=CHARS[id],ok=isOpen('char',id),S=styleOf(id),R=RELICS[styleRelic(id,S)],lv=mLv(id),mb=masteryBar(id),hp=c.hp+(S.hp||0);
  const b=$('charBody'),top=b.scrollTop,old=b.querySelector('.cstrip'),sx=old?old.scrollLeft:null;
  b.innerHTML=`<h2>${n>1?'一行を組む':'主人公を選ぶ'}</h2>`;
  // 人数は説明の下に小さく置く（はじめての人は1人のまま進めばよい）
  const cnt=mkEl('div','pcount');cnt.setAttribute('aria-label','人数');
  cnt.appendChild(mkEl('span','pcl','人数<small>1台で4人まで</small>'));
  [1,2,3,4].forEach(k=>{const x=mkEl('button',k===n?'on':'',k+'人');x.setAttribute('aria-pressed',String(k===n));x.onclick=()=>{PARTY.n=k;openChars()};cnt.appendChild(x)});
  if(n>1){
    const sl=mkEl('div','slots');
    PARTY.slots.forEach((ch,i)=>{
      const x=mkEl('button','slot'+(i===PARTY.cur?' cur':''),`<b>${ch?faceHTML(ch):'？'}</b><span>${NUM[i]}${ch?'・'+CHARS[ch].n:''}</span>`);
      x.onclick=()=>{PARTY.cur=i;if(ch)CVIEW=ch;openChars()};sl.appendChild(x);
    });
    b.appendChild(sl);
    b.appendChild(mkEl('p','who',`${NUM[PARTY.cur]}の主人公を選ぶ`));
  }
  // 掛け軸：同じ要素を使い回す（同じ主人公なら絵は描き直さない）
  b.appendChild(kakeEl());
  // 主人公の一覧（横に流せる）。協力プレイでは、誰がどの主人公かを番号で添える
  const strip=mkEl('nav','cstrip');strip.setAttribute('aria-label','主人公');
  Object.entries(CHARS).forEach(([k,ch])=>{
    const open=isOpen('char',k),nums=n>1?PARTY.slots.map((x,i)=>x===k?NUM[i]:'').join(''):'';
    const x=mkEl('button','ch'+(open?'':' lock'),`${faceHTML(k)}<span>${ch.n}</span>${nums?`<em>${nums}</em>`:''}`);
    x.dataset.id=k;x.setAttribute('aria-pressed',String(k===id));x.setAttribute('aria-label',ch.n+(open?'':'（まだ選べない）'));
    x.onclick=()=>pickChar(k);strip.appendChild(x);
  });
  b.appendChild(strip);
  // 説明（どんな主人公かを先に）
  const info=mkEl('div','cinfo'+(ok?'':' lock'),
    `<p class="cdiff">むずかしさ <b>${diffStars(id)}</b>${DIFF[id]===1&&id==='samurai'?'<span>はじめての人におすすめ</span>':''}</p>`+
    `<p class="cd">${c.d}</p>`+(HERO_LINE[id]&&ok?`<p class="cq">「${HERO_LINE[id].go}」</p>`:'')+
    `<p class="cs">体力 ${hp} ・ 御守「${R.n}」${ok&&ascTop()>=1?` ・ 修羅${Math.min(ASC_SEL,ascMax(id))}で出立（${ascMax(id)}まで）`:''}</p>`+
    (ok?`<p class="mlv${lv>=10?' kaiden':''}">修行 ${lv}段<i style="--p:${mb.p.toFixed(0)}%"></i></p><p class="crel">${R.d}</p>`:`<p class="cun">功徳 ${LOCK['char:'+id]} で解放（いまの功徳 ${META.merit}）</p>`));
  b.appendChild(info);
  // 流派の切り替え（修行で解放）
  if(ok&&(STYLES[id]||[]).length>1){
    const row=mkEl('div','styles');
    STYLES[id].forEach(st=>{
      const open=lv>=(st.lv||1),x=mkEl('button',(st.id===S.id?'on':'')+(open?'':' lock'),open?`${st.n}<small>${st.d}</small>`:`${st.n}<small>修行${st.lv}段で解放</small>`);
      x.setAttribute('aria-pressed',st.id===S.id);
      if(open)x.onclick=()=>{META.style[id]=st.id;saveMeta();openChars()};else x.disabled=true;
      row.appendChild(x);
    });
    b.appendChild(row);
  }
  b.appendChild(cnt);
  // 出立（下に貼りつけて、いつでも押せるように）
  const foot=mkEl('div','cfoot');
  foot.appendChild(btn('戻る','',title));
  if(n>1)foot.appendChild(btn('この一行で出立する','primary',()=>{
    if(PARTY.slots.some(x=>!x)){toast('全員の主人公を選んでほしい');return}
    store.set('party',PARTY);newRun({party:[...PARTY.slots]});
  }));
  else{
    const go=btn(ok?'この主人公で出立':'まだ選べない','primary',()=>{if(!isOpen('char',id))return;PARTY.slots=[id];store.set('party',PARTY);newRun({party:[id]})});
    go.disabled=!ok;foot.appendChild(go);
  }
  b.appendChild(foot);
  // 掛け軸の大きさ：はじめの画面に一覧と出立のボタンまで収まるように、残りの高さから決める
  const kart=KAKE.el.querySelector('.kart'),br=b.getBoundingClientRect(),kt=KAKE.el.getBoundingClientRect().top-br.top+b.scrollTop;
  // 説明の書き出し（むずかしさと人物の説明）までが、出立のボタンに隠れずに見えるように
  const cdEl=info.querySelector('.cd'),infoTop=cdEl?cdEl.offsetTop+cdEl.offsetHeight-info.offsetTop+14:info.offsetHeight;
  const room=b.clientHeight-kt-31-16-10-strip.offsetHeight-foot.offsetHeight-Math.min(info.offsetHeight,infoTop)-14;
  const kw=Math.round(Math.min(Math.max(110,Math.min(420,room))*.75,innerWidth-66));
  kart.style.width=kw+'px';kart.style.setProperty('--kw',kw+'px');
  b.scrollTop=top;
  // 一覧の位置：前の位置を保ち、初めて開いたときは選んでいる主人公が見えるように
  const on=strip.querySelector('[aria-pressed="true"]');
  if(sx!=null)strip.scrollLeft=sx;else if(on)strip.scrollLeft=Math.max(0,on.offsetLeft-strip.clientWidth/2+on.offsetWidth/2);
  kakeShow(id,{name:c.n,sty:S.n||'',hp:'体力 '+hp,lock:ok?'':`功徳 ${LOCK['char:'+id]} で解放`});
}
// 一覧で主人公を選ぶ：解放していれば今の枠に入れる（協力プレイでは次の空き枠へ進む）。まだなら眺めるだけ
function pickChar(k){
  if(isOpen('char',k)){
    if(PARTY.n===1)PARTY.slots=[k];
    else{PARTY.slots[PARTY.cur]=k;const nx=PARTY.slots.findIndex(x=>!x);if(nx>=0)PARTY.cur=nx}
    store.set('party',PARTY);
  }
  CVIEW=k;openChars();
}

/* ---------- 第二の山（黄泉比良坂） ---------- */
const elitePool=()=>P.act>=3?[...ENC.elite,...ENC2.elite]:P.act===2?ENC2.elite:ENC.elite;
// 第一の山を越えた記録は一度だけ付ける（引き返しても、先へ進んでも）
function clearAct1(){
  if(P.cleared1)return;P.cleared1=1;
  const up=ascUnlock();
  rec.wins++;rec.best=Math.max(rec.best,FLOORS);store.set('rec',rec);P.unlockedAsc=up.length?up.map(c=>CHARS[c].n).join('・'):0;
  achieve('clear');if(ASC>=3)achieve('asc3');if(ASC>=10)achieve('asc10');
  PL.forEach(pl=>stamp('c1:'+pl.ch));if(ASC>=5)stamp('asc5');if(ASC>=10)stamp('asc10');if(CB&&CB.poisonKill)achieve('venom');
  if(P.deck.length<=12)achieve('lean');if(P.deck.length>=35)achieve('hoard');if(!P.rests)achieve('sleepless');
  if(P.deck.filter(c=>c.id==='tatari').length>=3)achieve('cursed');if(rec.wins>=10)achieve('master');
  const cw=META.charWins=META.charWins||{},k=P.ch||'onmyoji';cw[k]=(cw[k]||0)+1;
  if(Object.keys(CHARS).every(c=>cw[c]))achieve('allchars');
  saveMeta();
}
function actClear(){
  clearAct1();endCombat();curEv='summit';
  show('event');FX.setMood('dawn');BGM.scene('kachi');
  const b=$('eventBody');
  b.innerHTML=`<div class="evg" aria-hidden="true">頂</div><h2>山頂</h2><p class="lead">山の主を祓った。山頂の向こうに、黄泉へ下る坂が口を開けている。</p>`;
  b.scrollTop=0;renderHUD();save('summit');
  // 先へ進むかどうかは全員で決める（1人なら即決）
  voteList(b,'summit',[
    {cls:'opt risk',html:'<strong>黄泉比良坂へ進む</strong><span>体力を大きく回復し、各自が御守と稀な札を得て第二の山へ。黄泉の妖怪はさらに強い。倒れても第一の山の踏破は記録に残る</span>'},
    {cls:'opt',html:'<strong>ここで旅を終える</strong><span>踏破として旅を終える</span>'}
  ],i=>i===0?toYomi():victory(),()=>save('summit'));
}
function toYomi(){
  P.act=2;P.floor=FLOORS;P.pos=null;P.path=[];
  forAll(()=>{P.hp=Math.min(P.max,P.hp+Math.ceil((P.max-P.hp)*.75))});
  MAP=genMap();
  const list=PL.map(pl=>{setActive(pl);return {title:'黄泉比良坂',lead:'坂の入口の祠で、黄泉を越えるための加護を授かった。',relic:rollRelic(),cards:rollCards(3,false,['r'])}});
  startSeq('reward',{list});
}

/* ---------- 宝箱：協力プレイでは3つの宝から投票で1つ選び、全員が受け取る ---------- */
function openChest(){
  if(!coop()){
    // 奇魂をまだ持っていなければ、御守と奇魂のどちらかを選ぶ
    const r=rollRelic(),key=!(RUN.keys&&RUN.keys.kushi);
    startSeq('reward',{list:[{title:'宝箱',lead:'祠の陰に古い箱が置かれていた。',gold:15+rnd(16),relic:key?null:r,relicHeld:key?r:null,keyChoice:key?1:0}]});return;
  }
  if(!RUN.chest){
    const pool=shuffle(Object.keys(RELICS).filter(k=>isOpen('relic',k)&&!RELICS[k].start&&!RELICS[k].ch&&!PL.every(pl=>pl.relics.includes(k))));
    RUN.chest={opts:pool.slice(0,3),gold:15+rnd(16)};
  }
  const ch=RUN.chest;curEv='chest';show('event');
  const b=$('eventBody');
  b.innerHTML=`<div class="evg" aria-hidden="true">宝</div><h2>宝箱</h2><p class="lead">古い箱の中に宝が${ch.opts.length}つ。みんなで1つを選ぶと、全員が同じ宝を受け取る。すでに持っている人は代わりに金+50。</p>`;
  b.scrollTop=0;renderHUD();save('chest');
  const done=r=>{
    RUN.chest=null;const t=[];
    forAll(pl=>{P.gold+=ch.gold;if(!r)return;if(has(r)){P.gold+=50;t.push(`${plName(pl)}は金+50`)}else gainRelic(r)});
    evResult((r?`${RELICS[r].n}を全員が受け取った。<br><small>${RELICS[r].d}</small><br>`:'')+`全員 金+${ch.gold}。`+(t.length?'<br>'+t.join('、'):''));
  };
  if(!ch.opts.length){done(null);return}
  const items=ch.opts.map(r=>({cls:'svc',html:`<span class="big">${RELICS[r].g}</span><div><strong>${RELICS[r].n}</strong><span>${RELICS[r].d}</span></div>`})),key=!(RUN.keys&&RUN.keys.kushi);
  if(key)items.push({cls:'svc',html:'<span class="big">奇</span><div><strong>奇魂</strong><span>御守の代わりに、三つの御霊の一つを受け取る</span></div>'});
  voteList(b,'chest',items,i=>{if(i>=ch.opts.length){gainKey('kushi');done(null)}else done(ch.opts[i])},()=>save('chest'));
}
