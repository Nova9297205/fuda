
/* 妖怪 — 行動 atk:ダメージ x:回数 blk:守り str:力 weak/vuln/poison:あなたへ curse:穢れを混ぜる
   steal:金を盗む flee:逃げる ritual:以後毎手番 力+ strAll:仲間全員の力 healAlly:仲間を回復 / st:最初からの状態 */
const FOES={
  kappa:{n:'河童',g:'河',hp:[22,26],ai:e=>e.t%2===0?{n:'叩く',atk:8}:{n:'甲羅',blk:8,atk:5}},
  kasa:{n:'唐傘',g:'傘',hp:[17,20],ai:()=>R()<.55?{n:'体当たり',atk:7}:{n:'跳ねる',atk:4,x:2}},
  onibi:{n:'鬼火',g:'火',hp:[12,15],ai:e=>e.t%3===2?{n:'燃え盛る',str:2}:{n:'焦がす',atk:5}},
  kumo:{n:'土蜘蛛',g:'蜘',hp:[26,30],ai:e=>e.t%2===0?{n:'毒牙',atk:6,poison:2}:{n:'糸',blk:7,weak:1}},
  nezumi:{n:'旧鼠',g:'鼠',hp:[18,22],ai:e=>e.t<2?{n:'盗む',atk:5,steal:15}:{n:'逃げる',flee:1}},
  tanuki:{n:'化け狸',g:'狸',hp:[34,38],ai:e=>e.t===0?{n:'化かす',weak:1,curse:1}:(R()<.6?{n:'腹鼓',atk:12}:{n:'木の葉',blk:9,vuln:1})},
  tengu:{n:'天狗',g:'天',hp:[38,42],ai:e=>e.t===0?{n:'構え',str:2}:(e.t%2?{n:'疾風',atk:6,x:2}:{n:'羽団扇',atk:11})},
  kasha:{n:'火車',g:'車',hp:[46,50],ai:e=>e.t===0?{n:'業火を纏う',ritual:3}:{n:'轢く',atk:6}},
  nurikabe:{n:'塗壁',g:'壁',hp:[40,44],st:{thorns:2},ai:e=>e.t%2===0?{n:'塞ぐ',blk:12}:{n:'押し潰す',atk:11}},
  hannya:{n:'般若',g:'般',hp:[36,40],ai:e=>[{n:'呪詛',atk:6,curse:1},{n:'嘲笑',strAll:2},{n:'噛みつく',atk:10}][e.t%3]},
  gaki:{n:'餓鬼',g:'餓',hp:[30,34],st:{regen:2},ai:e=>e.t%2===0?{n:'喰らう',atk:9}:{n:'貪る',atk:4,x:2}},
  gyuki:{n:'牛鬼',g:'牛',hp:[58,62],elite:1,st:{enrage:1},ai:e=>e.t===0?{n:'咆哮',str:2}:[{n:'踏み潰す',atk:4,x:3},{n:'突進',atk:13},{n:'毒の尾',atk:6,poison:3}][e.t%3]},
  yuki:{n:'雪女',g:'雪',hp:[50,54],elite:1,ai:e=>[{n:'吹雪',atk:7,weak:1},{n:'氷の衣',blk:14,str:2},{n:'凍える息',atk:12,vuln:1,curse:1}][e.t%3]},
  itachi1:{n:'鎌鼬・壱',g:'壱',hp:[18,20],elite:1,ai:e=>e.t%2===0?{n:'転ばす',atk:3,weak:1}:{n:'体当たり',atk:6}},
  itachi2:{n:'鎌鼬・弐',g:'弐',hp:[20,22],elite:1,ai:e=>e.t%3===2?{n:'研ぐ',str:1,blk:5}:{n:'斬る',atk:3,x:2}},
  itachi3:{n:'鎌鼬・参',g:'参',hp:[16,18],elite:1,ai:e=>foes().some(f=>f.max-f.hp>=6)&&e.t%3!==2?{n:'薬を塗る',healAlly:6}:{n:'突く',atk:4}},
  shuten:{n:'酒呑童子',g:'鬼',hp:[135,135],boss:1,ai:e=>[{n:'睨む',atk:8,weak:2},{n:'金棒',atk:18},{n:'乱打',atk:6,x:3},{n:'大盃',str:3,blk:15}][e.t%4]},
  kyubi:{n:'九尾',g:'狐',hp:[125,125],boss:1,ai:e=>[{n:'狐火',atk:5,x:3},{n:'幻術',weak:2,vuln:2,blk:10},{n:'尾撃',atk:17},{n:'妖気',str:2,poison:4}][e.t%4]}
};
const ENC={
  easy:[['kappa'],['kasa','onibi'],['onibi','onibi'],['kumo'],['nezumi','onibi']],
  mid:[['tanuki'],['tengu'],['kasha'],['hannya'],['gaki'],['kappa','onibi'],['kumo','onibi'],['nezumi','kasa']],
  deep:[['tengu','onibi'],['kasha','nezumi'],['nurikabe'],['hannya','kasa'],['tanuki','onibi'],['kumo','kasa'],['tengu','nezumi'],['gaki','onibi']],
  elite:[['gyuki'],['yuki'],['itachi1','itachi2','itachi3']],
  boss:[['shuten'],['kyubi']]
};

