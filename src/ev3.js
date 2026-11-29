/* ---------- 出来事の追加（その3） ----------
   10種類。投票で決めるもの（協力プレイ）が2つ。ch のついた選択肢は、その主人公のときだけ出る（7人それぞれに1つずつ） */
// 主人公の御守のうち、まだ持っていないもの（なければふつうの御守）
function charRelic(){
  const ch=P.ch,own=Object.keys(RELICS).filter(k=>RELICS[k].ch===ch&&!RELICS[k].start&&relicOk(k));
  return own.length?pick(own):rollRelic();
}
// 札を1枚、稀な札に変える（祟り・穢れは変えない）
function transformRare(){
  const cs=P.deck.filter(c=>def(c).t!=='x');if(!cs.length)return null;
  const c=pick(cs),ids=rareIds();if(!ids.length)return null;
  const n=mk(pick(ids));P.deck=P.deck.map(x=>x===c?n:x);
  return [c,n];
}
const upTyped=(t,n)=>{const up=shuffle(P.deck.filter(c=>!c.up&&def(c).t===t)).slice(0,n);up.forEach(c=>{c.up=true});return up};
EVENTS.push(
  {id:'yukionna',g:'雪',t:'雪女の宿',d:'吹雪の夜、白い着物の女が戸口に立っていた。「今夜は泊まっていきなさい」',opts:[
    {l:'泊めてもらう',s:'体力を最大の50%回復。最大体力-3',go:()=>{P.max-=3;P.hp=Math.min(P.max,P.hp+Math.round(P.max*.5));return '暖かい夜具で眠った。目覚めると、指先がまだ冷たい。最大体力-3。'}},
    {l:'氷の簪を受け取る',s:'御守を1つ得る。祟りを受ける',go:()=>{const r=rollRelic();P.deck.push(mk('tatari'));if(!r)return '簪は溶けて消えた。デッキに「祟り」が加わった。';gainRelic(r);return `女は「${RELICS[r].n}」を差し出し、吹雪に消えた。デッキに「祟り」が加わった。<br><small>${RELICS[r].d}</small>`}},
    {l:'礼を言って去る',s:'何も起きない',go:()=>'吹雪の中、次の宿を探して歩き出した。'},
    {l:'神楽で吹雪を鎮める',s:'体力が全回復し、最大体力+3',ch:'miko',go:()=>{P.max+=3;P.hp=P.max;return '鈴の音に吹雪がやみ、女は静かに微笑んだ。体力が全回復した。最大体力+3。'}}]},
  {id:'rokuro',g:'首',t:'ろくろ首の茶屋',d:'峠の茶屋の女将が、首をするすると伸ばして団子を差し出した。',opts:[
    {l:'団子を食べる',s:'金-15。体力を18回復',can:()=>P.gold>=15,go:()=>{P.gold-=15;P.hp=Math.min(P.max,P.hp+18);return '甘い団子で力がわいてきた。'}},
    {l:'茶葉を分けてもらう',s:'金-25。霊薬を1つ得る',can:()=>P.gold>=25,go:()=>{P.gold-=25;const k=gainPot();return k?`女将は首を伸ばして棚の奥から${POTS[k].n}を取ってくれた。`:'薬袋がいっぱいで持てなかった。'}},
    {l:'驚いて逃げ出す',s:'何も起きない',go:()=>'振り返ると、首がまだこちらを見ていた。'},
    {l:'一曲聞かせる',s:'金+60。霊薬を1つ得る',ch:'biwa',go:()=>{P.gold+=60;const k=gainPot();return `女将は首を揺らして聞き入り、たっぷりと心付けをくれた。金+60。${k?POTS[k].n+'も持たせてくれた。':''}`}}]},
  {id:'kage',g:'影',t:'影法師',d:'夕暮れの山道で、自分の影がひとりでに歩き出した。',opts:[
    {l:'影に札を渡す',s:'札を1枚取り除く',sheet:()=>({title:'影に渡す札を選ぶ',cards:P.deck,go:c=>{P.deck=P.deck.filter(x=>x!==c);return `影は「${cname(c)}」を受け取ると、足元に戻ってきた。`}})},
    {l:'影を追いかける',s:'半々で稀な札3枚から1枚選ぶか、体力-10',go:()=>{if(R()<.5)return {text:'影は崖の上で立ち止まり、札を広げてみせた。',cards:rollCards(3,false,['r'])};hpCut(10);return '影を追って転び、体力-10。'}},
    {l:'目を閉じてやり過ごす',s:'何も起きない',go:()=>'目を開けると、影は足元に戻っていた。'},
    {l:'影に化けて入れ替わる',s:'妖狐の札（珍・稀）3枚から1枚選ぶ。最大体力+3',ch:'yoko',go:()=>{P.max+=3;P.hp+=3;const cs=charCards(3);return cs.length?{text:'影になって影を化かした。影は札を落として逃げていった。最大体力+3。',cards:cs}:'影は逃げていった。最大体力+3。'}}]},
  {id:'kamikakushi',g:'霧',t:'神隠しの森',mode:'vote',d:'深い霧の森で、いつのまにか道を見失った。どこからか子守唄が聞こえる。',opts:[
    {l:'唄のする方へ進む',s:'各自のランダムな札1枚が、稀な札に変わる',go:()=>{const t=[];forAll(pl=>{const r=transformRare();if(r)t.push((coop()?plName(pl)+'：':'')+`「${cname(r[0])}」が「${cname(r[1])}」に`)});return `霧が晴れると、札の一枚が見知らぬ札に変わっていた。${t.length?'<br>'+t.join('<br>'):''}`}},
    {l:'来た道を引き返す',s:'全員の体力-6（1は残る）',go:()=>{forAll(()=>hpCut(6));return '茨に引っかかれながら、なんとか森を抜けた。'}},
    {l:'立ち止まって祈る',s:'各自が霊薬を1つ得る',go:()=>{const t=[];forAll(pl=>{const k=gainPot();t.push((coop()?plName(pl)+'：':'')+(k?POTS[k].n:'薬袋がいっぱいだった'))});return `唄がやみ、足元に小さな包みが置かれていた。<br>${t.join('<br>')}`}}]},
  {id:'ema',g:'馬',t:'絵馬掛け',d:'古い社に、願いを書いた絵馬がびっしりと掛かっている。',opts:[
    {l:'勝ちを願う',s:'ランダムな攻撃の札2枚を鍛える',go:()=>{const u=upTyped('a',2);return u.length?`${names(u)}が鍛えられた。`:'鍛えられる札がなかった。'}},
    {l:'無事を願う',s:'ランダムな技の札2枚を鍛える',go:()=>{const u=upTyped('s',2);return u.length?`${names(u)}が鍛えられた。`:'鍛えられる札がなかった。'}},
    {l:'富を願う',s:'金+45',go:()=>{P.gold+=45;return '賽銭箱の下に、誰かの落とした小判があった。金+45。'}},
    {l:'武運を願う',s:'デッキの「斬撃」をすべて鍛える',ch:'samurai',go:()=>{const u=P.deck.filter(c=>c.id==='zan'&&!c.up);u.forEach(c=>{c.up=true});return u.length?`刀が鳴った。「斬撃」${u.length}枚が鍛えられた。`:'鍛えられる「斬撃」がなかった。'}}]},
  {id:'mikoshi',g:'入',t:'見越し入道',d:'大きな坊主が、ぬっと道をふさいだ。見上げるほどに、背が伸びていく。',opts:[
    {l:'「見越したぞ」と叫ぶ',s:'半々で最大体力+8か、体力-12（1は残る）',go:()=>{if(R()<.5){P.max+=8;P.hp+=8;return '入道はみるみる縮んで消えた。最大体力+8。'}hpCut(12);return '入道に踏みつけられた。体力-12。'}},
    {l:'足元をすり抜ける',s:'体力-5。金+35',go:()=>{hpCut(5);P.gold+=35;return '股の下をくぐると、足元に小銭が散らばっていた。金+35。'}},
    {l:'目をそらして引き返す',s:'何も起きない',go:()=>'見上げないように、来た道を戻った。'},
    {l:'丁半で勝負を挑む',s:'半々で御守を1つ得るか、金を半分失う',ch:'bakuto',go:()=>{if(R()<.5){const r=rollRelic();if(!r)return '入道は笑って消えた。';gainRelic(r);return `丁！ 入道は悔しそうに「${RELICS[r].n}」を置いて消えた。<br><small>${RELICS[r].d}</small>`}const g=Math.floor(P.gold/2);P.gold-=g;return `半……金を${g}取られた。`}}]},
  {id:'tsukumo',g:'付',t:'付喪神の市',d:'古道具たちが手足を生やし、夜市を開いている。「人間のお客とは珍しい」',opts:[
    {l:'古い御守を買う',s:'金-90。御守を1つ得る',can:()=>P.gold>=90,go:()=>{P.gold-=90;const r=rollRelic();if(!r)return '目ぼしい品はなかった。';gainRelic(r);return `古い「${RELICS[r].n}」を譲ってもらった。<br><small>${RELICS[r].d}</small>`}},
    {l:'祟りを引き取ってもらう',s:'金-20。使えない札を1枚取り除く',can:()=>P.gold>=20&&P.deck.some(c=>def(c).t==='x'),go:()=>{P.gold-=20;const c=P.deck.find(x=>def(x).t==='x');P.deck=P.deck.filter(x=>x!==c);return `付喪神が「${cname(c)}」をおいしそうに食べた。`}},
    {l:'冷やかして帰る',s:'何も起きない',go:()=>'提灯の明かりを背に、市をあとにした。'},
    {l:'古道具を人形に仕立てる',s:'傀儡師の御守を1つ得る',ch:'kugutsu',go:()=>{const r=charRelic();if(!r)return '仕立てられる道具がなかった。';gainRelic(r);return `古道具が「${RELICS[r].n}」になった。<br><small>${RELICS[r].d}</small>`}}]},
  {id:'yamabiko',g:'彦',t:'山彦',d:'谷に向かって叫ぶと、少し遅れて同じ声が返ってきた。',opts:[
    {l:'札の名を叫ぶ',s:'体力-8。札を1枚選んで、写しを得る',can:()=>P.hp>8,sheet:()=>({title:'叫ぶ札を選ぶ',cards:P.deck.filter(c=>def(c).t!=='x'),go:c=>{P.hp-=8;const d=mk(c.id,c.up);P.deck.push(d);return `谷から「${cname(d)}」が返ってきた。体力-8。`}})},
    {l:'自分の名を叫ぶ',s:'最大体力+3',go:()=>{P.max+=3;P.hp+=3;return '自分の声に励まされた。最大体力+3。'}},
    {l:'黙って去る',s:'何も起きない',go:()=>'谷の静けさを背に、先へ進んだ。'},
    {l:'式神を谷に放つ',s:'陰陽師の札（珍・稀）3枚から1枚選ぶ。ランダムな札1枚を鍛える',ch:'onmyoji',go:()=>{const u=upgradeRandom(1),cs=charCards(3);const t=`式神が谷の声を連れ帰った。${u.length?names(u)+'が鍛えられた。':''}`;return cs.length?{text:t,cards:cs}:t}}]},
  {id:'nekoshukai',g:'猫',t:'猫又の集会',mode:'vote',d:'月夜の空き地に、尾が二股に分かれた猫たちが集まっている。',opts:[
    {l:'魚を差し出す',s:'全員 金-20（足りなければあるだけ）。各自が霊薬を2つ得る',go:()=>{const t=[];forAll(pl=>{P.gold=Math.max(0,P.gold-20);const got=[gainPot(),gainPot()].filter(Boolean).map(k=>POTS[k].n);t.push((coop()?plName(pl)+'：':'')+(got.length?got.join('と'):'薬袋がいっぱいだった'))});return `猫たちは喜んで、拾い物を分けてくれた。<br>${t.join('<br>')}`}},
    {l:'輪に加わって踊る',s:'全員の体力を15回復',go:()=>{forAll(()=>{P.hp=Math.min(P.max,P.hp+15)});return '月が傾くまで踊り明かした。体が軽い。'}},
    {l:'長老猫に挑む',s:'大妖と戦う。勝てば各自が御守を得る',go:()=>({elite:1,text:'長老猫の尾が、青白い炎をまとって揺れた。'})}]},
  {id:'ningyo',g:'鱗',t:'人魚の浜',d:'浜の老婆が、桶の中の肉を指さした。「人魚の肉じゃ。食えば長生きするぞ」',opts:[
    {l:'肉を食べる',s:'最大体力+10。祟りを2枚受ける',go:()=>{P.max+=10;P.hp+=10;P.deck.push(mk('tatari'),mk('tatari'));return '体の奥から力がわいた。だが、デッキに「祟り」が2枚加わった。最大体力+10。'}},
    {l:'鱗だけもらう',s:'霊薬を1つ得る',go:()=>{const k=gainPot();return k?`虹色の鱗は${POTS[k].n}になった。`:'薬袋がいっぱいだった。'}},
    {l:'断って去る',s:'何も起きない',go:()=>'老婆の笑い声が、波の音に消えた。'}]}
);
