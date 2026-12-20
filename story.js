
(()=>{
const chapters={
 "sheepIn": [
  [
   "sheep",
   "灯りの人、ちょうどいいところに。吾輩ちゃんを机に向かわせてほしいんだ。"
  ],
  [
   "player",
   "頼みごとなら、その弾をどけてくれる？　吾輩ちゃんの手先にしか見えないわ。"
  ],
  [
   "sheep",
   "逆だぞ。本人に『投稿まだ？』って聞けるなら、わざわざ君を待たない。"
  ],
  [
   "player",
   "じゃあ、私があなたを倒して通ったことにしましょう。告げ口にはならないわ。"
  ],
  [
   "sheep",
   "気遣いはありがたいけど、そこはフリでいいんだぞ。……あ、もう撃つのか？"
  ]
 ],
 "sheepOut": [
  [
   "sheep",
   "……フリって言ったぞ。"
  ],
  [
   "player",
   "手先に見えるかもって、ちょっと思ったでしょ。"
  ],
  [
   "sheep",
   "少しくらいはな。……森の奥に編集机がある。吾輩ちゃんはその下だぞ。"
  ],
  [
   "player",
   "机の下？　そこまで来て、なんで椅子に座らないのよ。"
  ],
  [
   "sheep",
   "吾輩ちゃんいわく『あと少しで座る』。昨日からずっとだぞ。"
  ]
 ],
 "catIn": [
  [
   "cat",
   "待て。吾輩はいま、編集の大事なところなんだ。"
  ],
  [
   "player",
   "そうなの。画面のロゴ、壁に跳ね返ってばかりだけど。"
  ],
  [
   "cat",
   "……机に戻るところだった。夜を止めたから、朝までには間に合う。"
  ],
  [
   "player",
   "朝を来させなきゃ約束は破ってない、ってこと？"
  ],
  [
   "cat",
   "そうだ。だが吾輩を倒せたら、その場で投稿する。勝ったら今日は予告だけだ。"
  ],
  [
   "player",
   "前の二本も予告だったわ。じゃあ今日は、本編が出るほうで。"
  ]
 ],
 "catOut": [
  [
   "cat",
   "……約束どおり投稿する。今の戦い、吾輩が勝ったことにしていいか？"
  ],
  [
   "player",
   "ノーカットで載せた上で言い張るなら、いいわよ。"
  ],
  [
   "cat",
   "それだと夜まで止めたのに、編集が一切ないじゃないか。……いや、ないほうが早いか。"
  ],
  [
   "player",
   "題名は『朝を止めてまでやったこと』でどう？"
  ],
  [
   "cat",
   "……倒されたところにだけ『※演出です』って入れてもいいか。"
  ],
  [
   "player",
   "いいわよ。そこは自分で編集してね。"
  ]
 ]
};
const tracks={title:"title",routeA:"route-a",sheep:"sheep",routeB:"route-b",cat:"cat"};
const names={title:"妄想Project第17弾です",routeA:"霧の冥界",sheep:"終わらぬ夜は38万キロ",routeB:"6面",cat:"6面ボス"};
const players={};let desired=null,active=null,fade=.78;const blocked=new Set;
function get(id){
 if(!id||!tracks[id])return null;
 if(!players[id]){
  const a=new Audio("audio/"+tracks[id]+".mp3");a.preload="auto";a.loop=true;a.volume=0;
  a.addEventListener("error",()=>blocked.add(id));players[id]=a;
 }
 return players[id];
}
function cue(id,seconds=.78){
 if(id===desired)return;
 desired=id;fade=Math.max(.08,seconds);const a=get(id);
 if(a){if(a.paused){try{a.currentTime=0}catch{};void a.play().catch(()=>{});}}
}
function tick(dt,gain=1){
 for(const [id,a] of Object.entries(players)){
  const goal=id===desired?.42*gain:0,step=.42*dt/fade;
  a.volume=a.volume<goal?Math.min(goal,a.volume+step):Math.max(goal,a.volume-step);
  if(id!==desired&&a.volume===0&&!a.paused)a.pause();
  if(id===desired&&!a.paused)active=id;
  a.muted=(gain===0);
 }
}
function unlock(){const a=get(desired);if(a?.paused)void a.play().catch(()=>{});}
window.STORY={chapters,names,cue,tick,unlock,status:()=>({desired,active,ready:desired?players[desired]?.readyState??0:0,error:blocked.has(desired),playing:desired?players[desired]?.paused===false:false,volume:desired?players[desired]?.volume??0:0})};
})();