/* 御守 */
const RELICS={
  magatama:{g:'玉',n:'勾玉',d:'戦闘に勝つたび体力を6回復する。'},
  suzu:{g:'鈴',n:'神楽鈴',d:'戦闘の1ターン目、2枚多く引く。'},
  kagami:{g:'鏡',n:'八咫鏡',d:'戦闘の1ターン目、守り10を得る。'},
  tsurugi:{g:'剣',n:'草薙剣',d:'戦闘開始時、力+1。'},
  hyotan:{g:'瓢',n:'瓢箪',d:'最大体力+10。'},
  ougi:{g:'扇',n:'鉄扇',d:'戦闘開始時、敵全体に脆1を与える。'},
  neko:{g:'猫',n:'招き猫',d:'戦闘で得る金が1.5倍になる。'},
  chochin:{g:'灯',n:'提灯',d:'戦闘の1ターン目、気+1。'},
  juzu:{g:'珠',n:'数珠',d:'ターン終了時、残った気1につき守り3を得る。'},
  waraji:{g:'履',n:'草鞋',d:'焚き火で休むと、さらに15回復する。'},
  nukegara:{g:'殻',n:'蛇の抜け殻',d:'毒を与えるとき、さらに1多く与える。'},
  kimen:{g:'面',n:'鬼面',d:'1ターンに攻撃の札を3枚使うたび、力+1。'},
  kyokan:{g:'経',n:'経巻',d:'1ターンに技の札を3枚使うたび、1枚引く。'},
  wara:{g:'藁',n:'藁人形',d:'敵が倒れたとき、その毒を別の敵に移す。'},
  horagai:{g:'貝',n:'法螺貝',d:'3ターン目ごとに気+1。'},
  kikko:{g:'亀',n:'亀甲',d:'ターン開始時、守りは全部消えずに15だけ減る。'},
  kitsune:{g:'尾',n:'狐の尾',d:'札が消滅するたび、守り3を得る。'},
  kozuchi:{g:'槌',n:'打ち出の小槌',d:'戦闘の報酬で、札を4枚から選べる。'},
  yakuro:{g:'籠',n:'薬籠',d:'霊薬を5つまで持てる。'},
  hachimaki:{g:'鉢',n:'血染めの鉢巻',d:'体力が半分以下のあいだ、攻撃のダメージ+3。'}
};

/* 霊薬 — 戦闘中、自分の手番に使う。any:戦闘外でも使える */
const POTS={
  tan:{g:'丹',n:'治癒の丹',d:'体力を20回復する。戦闘外でも使える。',any:1,fx:()=>{const h=Math.min(20,P.max-P.hp);P.hp+=h;if(C)pop(P,'+'+h,'heal')}},
  kayaku:{g:'爆',n:'火薬玉',d:'敵全体に12ダメージ。',fx:()=>foes().forEach(e=>zap(e,12))},
  kongo:{g:'盾',n:'金剛丹',d:'守り15を得る。',fx:()=>gainBlock(15)},
  sake:{g:'酒',n:'鬼殺し',d:'力+3。この戦闘のあいだ続く。',fx:()=>{addSt(P,'str',3);pop(P,'力+3','buf')}},
  kitsuke:{g:'気',n:'気付け薬',d:'気+2。',fx:()=>{C.energy+=2}},
  dokutsubo:{g:'壺',n:'毒壺',d:'敵全体に毒7を与える。',fx:()=>foes().forEach(e=>apply(e,'poison',7))},
  makimono:{g:'巻',n:'秘伝の巻物',d:'3枚引く。',fx:()=>draw(3)},
  kemuri:{g:'煙',n:'煙玉',d:'敵全体に弱2と脆1を与える。',fx:()=>foes().forEach(e=>{apply(e,'weak',2);apply(e,'vuln',1)})}
};
const NODE={fight:{g:'戦',n:'妖怪'},elite:{g:'強',n:'大妖'},event:{g:'謎',n:'出来事'},rest:{g:'休',n:'焚き火'},shop:{g:'店',n:'茶屋'},chest:{g:'宝',n:'宝箱'},boss:{g:'主',n:'山の主'}};
