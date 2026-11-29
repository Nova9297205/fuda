/* ---------- 流派ごとの専用の札 ----------
   2つ目・3つ目の流派に1枚ずつ。その流派の初期の御守と噛み合う札で、その流派で遊んでいるときだけ報酬や茶屋に出る（sty） */
Object.assign(CARDS,{
  // 陰陽師・呪禁流（瘴気の香炉：戦いの始めに敵全体に毒2）
  shoukou:{g:'瘴',n:'瘴気の呪香',t:'s',r:'u',ch:'onmyoji',sty:'jugon',c:1,tg:'all',v:[3],u:[4],d:'敵全体に毒{0}を与える。毒が6以上の敵1体につき、1枚引く。',sh:'全毒{0} 引',
    fx:v=>{foes().forEach(e=>apply(e,'poison',v[0]));const n=foes().filter(e=>(e.st.poison||0)>=6).length;if(n)draw(n)}},
  // 陰陽師・占術流（陰陽寮の暦：切り直すたび気+1）
  senkaeshi:{g:'筮',n:'筮竹返し',t:'s',r:'u',ch:'onmyoji',sty:'senjutsu',c:0,tg:'s',ex:1,v:[2],u:[3],d:'捨て札をすべて山札に混ぜて切り直す。{0}枚引く。気+1。消滅。',sh:'引{0} 気+1',
    fx:v=>{if(C.disc.length){C.draw=shuffle([...C.draw,...C.disc]);C.disc=[];onReshuffle()}draw(v[0]);C.energy++}},
  // 侍・二刀流（大杯：このターンのみの力がさらに+1）
  futatomoe:{g:'巴',n:'双つ巴',t:'a',r:'u',ch:'samurai',sty:'nitou',c:1,tg:'e',v:[4,1],u:[5,2],d:'このターンのみ力+{1}。{0}ダメージを2回。',sh:'撃{0}×2 力+{1}',
    fx:(v,T)=>{tempStr(v[1]);T=T1(T);hit(T,v[0]);hit(T1(T),v[0])}},
  // 侍・鬼武者（籠手：攻撃を受けるたび3ダメージ）
  oniuke:{g:'鬼',n:'鬼受け',t:'s',r:'u',ch:'samurai',sty:'oni',c:1,tg:'s',v:[5,3],u:[8,4],d:'守り{0}を得る。次の妖怪の手番、攻撃を受けるたびその妖怪に{1}ダメージ。',sh:'守{0} 迎{1}',
    fx:v=>{gainBlock(v[0]);addSt(P,'counter',v[1])}},
  // 巫女・祓い流（大麻：戦いの始めに敵全体に弱1）
  hamayumi:{g:'弓',n:'破魔弓',t:'a',r:'u',ch:'miko',sty:'harai',c:1,tg:'e',v:[6,5],u:[8,7],d:'{0}ダメージ。相手が弱なら、さらに{1}ダメージ。',sh:'撃{0} 弱に+{1}',
    fx:(v,T)=>{T=T1(T);hit(T,v[0]+(T&&T.st.weak?v[1]:0))}},
  // 巫女・八重垣流（八重垣：守りが半分残る）
  kasanegaki:{g:'重',n:'重ね垣',t:'s',r:'u',ch:'miko',sty:'yaegaki',c:1,tg:'s',v:[6,12],u:[8,12],d:'守り{0}を得る。そのあと守りが{1}以上なら、さらに守り{0}。',sh:'守{0} 厚いと×2',
    fx:v=>{gainBlock(v[0]);if(P.block>=v[1])gainBlock(v[0])}},
  // 妖狐・灯火流（狐火の行灯：化けるたび敵全体に6）
  hitomoshi:{g:'灯',n:'火灯し',t:'s',r:'u',ch:'yoko',sty:'tomoshibi',c:1,tg:'s',v:[3,5],u:[4,7],d:'妖力+{0}。九尾の姿なら、かわりに敵全体に{1}ダメージ。',sh:'妖+{0} 九尾:全{1}',
    fx:v=>{if(P.st.bake)hitAll(v[1]);else addYouki(v[0])}},
  // 妖狐・玉藻流（玉藻の簪：九尾が解けると妖力+5）
  bakenaoshi:{g:'直',n:'化け直し',t:'s',r:'u',ch:'yoko',sty:'tamamo',c:0,tg:'s',v:[2],u:[3],d:'妖力+{0}。1枚引く。',sh:'妖+{0} 引1',
    fx:v=>{addYouki(v[0]);draw(1)}},
  // 傀儡師・身代わり流（からくり時計：人形が動く・受けるたび守り1）
  kaedama:{g:'替',n:'替え玉',t:'s',r:'u',ch:'kugutsu',sty:'migawari',c:1,tg:'s',v:[6,3],u:[9,5],d:'身代わり人形を置く（体力{0}）。守り{1}を得る。',sh:'身代わり{0} 守{1}',
    fx:v=>{putDoll('kawari',v[0]);gainBlock(v[1])}},
  // 傀儡師・文楽流（浄瑠璃本：人形が壊れるたび敵全体に5）
  ningyokuyou:{g:'葬',n:'人形送り',t:'s',r:'u',ch:'kugutsu',sty:'bunraku',c:0,tg:'s',v:[2],u:[3],d:'いちばん古い人形を壊す（壊れたときの効果が出る）。{0}枚引く。',sh:'人形を壊す 引{0}',
    fx:v=>{const L=dolls();if(L.length){breakDoll(L[0].id);pop(P,'人形供養','buf')}draw(v[0])}},
  // 琵琶法師・壇ノ浦流（象牙の撥：譜に合った攻撃+2）
  hassou:{g:'艘',n:'八艘飛び',t:'a',r:'u',ch:'biwa',sty:'dannoura',c:1,tg:'e',v:[4],u:[6],d:'{0}ダメージを2回。',sh:'撃{0}×2',
    fx:(v,T)=>{T=T1(T);hit(T,v[0]);hit(T1(T),v[0])}},
  // 琵琶法師・芳一流（法師の袈裟：一節を奏でるたび体力1回復）
  kyoumon:{g:'経',n:'経文',t:'s',r:'u',ch:'biwa',sty:'hoichi',c:1,tg:'s',v:[8,4],u:[10,5],d:'守り{0}を得る。このターンに一節を奏でていれば、体力{1}回復。',sh:'守{0} 節で癒{1}',
    fx:v=>{gainBlock(v[0]);if(C.phrTurn===CB.turn&&C.phrTN)heal(v[1])}},
  // 博徒・一点張り流（昇り龍の刺青：6の目の攻撃は2倍）
  noboriryu:{g:'昇',n:'昇り龍',t:'s',r:'u',ch:'bakuto',sty:'ittenbari',c:0,tg:'s',v:[1],u:[2],d:'割り振っていないサイコロのうち、いちばん大きい目を6にする。{0}枚引く。',sh:'目を6に 引{0}',
    fx:v=>{const f=freeDice();if(f.length){const m=f.reduce((a,b)=>b.v>a.v?b:a);C.dice=dice().map((x,i)=>i===m.i?{...x,v:Math.max(6,x.v)}:x);pop(P,'目を6に','buf')}draw(v[0])}},
  // 博徒・大博打流（金の賽：1の目は6になる）
  oizai:{g:'追',n:'追い賽',t:'s',r:'u',ch:'bakuto',sty:'ookubo',c:0,tg:'s',v:[1],u:[1],d:'サイコロを{0}つ振り足す。1枚引く。',sh:'賽+{0} 引1',
    fx:v=>{addDice(v[0]);draw(1)}}
});
