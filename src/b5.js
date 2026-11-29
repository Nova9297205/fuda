
/* ---------- 妖怪の追加：デッキの型ごとに対策を迫る妖怪と、新しい山の主 ----------
   新しい行動 shred:守りを崩す pierce:守りを貫く drain:次の手番の気- bind:次の手番に引く札-
   dispel:式と力を半分にする cleanse:自分の毒・弱・脆を消す cleanseAll:仲間全員の毒・弱・脆を消す
   heal:自分の体力を回復 summon:手下を呼ぶ say:段階が変わるときの見出し */
const few=(id,n)=>foes().filter(f=>f.fid===id).length<n;
Object.assign(FOES,{
  // 第一の山
  nozuchi:{n:'野槌',g:'槌',hp:[32,36],ai:e=>e.t%2===0?{n:'大口',atk:5,shred:8}:{n:'体当たり',atk:9}},
  amanojaku:{n:'天邪鬼',g:'邪',hp:[26,30],st:{enrage:1},ai:e=>e.t%2===0?{n:'あべこべ',atk:5,weak:1}:{n:'ひねくれ',atk:8}},
  hakaisou:{n:'破戒僧',g:'僧',hp:[34,38],ai:e=>[{n:'逆さ経',atk:5,dispel:1},{n:'錫杖',atk:10},{n:'読経',blk:8,str:1}][e.t%3]},
  ittan:{n:'一反木綿',g:'綿',hp:[26,30],ai:e=>e.t%2===0?{n:'巻きつく',atk:4,bind:1}:{n:'締め上げる',atk:8}},
  oomukade:{n:'大百足',g:'蜈',hp:[58,62],elite:1,ai:e=>[{n:'百の足',atk:3,x:3},{n:'毒顎',atk:7,poison:3},{n:'脱皮',cleanse:1,blk:10}][e.t%3]},
  karasu:{n:'烏天狗',g:'烏',hp:[12,14],minion:1,ai:e=>e.t%2===0?{n:'つつく',atk:3,x:2}:{n:'錫杖',atk:5}},
  daitengu:{n:'大天狗',g:'狗',hp:[130,130],boss:1,ai:e=>{
    if(!e.ph&&e.hp*2<=e.max){e.ph=1;e.p2=0;return {n:'天狗倒し',say:'大天狗が本気を出した',str:2,cleanse:1,blk:15}}
    if(e.ph)return [{n:'天狗風',atk:5,x:3,shred:10},{n:'鼻高々',str:2,blk:12},{n:'大天狗の一撃',atk:22}][e.p2++%3];
    // 烏天狗は場に2羽まで（1羽残っていれば1羽だけ呼ぶ）
    const kn=foes().filter(f=>f.fid==='karasu').length;
    const m=[{n:'烏を呼ぶ',summon:['karasu','karasu'].slice(kn)},{n:'羽団扇',atk:6,x:2,shred:6},{n:'神通力',atk:12,dispel:1}][e.t%3];
    return m.summon&&!m.summon.length?{n:'羽団扇',atk:6,x:2,shred:6}:m;
  }},
  // 第二の山（黄泉）
  wanyudo:{n:'輪入道',g:'輪',hp:[42,46],ai:e=>e.t%2===0?{n:'魂を抜く',atk:5,drain:1}:{n:'轢き潰す',atk:12}},
  kyoukotsu:{n:'狂骨',g:'狂',hp:[34,38],ai:e=>e.t%2===0?{n:'井戸の怨念',atk:8,pierce:1}:{n:'骨鳴り',atk:5,vuln:1}},
  kageonna:{n:'影女',g:'影',hp:[32,36],ai:e=>e.t%2===0?{n:'影縛り',bind:1,weak:1}:{n:'影の刃',atk:6,x:2}},
  tenjouname:{n:'天井嘗め',g:'嘗',hp:[30,34],ai:e=>e.t%2===0?{n:'嘗め清める',cleanseAll:1,blk:8}:{n:'長い舌',atk:9}},
  itsumade:{n:'以津真天',g:'津',hp:[82,86],elite:1,ai:e=>[{n:'いつまで',atk:6,x:3},{n:'怨嗟の声',drain:1,bind:1,weak:1},{n:'急降下',atk:17}][e.t%3]},
  nurarihyon:{n:'ぬらりひょん',g:'瓢',hp:[155,155],boss:1,ai:e=>{
    const m=[{n:'百鬼を呼ぶ',summon:['inugami']},{n:'煙管',atk:14,drain:1},{n:'総大将の号令',atk:8,strAll:2},{n:'茶をすする',blk:12,heal:8}][e.t%4];
    return m.summon&&foes().length>=3?{n:'煙管',atk:14,drain:1}:m;
  }},
  ootakemaru:{n:'大嶽丸',g:'嶽',hp:[160,160],boss:1,ai:e=>{
    if(!e.ph&&e.hp*2<=e.max){e.ph=1;e.p2=0;return {n:'三明の剣',say:'大嶽丸が三本の剣を抜いた',str:3,cleanse:1}}
    if(e.ph)return [{n:'大通連',atk:11,pierce:1},{n:'小通連',atk:5,x:3},{n:'顕明連',atk:9,shred:12}][e.p2++%3];
    return [{n:'鬼神の剣',atk:6,x:3},{n:'鬼神の構え',blk:15,str:1},{n:'通力',atk:11,dispel:1}][e.t%3];
  }}
});
// 出る場所：序盤（easy）は変えない。中盤から先と大妖・山の主に混ぜる
ENC.mid.push(['nozuchi'],['amanojaku'],['ittan','onibi']);
ENC.deep.push(['hakaisou','onibi'],['kasa','nozuchi'],['amanojaku','onibi'],['ittan','tanuki']);
ENC.elite.push(['oomukade']);
ENC.boss.push(['daitengu']);
ENC2.mid.push(['wanyudo'],['kyoukotsu'],['kageonna','hone']);
ENC2.deep.push(['kyoukotsu','inugami'],['tenjouname','onibaba'],['wanyudo','hone'],['kageonna','inugami'],['tenjouname','rokuro']);
ENC2.elite.push(['itsumade']);
ENC2.boss.push(['nurarihyon'],['ootakemaru']);
Object.assign(ST,{
  drain:{n:'疲',c:'s-weak',d:'次の手番、気がこの値だけ減る'},
  bind:{n:'縛',c:'s-weak',d:'次の手番、引く札がこの枚数だけ減る'}
});
