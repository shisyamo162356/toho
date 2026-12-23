(()=>{
"use strict";
const by=id=>document.getElementById(id);
const difficulty={
 easy:{en:"Easy",jp:"イージー",line:"灯りをたどって、物語の先へ。",rule:"専用の道中・スペルカード。大きな隙間と読みやすい軌道。HP制スペルにもボムが通用します。"},
 normal:{en:"Normal",jp:"ノーマル",line:"弾の流れを読み、自分の道を見つける。",rule:"灯影異聞の基準となる難易度。HP制スペルではボムのダメージを防がれます。"},
 hard:{en:"Hard",jp:"ハード",line:"昨日の避け方では、夜は越えられない。",rule:"道中の敵が強化され、迷える子羊？の全攻撃と吾輩ちゃんのラストスペルが変わります。"}
};
const titleFont='"Yu Mincho","Hiragino Mincho ProN",serif';
const names={
 standard:["灯を連れて、まっすぐに。","追尾狐火と鈴の爆発。狙いを定めたくない場面にも強い。"],
 power:["一音を重ねて、十重に響かせる。","鈴を当て続けると最大３倍。背面のお札で行き違う敵も狙える。"],
 photo:["撃たずに写す。写して撃ち返す。","撮影で消した敵弾を反撃に。弾消しで全画面撮影と自動撮影を溜める。"],
 slash:["ひと呼吸のあと、風が走る。","高速で風の軌跡、静止して葉弾を一点に集める。低速は溜めて離し、旋風を1個放つ。展開中は高速射撃・低速の焦点射撃で追撃。"]
};
const tags=["零れた火が、森の奥へ続いている。","開く場所は、灯だけが知っている。","灯の間を、赤い火の粉が駆ける。","近づく音と、遠ざかる音。","火の道が交わる、その一瞬。","最後の灯は、そう簡単には消えない。","背後で、赤い灯が揺れた。","渡るたび、向こう岸がずれていく。","薄闇の向こうに、誰かが待っている。"];
function preview(el,b){
 const kind=b.dataset.go.split("-")[1];
 if(el.id==="difficulty"){
  const data=difficulty[kind];if(!data||el.dataset.choice===kind)return;
  el.dataset.choice=kind;
  by("diffEnglish").textContent=data.en;by("diffFlavor").textContent=data.line;by("diffRule").textContent=data.rule;
 }else{
  if(!names[kind]||el.dataset.choice===kind)return;
  el.dataset.choice=kind;
  by("shipKitName").textContent=b.querySelector("strong").textContent;
  by("shipFlavor").textContent=names[kind][0];by("shipTactics").textContent=names[kind][1];
  by("shipTech").replaceChildren(...[...b.querySelectorAll(".ship-line")].map(e=>e.cloneNode(true)));
  by("shipSpec").textContent=b.querySelector("[data-hit-size]").textContent;
  by("shipKitIcon").replaceChildren(b.querySelector("svg").cloneNode(true));
 }
 for(const option of el.querySelectorAll(".select-option"))option.classList.toggle("is-current",option===b);
}
for(const id of ["difficulty","shipSelect"]){
 const el=by(id);
 for(const b of el.querySelectorAll(".select-option")){
  b.addEventListener("focus",()=>preview(el,b));
  b.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")b.focus({preventScroll:true});});
 }
}
function prepare(id,pending){
 if(id==="difficulty"){
  const el=by(id),option=el.querySelector('[data-go="diff-'+(pending?.difficulty??"normal")+'"]');
  preview(el,option);return option;
 }
 if(id==="shipSelect"){
  const el=by(id),option=el.querySelector(".select-option"),d=difficulty[pending?.difficulty]??difficulty.normal;
  by("shipContext").textContent=(pending?.bonus?(pending.practice?"おまけ練習":"真剣勝負"):pending?.practice?"練習":"EXTRA")+" ／ "+(pending?.bonus?"5枚継続戦":d.jp);
  preview(el,option);return option;
 }
 return null;
}
function drawChapter(ctx,W,card,reduce){
 if(!card||card.age<card.lead)return;
 const n=card.number,t=card.age-card.lead,d=card.duration-card.lead;
 const a=Math.max(0,Math.min(1,t/.29,(d-t)/.32));
 const accent=card.route?"#a5eedb":"#ffcf9c", mid=W/2;
 ctx.save();ctx.globalAlpha=a;ctx.translate(0,reduce?0:(1-Math.min(1,t/.34))**3*7);
 const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,"#10132400");g.addColorStop(.24,"#101324e8");g.addColorStop(.76,"#17172ee8");g.addColorStop(1,"#10132400");
 ctx.fillStyle=g;ctx.fillRect(0,103,W,103);
 ctx.strokeStyle=accent+"ab";ctx.lineWidth=1;
 const reach=reduce?137:137*Math.min(1,t/.42);
 for(const y of [104.5,204.5]){
  ctx.beginPath();ctx.moveTo(mid-reach,y);ctx.lineTo(mid+reach,y);ctx.stroke();
  for(const x of [mid-reach,mid+reach]){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=accent;ctx.fillRect(-2,-2,4,4);ctx.restore();}
 }
 ctx.textAlign="center";ctx.textBaseline="alphabetic";ctx.fillStyle=accent;ctx.font="600 10px monospace";
 ctx.fillText("EXTRA STAGE   /   "+card.place,mid,126);
 ctx.font="600 27px "+titleFont;ctx.fillStyle="#fff5e2";ctx.fillText(card.title,mid,161);
 ctx.font="500 12px "+titleFont;ctx.fillStyle="#ede0e6";ctx.fillText(card.subtitle,mid,185);
 ctx.restore();
}
window.PRESENTATION=Object.freeze({prepare,drawChapter});
})();
