
/* ---------- 主人公ごとの御守と霊薬 ----------
   初期の御守は、その主人公の専用札と噛み合うものにする（陰陽師：式神、侍：攻撃を重ねる、巫女：守り、妖狐：妖力）。
   専用の御守・霊薬（ch）は、その主人公の報酬・茶屋・出来事にだけ出る。報酬では3割、茶屋では半々の確率で1つ混ざる */
Object.assign(RELICS,{
  // 初期の御守（start は報酬や茶屋に出ない）
  shikiban:{g:'盤',n:'式盤',ch:'onmyoji',start:1,d:'戦闘開始時、式+2。式神が攻撃するたび、体力を1回復する。'},
  youtou:{g:'刀',n:'妖刀',ch:'samurai',start:1,d:'1ターンに2枚目以降に使う攻撃の札は、ダメージ+2。'},
  // 陰陽師：式神・呪術（毒）・占術（札を回す）
  shouki:{g:'香',n:'瘴気の香炉',ch:'onmyoji',d:'戦闘開始時、敵全体に毒2を与える。'},
  hitogata:{g:'人',n:'人形',ch:'onmyoji',d:'式が増えるたび、守り2を得る。'},
  koyomi:{g:'暦',n:'陰陽寮の暦',ch:'onmyoji',d:'捨て札を山札に切り直すたび、気+1。'},
  // 侍：構え（反撃）・このターンのみの力・とどめ
  kogote:{g:'甲',n:'籠手',ch:'samurai',d:'妖怪の手番に攻撃を受けるたび、その妖怪に3ダメージ。'},
  ohzuki:{g:'杯',n:'大杯',ch:'samurai',d:'「このターンのみ」の力を得るとき、さらに+1。'},
  bukou:{g:'功',n:'武功帳',ch:'samurai',d:'自分の手番に敵を倒すたび、力+1（この戦闘のあいだ）。'},
  // 巫女：祓い（弱）・守りをためる・加護
  oonusa:{g:'麻',n:'大麻',ch:'miko',d:'戦闘開始時、敵全体に弱1を与える。'},
  yaegaki:{g:'垣',n:'八重垣',ch:'miko',d:'ターン開始時、守りが半分残る（ふだんは全部消える）。'},
  migawari:{g:'身',n:'身代わり守り',ch:'miko',d:'戦闘開始時、加護1を得る（次に受ける攻撃のダメージを0にする）。'},
  // 妖狐：化ける・妖力
  andon:{g:'燈',n:'狐火の行灯',ch:'yoko',d:'化けるたび、敵全体に6ダメージ。'},
  kanzashi:{g:'簪',n:'玉藻の簪',ch:'yoko',d:'九尾の姿が解けたとき、妖力+5。'},
  ema:{g:'絵',n:'稲荷の絵馬',ch:'yoko',d:'毎ターン開始時、妖力+1。'}
});
RELICS.sakaki.ch='miko';
/* 段階1で足した主人公の御守（7個）：戦闘開始時に状態を付ける */
const COMMON_RELIC_ST=[['raiko','raijin',1],['dokutsubo','venom',1],['shakyou','ama',1],['kusari','armor',2],['harisenbon','thorns',3]];
const HERO_RELIC_ST=[['musounosho','musou',1],['tokoyokagami','tokoyo',1],['toushafu','tousha',1],['senbikidama','longbake',1],['yakata','dollMax',1],['tsurumaki','gen',1],['inrou','saiUp',1]];
Object.assign(RELICS,{
  musounosho:{g:'書',n:'無双の書',ch:'samurai',d:'戦闘開始時、無1を得る（攻撃の札を使うたび、このターンのみ力+1）。'},
  tokoyokagami:{g:'常',n:'常世の鏡',ch:'miko',d:'戦闘開始時、常1を得る（妖怪の攻撃で受けるダメージが1回ごとに1減る）。'},
  toushafu:{g:'騰',n:'騰蛇の符',ch:'onmyoji',d:'戦闘開始時、騰1を得る（式神が攻撃するたび、その敵に毒1）。'},
  senbikidama:{g:'解',n:'千引の玉',ch:'yoko',d:'戦闘開始時、解1を得る（九尾の姿が1ターン長く続く）。'},
  yakata:{g:'屋',n:'人形の屋形',ch:'kugutsu',d:'戦闘開始時、屋1を得る（人形を1体多く置ける）。'},
  tsurumaki:{g:'弦',n:'弦巻',ch:'biwa',d:'戦闘開始時、弦1を得る（一節のダメージと守り+1）。'},
  inrou:{g:'印',n:'勝負師の印籠',ch:'bakuto',d:'戦闘開始時、勝1を得る（振るサイコロの目+1、7まで）。'}
});
/* 段階1で足した共通の御守（2回目、10個） */
Object.assign(RELICS,{
  raiko:{g:'雷',n:'雷鼓',d:'戦闘開始時、轟1を得る（攻撃の札を使うたび、ランダムな敵に1ダメージ）。'},
  dokutsubo:{g:'蝮',n:'蝮の瓶',d:'戦闘開始時、蛇1を得る（ターン開始時、敵全体に毒1）。'},
  shakyou:{g:'写',n:'写経',d:'戦闘開始時、照1を得る（守りを得るたび、ランダムな敵に1ダメージ）。'},
  kusari:{g:'鎖',n:'鎖帷子',d:'戦闘開始時、鎧2を得る（ターン終了時に守り2）。'},
  harisenbon:{g:'針',n:'針千本',d:'戦闘開始時、棘3を得る（攻撃してきた相手に3ダメージを返す）。'},
  tessen:{g:'配',n:'軍配',d:'攻撃の札を3枚使うたび、敵全体に3ダメージ。'},
  tourou:{g:'楼',n:'石燈籠',d:'力の札を使うたび、守り6を得る。'},
  senkou:{g:'線',n:'線香',d:'札が消滅するたび、守り3を得る。'},
  kumade:{g:'熊',n:'招福の熊手',d:'大妖・山の主に勝つたび、金を40得る。'},
  yagen:{g:'研',n:'薬研',d:'戦闘中に霊薬を使うたび、守り8を得る。'}
});
/* 段階1で足した共通の御守（13個） */
Object.assign(RELICS,{
  naruko:{g:'鳴',n:'鳴子',d:'攻撃してくる妖怪がいる手番の始めに、守り3を得る。'},
  komainu:{g:'狛',n:'狛犬の像',d:'体力が半分以下で手番を始めるとき、守り8を得る。'},
  omiki:{g:'酒',n:'御神酒',d:'戦闘に勝つたび、最大体力+1。'},
  zenibukuro:{g:'銭',n:'銭袋',d:'手に入れたとき、金を150得る。'},
  hoozuki:{g:'実',n:'鬼灯',d:'戦闘開始時、いちばん体力の多い敵に毒6を与える。'},
  hamaya:{g:'鏑',n:'鏑矢',d:'大妖・山の主との戦闘開始時、力+2。'},
  hotarukago:{g:'蛍',n:'蛍籠',d:'毎ターン最初に使う技の札で、守り3を得る。'},
  tonbodama:{g:'蜻',n:'蜻蛉玉',d:'霊薬を使うたび、体力を6回復する。'},
  kuwagata:{g:'鍬',n:'鍬形の兜飾り',d:'自分の手番に敵を倒すたび、守り5を得る。'},
  orizuru:{g:'鶴',n:'千羽鶴',d:'戦闘の2ターン目、2枚多く引く。'},
  kagaribi:{g:'篝',n:'篝火の鉄籠',d:'焚き火で休むと、最大体力+3。'},
  tsuzumi:{g:'鼓',n:'小鼓',d:'札を5枚使うたび、気+1（戦闘のあいだ数える）。'},
  gama:{g:'蝦',n:'蝦蟇の油',d:'戦闘に勝ったとき体力が半分以下なら、体力を10回復する。'}
});
Object.assign(RELICS.hoju,{ch:'yoko',g:'宝'});
// 勾玉と名刀の鍔は、誰でも手に入る御守に
delete RELICS.tsuba.start;
CHARS.onmyoji.relic='shikiban';
CHARS.samurai.relic='youtou';

