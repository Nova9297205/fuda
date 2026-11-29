
/* ---------- 後から解放する3人：流派と、解放に要る功徳 ----------
   傀儡師（功徳330）・琵琶法師（640）・博徒（880）。それぞれ流派は3つ（1つ目は基本、2つ目は修行2段、3つ目は5段で解放） */
Object.assign(STYLES,{
  kugutsu:[{id:'ayatsuri',n:'操り流',d:'人形を並べて戦う基本の構え'},
    {id:'migawari',n:'身代わり流',lv:2,d:'身代わり人形で耐え、糸で打つ',relic:'karakuridokei',deck:['zan','zan','zan','zan','mamori','mamori','mamori','kawarimi','kawarimi','itohiki']},
    {id:'bunraku',n:'文楽流',lv:5,d:'呪い人形で毒を撒き、壊れるたびに祟る',relic:'joruri',hp:-3,deck:['zan','zan','zan','zan','mamori','mamori','mamori','noroiningyo','karakuri','kawarimi']}],
  biwa:[{id:'heikyoku',n:'平曲流',d:'譜に合わせて一節を奏でる基本の構え'},
    {id:'dannoura',n:'壇ノ浦流',lv:2,d:'譜に合った撥で打ちこむ',relic:'zouge',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','nagare','bachi']},
    {id:'hoichi',n:'芳一流',lv:5,d:'語りで身を守り、一節で癒やす',relic:'kesa',hp:3,deck:['zan','zan','zan','mamori','mamori','mamori','mamori','katari','katari','kanenokoe']}],
  bakuto:[{id:'chouhan',n:'丁半流',d:'目を読んで張る基本の構え'},
    {id:'ittenbari',n:'一点張り流',lv:2,d:'六の目にすべてを賭ける',relic:'irezumi',deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','ikasama','saime']},
    {id:'ookubo',n:'大博打流',lv:5,d:'振るたびに大きく張る',relic:'kinsai',hp:-4,deck:['zan','zan','zan','zan','mamori','mamori','mamori','mamori','ookubo','ookubo']}]
});
UNLOCKS.push({at:330,items:[['char','kugutsu']]},{at:640,items:[['char','biwa']]},{at:880,items:[['char','bakuto']]});
UNLOCKS.sort((a,b)=>a.at-b.at);
Object.assign(LOCK,{'char:kugutsu':330,'char:biwa':640,'char:bakuto':880});

// 主人公の札の見直し（段階後の調整）：紙の上で同じ気の札より弱いものを、選びたくなるところまで上げる
//  ・力の札（毎ターン効く・戦い全体に効く）で気2は重すぎたもの → 気1
//  ・数字が同じ役割の札に届いていないもの → 数字を上げる
(()=>{
  const S=(id,o)=>{if(CARDS[id])Object.assign(CARDS[id],o)};
  S('musou',{c:1,cu:0});                       // 天下無双：攻撃のたび力+1（そのターン）
  S('mai',{v:[4,4],u:[6,5]});                  // 剣舞：先に使った札1枚につき+3 → +4
  S('noroikugi',{v:[4],u:[6]});                // 呪い釘：毒3 → 4（脆1はそのまま）
  S('keikoku',{c:1,cu:0});                     // 傾国：化けるたびに敵全体へ惑
  S('kaihou',{c:1,cu:0});                      // 九尾解放：九尾の姿が2ターン長く
  S('karakuriyashiki',{c:1,cu:0});             // からくり屋敷：人形4体まで
  S('tsukuroi',{v:[3,1,6],u:[5,2,8]});         // 繕い：守り4 → 6
  S('tekkaba',{v:[3],u:[4]});                  // 鉄火場：割り振った札で守り2 → 3
  S('tehon',{v:[8],u:[11]});                   // 手本引き：守り7 → 8
  S('tsumabiki',{v:[5],u:[7]});                // 爪弾き：気0で4 → 5
  // 一曲：気1 → 気0。強化すると2枚引く
  S('ikkyoku',{c:0,cu:0,v:[1],u:[2],d:'譜を2音進める（どの音にもなる）。{0}枚引く。',sh:'2音進む 引{0}',fx:v=>draw(v[0])});
})();
