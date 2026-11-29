
/* ---------- 解放で増える札・御守・霊薬・出来事 ---------- */
Object.assign(ST,{
  dex:{n:'杵',c:'s-arm',d:'守りを得るたび、この値だけ多く得る'},
  raijin:{n:'轟',c:'s-str',d:'攻撃の札を使うたび、ランダムな敵にこの値のダメージ'}
});
Object.assign(CARDS,{
  kuji:{old:1,g:'九',n:'九字切り',t:'a',r:'c',c:1,tg:'e',v:[5,4],u:[7,5],d:'{0}ダメージ。このターン使った技1枚につき+{1}。',sh:'撃{0}+{1}/技',fx:(v,T)=>hit(T,v[0]+v[1]*C.sklN)},
  mikiri:{g:'見',n:'見切り',t:'s',r:'c',c:1,tg:'s',v:[5,4],u:[7,6],d:'守り{0}を得る。攻撃してくる敵がいれば、さらに{1}。',sh:'守{0}+{1}',fx:v=>gainBlock(v[0]+(foes().some(e=>e.move&&e.move.atk!=null)?v[1]:0))},
  sakura:{g:'桜',n:'乱れ桜',t:'a',r:'u',c:2,tg:'all',v:[4,2],u:[5,3],d:'敵全体に{0}ダメージを{1}回。',sh:'全{0}×{1}',fx:v=>{for(let i=0;i<v[1];i++)hitAll(v[0])}},
  kagenui:{g:'縫',n:'影縫い',t:'s',r:'u',c:1,cu:0,tg:'e',ex:1,v:[],u:[],d:'敵1体の次の行動を止める。消滅。',sh:'行動停止',fx:(v,T)=>{if(T&&T.hp>0){T.move={n:'影縫い',stun:1};pop(T,'縫','deb')}}},
  kagura:{old:1,g:'楽',n:'神楽舞',t:'s',r:'u',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'手札の札をすべて、この戦闘のあいだ鍛える。消滅。',sh:'手札を鍛',fx:()=>{C.hand.forEach(c=>{if(def(c).t!=='x')c.up=true});pop(P,'鍛','buf')}},
  katon:{g:'遁',n:'火遁',t:'a',r:'u',c:1,tg:'all',ex:1,v:[10],u:[14],d:'敵全体に{0}ダメージ。消滅。',sh:'全{0} 消',fx:v=>hitAll(v[0])},
  shorai:{g:'招',n:'招来',t:'s',r:'u',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'山札から好きな札を1枚選んで手札に加える。消滅。',sh:'山札→手札',fx:()=>{if(C.draw.length)openSheet({title:'手札に加える札を選ぶ',cards:C.draw,sort:true,onPick:c=>{C.draw=C.draw.filter(x=>x!==c);(C.hand.length<10?C.hand:C.disc).push(c);render();save('combat')}})}},
  urami:{g:'怨',n:'怨み返し',t:'a',r:'u',c:1,tg:'all',v:[4,6],u:[6,9],d:'敵全体に{0}ダメージ。山札・手札・捨て札の使えない札1枚につき+{1}。',sh:'全{0}+{1}/呪',fx:v=>{const n=[...C.draw,...C.hand,...C.disc].filter(c=>def(c).t==='x').length;hitAll(v[0]+v[1]*n)}},
  kongosho:{g:'杵',n:'金剛杵',t:'p',r:'u',c:1,tg:'s',v:[2],u:[3],d:'守りを得るたび、さらに{0}多く得る。',sh:'守+{0}',fx:v=>{addSt(P,'dex',v[0]);pop(P,'杵+'+v[0],'buf')}},
  keppan:{g:'血',n:'血判',t:'s',r:'r',c:0,tg:'s',ex:1,v:[3],u:[2],d:'体力を{0}失う。気+2。2枚引く。消滅。',sh:'命-{0} 気+2',fx:v=>{P.hp=Math.max(1,P.hp-v[0]);pop(P,'-'+v[0],'dmg');C.energy+=2;draw(2)}},
  raijin:{g:'轟',n:'轟雷',t:'p',r:'r',c:2,cu:1,tg:'s',v:[3],u:[3],d:'攻撃の札を使うたび、ランダムな敵に{0}ダメージ。',sh:'攻撃毎 雷{0}',fx:v=>{addSt(P,'raijin',v[0]);pop(P,'轟+'+v[0],'buf')}}
});
Object.assign(RELICS,{
  sara:{g:'皿',n:'河童の皿',d:'焚き火で鍛えるとき、札を2枚鍛えられる。'},
  uchiwa:{g:'団',n:'天狗の団扇',d:'毎ターン最初に使う攻撃の札のダメージ+4。'},
  mari:{g:'鞠',n:'座敷童子の鞠',d:'茶屋の品がすべて2割引きになる。'},
  yumi:{g:'弓',n:'破魔弓',d:'戦闘開始時、敵全体に5ダメージ。'},
  kiba:{g:'牙',n:'雷獣の牙',d:'自分の手番に敵を倒すたび、気+1。'}
});
Object.assign(POTS,{
  raidama:{g:'雷',n:'雷玉',d:'ランダムな敵に8ダメージを3回。',fx:()=>{for(let i=0;i<3;i++){const f=foes();if(f.length)zap(pick(f),8)}}},
  reisui:{g:'水',n:'霊水',d:'山札・手札・捨て札の使えない札をすべて消滅させる。',fx:()=>{for(const k of ['draw','hand','disc']){const xs=C[k].filter(c=>def(c).t==='x');C[k]=C[k].filter(c=>def(c).t!=='x');xs.forEach(exhaust)}}}
});
EVENTS.push(
  {id:'sumo',g:'撲',t:'河童の相撲',d:'川辺で河童が四股を踏んでいる。「勝ったら宝をやろう」',opts:[
    {l:'相撲をとる',s:'体力-10。半々で河童の皿を得る（負けても金+30）',can:()=>P.hp>10,go:()=>{P.hp-=10;if(R()<.5&&!has('sara')){gainRelic('sara');return `投げ飛ばした。河童が皿を差し出した。<br><small>${RELICS.sara.d}</small>`}P.gold+=30;return '負けたが、健闘をたたえて金を30もらった。'}},
    {l:'きゅうりを渡す',s:'金-20。霊薬を2つ得る',can:()=>P.gold>=20,go:()=>{P.gold-=20;const g=[gainPot(),gainPot()].filter(Boolean).map(k=>POTS[k].n);return g.length?`河童は喜んで${g.join('と')}をくれた。`:'薬袋がいっぱいだった。'}},
    {l:'立ち去る',s:'何も起きない',go:()=>'川の音を背に先へ進んだ。'}]},
  {id:'zashiki',g:'童',t:'座敷童子',d:'古い屋敷の奥で、おかっぱの子が手招きしている。',opts:[
    {l:'一緒に遊ぶ',s:'体力を15回復し、金+30',go:()=>{P.hp=Math.min(P.max,P.hp+15);P.gold+=30;return '日が暮れるまで遊んだ。体が軽い。'}},
    {l:'お菓子をあげる',s:'金-25。稀な札3枚から1枚を選ぶ',can:()=>P.gold>=25,go:()=>{P.gold-=25;return {text:'童子はにっこり笑い、札を広げてみせた。',cards:rollCards(3,false,['r'])}}},
    {l:'そっと戸を閉める',s:'何も起きない',go:()=>'戸を閉めると、屋敷は静まり返った。'}]}
);