Object.assign(POTS,{
  shikifuda:{g:'符',n:'式神の霊符',ch:'onmyoji',d:'式+3。',fx:()=>{addSt(P,'shiki',3);pop(P,'式+3','buf')}},
  kodokuyaku:{g:'蠱',n:'蠱毒の薬',ch:'onmyoji',d:'敵全体の毒を2倍にする。',fx:()=>{const f=foes().filter(e=>e.st.poison);f.forEach(e=>{e.st.poison*=2;pop(e,'毒'+e.st.poison,'deb')});if(!f.length)toast('毒のある敵がいない')}},
  kenki:{g:'刃',n:'剣気の丹',ch:'samurai',d:'手札の攻撃の札は、このターン気-1。',fx:()=>{let n=0;C.hand.forEach(c=>{if(def(c).t==='a'){c.dc=(c.dc||0)+1;n++}});if(n)pop(P,'攻撃の札 気-1','buf');else toast('手札に攻撃の札がない')}},
  kamaegusuri:{g:'構',n:'構えの丹',ch:'samurai',d:'守り8を得る。次の手番まで、攻撃を受けるたび相手に5ダメージ。',fx:()=>{gainBlock(8);addSt(P,'counter',5);pop(P,'迎+5','buf')}},
  kekkaifu:{g:'結',n:'結界の符',ch:'miko',d:'いまの守りを2倍にする。',fx:()=>{if(P.block>0)gainBlock(P.block);else toast('守りがない')}},
  kagosuzu:{g:'護',n:'加護の鈴',ch:'miko',d:'加護2を得る（次に受ける攻撃2回のダメージを0にする）。',fx:()=>{addSt(P,'buffer',2);pop(P,'加護+2','buf')}},
  youkitan:{g:'妖',n:'妖気の丹',ch:'yoko',d:'妖力を10まで満たす（すぐに化けられる）。',fx:()=>{if(!addYouki(YK_MAX))toast('妖力はもう満ちている')}},
  genwaku:{g:'幻',n:'幻惑の香',ch:'yoko',d:'敵全体に惑1を与える（次の攻撃がほかの妖怪に向かう）。',fx:()=>foes().forEach(e=>apply(e,'confuse',1))}
});

// 専用の御守・霊薬につける小さな札（主人公の名前）
const rTag=X=>X&&X.ch&&CHARS[X.ch]?`<em class="rtag">${CHARS[X.ch].n}</em>`:'';
const myCh=()=>(P&&P.ch)||'onmyoji';
const relicOk=k=>!has(k)&&isOpen('relic',k)&&!RELICS[k].start&&(!RELICS[k].ch||RELICS[k].ch===myCh());
