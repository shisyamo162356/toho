/* User-reviewed SE selections; old and new sounds coexist by enemy type. Synthesis is retained as fallback. */
(()=>{
"use strict";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const audioRoot=new URL("audio/se/",document.currentScript.src);
const cueFiles=["bell_fire","back","bell","bomb","camera","enemy","extend","fox","graze","hit","item","kill","mirror","miss","next","ok","select","shot","spell","weak","wind","kill_heavy","enemy_legacy_fox","enemy_legacy_next","enemy_legacy_wind"];
// [file, mix gain, pitch, minimum wall-clock interval]. High-frequency sounds
// are gated again here to avoid a pile-up when multiple bullets hit in one tick.
const cues={
 shot:["shot",.73,1,.080],fox:["fox",.38,1.18,.18],mirror:["mirror",.62,1,.22],bell:["bell",.37,1,.22],enemy:["enemy",.65,1,.08],
 item:["item",.74,1,.05],hitWindow:["select",.55,.72,.09],deathbomb:["bomb",.58,1.22,.18],
 slashReady:["extend",.40,1.36,.24],slashRelease:["wind",.88,1,.13],bomb:["bomb",.86,1,.5],
 card:["mirror",.47,1.19,.20],break:["kill",.72,1,.18],extend:["extend",.85,1,.22],
 graze:["graze",.76,1,.09],burstBell:["bell",.09,.77,.22],blast:["bomb",.44,.83,.14],
 whirl:["wind",.45,1.40,.14],laser:["enemy",.80,.61,.18],
 impact:["hit",.68,1,.06],weakImpact:["weak",.74,1,.06],line:["next",.53,1,.08],
 capture:["extend",.77,1.14,.20],camera:["camera",.83,1,.12],photoHit:["ok",.73,1.04,.12],
 photoReady:["extend",.66,1.27,.24],photoWide:["bomb",.54,1.10,.25],autoSnap:["camera",.54,1.35,.09],
 win:["extend",.90,.93,.8],hit:["miss",.94,1,.47],spellEnemy:["spell",.88,1,.14],
 spellPlayer:["spell",.85,1.09,.14],select:["select",.85,1,.06],ok:["ok",.80,1,.1],
 back:["back",.78,1,.1],next:["next",.76,1,.07],
 talkOpen:["ok",.62,1,.10],talkClose:["back",.61,1,.10],talkStep:["next",.73,1,.075],
 talkReveal:["select",.57,1.15,.07],talkCredit:["ok",.72,1.14,.12],
 talkPlayer:["next",.46,1.18,.075],talkSheep:["next",.46,.91,.075],talkCat:["next",.46,.76,.075],
 // Original enemy voices; dedicated old fox/next/wind files preserve the selected player SE.
 // Keep the user-approved quieter bell adjustment.
 voice_dart:["enemy",.65,1.05,.080],voice_weave:["enemy",.59,1.20,.08],
 voice_mote:["enemy",.52,1.40,.08],voice_cannon:["enemy",.88,.65,.15],
 voice_fleece:["enemy",.65,.85,.09],voice_stitch:["enemy",.56,1.15,.08],
 voice_luminous:["enemy_legacy_fox",.41,1.12,.19],voice_violet:["enemy",.61,1.01,.08],
 voice_paper:["enemy_legacy_next",.58,.85,.08],voice_leaf:["enemy_legacy_next",.54,1.06,.09],
 voice_ice:["enemy",.62,1.37,.09],voice_mirror:["enemy",.59,1.14,.09],
 voice_paw:["enemy",.83,.79,.13],voice_zenith:["enemy_legacy_fox",.42,1.29,.18],
 voice_bell:["bell",.33,1.25,.24],voice_beam:["enemy_legacy_wind",.55,.89,.2]
};
const contexts=new WeakMap(), graphs=new WeakMap();
const totals={played:0,unready:0,failed:0,throttled:0,byId:Object.create(null)};
function state(ctx){let s=contexts.get(ctx);if(!s){s={buffers:new Map(),loading:null,failed:new Set()};contexts.set(ctx,s);}return s;}
function preload(ctx){
 if(!ctx?.decodeAudioData)return Promise.resolve(0);
 const s=state(ctx);if(s.loading)return s.loading;
 s.loading=Promise.all(cueFiles.map(async name=>{
  try{
   let bytes;
   if(location.protocol==="file:"&&globalThis.LOCAL_SE?.[name]){
    const raw=atob(globalThis.LOCAL_SE[name]),a=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);bytes=a.buffer;
   }else{
    const r=await fetch(new URL(name+(name==="bell_fire"?".mp3":".wav"),audioRoot));if(!r.ok)throw Error("SE load "+r.status);bytes=await r.arrayBuffer();
   }
   s.buffers.set(name,await ctx.decodeAudioData(bytes));
  }catch{s.failed.add(name);totals.failed++}
 })).then(()=>s.buffers.size);
 return s.loading;
}
function graph(ctx,bus){
 let g=graphs.get(bus);if(!g){const mix=ctx.createGain();mix.connect(bus);g={mix,last:new Map()};graphs.set(bus,g);}return g;
}
function sample(ctx,bus,id,opts={}){
 const cue=cues[id];if(!cue||!ctx||!bus||ctx.state!=="running")return false;
 const [base,level,pitch,gap]=cue,name=id==="break"&&opts.variant!=="small"?"kill_heavy":base,s=state(ctx),buffer=s.buffers.get(name);
 if(!buffer){void preload(ctx);totals.unready++;return false;}
 const now=ctx.currentTime,g=graph(ctx,bus),when=now+clamp(opts.delay??0,0,.25);
 if(when-(g.last.get(id)??-Infinity)<gap-1e-5){totals.throttled++;return true;}
 try{
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=clamp(opts.pan??0,-.85,.85);
  src.buffer=buffer;src.playbackRate.setValueAtTime(clamp(pitch*(opts.rate??1),.55,1.75),when);
  gain.gain.setValueAtTime(clamp(level*(opts.gain??1),0,1.25),when);
  const output=id==="hit"?bus:g.mix;let p=null;src.connect(gain);
  if(ctx.createStereoPanner&&pan){p=ctx.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(output);}else gain.connect(output);
  if(id==="hit"){g.mix.gain.cancelScheduledValues(now);g.mix.gain.setValueAtTime(.355,now);g.mix.gain.linearRampToValueAtTime(1,now+.65);}
  src.onended=()=>{try{src.disconnect();gain.disconnect();p?.disconnect();}catch{}};
  src.start(when);g.last.set(id,when);totals.played++;totals.byId[id]=(totals.byId[id]??0)+1;return true;
 }catch{return false;}
}
// A single quiet Christmas-bell loop only while a bell-equipped ship fires.
const bellLoops=new WeakMap();let bellStarts=0,bellStops=0;
function bellLoop(ctx,bus,active){
 if(!ctx||!bus)return false;
 const old=bellLoops.get(bus),now=ctx.currentTime;
 if(!active){if(!old)return false;bellLoops.delete(bus);bellStops++;try{old.gain.gain.cancelScheduledValues(now);old.gain.gain.setTargetAtTime(0,now,.022);old.src.stop(now+.10);}catch{}return false;}
 if(old)return true;if(ctx.state!=="running")return false;
 const buffer=state(ctx).buffers.get("bell_fire");if(!buffer){void preload(ctx);return false;}
 try{const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;
  // Verified audible range of the supplied 31.06-second MP3.
  src.loopStart=Math.min(.144,Math.max(0,buffer.duration-.3));src.loopEnd=Math.min(29.371,buffer.duration);
  gain.gain.value=0;gain.gain.setTargetAtTime(.12,now,.035);
  src.connect(gain);gain.connect(graph(ctx,bus).mix);src.onended=()=>{try{src.disconnect();gain.disconnect();}catch{}if(bellLoops.get(bus)?.src===src)bellLoops.delete(bus);};
  src.start(now,src.loopStart);bellLoops.set(bus,{src,gain});bellStarts++;return true;
 }catch{return false;}
}
function bellStatus(ctx,bus){const e=bus&&bellLoops.get(bus),buf=ctx&&state(ctx).buffers.get("bell_fire");return {playing:!!e,starts:bellStarts,stops:bellStops,duration:buf?.duration??0,loopStart:e?.src.loopStart??null,loopEnd:e?.src.loopEnd??null,level:.12};}
function status(ctx){const s=ctx&&contexts.get(ctx);return {loaded:s?.buffers.size??0,failedFiles:s?[...s.failed]:[],...totals,byId:{...totals.byId}};}
const wave={
 dart:[665,380,.065,.082,"triangle",.13,1], weave:[824,505,.079,.077,"sine",.14,1], mote:[1080,740,.065,.074,"sine",.14,1],
 cannon:[314,116,.185,.123,"triangle",.23,3], fleece:[595,320,.104,.088,"triangle",.16,2],
 stitch:[735,864,.086,.069,"triangle",.13,1], luminous:[950,420,.175,.102,"sine",.24,3],
 violet:[726,374,.092,.079,"triangle",.14,1], paper:[970,430,.094,.088,"triangle",.15,2],
 leaf:[542,361,.112,.073,"triangle",.16,2], ice:[1332,737,.115,.077,"sine",.17,2],
 mirror:[1168,590,.125,.092,"sine",.16,2], paw:[430,170,.155,.103,"triangle",.22,3],
 zenith:[852,1240,.17,.068,"sine",.21,4], bell:[1100,610,.17,.080,"sine",.25,3], beam:[916,253,.23,.122,"triangle",.29,5]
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
 if(kind==="relicBell"||kind==="bell"||kind==="routeBell")return "bell";if(kind==="relicSeed")return "luminous";
 if(kind==="pastureLight"||kind==="routeMoon"||kind==="routeDream")return "luminous";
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
function create(play,playSample){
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
   const loudness=Math.min(1.26,1+.075*Math.log2(e.n))*(count?.72:1);
   if(!playSample?.("voice_"+id,{gain:loudness,rate:v,pan,delay:count*.027})){
    play(f*v,end*v,len,gain*loudness,type,pan,count*.027);
    if(["cannon","luminous","beam"].includes(id))play(f*1.83,end*1.31,len*.58,gain*.33,"sine",pan,.012+count*.027);
   }
   count++;last.set(id,t);pending.delete(id);
  }
  if(count)gate=t+.065;
  return count;
 }
 function reset(){pending.clear();last.clear();gate=-Infinity;sequence=0;}
 return {mark,flush,reset};
}
function dialogue(play,key,playSample){
 const id={open:"talkOpen",reveal:"talkReveal",step:"talkStep",close:"talkClose",credit:"talkCredit",player:"talkPlayer",sheep:"talkSheep",cat:"talkCat"}[key];
 if(id&&playSample?.(id))return;
 for(const a of lines[key]??[])play(...a);
}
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
  void preload(ctx);
  const run=()=>{if(!sample(ctx,bus,key))dialogue((...args)=>synth(ctx,bus,...args),key==="select"?"reveal":key==="back"?"close":key==="ok"?"step":key);};
  if(ctx.state==="running")run();else void ctx.resume().then(run).catch(()=>{});
 }catch{}};
}
function signature(ctx,bus,id){
 if(!ctx||!bus||ctx.state!=="running")return;
 if(sample(ctx,bus,id))return;
 if(id==="extend"||id==="capture"){
  // A bright, rising four-note bell fanfare; never shares the short item pickup voice.
  const notes=id==="extend"?[523.25,659.25,783.99,1046.5]:[587.33,739.99,880,1174.66];
  notes.forEach((f,i)=>{synth(ctx,bus,f,f,.5,.19,"sine",0,i*.085);synth(ctx,bus,f*2,f*2,.28,.078,"triangle",0,i*.085)});
  synth(ctx,bus,notes[3]/2,notes[3]/2,.82,.12,"triangle",0,.255);return;
 }
 // Layered low resonances, a sharp attack and an audible three-second decay.
 const now=ctx.currentTime,own=id==="spellPlayer",root=own?82:65.4;
 const voices=[[root,root*.69,.22,"sine",3],[root*1.5,root*1.03,.13,"triangle",2.95],[root*2.005,root*1.4,.11,"sine",3],[root*3.02,root*1.8,.055,"triangle",2.65],[280,88,.17,"triangle",.32],[1320,280,.055,"sine",.38]];
 for(const [f,end,vol,type,d] of voices){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+d);
  g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol,now+.015);g.gain.exponentialRampToValueAtTime(vol*.28,now+d*.60);g.gain.exponentialRampToValueAtTime(.0001,now+d);
  o.connect(g);g.connect(bus);o.start(now);o.stop(now+d+.02);
 }
}
window.SE=Object.freeze({create,voice,dialogue,synth,preview,signature,preload,sample,status,bellLoop,bellStatus});
// Menus can be used via keyboard/pad or pointer, and are outside the recorded
// gameplay. Keep their preview context separate from the game's mixed bus.
const menuSound=preview();let priorFocus=null,lastSelect=0;
document.addEventListener("focusin",e=>{
 if(!e.target?.closest?.("#menu")||!e.target?.matches?.("button,select,input"))return;
 const next=e.target,now=performance.now(),active=document.getElementById("menu");
 if(active?.hidden||next===priorFocus||now-lastSelect<65){priorFocus=next;return;}
 priorFocus=next;lastSelect=now;if(navigator.userActivation?.hasBeenActive)menuSound("select");
});
document.addEventListener("click",e=>{
 const b=e.target?.closest?.("#menu button");
 if(!b||b.disabled)return;
 const key=b.dataset.go??"",label=(b.textContent??"").trim();
 menuSound(/back|cancel|return/.test(key)||/^(戻る|キャンセル)/.test(label)?"back":"ok");
},true);

})();
