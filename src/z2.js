
/* ---------- 主人公の専用札（各20枚の追加）と、共通札の整理 ----------
   侍：力・連撃・構え（反撃）  巫女：守り・守りを攻めに・祓い・癒しと加護  陰陽師：式神・呪術（毒）・占術 */
Object.assign(ST,{
  counter:{n:'迎',c:'s-vuln',d:'妖怪の手番に攻撃を受けるたび、その妖怪にこの値のダメージ。自分の手番の始めに消える'},
  zanshin:{n:'攻',c:'s-arm',d:'攻防一体。攻撃の札を使うたび、この値の守りを得る'},
  musou:{n:'無',c:'s-str',d:'攻撃の札を使うたび、このターンのみ力がこの値だけ増える'},
  kensei:{n:'聖',c:'s-str',d:'毎ターン、最初に使う攻撃の札の効果が2回発動する'},
  nextB:{n:'備',c:'s-arm',d:'次の手番の始めに、この値の守りを得る'},
  iyashi:{n:'癒',c:'s-poi',d:'妖怪の手番のあと、この値だけ体力を回復し、1減る'},
  buffer:{n:'加護',c:'s-arm',d:'次に受ける攻撃のダメージを0にする（この回数）'},
  bachi:{n:'罰',c:'s-vuln',d:'守りで攻撃を防ぐたび、防いだ分のダメージを相手に返す'},
  chihaya:{n:'千',c:'s-str',d:'技の札を使うたび、敵全体にこの値のダメージ'},
  tokoyo:{n:'常',c:'s-arm',d:'妖怪の攻撃で受けるダメージを、1回ごとにこの値だけ減らす'},
  nextD:{n:'忌',c:'s-ins',d:'次の手番の始めに、この枚数だけ多く引く'},
  tousha:{n:'騰',c:'s-poi',d:'式神が攻撃するたび、その敵にこの値の毒を与える'},
  byakko:{n:'虎',c:'s-arm',d:'式神が攻撃するたび、この値の守りを得る'},
  seimei:{n:'晴',c:'s-str',d:'式神が敵全体を攻撃する'},
  seiryu:{n:'龍',c:'s-str',d:'ターン終了時、式神がこの回数だけ多く攻撃する'}
});
const T1=(T)=>T&&T.hp>0?T:foes()[0];
Object.assign(CARDS,{
  /* ---- 侍 ---- */
  wakizashi:{g:'脇',n:'脇差',t:'a',r:'c',ch:'samurai',c:0,tg:'e',v:[3],u:[4],d:'{0}ダメージを2回。',sh:'撃{0}×2',fx:(v,T)=>{hit(T,v[0]);hit(T,v[0])}},
  mushaburui:{g:'震',n:'武者震い',t:'s',r:'c',ch:'samurai',c:1,tg:'s',v:[8,2],u:[10,3],d:'守り{0}を得る。上段の構えなら、このターンのみ力+{1}。',sh:'守{0} 上段力+{1}',fx:v=>{gainBlock(v[0]);if(isSam()&&kamaeOf(P)==='jo')tempStr(v[1])}},
  yokoichi:{g:'横',n:'横一文字',t:'a',r:'c',ch:'samurai',c:1,tg:'all',v:[4,2],u:[6,2],d:'敵全体に{0}ダメージ。このターン先に使った攻撃1枚につき+{1}。',sh:'全{0}+{1}/攻',fx:v=>hitAll(v[0]+v[1]*C.atkN)},
  kote:{g:'小',n:'小手打ち',t:'a',r:'c',ch:'samurai',c:1,tg:'e',v:[7,1],u:[9,2],d:'{0}ダメージ。脆{1}を与える。',sh:'撃{0} 脆{1}',fx:(v,T)=>{hit(T,v[0]);apply(T1(T),'vuln',v[1])}},
  fumikomi:{g:'踏',n:'踏み込み',t:'s',r:'c',ch:'samurai',c:0,tg:'s',v:[1],u:[2],d:'上段の構えになる（1ターン1回の構えの切り替えとは別）。山札から攻撃の札を{0}枚引く。',sh:'上段 攻撃引{0}',fx:v=>{forceKamae('jo');drawWhere(c=>def(c).t==='a',v[0])}},
  mukae:{g:'迎',n:'迎え撃ち',t:'s',r:'c',ch:'samurai',c:1,tg:'s',v:[5,3],u:[7,4],d:'守り{0}を得る。妖怪の手番に攻撃を受けるたび、相手に{1}ダメージ。',sh:'守{0} 迎{1}',fx:v=>{gainBlock(v[0]);addSt(P,'counter',v[1]);pop(P,'迎+'+v[1],'buf')}},
  kaishaku:{g:'介',n:'介錯',t:'a',r:'c',ch:'samurai',c:1,tg:'e',v:[6],u:[8],d:'{0}ダメージ。相手の体力が半分以下なら2倍。',sh:'撃{0} 半減×2',fx:(v,T)=>{T=T1(T);if(T)hit(T,T.hp*2<=T.max?v[0]*2:v[0])}},
  mineuchi:{g:'峰',n:'峰打ち',t:'a',r:'c',ch:'samurai',c:1,tg:'e',v:[6,1],u:[8,2],d:'{0}ダメージ。弱{1}を与える。',sh:'撃{0} 弱{1}',fx:(v,T)=>{hit(T,v[0]);apply(T1(T),'weak',v[1])}},
  zanshin:{g:'残',n:'残心',t:'s',r:'c',ch:'samurai',c:1,tg:'s',v:[3,3],u:[4,4],d:'守り{0}を得る。このターン使った攻撃1枚につき+{1}。',sh:'守{0}+{1}/攻',fx:v=>gainBlock(v[0]+v[1]*C.atkN)},
  touki:{g:'闘',n:'闘気',t:'s',r:'u',ch:'samurai',c:1,tg:'s',v:[2],u:[3],d:'攻撃してくる妖怪がいれば、力+{0}。',sh:'敵攻撃で力+{0}',fx:v=>{if(foes().some(e=>e.move&&e.move.atk!=null)){addSt(P,'str',v[0]);pop(P,'力+'+v[0],'buf')}else pop(P,'不発','deb')}},
  hassou:{g:'攻',n:'攻防一体',t:'p',r:'u',ch:'samurai',c:1,tg:'s',v:[2],u:[3],d:'攻撃の札を使うたび、守り{0}を得る。',sh:'攻撃毎 守{0}',fx:v=>{addSt(P,'zanshin',v[0]);pop(P,'攻防+'+v[0],'buf')}},
  yoroidoshi:{g:'通',n:'鎧通し',t:'a',r:'u',ch:'samurai',c:2,tg:'e',v:[13],u:[18],d:'{0}ダメージ。相手の守りを無視する。',sh:'撃{0} 守無視',fx:(v,T)=>{T=T1(T);if(!T)return;const b=T.block;T.block=0;hit(T,v[0]);if(T.hp>0)T.block=b}},
  nanori:{g:'名',n:'名乗り',t:'s',r:'u',ch:'samurai',c:1,tg:'s',ex:1,v:[2],u:[3],d:'力+{0}。敵全体に脆1を与える。消滅。',sh:'力+{0} 全脆1',fx:v=>{addSt(P,'str',v[0]);pop(P,'力+'+v[0],'buf');foes().forEach(e=>apply(e,'vuln',1))}},
  fukutsu:{g:'屈',n:'不屈',t:'s',r:'u',ch:'samurai',c:1,tg:'s',v:[8,2],u:[11,2],d:'守り{0}を得る。体力が半分以下なら、さらに力+{1}。',sh:'守{0} 窮地力+{1}',fx:v=>{gainBlock(v[0]);if(P.hp*2<=P.max){addSt(P,'str',v[1]);pop(P,'力+'+v[1],'buf')}}},
  sandan:{g:'三',n:'三段突き',t:'a',r:'u',ch:'samurai',c:2,tg:'e',v:[4],u:[5],d:'{0}ダメージを3回。',sh:'撃{0}×3',fx:(v,T)=>{for(let i=0;i<3;i++)hit(T,v[0])}},
  ichiban:{g:'槍',n:'一番槍',t:'a',r:'u',ch:'samurai',c:1,tg:'e',v:[8],u:[11],d:'{0}ダメージ。これで倒すと気+1、1枚引く。',sh:'撃{0} 討で気+1',fx:(v,T)=>{if(hit(T,v[0])){C.energy++;pop(P,'気+1','buf');draw(1)}}},
  haisui:{g:'背',n:'背水の陣',t:'s',r:'r',ch:'samurai',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'力を2倍にする。消滅。',sh:'力×2',fx:()=>{const s=P.st.str||0;if(s>0){addSt(P,'str',s);pop(P,'力+'+s,'buf')}else pop(P,'不発','deb')}},
  musou:{g:'無',n:'天下無双',t:'p',r:'r',ch:'samurai',c:2,cu:1,tg:'s',v:[1],u:[1],d:'攻撃の札を使うたび、このターンのみ力+{0}。',sh:'攻撃毎 力+{0}',fx:v=>{addSt(P,'musou',v[0]);pop(P,'無双','buf')}},
  zantetsu:{g:'鉄',n:'斬鉄',t:'a',r:'r',ch:'samurai',c:2,tg:'e',v:[14,5],u:[18,6],d:'{0}ダメージ。このターン先に使った攻撃1枚につき+{1}。',sh:'撃{0}+{1}/攻',fx:(v,T)=>hit(T,v[0]+v[1]*C.atkN)},
  kensei:{g:'聖',n:'剣聖',t:'p',r:'r',ch:'samurai',c:2,cu:1,tg:'s',v:[],u:[],d:'毎ターン、最初に使う攻撃の札の効果が2回発動する。',sh:'初撃2回',fx:()=>{addSt(P,'kensei',1);pop(P,'剣聖','buf')}},

  /* ---- 巫女 ---- */
  shimenawa:{g:'縄',n:'注連縄',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[4,4],u:[6,6],d:'守り{0}を得る。次の手番の始めに守り{1}を得る。',sh:'守{0} 次守{1}',fx:v=>{gainBlock(v[0]);addSt(P,'nextB',v[1]);pop(P,'備+'+v[1],'buf')}},
  kashiwade:{g:'柏',n:'柏手',t:'s',r:'c',ch:'miko',c:0,tg:'s',v:[4],u:[6],d:'守り{0}を得る。守りが10以上なら1枚引く。',sh:'守{0} 守10で引1',fx:v=>{gainBlock(v[0]);if(P.block>=10)draw(1)}},
  gohei:{g:'幣',n:'御幣',t:'a',r:'c',ch:'miko',c:1,tg:'e',v:[6,4],u:[8,5],d:'{0}ダメージ。守りがあれば+{1}。',sh:'撃{0} 守有+{1}',fx:(v,T)=>hit(T,v[0]+(P.block>0?v[1]:0))},
  hamaya:{g:'矢',n:'破魔矢',t:'a',r:'c',ch:'miko',c:1,tg:'e',v:[5],u:[7],d:'{0}ダメージ。弱のある敵には2倍。',sh:'撃{0} 弱に×2',fx:(v,T)=>{T=T1(T);if(T)hit(T,T.st.weak?v[0]*2:v[0])}},
  kiyomejio:{g:'塩',n:'清め塩',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[6],u:[8],d:'守り{0}を得る。手札の使えない札を1枚消滅させる。',sh:'守{0} 呪消1',fx:v=>{gainBlock(v[0]);const x=C.hand.find(c=>def(c).t==='x');if(x){C.hand=C.hand.filter(c=>c!==x);exhaust(x)}}},
  suzunone:{g:'鈴',n:'鈴の音',t:'s',r:'c',ch:'miko',c:0,tg:'s',ex:1,v:[1],u:[2],d:'敵全体に弱{0}を与える。1枚引く。消滅。',sh:'全弱{0} 引1',fx:v=>{foes().forEach(e=>apply(e,'weak',v[0]));draw(1)}},
  shizume:{g:'鎮',n:'鎮め',t:'s',r:'c',ch:'miko',c:1,tg:'e',v:[7,2],u:[9,3],d:'守り{0}を得る。敵1体の力を{1}減らす。',sh:'守{0} 力-{1}',fx:(v,T)=>{gainBlock(v[0]);T=T1(T);if(T&&T.st.str){addSt(T,'str',-v[1]);pop(T,'力-'+v[1],'deb')}}},
  kekkaijin:{g:'陣',n:'結界陣',t:'s',r:'c',ch:'miko',c:1,tg:'s',v:[5,1],u:[7,1],d:'自分と仲間全員が守り{0}を得る。神楽+{1}。',sh:'皆守{0} 楽+{1}',fx:v=>{gainBlock(v[0]);addKagura(v[1]);if(!DRY)PL.forEach(pl=>{if(pl!==P&&alive(pl)){pl.block+=v[0];pop(pl,'守+'+v[0],'blk')}})}},
  azusa:{g:'梓',n:'梓弓',t:'a',r:'c',ch:'miko',c:1,tg:'all',v:[4,3],u:[6,4],d:'敵全体に{0}ダメージ。守り{1}を得る。',sh:'全{0} 守{1}',fx:v=>{hitAll(v[0]);gainBlock(v[1])}},
  miki:{g:'酒',n:'神酒',t:'s',r:'u',ch:'miko',c:1,tg:'s',ex:1,v:[5,5],u:[7,7],d:'体力を{0}回復し、守り{1}を得る。消滅。',sh:'癒{0} 守{1}',fx:v=>{heal(v[0]);gainBlock(v[1])}},
  iyashi:{g:'癒',n:'癒しの祈り',t:'s',r:'u',ch:'miko',c:1,tg:'s',ex:1,v:[4],u:[5],d:'癒し{0}を得る（妖怪の手番のあと、その値だけ体力を回復し、1減る）。消滅。',sh:'癒し{0}',fx:v=>{addSt(P,'iyashi',v[0]);pop(P,'癒+'+v[0],'heal')}},
  shinkyo:{g:'鏡',n:'神鏡',t:'a',r:'u',ch:'miko',c:2,cu:1,tg:'all',v:[],u:[],d:'敵全体に、いまの守りと同じダメージ。',sh:'全=守',fx:()=>hitAll(P.block)},
  kago:{g:'加',n:'加護',t:'s',r:'u',ch:'miko',c:2,cu:1,tg:'s',v:[1],u:[1],d:'加護{0}を得る（次に受ける攻撃のダメージを0にする）。',sh:'加護{0}',fx:v=>{addSt(P,'buffer',v[0]);pop(P,'加護+'+v[0],'buf')}},
  ooharae:{g:'祓',n:'大祓',t:'s',r:'u',ch:'miko',c:1,tg:'s',v:[7,5],u:[10,8],d:'自分の弱・脆・毒を消し、守り{0}を得る。山札・手札・捨て札の使えない札を消滅させ、1枚につき守り{1}を追加。',sh:'祓 守{0}+{1}/呪',fx:v=>{['weak','vuln','poison'].forEach(k=>delete P.st[k]);let n=0;for(const k of ['draw','hand','disc']){const xs=C[k].filter(c=>def(c).t==='x');C[k]=C[k].filter(c=>def(c).t!=='x');n+=xs.length;xs.forEach(exhaust)}gainBlock(v[0]+v[1]*n)}},
  fuma:{g:'魔',n:'祓魔',t:'a',r:'u',ch:'miko',c:2,tg:'e',v:[8,3],u:[10,4],d:'{0}ダメージ。相手の弱・脆・毒1につき+{1}。',sh:'撃{0}+{1}/状態',fx:(v,T)=>{T=T1(T);if(T)hit(T,v[0]+v[1]*((T.st.weak||0)+(T.st.vuln||0)+(T.st.poison||0)))}},
  maiougi:{g:'扇',n:'舞扇',t:'s',r:'u',ch:'miko',c:1,tg:'s',v:[6,3],u:[8,4],d:'守り{0}を得る。このターン先に使った技1枚につき+{1}。',sh:'守{0}+{1}/技',fx:v=>gainBlock(v[0]+v[1]*C.sklN)},
  shinbatsu:{g:'罰',n:'神罰',t:'p',r:'r',ch:'miko',c:2,cu:1,tg:'s',v:[],u:[],d:'守りで攻撃を防ぐたび、防いだ分のダメージを相手に返す。',sh:'防いで返す',fx:()=>{addSt(P,'bachi',1);pop(P,'神罰','buf')}},
  iwato:{g:'岩',n:'天岩戸',t:'s',r:'r',ch:'miko',c:2,cu:1,tg:'s',ex:1,v:[],u:[],d:'いまの守りを3倍にする。消滅。',sh:'守×3',fx:()=>gainBlock(P.block*2)},
  chihaya:{g:'千',n:'千早振る',t:'p',r:'r',ch:'miko',c:3,cu:2,tg:'s',v:[2],u:[3],d:'技の札を使うたび、敵全体に{0}ダメージ。',sh:'技毎 全{0}',fx:v=>{addSt(P,'chihaya',v[0]);pop(P,'千早+'+v[0],'buf')}},
  tokoyo:{g:'常',n:'常世の守り',t:'p',r:'r',ch:'miko',c:2,cu:1,tg:'s',v:[3],u:[3],d:'妖怪の攻撃で受けるダメージを、1回ごとに{0}減らす。',sh:'被ダメ-{0}',fx:v=>{addSt(P,'tokoyo',v[0]);pop(P,'常世+'+v[0],'buf')}},

  /* ---- 陰陽師 ---- */
  shikifu:{g:'符',n:'式符',t:'s',r:'c',ch:'onmyoji',c:1,tg:'s',v:[1],u:[2],d:'式+{0}。1枚引く。',sh:'式+{0} 引1',fx:v=>{addSt(P,'shiki',v[0]);pop(P,'式+'+v[0],'buf');draw(1)}},
  zenki:{g:'鬼',n:'前鬼',t:'a',r:'c',ch:'onmyoji',c:1,tg:'e',v:[5],u:[7],d:'{0}ダメージ。式+1。',sh:'撃{0} 式+1',fx:(v,T)=>{hit(T,v[0]);addSt(P,'shiki',1);pop(P,'式+1','buf')}},
  goki:{g:'後',n:'後鬼',t:'s',r:'c',ch:'onmyoji',c:1,tg:'s',v:[4],u:[6],d:'守り{0}を得る。さらに式の値だけ守りを得る。',sh:'守{0}+式',fx:v=>gainBlock(v[0]+(P.st.shiki||0))},
  kudagitsune:{g:'管',n:'管狐',t:'s',r:'c',ch:'onmyoji',c:0,tg:'s',ex:1,v:[1],u:[2],d:'式+{0}。消滅。',sh:'式+{0}',fx:v=>{addSt(P,'shiki',v[0]);pop(P,'式+'+v[0],'buf')}},
  noroikugi:{g:'釘',n:'呪い釘',t:'s',r:'c',ch:'onmyoji',c:1,tg:'e',v:[3],u:[5],d:'毒{0}と脆1を与える。',sh:'毒{0} 脆1',fx:(v,T)=>{T=T1(T);apply(T,'poison',v[0]);apply(T,'vuln',1)}},
  katatagae:{g:'方',n:'方違え',t:'s',r:'c',ch:'onmyoji',c:1,tg:'s',v:[1],u:[2],d:'手札をすべて捨て、捨てた枚数+{0}枚引く。次に使う札は、五行に関わらず相生になる。',sh:'捨て引+{0} 相生',fx:v=>{const n=C.hand.length;C.hand.forEach(c=>{delete c.dc});C.disc.push(...C.hand);C.hand=[];draw(n+v[0]);if(isOnmyo())C.nextSosei=1}},
  monoimi:{g:'忌',n:'物忌み',t:'s',r:'c',ch:'onmyoji',c:1,tg:'s',v:[7,1],u:[9,1],d:'守り{0}を得る。次の手番、{1}枚多く引く。',sh:'守{0} 次引+{1}',fx:v=>{gainBlock(v[0]);addSt(P,'nextD',v[1]);pop(P,'忌+'+v[1],'buf')}},
  jugon:{g:'言',n:'呪言',t:'a',r:'c',ch:'onmyoji',c:1,tg:'all',v:[4,3],u:[5,4],d:'敵全体に{0}ダメージ。毒のある敵には+{1}。',sh:'全{0} 毒有+{1}',fx:v=>foes().forEach(e=>hit(e,v[0]+(e.st.poison?v[1]:0)))},
  ekisen:{g:'易',n:'易占',t:'s',r:'c',ch:'onmyoji',c:0,tg:'s',v:[3],u:[5],d:'山札の上から{0}枚のうち、使えない札を消滅させる。1枚引く。',sh:'見{0} 呪消 引1',fx:v=>{if(C.draw.length<v[0]&&C.disc.length){C.draw=[...shuffle(C.disc),...C.draw];C.disc=[];onReshuffle()}const top=C.draw.slice(-v[0]),xs=top.filter(c=>def(c).t==='x');C.draw=C.draw.filter(c=>!xs.includes(c));xs.forEach(exhaust);draw(1)}},
  senshou:{g:'星',n:'占星',t:'s',r:'u',ch:'onmyoji',c:1,tg:'s',v:[2],u:[3],d:'{0}枚引く。引いた札は、このターン気-1。',sh:'引{0} 気-1',fx:v=>{const b=new Set(C.hand);draw(v[0]);C.hand.forEach(c=>{if(!b.has(c)&&def(c).t!=='x')c.dc=(c.dc||0)+1})}},
  tousha:{g:'騰',n:'騰蛇',t:'p',r:'u',ch:'onmyoji',c:1,tg:'s',v:[2],u:[3],d:'式神が攻撃するたび、その敵に毒{0}を与える。',sh:'式撃で毒{0}',fx:v=>{addSt(P,'tousha',v[0]);pop(P,'騰蛇','buf')}},
  byakko:{g:'虎',n:'白虎',t:'p',r:'u',ch:'onmyoji',c:1,tg:'s',v:[3],u:[4],d:'式神が攻撃するたび、守り{0}を得る。',sh:'式撃で守{0}',fx:v=>{addSt(P,'byakko',v[0]);pop(P,'白虎','buf')}},
  suzaku:{g:'雀',n:'朱雀',t:'a',r:'u',ch:'onmyoji',c:2,tg:'all',v:[2],u:[3],d:'敵全体に、式の値の{0}倍のダメージ（力は乗らない）。',sh:'全=式×{0}',fx:v=>{const n=(P.st.shiki||0)*v[0];if(n)foes().forEach(e=>zap(e,n));else pop(P,'式がない','deb')}},
  dokuga:{g:'蛾',n:'毒蛾',t:'s',r:'u',ch:'onmyoji',c:1,tg:'all',v:[3],u:[5],d:'毒のある敵すべての毒を{0}増やす。',sh:'毒有に毒+{0}',fx:v=>foes().forEach(e=>{if(e.st.poison)apply(e,'poison',v[0])})},
  hangon:{g:'魂',n:'反魂',t:'s',r:'u',ch:'onmyoji',c:1,cu:0,tg:'s',ex:1,v:[],u:[],d:'捨て札から好きな札を1枚手札に戻す。その札はこのターン気0。消滅。',sh:'捨て札→手札',fx:()=>{
    const me=C;if(!me.disc.length){toast('捨て札がない');return}
    openSheet({title:'手札に戻す札を選ぶ',note:'選んだ札は、このターン気0で使える',cards:me.disc,sort:true,onPick:c=>{me.disc=me.disc.filter(x=>x!==c);if(def(c).t!=='x')c.dc=99;(me.hand.length<10?me.hand:me.disc).push(c);if(C===me)render();save('combat')}});
  }},
  fuuin:{g:'封',n:'封印',t:'s',r:'u',ch:'onmyoji',c:1,cu:0,tg:'e',ex:1,v:[],u:[],d:'敵1体の力をすべて消し、弱2を与える。消滅。',sh:'力を消す 弱2',fx:(v,T)=>{T=T1(T);if(T&&T.st.str){delete T.st.str;pop(T,'封','deb')}else if(T)pop(T,'力がない','deb');if(T)apply(T,'weak',2)}},
  seimei:{g:'桔',n:'晴明桔梗',t:'p',r:'r',ch:'onmyoji',c:2,cu:1,tg:'s',v:[],u:[],d:'式神が敵全体を攻撃するようになる。',sh:'式神が全体に',fx:()=>{addSt(P,'seimei',1);pop(P,'晴明桔梗','buf')}},
  hyakki:{g:'夜',n:'百鬼夜行',t:'a',r:'r',ch:'onmyoji',c:3,tg:'all',ex:1,v:[3],u:[4],d:'敵全体に{0}ダメージを、式の値の回数（最多10回）。消滅。',sh:'全{0}×式',fx:v=>{const n=Math.min(10,P.st.shiki||0);for(let i=0;i<n;i++)hitAll(v[0]);if(!n)pop(P,'式がない','deb')}},
  seiryu:{g:'龍',n:'青龍',t:'p',r:'r',ch:'onmyoji',c:3,cu:2,tg:'s',v:[],u:[],d:'ターン終了時、式神がもう一度攻撃する。',sh:'式神2回',fx:()=>{addSt(P,'seiryu',1);pop(P,'青龍','buf')}},
  jusatsu:{g:'殺',n:'呪殺',t:'a',r:'r',ch:'onmyoji',c:2,tg:'e',ex:1,v:[3],u:[4],d:'相手の毒の{0}倍のダメージ（力は乗らない）。毒は消える。消滅。',sh:'撃=毒×{0}',fx:(v,T)=>{T=T1(T);if(!T)return;const p=T.st.poison||0;delete T.st.poison;if(p)zap(T,p*v[0]);else pop(T,'毒がない','deb')}}
});
// 主人公の色が強い共通札は、その主人公の専用に移す（共通札を絞って、得意分野に寄せたデッキを作りやすく）
[['samurai',['kiai','chikara','gou','hyaku','mai','ren','sakura']],
 ['miko',['musubi','fudou','kongosho','yoroi','kaeshi']],
 ['onmyoji',['shiki','noroi','shoku','kodoku','mushi','hebi','urami','shorai']]
].forEach(([ch,ids])=>ids.forEach(id=>{if(CARDS[id])CARDS[id].ch=ch}));
// 急急如律令：式神に攻撃させる（晴明桔梗なら敵全体）
CARDS.kyuukyuu.fx=(v,T)=>{T=T1(T);hit(T,v[0]);if(P.st.shiki&&(P.st.seimei?foes().length:T&&T.hp>0))shikiAttack(T)};
CARDS.kyuukyuu.d='{0}ダメージ。式があれば、式神にも攻撃させる。';
Object.assign(CHARS.onmyoji,{d:'式神を育てて戦う。毒の呪術と、占いで札を操る術も得意。専用の札は形代・十二天将・晴明桔梗など。'});
Object.assign(CHARS.samurai,{d:'攻撃を重ねて押し切る。力と連撃、構えからの反撃が得意。専用の札は居合・天下無双・剣聖など。'});
Object.assign(CHARS.miko,{d:'守りで耐えて祓う。ためた守りを攻めに変え、癒しと加護で仲間も守る。専用の札は神威・天照・神罰など。'});
