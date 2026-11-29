
/* 第二の山（黄泉比良坂）の妖怪 */
Object.assign(FOES,{
  hitotsume:{n:'一つ目小僧',g:'目',hp:[30,34],ai:e=>e.t%2===0?{n:'驚かす',weak:2}:{n:'体当たり',atk:10}},
  rokuro:{n:'ろくろ首',g:'首',hp:[40,44],ai:e=>e.t%2===0?{n:'伸びる首',atk:6,x:2}:{n:'締め付け',atk:9,weak:1}},
  inugami:{n:'犬神',g:'犬',hp:[22,26],ai:e=>e.t%3===2?{n:'遠吠え',strAll:1}:{n:'噛みつき',atk:8}},
  onibaba:{n:'鬼婆',g:'婆',hp:[50,54],ai:e=>[{n:'包丁',atk:13},{n:'呪い唄',curse:2,weak:1},{n:'煮込む',blk:10,str:2}][e.t%3]},
  nureonna:{n:'濡れ女',g:'濡',hp:[40,44],ai:e=>e.t%2===0?{n:'絡みつく',atk:6,poison:3}:{n:'水の衣',blk:12}},
  nekomata:{n:'猫又',g:'又',hp:[36,40],ai:e=>e.t%3===2?{n:'化ける',str:2,blk:6}:{n:'二又の尾',atk:4,x:3}},
  hone:{n:'骸骨',g:'骨',hp:[18,22],st:{thorns:2},ai:()=>R()<.5?{n:'骨打ち',atk:7}:{n:'組みつく',atk:4,vuln:1}},
  nue:{n:'鵺',g:'鵺',hp:[80,85],elite:1,ai:e=>[{n:'雷鳴',atk:5,x:3},{n:'不吉な声',weak:2,vuln:1,curse:1},{n:'稲妻',atk:18}][e.t%3]},
  gasha:{n:'がしゃどくろ',g:'骸',hp:[80,85],elite:1,st:{thorns:1},ai:e=>[{n:'握り潰す',atk:15},{n:'骨の雨',atk:3,x:4},{n:'怨念',str:2,blk:12}][e.t%3]},
  orochi:{n:'八岐大蛇',g:'蛇',hp:[160,160],boss:1,ai:e=>[{n:'八つの牙',atk:3,x:4},{n:'毒の息',atk:9,poison:3},{n:'脱皮',blk:20,str:2},{n:'酒乱',atk:18}][e.t%4]}
});
const ENC2={
  mid:[['hitotsume','hone'],['rokuro'],['inugami','inugami'],['nureonna'],['nekomata'],['onibaba']],
  deep:[['rokuro','hone'],['onibaba','inugami'],['nureonna','hone'],['nekomata','inugami'],['hitotsume','inugami'],['onibaba']],
  elite:[['nue'],['gasha']],
  boss:[['orochi']]
};