/* ---------- 功徳と解放 ---------- */
const META=Object.assign({merit:0,seen:{card:[],relic:[],foe:[],pot:[],event:[]},titles:[],foeKills:{},totalKills:0,runs:0},store.get('meta',{}));
const saveMeta=()=>store.set('meta',META);
const UNLOCKS=[
  {at:60,items:[['card','mikiri'],['card','sakura']]},
  {at:140,items:[['relic','sara'],['relic','uchiwa'],['event','sumo']]},
  {at:250,items:[['card','kagenui'],['card','katon'],['pot','raidama']]},
  {at:390,items:[['perk','boon4'],['relic','mari']]},
  {at:560,items:[['card','shorai'],['card','urami'],['card','kongosho'],['event','zashiki']]},
  {at:760,items:[['relic','yumi'],['relic','kiba'],['pot','reisui']]},
  {at:1000,items:[['card','raijin'],['perk','bag']]}
];
const PERKS={boon4:'出立の儀の選択肢が4つになる',bag:'薬袋が1つ大きくなる'};
const LOCK={};UNLOCKS.forEach(u=>u.items.forEach(([k,id])=>{LOCK[k+':'+id]=u.at}));
const isOpen=(k,id)=>!((k+':'+id) in LOCK)||META.merit>=LOCK[k+':'+id];
const perk=id=>isOpen('perk',id);
// 霊薬を1つ選ぶ。その主人公の専用の霊薬は3割の確率でそちらから
const potPick=()=>{const all=Object.keys(POTS).filter(k=>isOpen('pot',k)),ch=(P&&P.ch)||'onmyoji',own=all.filter(k=>POTS[k].ch===ch),gen=all.filter(k=>!POTS[k].ch);return pick(own.length&&R()<.3?own:gen)};
function seen(k,id){const a=META.seen[k];if(a&&!a.includes(id))a.push(id)}
function itemName([k,id]){
  return k==='card'?`札「${CARDS[id].n}」`:k==='relic'?`御守「${RELICS[id].n}」`:k==='pot'?`霊薬「${POTS[id].n}」`:k==='event'?`出来事「${EVENTS.find(e=>e.id===id).t}」`:k==='char'?`主人公「${CHARS[id].n}」`:PERKS[id];
}
// 旅の終わりに功徳を数える。称号で得た分は旅の始めからの差で出す
function settle(won){
  const t=META.merit-(P.merit0||0);
  const parts=[['到達',Math.min(P.floor,FLOORS*2)*4],['退治',P.kills],['大妖',(P.elites||0)*8],['称号',t]];
  if(won||P.cleared1)parts.push(['踏破',60+ASC*10]);
  if(won&&(RUN.cleared2||P.act===2))parts.push(['黄泉踏破',100+ASC*10]);
  if(RUN.uraDone)parts.push(['根の国',150+ASC*10]);
  if(RUN.endless)parts.push(['無間',Math.max(0,P.floor-FLOORS*2)*5]);
  const gain=parts.reduce((s,p)=>s+(p[0]==='称号'?0:p[1]),0);
  const mastery=masteryGain(won),best=bestCheck();
  META.merit+=gain;META.runs++;saveMeta();
  return {parts,gain:gain+t,newly:UNLOCKS.filter(u=>u.at>(P.merit0||0)&&u.at<=META.merit),mastery,best};
}
function meritHTML(s){
  const next=UNLOCKS.find(u=>u.at>META.merit),prev=[...UNLOCKS].reverse().find(u=>u.at<=META.merit),lo=prev?prev.at:0;
  let h=runSumHTML(s)+masteryHTML(s.mastery)+`<div class="merit"><div class="mrow">${s.parts.filter(p=>p[1]).map(p=>`<span>${p[0]} +${p[1]}</span>`).join('')}</div><div class="mtotal">功徳 +${s.gain}<small>累計 ${META.merit}</small></div>`;
  if(next)h+=`<div class="mbar"><i style="width:${((META.merit-lo)/(next.at-lo)*100).toFixed(1)}%"></i></div><div class="mnext">次の解放まで あと ${next.at-META.merit}</div>`;
  if(s.newly.length)h+=`<div class="unl"><b>解放</b>${s.newly.flatMap(u=>u.items).map(itemName).join('、')}</div>`;
  return h+'</div>';
}

