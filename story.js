
(()=>{
const chapters={
 "sheepIn": [
  [
   "sheep",
   "おお、ちょうどいいところに来たな！\nちょっと頼みたいことがあるんだぞ。"
  ],
  [
   "player",
   "出たわね。夜明けを奪った奴の手先！"
  ],
  [
   "sheep",
   "まあ、ボクはアイツと無関係じゃないけど……。"
  ],
  [
   "player",
   "自白が早くて助かるわ。"
  ],
  [
   "sheep",
   "待て待て！　むしろアイツに用があるなら好都合なんだぞ！"
  ],
  [
   "player",
   "仲間のところまで案内してくれるの？\nそれじゃ、まずは武器を捨てなさい。"
  ],
  [
   "sheep",
   "初対面の奴に丸腰になれって言われて、なる奴がいるか！"
  ],
  [
   "player",
   "じゃあ、丸腰にしてあげる！"
  ]
 ],
 "sheepOut": [
  [
   "sheep",
   "だから！　アイツに動画を投稿させてほしいんだって！"
  ],
  [
   "player",
   "……なんだ。私と同じ目的じゃない。"
  ],
  [
   "sheep",
   "ボクはそう言おうとしてたんだぞ！！"
  ],
  [
   "player",
   "直接言えばいいじゃない。"
  ],
  [
   "sheep",
   "それができたら、こんなところで人を待ってないぞ……。"
  ],
  [
   "player",
   "ふーん。随分と面倒な立場なのね。"
  ],
  [
   "sheep",
   "とにかく頼んだぞ！\nアイツ、日が昇らなきゃ明日にならないとか言い出したんだ！"
  ],
  [
   "player",
   "……その頭も一緒に直してくるわ。"
  ]
 ],
 "catIn": [
  [
   "cat",
   "随分と眩しいものを持っておるな。\nせっかく暗くしてやったというのに。"
  ],
  [
   "player",
   "夜明けを返しなさい。\nあと、動画を編集して投稿しなさい。"
  ],
  [
   "cat",
   "明日やると言ったんじゃ。\nまだ今日じゃろう？"
  ],
  [
   "player",
   "あんたが明日を来なくしたんでしょうが！"
  ],
  [
   "cat",
   "そうじゃぞ。\n約束を破らぬよう、わざわざ手を尽くしたんじゃ。"
  ],
  [
   "player",
   "約束を守る努力を編集に回しなさいよ！"
  ],
  [
   "cat",
   "何を言うか。編集せずに済む方法を考えておったのに、編集してしまっては本末転倒じゃろう。"
  ],
  [
   "player",
   "……いいわ。その無駄な努力ごと、ぶっ飛ばしてあげる！"
  ]
 ],
 "catOut": [
  [
   "cat",
   "ぐぬぬ……。\nそこまでして吾輩に編集させたいのか……。"
  ],
  [
   "player",
   "夜明けを取り戻しに来たのよ。そっちがついで。"
  ],
  [
   "cat",
   "ついででここまで痛めつけられたのか、吾輩は！？"
  ],
  [
   "player",
   "さあ、明日を迎える準備はできた？"
  ],
  [
   "cat",
   "……分かった。夜は明けさせてやる。\nじゃが、編集に関してはまだ話し合いの余地があると思うんじゃが。"
  ],
  [
   "player",
   "その話し合い、朝まで付き合ってあげるわ。"
  ]
 ],
 "catOutContinued": [
  [
   "cat",
   "おぬし……何度倒しても戻ってきおって……。"
  ],
  [
   "player",
   "最後に立っていた方が勝ちなのよ！"
  ],
  [
   "cat",
   "ほう。では、それまで吾輩が立っておった分はどうなる？"
  ],
  [
   "player",
   "終わったことよ。"
  ],
  [
   "cat",
   "便利な頭をしておるのう……。"
  ],
  [
   "player",
   "とにかく夜明けと投稿！　忘れないでよね！"
  ],
  [
   "cat",
   "……ふむ。おぬしの勝ち方はよく分かった。\nよーく覚えておくとしよう。"
  ]
 ],
 "catLast": [
  [
   "cat",
   "まだ立っているとは。お前、今までいくら徳を積んだんだ？"
  ],
  [
   "player",
   "さあ。締切なら、あなたの分まで覚えてるけど。"
  ],
  [
   "cat",
   "では最後の運試しだ。吾輩を倒すか、この夜が割れるまで耐えてみせろ！"
  ]
 ]
};
const audioRoot=new URL("audio/",document.currentScript.src);
const tracks={title:"title",routeA:"route-a",sheep:"sheep",routeB:"route-b",cat:"cat",endBad:"ending-bad",endGood:"ending-good",endCredits:"ending-credits"};
const names={title:"妄想Project第17弾です",routeA:"霧の冥界",sheep:"終わらぬ夜は38万キロ",routeB:"6面",cat:"6面ボス",endBad:"消えた博麗の巫女",endGood:"配信用エンディングテーマ",endCredits:"並行する古き良き時代　～ Contemporary Period"};
const players={};let capture=null,desired=null,active=null,fade=.78;
function wire(a){
 if(!capture||capture.nodes.has(a))return;
 try{
  // Tap the media stream without intercepting audible element playback.
  const stream=a.captureStream?.()??a.mozCaptureStream?.();
  if(stream){
   const gain=capture.context.createGain();gain.gain.value=a.muted?0:a.volume;gain.connect(capture.tap);
   let input=null;
   const refresh=()=>{
    input?.disconnect();input=null;
    if(!stream.getAudioTracks().length)return;
    try{input=capture.context.createMediaStreamSource(stream);input.connect(gain);}catch{}
   };
   stream.addEventListener("addtrack",refresh);stream.addEventListener("removetrack",refresh);
   a.addEventListener("volumechange",()=>{gain.gain.value=a.muted?0:a.volume;});
   capture.nodes.set(a,{stream,gain});refresh();return;
  }
  // Safari and other browsers without element capture use a same-origin
  // source; keep file playback untouched where browser policy blocks it.
  const src=capture.context.createMediaElementSource(a);
  src.connect(capture.context.destination);src.connect(capture.tap);
  capture.nodes.set(a,{src});
 }catch{}
}
function recordAudio(context,tap){
 if(capture||location.protocol==="file:")return;
 capture={context,tap,nodes:new Map()};Object.values(players).forEach(wire);
}
const blocked=new Set;
function get(id){
 if(!id||!tracks[id])return null;
 if(!players[id]){
  const a=new Audio(new URL(tracks[id]+".mp3",audioRoot).href);a.preload="auto";a.loop=true;a.volume=0;
  a.addEventListener("error",()=>blocked.add(id));players[id]=a;wire(a);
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
window.STORY={chapters,names,cue,tick,unlock,recordAudio,status:()=>({desired,active,ready:desired?players[desired]?.readyState??0:0,error:blocked.has(desired),playing:desired?players[desired]?.paused===false:false,volume:desired?players[desired]?.volume??0:0})};
})();
