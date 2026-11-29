
/* ---------- 出来事の追加（各自で選ぶものと、全員で投票するもの） ---------- */
// その主人公の専用札から n 枚（珍・稀を中心に）
function charCards(n){
  const ch=(P&&P.ch)||'onmyoji',pool=shuffle(Object.keys(CARDS).filter(k=>CARDS[k].ch===ch&&isOpen('card',k)&&CARDS[k].r!=='c'&&styOk(k)));
  return pool.slice(0,n).map(id=>mk(id));
}
const hpCut=(n)=>{P.hp=Math.max(1,P.hp-n)};
EVENTS.push(
  {id:'utage',g:'宴',t:'鬼の宴',mode:'vote',d:'谷間で鬼たちが酒盛りをしている。こちらに気づいた鬼が、盃を掲げて手招きした。',opts:[
    {l:'宴に加わる',s:'全員の体力が全回復。宴代として全員の金が半分になる',go:()=>{forAll(()=>{P.hp=P.max;P.gold=Math.floor(P.gold/2)});return '飲めや歌えの大騒ぎで、疲れが吹き飛んだ。財布は軽くなった。'}},
    {l:'力比べを挑む',s:'大妖と戦う。勝てば各自が御守を得る',go:()=>({elite:1,text:'鬼の頭領が金棒を担いで立ち上がった。'})},
    {l:'そっと立ち去る',s:'何も起きない',go:()=>'笑い声を背に、足音を殺して先へ進んだ。'}]},
  {id:'yamabushi',g:'山',t:'山伏の修行',d:'法螺貝の音が響く。山伏が「修行をしていくか」と声をかけてきた。',opts:[
    {l:'火渡りをする',s:'体力-10。ランダムな札2枚を鍛える',can:()=>P.hp>10,go:()=>{P.hp-=10;const u=upgradeRandom(2);return u.length?`熱さに耐え抜いた。${names(u)}が鍛えられた。`:'熱さに耐え抜いたが、鍛えられる札がなかった。'}},
    {l:'断食をする',s:'最大体力-4。デッキから札を1枚取り除く',can:()=>P.max>20,sheet:()=>({title:'手放す札を選ぶ',cards:P.deck,go:c=>{P.max-=4;P.hp=Math.min(P.hp,P.max);P.deck=P.deck.filter(x=>x!==c);return `体は細ったが、迷いが消えた。「${cname(c)}」を手放した。`}})},
    {l:'見学する',s:'何も起きない',go:()=>'山伏の背中を見送り、先を急いだ。'}]},
  {id:'chagama',g:'釜',t:'化け狸の茶釜',d:'道端に立派な茶釜が置いてある。よく見ると、尻尾がのぞいている。',opts:[
    {l:'茶を沸かしてもらう',s:'体力を12回復し、霊薬を1つ得る',go:()=>{P.hp=Math.min(P.max,P.hp+12);const k=gainPot();return `熱い茶で体が温まった。${k?POTS[k].n+'も分けてもらった。':''}`}},
    {l:'茶釜を売りに出す',s:'金+75。祟りを受ける',go:()=>{P.gold+=75;P.deck.push(mk('tatari'));return '茶釜はよい値で売れた。だが、デッキに「祟り」が加わった。'}},
    {l:'撫でてみる',s:'半々で珍しい札3枚から1枚選ぶか、引っかかれて体力-6',go:()=>{if(R()<.5)return {text:'狸は気持ちよさそうに目を細め、札を広げてみせた。',cards:rollCards(3,false,['u'])};hpCut(6);return '狸が驚いて引っかいた。体力-6。'}}]},
  {id:'kottou',g:'壺',t:'旅の骨董屋',d:'大八車に古道具を積んだ商人が、珍しい品と取り替えないかと持ちかけてきた。',opts:[
    {l:'御守を売る',s:'最後に得た御守を手放し、金+110',can:()=>P.relics.some((r,i)=>i>0&&!RELICS[r].start),go:()=>{const r=[...P.relics].reverse().find(x=>!RELICS[x].start&&x!==P.relics[0]);P.relics=P.relics.filter(x=>x!==r);if(r==='hyotan'){P.max-=10;P.hp=Math.min(P.hp,P.max)}P.gold+=110;return `${RELICS[r].n}を手放し、金を110受け取った。`}},
    {l:'札を取り替える',s:'札を1枚手放し、同じ珍しさの札3枚から1枚選ぶ',sheet:()=>({title:'手放す札を選ぶ',cards:P.deck.filter(c=>def(c).t!=='x'),go:c=>{P.deck=P.deck.filter(x=>x!==c);const r=def(c).r==='b'?'c':def(c).r;return {text:`「${cname(c)}」を手放した。商人が代わりの札を並べた。`,cards:rollCards(3,false,[r])}}})},
    {l:'冷やかして去る',s:'何も起きない',go:()=>'商人の口上を聞き流して先へ進んだ。'}]},
  {id:'koya',g:'炉',t:'山小屋',mode:'vote',d:'吹雪の中に山小屋を見つけた。囲炉裏には薪が残っている。',opts:[
    {l:'一晩休む',s:'全員の体力を最大の35%回復',go:()=>{forAll(()=>{P.hp=Math.min(P.max,P.hp+Math.round(P.max*.35))});return 'ぐっすり眠り、体の芯まで温まった。'}},
    {l:'囲炉裏で札を清める',s:'各自のランダムな札1枚を鍛える',go:()=>{const t=[];forAll(pl=>{const u=upgradeRandom(1);if(u.length)t.push((coop()?plName(pl)+'：':'')+names(u))});return `火にかざした札が力を帯びた。${t.length?'<br>'+t.join('<br>'):''}`}},
    {l:'外の気配を探る',s:'全員 金+30。妖怪と戦う',go:()=>{forAll(()=>{P.gold+=30});return {fight:1,text:'雪の中に落ちていた小銭を拾った途端、妖怪が飛びかかってきた。'}}}]},
  {id:'hyakumono',g:'灯',t:'百物語',mode:'vote',d:'古寺で、百本の灯をともして怪談を語る会が開かれている。',opts:[
    {l:'最後まで語る',s:'全員の最大体力+5。百本目で大妖が現れる',go:()=>{forAll(()=>{P.max+=5;P.hp+=5});return {elite:1,text:'百本目の灯が消えたとき、闇の中から何かが現れた。'}}},
    {l:'途中で抜ける',s:'各自が霊薬を1つ得る',go:()=>{const t=[];forAll(pl=>{const k=gainPot();t.push((coop()?plName(pl)+'：':'')+(k?POTS[k].n:'薬袋がいっぱいだった'))});return `住職が土産を持たせてくれた。<br>${t.join('<br>')}`}},
    {l:'聞かずに去る',s:'何も起きない',go:()=>'背筋の寒さを振り払い、寺をあとにした。'}]},
  {id:'inari',g:'稲',t:'稲荷の社',d:'朱塗りの鳥居が続く先に、狐の像が並ぶ社がある。',opts:[
    {l:'油揚げを供える',s:'金-30。自分の主人公の札（珍・稀）3枚から1枚選ぶ',can:()=>P.gold>=30,go:()=>{P.gold-=30;const cs=charCards(3);return cs.length?{text:'狐の像の目が光り、札が三枚現れた。',cards:cs}:'狐の像は黙ったままだった。'}},
    {l:'手を合わせる',s:'体力を10回復',go:()=>{P.hp=Math.min(P.max,P.hp+10);return '心が澄み、体が軽くなった。'}},
    {l:'鈴を鳴らす',s:'霊薬を1つ得る',go:()=>{const k=gainPot();return k?`鈴の音とともに、${POTS[k].n}が足元に落ちていた。`:'薬袋がいっぱいだった。'}}]},
  {id:'tsujigiri',g:'辻',t:'辻斬り',mode:'vote',d:'辻に覆面の侍が立ちはだかった。「通りたくば、腕を見せよ」',opts:[
    {l:'受けて立つ',s:'大妖と戦う。勝てば各自が御守を得る',go:()=>({elite:1,text:'刀が抜かれた。'})},
    {l:'金を差し出す',s:'全員の金が4割減る',go:()=>{forAll(()=>{P.gold=Math.floor(P.gold*.6)});return '侍は金を受け取ると、闇に消えた。'}},
    {l:'走って逃げる',s:'全員の体力-8（1は残る）',go:()=>{forAll(()=>hpCut(8));return '背中を斬られながらも、なんとか逃げ切った。'}}]}
);