/* ---------- 称号 ---------- */
const TITLES=[
  ['first','初陣','妖怪を初めて退治する'],['elite','大妖殺し','大妖を退治する'],['flawless','無傷の勝利','体力を減らさずに大妖を退治する'],
  ['clear','踏破','山の主を祓う'],['asc3','修羅の道','修羅3以上で踏破する'],['asc10','修羅の極み','修羅10で踏破する'],
  ['venom','毒の道','毒でとどめを刺して山の主を祓う'],['oneshot','一撃必殺','一度の攻撃で50以上のダメージを与える'],['wall','鉄壁','守りを50以上ためる'],
  ['combo','百花繚乱','1ターンに札を10枚使う'],['rich','長者','金を300以上持つ'],['collector','蒐集家','御守を8つ以上持つ'],
  ['lean','少数精鋭','デッキ12枚以下で踏破する'],['hoard','大所帯','デッキ35枚以上で踏破する'],['sleepless','不眠不休','焚き火で一度も休まずに踏破する'],
  ['cursed','祟られ人','祟りを3枚以上持って踏破する'],['apothecary','薬師','1回の旅で霊薬を8回使う'],['hundred','百鬼夜行','妖怪を累計100体退治する'],
  ['master','求道者','累計10回踏破する']
];
function achieve(id){
  if(DRY||META.titles.includes(id))return;
  const t=TITLES.find(x=>x[0]===id);if(!t)return;
  META.titles.push(id);META.merit+=20;saveMeta();
  achQ=achQ.then(()=>FX.banner(`称号「${t[1]}」`,'elite','功徳 +20'));
}
let achQ=Promise.resolve();

