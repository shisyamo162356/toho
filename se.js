/* Synthesized local audio cues, independent of bullet physics and random seeds. */
(()=>{
"use strict";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wave={
 dart:[665,380,.065,.082,"triangle",.13,1], weave:[824,505,.079,.077,"sine",.14,1], mote:[1080,740,.065,.074,"sine",.14,1],
 cannon:[314,116,.185,.123,"triangle",.23,3], fleece:[595,320,.104,.088,"triangle",.16,2],
 stitch:[735,864,.086,.069,"triangle",.13,1], luminous:[950,420,.175,.102,"sine",.24,3],
 violet:[726,374,.092,.079,"triangle",.14,1], paper:[970,430,.094,.088,"triangle",.15,2],
 leaf:[542,361,.112,.073,"triangle",.16,2], ice:[1332,737,.115,.077,"sine",.17,2],
 mirror:[1168,590,.125,.092,"sine",.16,2], paw:[430,170,.155,.103,"triangle",.22,3],
 zenith:[852,1240,.17,.068,"sine",.21,4], beam:[916,253,.23,.122,"triangle",.29,5]
};
const lines={
 open:[[530,625,.058,.105,"triangle",0,0]],
 reveal:[[895,695,.043,.095,"triangle",0,0]],
 step:[[614,817,.071,.115,"triangle",0,0],[980,1170,.054,.064,"sine",0,.034]],
 close:[[689,366,.091,.104,"triangle",0,0]],
 credit:[[622,821,.108,.105,"sine",0,0],[932,1244,.135,.071,"sine",0,.045]],
 player:[[890,790,.026,.053,"triangle",-.20,0]],
 sheep:[[680,625,.029,.055,"sine",.18,0]],
 cat:[[650,510,.035,.057,"triangle",.18,0]]
};
const routeVoices={bait:"dart",trail:"mote",cross:"weave",fold:"mote",burst:"violet",gate:"stitch",weave:"weave",big:"cannon"};
function voice(kind,phase,routeVoice){
 if(kind==="relicBell")return "mote";if(kind==="relicSeed")return "luminous";
 if(kind==="pastureLight")return "luminous";
 if(["orb","sun"].includes(kind))return "cannon";
 if(kind==="wool")return "fleece";
 if(["leaf","petal","seed","branch"].includes(kind))return "leaf";
 if(["frostSnow","frostPetal","frostStem"].includes(kind))return "ice";
 if(kind==="mirror")return "mirror";
 if(["paper","ofuda","return"].includes(kind))return "paper";
 if(kind==="paw")return "paw";
 if(kind==="orbitLight")return "luminous";
 if(routeVoice)return routeVoices[routeVoice]??"dart";
 if(phase==="sheepLoom"||phase==="sheepFold"||phase==="pasture")return "stitch";
 if(phase==="wool"||phase==="sheep2"||phase==="sheep1")return "fleece";
 if(phase==="dignity"||phase==="mirror")return "mirror";
 if(phase==="canopy")return "leaf";
 if(phase==="paws")return "paw";
 if(phase==="square"||phase==="zipper")return "stitch";
 return "violet";
}
function create(play){
 const pending=new Map, last=new Map;let gate=-Infinity,sequence=0;
 function mark(id,x,W,t){
  if(!wave[id])return;
  const p=pending.get(id),pan=clamp(((Number.isFinite(x)?x:W/2)/W-.5)*1.35,-.7,.7);
  if(p){p.sum+=pan;p.n++;p.at=t;}else pending.set(id,{sum:pan,n:1,at:t});
 }
 function flush(t){
  for(const [id,e] of pending)if(t-e.at>.106)pending.delete(id);
  if(t+1e-8<gate||!pending.size)return 0;
  const set=[...pending].filter(([id])=>t+1e-8>=(last.get(id)??-Infinity)+wave[id][5]);
  set.sort((a,b)=>wave[b[0]][6]-wave[a[0]][6]||b[1].n-a[1].n);
  let count=0;
  for(const [id,e] of set.slice(0,2)){
   const [f,end,len,gain,type]=wave[id],v=[.94,1,1.044,1.015][sequence++%4],pan=e.sum/e.n;
   play(f*v,end*v,len,gain*Math.min(1.26,1+.075*Math.log2(e.n))* (count?.72:1),type,pan,count*.027);
   if(["cannon","luminous","beam"].includes(id))play(f*1.83,end*1.31,len*.58,gain*.33,"sine",pan,.012+count*.027);
   count++;last.set(id,t);pending.delete(id);
  }
  if(count)gate=t+.065;
  return count;
 }
 function reset(){pending.clear();last.clear();gate=-Infinity;sequence=0;}
 return {mark,flush,reset};
}
function dialogue(play,key){for(const a of lines[key]??[])play(...a);}
function synth(ctx,bus,freq,end,duration,volume,type="sine",pan=0,delay=0){
 if(!ctx||!bus||ctx.state!=="running")return;
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
 o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,end),t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);
 if(ctx.createStereoPanner&&pan){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus);}else g.connect(bus);
 o.start(t);o.stop(t+duration+.015);
}
function preview(){
 let ctx,bus;
 return key=>{try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  if(!bus){bus=ctx.createGain();bus.connect(ctx.destination);}
  let level=1;try{const se=JSON.parse(localStorage.getItem("lantern-extra-volume-v1"))?.se;if(Number.isFinite(se))level=clamp(se/100,0,1);}catch{}
  bus.gain.value=.60*level;
  const run=()=>dialogue((...args)=>synth(ctx,bus,...args),key);
  if(ctx.state==="running")run();else void ctx.resume().then(run).catch(()=>{});
 }catch{}};
}
window.SE=Object.freeze({create,voice,dialogue,synth,preview});
})();