/* ---------- 修羅（段階ごとの縛り。下の段もすべて有効） ---------- */
const ASC_RULES=['','大妖が出やすくなる','妖怪の攻撃+1','焚き火の回復が25%に減る','大妖の体力+10%','祟りを1枚持って出立する','体力が1割減った状態で出立する','茶屋の値段が2割上がる','山の主の体力+10%','戦闘で得る金が2割減る','山の主の攻撃+2'];
const asc=n=>ASC>=n;

/* ---------- 図鑑 ---------- */
let dexTab='card';
function openDex(t){
  if(t)dexTab=t;
  dexTab={pot:'relic',title:'stamp',stat:'hist'}[dexTab]||dexTab;
  show('dex');
  $('dexTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===dexTab));
  const next=UNLOCKS.find(u=>u.at>META.merit);
  $('dexMeta').innerHTML=`功徳 <b>${META.merit}</b>`+(next?` ・ 次の解放まで あと ${next.at-META.merit}`:' ・ すべて解放済み')+` ・ 称号 ${META.titles.length}/${TITLES.length}`;
  const b=$('dexBody');b.innerHTML='';b.scrollTop=0;
  // 段階5：図鑑のタブを8つから5つに。御守と霊薬、御朱印と称号、記録と統計は同じタブに続けて並べる
  const parts={relic:['relic','pot'],stamp:['stamp','title'],hist:['hist','stat']}[dexTab]||[dexTab],keep=dexTab;
  parts.forEach((x,i)=>{dexTab=x;if(i)b.appendChild(mkEl('h3','dexpart',DEX_PART[x]));renderDexPart(b)});
  dexTab=keep;
}
const DEX_PART={pot:'霊薬',title:'称号',stat:'統計'};
function renderDexPart(b){
  if(dexTab==='hist'){renderHistory(b);return}
  if(dexTab==='stat'){renderStats(b);return}
  if(dexTab==='stamp'){renderStamps(b);return}
  const lockTxt=(k,id)=>isOpen(k,id)?'まだ出会っていない':`功徳 ${LOCK[k+':'+id]} で解放`;
  if(dexTab==='title'){
    TITLES.forEach(([id,n,d])=>{const got=META.titles.includes(id);b.appendChild(mkEl('div','svc'+(got?'':' dim'),`<span class="big">${got?'称':'・'}</span><div><strong>${n}</strong><span>${d}</span></div>`))});
    return;
  }
  const have=META.seen[dexTab],ids=Object.keys({card:CARDS,relic:RELICS,foe:FOES,pot:POTS}[dexTab]).filter(id=>dexTab!=='card'||!CARDS[id].old||have.includes(id));
  // 授かりの札（山の主の戦いで手に入る札）は共通の札と分けて並べる
  const chOf=id=>CARDS[id].sp?'sp':(CARDS[id].ch||null);
  b.appendChild(mkEl('p','lead',`${ids.filter(i=>have.includes(i)).length} / ${ids.length} 発見`));
  if(dexTab==='card'){
    // 共通の札と、主人公ごとの専用札に分けて並べる
    [['共通の札',null],...Object.keys(CHARS).map(k=>[CHARS[k].n+'の札',k]),['授かりの札（山の主の戦いで手に入る）','sp']].forEach(([label,ch])=>{
      const list=ids.filter(id=>chOf(id)===ch);if(!list.length)return;
      b.appendChild(mkEl('h4','sec',`${label} <small>${list.filter(i=>have.includes(i)).length} / ${list.length}</small>`));
      const g=mkEl('div','cells');
      list.forEach(id=>{
        if(have.includes(id))g.appendChild(cardCell({uid:0,id,up:false},null));
        else g.appendChild(mkEl('div','cell',`<div class="card unk"><span class="gl">？</span></div><span class="nm2">？？？</span><span class="tx">${lockTxt('card',id)}</span>`));
      });
      b.appendChild(g);
    });
    return;
  }
  // 御守と霊薬：共通のものと、主人公ごとのものに分けて並べる
  if(dexTab==='relic'||dexTab==='pot'){
    const D=dexTab==='relic'?RELICS:POTS,w=dexTab==='relic'?'御守':'霊薬';
    [['共通の'+w,null],...Object.keys(CHARS).map(k=>[CHARS[k].n+'の'+w,k])].forEach(([label,ch])=>{
      const list=ids.filter(id=>(D[id].ch||null)===ch);if(!list.length)return;
      b.appendChild(mkEl('h4','sec',`${label} <small>${list.filter(i=>have.includes(i)).length} / ${list.length}</small>`));
      list.forEach(id=>{const ok=have.includes(id),X=D[id];b.appendChild(mkEl('div','svc'+(ok?'':' dim'),`<span class="big">${ok?X.g:'？'}</span><div><strong>${ok?X.n+(X.start?'<em class="rtag">初期</em>':''):'？？？'}</strong><span>${ok?X.d:lockTxt(dexTab,id)}</span></div>`))});
    });
    return;
  }
  ids.forEach(id=>{
    const ok=have.includes(id);let g='？',n='？？？',d=lockTxt(dexTab,id);
    if(ok&&dexTab==='relic'){g=RELICS[id].g;n=RELICS[id].n;d=RELICS[id].d}
    if(ok&&dexTab==='pot'){g=POTS[id].g;n=POTS[id].n;d=POTS[id].d}
    if(ok&&dexTab==='foe'){const F=FOES[id],K=KZ[id];g=F.g;n=F.n;d=`体力 ${F.hp[0]}${F.hp[1]>F.hp[0]?'〜'+F.hp[1]:''}${F.boss?' ・ 山の主':F.elite?' ・ 大妖':''} ・ 退治 ${META.foeKills[id]||0}回`+(FOE_LORE[id]?`<br><i class="lore">${FOE_LORE[id]}</i>`:'')+(K?`<br><b class="kzt">癖〔${K.g}〕${K.n}</b>${kzText(null,id)}`:'')}
    const da=ok&&dexTab==='foe'?dexArtCls(id):'';
    b.appendChild(mkEl('div','svc'+(ok?'':' dim'),`<span class="big${da?' dexart '+da:''}"${da?` role="img" aria-label="${n}"`:''}>${g}</span><div><strong>${n}</strong><span>${d}</span></div>`));
  });
}
