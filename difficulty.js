(()=>{
"use strict";
const TAU=2*Math.PI, UP=-Math.PI/2, clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const mix=(a,b,t)=>a+(b-a)*t, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const RELIC_TIME=180;
const spells={
 sheep1:{key:"sheepHornsHard",label:"迷える子羊？ ハード通常1 / ほぐれ玉"},
 wool:{key:"sheepKnotsHard",label:"迷える子羊？ ハードスペル1",name:"毛糸符「結び目はほどけない」"},
 sheep2:{key:"sheepWheelsHard",label:"迷える子羊？ ハード通常2 / 転がる糸車"},
 pasture:{key:"sheepCountHard",label:"迷える子羊？ ハードスペル2",name:"夢羊「柵越しの数え歌」"},
 sheepFold:{key:"sheepGateHard",label:"迷える子羊？ ハード通常3 / 斜めの追い込み"},
 sheepLoom:{key:"sheepHard",label:"迷える子羊？ ハード・ラストスペル",name:"縫界「逃げ道まで縫い閉じて」"},
 catDecoys:{key:"quantumCat",label:"吾輩 ハードスペル7",name:"シュレディンガーの猫",hp:950,time:85},
 dignity:{key:"relicHard",label:"吾輩 ハード・ラストスペル",name:"悪用厳禁【禁忌にして最強最悪の遺物】",hp:18000,time:RELIC_TIME,survive:true}
};
const mode=k=>["easy","normal","hard"].includes(k)?k:"normal";
const labels={easy:"イージー",normal:"ノーマル",hard:"ハード"};
const phase=(p,k)=>k==="easy"?EASY.phase(p):k==="hard"&&spells[p?.key]?{...p,...spells[p.key],...(p.key==="catDecoys"?{hp:Math.round(p.hp*1.18/10)*10}:null)}:p;
function keepEasy(mem,key){
 const n=mem[key]??0;mem[key]=n+1;
 // Exactly one of each adjacent pair. Vary which one without using the game RNG.
 const j=n>>1,h=Math.imul(j^(j>>>5),0x45d9f3b);return (n&1)===((h^(h>>>16))&1);
}
function route(e,S){
 const {shot,player:p,mem}=S,seq=e.hardSeq=(e.hardSeq??0)+1;
 const aim=Math.atan2(p.y-e.y,p.x-e.x),mode=e.mode,hot=e.stage?1.16:1;
 if(e.big||mode==="burst"||mode==="trail"&&seq%2===0){
  const n=e.big?25:12,base=seq*.28+e.i*.24;
  for(let j=0;j<n;j++){
   const a=base+j*TAU/n;
   shot(e.x,e.y,a,(92+j%3*21)*hot,j%2?"#e78bd8":"#ffcb83",5.3,{kind:"routeGem",curve:j%2?-.33:.33});
  }
 }else if(mode==="fold"||mode==="cross"){
  for(const side of [-1,1])for(let i=0;i<4;i++){
   shot(e.x,e.y,Math.PI/2+side*(.36+i*.13),hot*(83+i*21),side<0?"#a0e9ff":"#ed9bf5",5,{kind:"leaf",curve:side*(seq%2?.48:-.48)});
  }
 }else{
  // Aimed clustered columns leave gaps between streams rather than filling a flat fan.
  for(const j of [-3,-2,-1,1,2,3])for(let k=0;k<2;k++){
   const a=aim+j*.17+k*.026;
   shot(e.x,e.y,a,hot*(111+k*61+Math.abs(j)*9),j<0?"#e5a8ff":"#ff9db5",5.1,{kind:"routeGem"});
  }
 }
}
function sheep(S){
 const {t,W,H,boss:b,mem,shot,hp,maxHp}=S;
 const fierce=hp<=maxHp*.5,last=hp<=maxHp*.25, period=last?.43:fierce?.55:.71;
 const pending=mem.sheepEcho;
 if(pending&&t>=pending.at){
  for(let x=10;x<W;x+=12){if(Math.abs(x-pending.x)<pending.gap)continue;
   shot(x,-14,Math.PI/2-pending.dir*.21,last?171:159,"#ff9eb4",4.3,{kind:"hardKnife",life:4.1,loomEcho:true});
  }
  mem.sheepEcho=null;
 }
 if(t>=(mem.warp??0)){
  const n=mem.seam??0;mem.seam=n+1;mem.warp=t+period;
  const gap=118+151*(.5+.5*Math.sin(n*.43)),dir=n%2?1:-1;
  for(let x=10;x<W;x+=12){
   const base=x+dir*24;
   if(Math.abs(base-gap)<(fierce?31:38))continue;
   shot(x,-14,Math.PI/2-dir*.21,(last?164:fierce?149:137)+(x%3)*12,"#e1a6ff",4.3,{kind:"hardKnife",life:4.1});
  }
  mem.hardSeam={x:gap-dir*24,dx:dir*30,at:t};
  if(fierce&&n%(last?2:4)===1){
   const x0=gap-dir*24, toward=n%2===1?-1:1;
   mem.sheepEcho={x:clamp(x0+toward*(last?45:36),67,W-67),dir,gap:last?27:30,at:t+.39};
  }
 }
 if(t>=(mem.weft??.85)){
  const n=mem.crossCount??0;mem.crossCount=n+1;mem.weft=t+(last?1.23:fierce?1.58:2.06);
  const side=n%2?1:-1,origin=side<0?W+12:-12,window=192+(last?61:39)*Math.sin(n*1.27);
  if(fierce)mem.sheepWeft={gap:window,side,at:t};
  for(let i=0;i<18;i++){
   const y=85+i*16;
   if(Math.abs(y-window)<(last?30:fierce?34:41))continue;
   shot(origin,y,side===1?.21:Math.PI-.21,(last?136:fierce?111:98)+(i%4)*8,"#ffc887",5.6,{kind:"wool",life:5});
  }
  for(let j=0;j<(fierce?12:8);j++){
   const a=Math.PI/2+(j-(fierce?5.5:3.5))*.15+(n%2?.098:-.098);
   shot(b.x,b.y,a,98+j%2*23,"#a8f1ea",4.8,{kind:"hardKnife",life:5});
  }
 }
}
const HARD_SHEEP=new Set(["sheepHornsHard","sheepKnotsHard","sheepWheelsHard","sheepCountHard","sheepGateHard","sheepHard"]);
const isSheep=k=>HARD_SHEEP.has(k);
const sheepNormal=k=>k==="sheepHornsHard"||k==="sheepWheelsHard"||k==="sheepGateHard";
function step(mem,key,t,first,interval,emit){
 const p=mem[key]??(mem[key]={at:first,n:0});
 if(t+1e-7<p.at)return;
 emit(p.n++);p.at=t+interval;
}
function sheepPhase(key,S){
 if(key==="sheepHard"){sheep(S);return;}
 const {t,W,H,boss:b,mem,shot,laser,hp,maxHp}=S;
 const low=hp/maxHp<=.50, down=Math.PI/2;
 const normal=sheepNormal(key);
 const emit=fn=>(x,y,a,v,c,r,kind,more={})=>fn(x,y,a,v,c,normal?Math.max(7.1,r):r,{kind,hitR:r,life:5.2,sheepPattern:key,sheepNormal:normal,...more});
 const fire=emit(shot);
 if(key==="sheepHornsHard"){
  // Wool balls open halfway down; read the paired release heights, not the boss's aim.
  step(mem,"paired",t,.34,1.32,n=>{
   const base=W/2+Math.sin(n*.9)*52;
   for(const side of [-1,1]){
    const x=base+side*(65+12*(n%3)),at=181+((n+(side>0?1:0))%3)*34;
    fire(x,43,down+side*.16,121,"#ffbf91",7.2,"wool",{at,update(o,N){
     if(o.y<o.at||o.dead)return;o.dead=true;N.fx(o.x,o.y,"#fac884",3);
     for(let j=-2;j<=2;j++)emit(N.shot)(o.x,o.y,down+j*.30-side*.12,118+Math.abs(j)*9,j%2?"#e8b5ff":"#abd9ff",4.55,"routeGem",{curve:side*.40});
    }});
   }
  });
  step(mem,"reed",t,.71,.91,n=>{
   for(let j=0;j<5;j++)fire(b.x,b.y,down+(j-2)*.29+Math.sin(n*.7)*.35,140+j%2*12,"#83e8d6",4.6,"hardKnife");
  });
 }else if(key==="sheepKnotsHard"){
  step(mem,"knot",t,.28,low?2.12:2.64,n=>{
   const flip=n%2===0?1:-1,dx=(n%3-1)*19;
   const nodes=[{x:W*.23+dx,y:151+(flip===1?0:26),dir:1},{x:W*.77-dx,y:151+(flip===1?26:0),dir:-1}];
   for(const o of nodes)laser(o.x,101,o.x+o.dir*68,o.y+39,{warn:.64,live:.51,fade:.17,width:11,color:o.dir>0?"#f4b8ff":"#9de9ff"});
   mem.knots={born:t,n,nodes,beat:0};
   const x=W*(n%2?.66:.34);mem.knotCross={at:t+1.47,x,dir:n%2?1:-1};
  });
  const p=mem.knots;
  if(p&&p.beat<(low?4:3)&&t>=p.born+.60+p.beat*.30){
   const k=p.beat++;
   for(const o of p.nodes)for(let i=0;i<21;i++){
    const rel=wrap(i*TAU/21+k*.17+p.n*.15-down),a=rel+down;
    if(Math.abs(rel-o.dir*(.44+k*.08))<.35)continue;
    fire(o.x,o.y,a,121+k*17+(i%3)*11,o.dir===1?"#f1aaff":"#a5e6ff",4.8,k?"wool":"routeGem",{curve:o.dir*(.30+k*.12)});
   }
  }
 const cross=mem.knotCross;
  if(cross&&!cross.sent&&t>=cross.at){
   cross.sent=true;
   for(let x=8;x<W;x+=15){if(Math.abs(x-cross.x)<(low?39:47))continue;
    fire(x,-10,down+cross.dir*.11,low?192:172,"#ffe2ae",5.05,"hardKnife",{wovenCross:true});
   }
  }
 }else if(key==="sheepWheelsHard"){
  // Central spokes alternate rotation; the two rolling hubs drop beads as they travel.
  step(mem,"pin",t,.18,.68,n=>{
   for(let j=0;j<10;j++)fire(b.x,b.y,j*TAU/10+n*.42,101+j%2*21,j%2?"#c6a1ff":"#8de4ff",4.4,"pinwheel",{curve:n%2?-.52:.52});
  });
  step(mem,"wheel",t,.72,1.72,n=>{
   for(const side of [-1,1]){
    const origin=side<0?-14:W+14;
    fire(origin,136+(n%3)*42+side*12,side<0?.36:Math.PI-.36,145,side<0?"#ffab88":"#ffe397",7,"wool",{keep:true,next:.37,side,update(o,N){
     if(o.age>=o.next&&o.x>6&&o.x<N.W-6){
      o.next=o.age+.49;
      for(const k of [-1,1])emit(N.shot)(o.x,o.y,down+k*.31+o.side*.19,143+Math.abs(k)*12,"#ffd3a4",4.7,"hardKnife");
     }if(o.x<-27||o.x>N.W+27||o.y>N.H+26)o.dead=true;
    }});
   }
  });
 }else if(key==="sheepCountHard"){
  // A moving stair-step opening is sampled once per bar. Big dream lights mark the delayed split.
  step(mem,"countGate",t,.34,low?.78:1.01,n=>{
   const lanes=[.26,.42,.61,.74,.58,.37],x=W*lanes[n%lanes.length];
   const from=n%2?1:-1;mem.countGap={x,at:t};
   for(let i=9;i<W;i+=15){
    if(Math.abs(i-x)<(low?37:45))continue;
    fire(i,-10,down-from*.125,low?181:157,"#a5dfff",4.6,"hardKnife");
   }
   for(const side of [-1,1]){
    const xx=clamp(x+side*(77+(n%3)*12),23,W-23);
    fire(xx,18,down,79,side>0?"#fee8a0":"#f0b5f2",12,"pastureLight",{hitR:6.2,at:186+(n%3)*30,update(o,N){
     if(o.y<o.at||o.dead)return;o.dead=true;N.fx(o.x,o.y,"#ffebaf",5);
     const gap=down+Math.sign(x-o.x)*.46,amount=low?18:14;
     for(let j=0;j<amount;j++){
      const a=j*TAU/amount+.18;if(Math.abs(wrap(a-gap))<.37)continue;
      N.shot(o.x,o.y,a,92+j%2*25,"#ffd5a1",5,{kind:"wool",sheepPattern:key});
     }
    }});
   }
  });
 step(mem,"dreamRake",t,1.19,low?1.79:2.38,n=>{
   const side=n%2?1:-1,gap=240+65*Math.sin(n*.92);
   mem.dreamRail={side,gap,at:t};
   for(let j=0;j<20;j++){
    const y=55+j*17;if(Math.abs(y-gap)<(low?44:52))continue;
    fire(side===1?-16:W+16,y,side===1?.175:Math.PI-.175,low?156:134,"#f3aeea",5.25,"wool",{dreamRake:true});
   }
  });
 }else if(key==="sheepGateHard"){
  step(mem,"diagonal",t,.38,1.15,n=>{
   const side=n%2?1:-1,gap=209+48*Math.sin(n*.78);
   mem.sheepSide={side,gap,at:t};
   for(let k=0;k<1;k++)for(let i=0;i<18;i++){
    const y=25+i*22+k*7;if(Math.abs(y-gap-k*9)<48)continue;
    const theta=side===1?.55:Math.PI-.55;
    fire(side===1?-13-k*23:W+13+k*23,y,theta,147+k*12,k?"#ffd193":"#c8a3ff",4.6,k?"wool":"hardKnife",{keep:true});
   }
  });
  step(mem,"upwards",t,1.15,2.18,n=>{
   const gap=W*(n%2?.31:.69);mem.sheepLow={x:gap,at:t};
   for(let x=10;x<W;x+=24){
    if(Math.abs(x-gap)<59)continue;
    fire(x,H+13,UP+(n%2?.135:-.135),109+x%3*10,"#aaf1d1",4.8,"routeGem");
   }
  });
 }
}
function sheepArt(ctx,key,mem,t,W,H){
 if(!isSheep(key)||key==="sheepHard")return;
 ctx.save();ctx.lineWidth=1.3;
 if(key==="sheepKnotsHard"&&mem.knots){
  const p=mem.knots,f=clamp(1-(t-p.born)/1.65,0,1);
  if(f>0)for(const n of p.nodes){
   ctx.globalAlpha=.52*f;ctx.strokeStyle=n.dir>0?"#fac6f3":"#c2fbff";ctx.setLineDash([3,5]);
   ctx.beginPath();ctx.arc(n.x,n.y,12+(1-f)*15,0,TAU);ctx.stroke();
  }
 }
 const rail=(m,horizontal,y,color,gap)=>{
  if(!m||t-m.at>.55)return;
  ctx.globalAlpha=clamp(1-(t-m.at)/.55,0,1)*.71;ctx.strokeStyle=color;ctx.setLineDash([5,5]);
  ctx.beginPath();
  if(horizontal){ctx.moveTo(6,y);ctx.lineTo(m.x-gap,y);ctx.moveTo(m.x+gap,y);ctx.lineTo(W-6,y);}
  else{const x=m.side===1?7:W-7;ctx.moveTo(x,36);ctx.lineTo(x,m.gap-gap);ctx.moveTo(x,m.gap+gap);ctx.lineTo(x,H-12);}
  ctx.stroke();
 };
 rail(mem.countGap,true,37,"#b4efff",43);
 rail(mem.knotCross&&!mem.knotCross.sent?{x:mem.knotCross.x,at:t}:null,true,45,"#ffe2ae",41);
 rail(mem.dreamRail,false,0,"#f3aeea",47);
 rail(mem.sheepSide,false,0,"#f2c5ff",38);
 rail(mem.sheepLow,true,H-13,"#b9ffdf",50);ctx.restore();
}

// The forbidden relic unlocks four concentric seals. Each seal changes the
// *rule* by which its fragments travel; colours identify danger direction.
const RELIC_STAGES=[0,45,90,135],RELIC_HEALTH=[1,.75,.50,.25];
const RELIC_TITLES=["第一封印・契約","第二封印・反転","第三封印・時の返済","第四封印・破戒"];
const create=()=>({stage:-1,stageStart:0,elapsed:0,swaps:0,mirrors:[],nodes:[],marks:[],pending:[],progress:0});
function advanceStage(r,i,api,t){
 if(r.stage===i)return;
 r.stage=i;r.stageStart=t;r.elapsed=0;r.mirrors=[];r.nodes=[];r.marks=[];r.pending=[];r.beats={};api.clear();
 api.se("card"); 
}
function pulse(r,key,u,first,period,fn){
 const beat=r.beats[key]??(r.beats[key]={at:first,n:0});
 if(u+1e-6<beat.at)return;
 const n=beat.n++;beat.at=u+period;fn(n);
}
const jewel=["#fb94ad","#fce0a0","#97e9ef","#d4a0f7"];
function fireFragment(S,x,y,a,speed,kind,color,rad,more={}){
 return S.shot(x,y,a,speed,color,rad,{kind,hitR:Math.min(rad,4.65),life:6.5,...more});
}
function moveRelic(S,r){
 const {W,H,boss:b,dt}=S;const u=r.elapsed,q=r.stage;
 b.freeze=Math.max(0,(b.freeze??0)-dt);
 b.moveAge=(b.moveAge??0)+(b.freeze>0?0:dt);
 const age=b.moveAge;
 // The relic pulls its keeper higher as it opens. A held position gives
 // short windows for ordinary, focused, camera, and close-range attacks.
 const x=W/2+[58,81,43,24][q]*Math.sin(age*[.54,.66,.39,.62][q]);
 const y=90+[13,19,26,13][q]*Math.sin(age*[.83,.81,.58,.89][q]);
 b.dx=clamp((x-b.x)*3.6,-135,135);b.dy=clamp((y-b.y)*3.1,-92,92);
 b.x+=b.dx*dt;b.y+=b.dy*dt;b.bank=clamp(b.dx/115,-1,1);b.dash=q===3?.3:.12;
}
function contract(S,r,n,final=false){
 const {W,H,boss:b,player:p,t}=S;
 const base=Math.atan2(p.y-b.y,p.x-b.x);
 const nodes=[{x:b.x-42,y:b.y+17,side:-1},{x:b.x+42,y:b.y+17,side:1}];
 for(const node of nodes){
  const {x,y,side}=node,rot=n*.29+side*.19;
  r.nodes.push({x,y,rot,side,born:t,until:t+.70,color:side<0?jewel[0]:jewel[2]});
  // A wreath of hand-written contracts. Every spoke is three connected
  // tablets with a deliberately wide opening between adjacent spokes.
  for(let j=0;j<(final?12:10);j++){
   const a=j*TAU/(final?12:10)+rot;
   const isBell=(j+n)%3===0;
   for(let k=0;k<3;k++){
    const rr=12+k*14,theta=a+k*side*.035;
    const speed=(final?113:101)+k*13;
    fireFragment(S,x+Math.cos(theta)*rr,y+Math.sin(theta)*rr,theta,speed,isBell?"relicBell":"ofuda",side<0?jewel[0]:jewel[2],isBell?6.7:5.7,{curve:side*.21});
   }
  }
 }
 // The signature is aimed exactly once. Move across the narrow group,
 // rather than attempting to shake a continuously tracking attack.
 for(let k=-1;k<=1;k++)for(let j=0;j<3;j++){
  const a=base+k*.115;
  fireFragment(S,b.x+Math.cos(a)*j*13,b.y+Math.sin(a)*j*13,a,160+j*15,"relicGhost",jewel[1],6.0,{life:4.6});
 }
}
function mirrorCycle(S,r,n,final=false){
 const {W,H,t}=S;
 const side=n%2===0?1:-1;
 const m={x:W*.50+side*(final?65:72),y:183,a:Math.PI/2+side*.37,len:116,born:t,live:t+.70,until:t+(final?3.0:3.65),id:1000+n+(final?10000:0)};
 r.mirrors.push(m);
 if(final){r.mirrors.push({...m,x:W-m.x,a:Math.PI-m.a,id:m.id+3000});}
 // The two curtains cross at a known location and reflect as a single
 // coherent brushstroke. Alternate which edge begins; diagonal is visible.
 const x=side>0?-14:W+14,heading=side>0?.48:Math.PI-.48;
 r.marks.push({type:"edge",x,y:66,born:t,until:t+.78,color:jewel[3]});
 const rows=3;
 for(let k=0;k<rows;k++)for(let j=0;j<11;j++){
  const y=47+j*24+k*4;
  if((j+n)%6===3)continue;
  fireFragment(S,x+(side>0?-1:1)*k*22,y,heading,(final?128:138)+k*9,"ofuda",jewel[3],5.9,{life:5.9,mirrorable:true,mirrorHits:0,arm:.10});
 }
}
function clockRelease(S,r,n,final=false){
 const {W,H,t,boss:b}=S;const side=n%2?1:-1;
 const x=final?W*(.5+side*.25):W*(.5+side*.27),y=final?156:126+n%3*24;
 r.nodes.push({x,y,rot:0,side,born:t,until:t+2.75,color:jewel[1],clock:true});
 const count=final?26:28;
 // The original direction is remembered. The gems slow to a halt, glow
 // gold for an entire beat, then repay the motion in reverse. They return
 // towards their own origin rather than toward the player's current location.
 for(let j=0;j<count;j++){
  const a=n*.21+j*TAU/count;
  for(let k=0;k<2;k++){
   const speed=100+28*k, rr=11+k*18, wait=1.15+k*.16,release=wait+.62;
   fireFragment(S,x+Math.cos(a)*rr,y+Math.sin(a)*rr,a,speed,"routeGem",jewel[2],5.65,{
    life:4.55,clock:true,update(o,N){
      let v,theta=a;
      if(o.age<wait){v=speed*(1-o.age/wait);}
      else if(o.age<release){v=0;o.color=jewel[1];o.kind="relicBell";}
      else{v=Math.min(133,(o.age-release)*104);theta=a+Math.PI;o.color=jewel[0];o.kind="routeGem";}
      o.vx=Math.cos(theta)*v;o.vy=Math.sin(theta)*v;
      if(o.age>release&&Math.hypot(o.x-x,o.y-y)<13)o.dead=true;
    }
   });
  }
 }
}
// Third seal: a clock face rises from beyond the lower border, then
// retraces itself. Warning appears before any live projectile is emitted.
// The three origins alternate; bottom-left, centre and bottom-right all
// become dangerous in a predictable sequence, not by tracking the player.
function underClock(S,r,n){
 const {W,H,t}=S,x=W*[.22,.74,.5,.26,.78,.5][n%6],y=H+35;
 r.marks.push({type:"clockEdge",x,y:H-7,born:t,until:t+.92,color:jewel[2]});
 r.nodes.push({x,y:H+7,rot:0,side:1,born:t,until:t+3.0,color:jewel[1],clock:true});
 r.pending.push({at:t+.92,emit:()=>{
  for(let k=0;k<2;k++){
   const count=13,speed=153+k*29,wait=1.48+k*.22,release=wait+.65;
   for(let j=0;j<count;j++){
    const a=Math.PI+.14+j*(Math.PI-.28)/(count-1)+(k-.5)*.052,rr=8+k*12;
    fireFragment(S,x+Math.cos(a)*rr,y+Math.sin(a)*rr,a,speed,"routeGem",k?jewel[3]:jewel[2],5.85,{
     life:5.35,clock:true,bottomClock:true,update(o,N){
      let v,theta=a;
      if(o.age<wait){v=speed*(1-o.age/wait);}
      else if(o.age<release){v=0;o.color=jewel[1];o.kind="relicBell";}
      else{v=Math.min(157,(o.age-release)*121);theta=a+Math.PI;o.color=jewel[0];o.kind="routeGem";}
      o.vx=Math.cos(theta)*v;o.vy=Math.sin(theta)*v;
      if(o.age>release&&o.y>H+42)o.dead=true;
     }});
   }
  }
 }});
}

function keys(S,r,n,final=false){
 const {W,H,t,boss:b}=S,side=n%2?1:-1;
 const top=n%4<2;
 // A pair of interlocking keys slots into the screen. The teeth are
 // aligned into lanes, never a random carpet; the openings alternate.
 const from=top?-15:H+15,theta=top?Math.PI/2:-Math.PI/2, gap=W*(n%3===0?.28:n%3===1?.5:.72);
 r.marks.push({type:"gate",x:gap,y:top?68:H-9,born:t,until:t+.88,color:jewel[1]});
 r.pending.push({at:t+.83,emit:()=>{
 for(let row=0;row<3;row++){
  for(let x=12;x<W;x+=19){
   if(Math.abs(x-gap-row*side*8)<(final?51:55))continue;
   fireFragment(S,x,from+(top?-1:1)*row*28,theta+side*.09,133+row*11,"hardKnife",jewel[1],6.05,{life:5.3});
  }
 }
 }});
}
function collapse(S,r){
 const {t}=S,u=r.elapsed;
 // Never simultaneously start all three attacks; their offset cycles give
 // a recognisable cadence even while earlier volleys are still alive.
 pulse(r,"contract",u,.88,1.68,n=>contract(S,r,n,true));
 pulse(r,"mirrors",u,1.72,3.6,n=>mirrorCycle(S,r,n,true));
 pulse(r,"clock",u,3.15,3.6,n=>clockRelease(S,r,n,true));
 pulse(r,"keys",u,2.47,3.6,n=>keys(S,r,n,true));
}
function relic(S,r,api){
 const {t,hp,maxHp}=S;
 const byTime=t>=135?3:t>=90?2:t>=45?1:0;
 const f=maxHp>0?hp/maxHp:1,byHp=f<=.25?3:f<=.5?2:f<=.75?1:0;
 // Time and damage both break the same seals. Preserve order even for
 // an unusually fast attacker (minimum two seconds between seals).
 const desired=Math.max(byTime,byHp);
 const stage=r.stage<0?0:Math.max(r.stage,Math.min(desired,r.stage+(t-r.stageStart>=2?1:0)));
 if(stage!==r.stage)advanceStage(r,stage,api,t);
 r.elapsed=t-r.stageStart;r.progress=clamp(Math.max(t/180,1-f),0,1);
 moveRelic(S,r);
 r.nodes=r.nodes.filter(x=>t<x.until);
 r.marks=r.marks.filter(x=>t<x.until);
 r.mirrors=r.mirrors.filter(x=>t<x.until);
 for(const p of r.pending)if(t>=p.at)p.emit();r.pending=r.pending.filter(p=>t<p.at);
 const u=r.elapsed;
 if(r.stage===0){
  pulse(r,"contract",u,.80,2.0,n=>contract(S,r,n));
  pulse(r,"keys",u,3.0,5.0,n=>keys(S,r,n));
 }else if(r.stage===1){
  pulse(r,"mirror",u,.60,2.95,n=>mirrorCycle(S,r,n));
  pulse(r,"contract",u,1.9,3.0,n=>contract(S,r,n,true));
  pulse(r,"keys",u,2.7,5.9,n=>keys(S,r,n,true));
 }else if(r.stage===2){
  pulse(r,"clock",u,.75,2.75,n=>clockRelease(S,r,n));
  pulse(r,"underClock",u,1.40,3.05,n=>underClock(S,r,n));
  pulse(r,"keys",u,1.8,3.7,n=>keys(S,r,n));
  pulse(r,"contract",u,3.2,5.5,n=>contract(S,r,n,true));
 }else collapse(S,r);
}
function afterMove(b,x,y,S,r){
 if(!r||!b.mirrorable||b.mirrorHits>=1)return false;
 for(const m of r.mirrors){
  if(S.t<m.live)continue;
  const c=Math.cos(m.a),s=Math.sin(m.a);
  const d0=(x-m.x)*(-s)+(y-m.y)*c,d1=(b.x-m.x)*(-s)+(b.y-m.y)*c;
  if(d0*d1>0||Math.abs(d0-d1)<1e-7)continue;
  const u=d0/(d0-d1),cx=mix(x,b.x,u),cy=mix(y,b.y,u);
  if(cx<0||cx>S.W||cy<0||cy>S.H||Math.abs((cx-m.x)*c+(cy-m.y)*s)>m.len)continue;
  const dot=b.vx*(-s)+b.vy*c; b.vx+=2*dot*s;b.vy-=2*dot*c;
  b.x=cx;b.y=cy;b.color=jewel[1];b.kind="relicBell";b.mirrorHits++;
  S.fx(cx,cy,jewel[1],2);return true;
 }
 return false;
}
function reduced(){return matchMedia("(prefers-reduced-motion: reduce)").matches;}
function shake(r,t){
 const n=r?.stage===3?clamp(r.elapsed/45,0,1):0;
 return reduced()||!n?[0,0]:[Math.sin(t*33)*n*3.6,Math.cos(t*27)*n*2.7];
}
function bg(ctx,r,t,W,H){
 if(!r||r.stage<0)return;
 const q=r.stage,progress=r.progress;
 ctx.save();ctx.fillStyle=["#2e12482b","#122e4930","#391c292a","#48173538"][q];ctx.fillRect(0,0,W,H);
 // Four nested concentric seals, one opening at each threshold.
 ctx.translate(W/2,H*.45);
 for(let i=0;i<4;i++){
  const rad=57+i*37, active=i<=q;
  ctx.globalAlpha=active?.22:.09;
  ctx.strokeStyle=active?jewel[(i+q)%4]:"#dcc7c2";ctx.lineWidth=active?1.4:.8;
  ctx.setLineDash(active?[16+i*3,7]:[3,8]);ctx.lineDashOffset=t*(i%2?7:-7);
  ctx.beginPath();ctx.arc(0,0,rad,0,TAU);ctx.stroke();
  for(let n=0;n<8;n++){
   const a=n*TAU/8+(i%2?1:-1)*t*.045;
   ctx.save();ctx.translate(Math.cos(a)*rad,Math.sin(a)*rad);ctx.rotate(a);
   ctx.strokeRect(-4,-3,8,6);ctx.restore();
  }
 }
 ctx.setLineDash([]);ctx.globalAlpha=.11+progress*.08;
 for(let j=0;j<12;j++){
  const a=j*TAU/12+t*.025;ctx.strokeStyle=jewel[j%4];
  ctx.beginPath();ctx.moveTo(Math.cos(a)*52,Math.sin(a)*52);ctx.lineTo(Math.cos(a+.15)*320,Math.sin(a+.15)*320);ctx.stroke();
 }
 ctx.restore();
}
function layer(ctx,r,t,W,H){
 if(!r||r.stage<0)return;
 ctx.save();
 // This seal counter belongs to the spell, not to the general toast UI.
 ctx.textAlign="left";ctx.font="bold 10px Yu Mincho";ctx.fillStyle="#ffe5bf";
 ctx.globalAlpha=.82;ctx.fillText(RELIC_TITLES[r.stage],10,42);ctx.globalAlpha=1;
 for(let i=0;i<4;i++){ctx.strokeStyle=jewel[i];ctx.fillStyle=jewel[i];ctx.lineWidth=.9;ctx.strokeRect(12+i*13,49,8,8);if(i<=r.stage)ctx.fillRect(14+i*13,51,4,4);}
 for(const node of r.nodes){
  const f=(t-node.born)/(node.until-node.born);
  ctx.save();ctx.translate(node.x,node.y);ctx.rotate(node.clock?-f*TAU:node.rot+node.side*f*.34);ctx.globalAlpha=.52*(1-f*.7);ctx.strokeStyle=node.color;ctx.lineWidth=1.2;
  for(const radius of [20,27]){ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.stroke();}
  for(let i=0;i<(node.clock?12:6);i++){const a=i*TAU/(node.clock?12:6);ctx.beginPath();ctx.moveTo(Math.cos(a)*22,Math.sin(a)*22);ctx.lineTo(Math.cos(a)*27,Math.sin(a)*27);ctx.stroke();}
  if(node.clock){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-18);ctx.moveTo(0,0);ctx.lineTo(11,4);ctx.stroke();}
  ctx.restore();
 }
 for(const m of r.mirrors){
  const c=Math.cos(m.a)*m.len,s=Math.sin(m.a)*m.len,live=t>=m.live;
  ctx.setLineDash(live?[]:[5,8]);ctx.lineCap="round";
  for(const [w,col] of [[live?6:2,live?"#caa6ff55":"#e0c7ff90"],[1.3,live?"#fff3ce":"#d5b4ff"]]){
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(m.x-c,m.y-s);ctx.lineTo(m.x+c,m.y+s);ctx.stroke();
  }
 }
 ctx.setLineDash([4,6]);ctx.lineWidth=1.3;
 for(const m of r.marks){ctx.strokeStyle=m.color;ctx.globalAlpha=.7*(1-(t-m.born)/(m.until-m.born));ctx.beginPath();
  if(m.type==="gate"){ctx.moveTo(6,m.y);ctx.lineTo(m.x-50,m.y);ctx.moveTo(m.x+50,m.y);ctx.lineTo(W-6,m.y);}
  else if(m.type==="clockEdge"){ctx.arc(m.x,m.y,34,Math.PI,TAU);ctx.moveTo(m.x-8,m.y-7);ctx.lineTo(m.x,m.y-16);ctx.lineTo(m.x+8,m.y-7);}else{const x=m.x<0?5:W-5;ctx.moveTo(x,58);ctx.lineTo(x,310);}
  ctx.stroke();
 }
 ctx.restore();
}

function hazard(ctx,b){
 if(b.sheepNormal&&b.kind!=="wool"){
  const k=b.r;ctx.save();ctx.rotate(Math.atan2(b.vy,b.vx));
  ctx.fillStyle="#241d3c";ctx.beginPath();ctx.ellipse(0,0,k*1.41,k*.88,0,0,TAU);ctx.fill();
  ctx.fillStyle=b.color;ctx.beginPath();ctx.ellipse(0,0,k*1.23,k*.72,0,0,TAU);ctx.fill();
  ctx.fillStyle="#fff5dc";ctx.beginPath();ctx.ellipse(k*.26,-k*.15,k*.46,k*.23,0,0,TAU);ctx.fill();ctx.restore();return true;
 }
 if(!["hardKnife","relicGhost","relicSeed","relicBell"].includes(b.kind))return false;
 ctx.save();ctx.rotate(Math.atan2(b.vy,b.vx));
 if(b.kind==="hardKnife"){
  ctx.fillStyle=b.color;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-3,-3.6);ctx.lineTo(-6,-1);ctx.lineTo(-6,2);ctx.lineTo(-1,3.2);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#fff9df";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,-1);ctx.stroke();
 }else if(b.kind==="relicSeed"){
  ctx.fillStyle="#53d2be66";ctx.beginPath();ctx.arc(0,0,7.3,0,TAU);ctx.fill();
  ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(0,0,5.05,0,TAU);ctx.fill();
  ctx.fillStyle="#f5fff4";ctx.beginPath();ctx.arc(0,-1,2.25,0,TAU);ctx.fill();
 }else if(b.kind==="relicBell"){
  ctx.rotate(Math.PI/2);ctx.fillStyle="#9a523f";ctx.beginPath();ctx.arc(0,0,7.4,0,TAU);ctx.fill();
  ctx.fillStyle=b.color;ctx.beginPath();ctx.moveTo(-6,3);ctx.quadraticCurveTo(-4,1,-4,-3);ctx.quadraticCurveTo(0,-8,4,-3);ctx.quadraticCurveTo(4,1,6,3);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff6c8";ctx.fillRect(-2.8,1.2,5.6,1.2);ctx.beginPath();ctx.arc(0,5,1.6,0,TAU);ctx.fill();
 }else{
  ctx.fillStyle="#fa80ed57";ctx.beginPath();ctx.arc(0,0,8.1,0,TAU);ctx.fill();
  ctx.fillStyle="#e690ff";ctx.beginPath();ctx.ellipse(0,0,6.6,4.7,0,0,TAU);ctx.fill();ctx.fillStyle="#fff0e7";ctx.beginPath();ctx.arc(1,-.5,2.7,0,TAU);ctx.fill();
 }
 ctx.restore();return true;
}
// The authentic pixel sprite itself separates into fragments, instead of just scaling out.
function defeat(ctx,b,age,duration,paint,lessMotion=false){
 const q=clamp(age/duration,0,1);
 if(!b.defeatFx){
  const im=document.createElement("canvas");im.width=96;im.height=96;
  const c=im.getContext("2d",{willReadFrequently:true});
  c.imageSmoothingEnabled=false;paint(c,48,48);
  const data=c.getImageData(0,0,96,96).data,pieces=[];
  for(let y=0;y<96;y+=4)for(let x=0;x<96;x+=4){
   let sum=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)sum+=data[((y+j)*96+x+i)*4+3];
   if(sum===0)continue;
   const dx=x+2-48,dy=y+2-48,h=Math.hypot(dx,dy)||1;
   const v=((x*53+y*97+19)%127)/127;
   pieces.push({x,y,dx,dy,v,delay:.13+.27*(1-Math.min(1,h/30))+.13*v,angle:Math.atan2(dy,dx)+.36*(v-.5)});
  }
  b.defeatFx={im,pieces};
 }
 const {im,pieces}=b.defeatFx,col=b.kind==="cat"?"#ffac81":"#c7afff",accent=b.kind==="cat"?"#ffdd8c":"#b9edff";
 ctx.save();ctx.translate(b.x,b.y);
 // Soft localized impact flash, fading into a sequence of spreading rings.
 const flare=Math.sin(Math.PI*clamp(q/.34,0,1))*(lessMotion?.30:.70);
 if(flare>0){
  const radius=26+q*75,g=ctx.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,"#fff9e7");g.addColorStop(.22,col+"c0");g.addColorStop(1,col+"00");
  ctx.globalAlpha=flare;ctx.fillStyle=g;ctx.fillRect(-radius,-radius,radius*2,radius*2);
 }
 for(let i=0;i<3;i++){
  const z=clamp((q-i*.13)/(.78-i*.08),0,1);if(z<=0||z>=1)continue;
  const r=12+(1-(1-z)**1.6)*(i===0?132:96+i*12);
  ctx.globalAlpha=(1-z)**1.65*(i===0?.86:.62);
  ctx.strokeStyle=i%2?accent:col;ctx.lineWidth=1+3*(1-z);
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  ctx.globalAlpha*=.23;ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,r+3,0,TAU);ctx.stroke();
 }
 for(const p of pieces){
  const t=clamp((q-p.delay)/(1-p.delay),0,1),fly=1-(1-t)**1.32;
  const distance=(62+70*p.v)*fly*(lessMotion?.70:1);
  const dx=p.dx+Math.cos(p.angle)*distance,dy=p.dy+Math.sin(p.angle)*distance-30*t;
  ctx.save();ctx.translate(dx,dy);ctx.rotate(lessMotion?0:(p.v-.5)*3.25*t);
  const size=4*(1-.52*t);ctx.globalAlpha=(1-t)**.92;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(im,p.x,p.y,4,4,-size/2,-size/2,size,size);
  if(t>.22){ctx.globalAlpha=(1-t)*Math.min(1,(t-.22)*4)*.83;ctx.fillStyle=p.v<.37?"#fff6d9":p.v<.70?accent:col;ctx.fillRect(-size*.32,-size*.32,size*.64,size*.64);}
  ctx.restore();
 }
 // Fine trails outlive the large fragments and leave an airy final silhouette.
 for(let i=0;i<40;i++){
  const delay=.27+(i%7)*.044,z=clamp((q-delay)/(1-delay),0,1);if(z<=0||z>=1)continue;
  const a=i*2.3999632297,r=(24+((i*29)%95))*z*(lessMotion?.7:1);
  const x=Math.cos(a)*r,y=Math.sin(a)*r-z*33;
  ctx.globalAlpha=(1-z)**1.5*.86;ctx.fillStyle=i%3?accent:"#fff4dd";
  const k=1.2+(i%3)*.5;ctx.fillRect(x,y,k,k);
 }
 ctx.restore();
}

// Two coherent-looking alternatives. Neither can hit until the observed branch
// is announced; its opponent disappears. Every volley records its choice independently.
function quantum(S,se){
 const {t,W,H,boss:b,mem,shot,rand,player:p,hp,maxHp}=S;
 const fierce=hp<=maxHp*.5,last=hp<=maxHp*.25;
 mem.quantumWaves??=[];
 if(t>=(mem.quantumNext??0)){
  const n=mem.quantumCount??0;mem.quantumCount=n+1;mem.quantumNext=t+(last?1.28:fierce?1.64:2.04);
  const horizontal=n%3!==2;
  const cells=horizontal?[{x:W*.23,y:114},{x:W*.77,y:114}]:[{x:W*.18,y:202},{x:W*.82,y:202}];
  const chosen=rand()<.5?0:1,observe=t+.63,release=observe+.48;
  const forms=[n%3,(n+1)%3],w={cells,chosen,observe,release,born:t,forms};mem.quantumWaves.push(w);
  for(let k=0;k<2;k++){
   const c=cells[k],col=k?"#ffdf83":"#ff929d",aim=Math.atan2(p.y-c.y,p.x-c.x);
   const form=forms[k],count=form===1?32:30,groups=last?4:3;
   // Different superposed states, not merely differently coloured circles.
   // Form 0 petals, form 1 square facets, form 2 interlaced triangular cells.
   for(let layer=0;layer<groups;layer++)for(let j=0;j<count;j++){
    const rot=layer*.085+n*.18,theta=j*TAU/count;
    let px=Math.cos(theta),py=Math.sin(theta);
    if(form===0){const wave=.78+.22*Math.cos(theta*5);px*=wave;py*=wave;}
    else{
     const sides=form===1?4:3,side=j*sides/count,i=Math.floor(side),f=side-i;
     const a=i*TAU/sides+Math.PI/4+(form===2&&layer%2?Math.PI:0),b=a+TAU/sides;
     px=mix(Math.cos(a),Math.cos(b),f);py=mix(Math.sin(a),Math.sin(b),f);
    }
    const x=px*Math.cos(rot)-py*Math.sin(rot),y=px*Math.sin(rot)+py*Math.cos(rot);
    const a=Math.atan2(y,x),rr=15+layer*13;
    const speed=(form===1?111:102)+layer*35+(last?13:0),launch=a+(form===2?(layer%2?-.22:.22):k?-.13:.13);
    shot(c.x+x*rr,c.y+y*rr,0,0,col,5.6,{
     kind:form===0?"petal":form===1?"zipperTooth":layer%2?"leaf":"routeGem",harmless:true,active:false,quantumPreview:true,life:7.8,
     update(o,st){
      if(st.t>=observe&&k!==chosen){o.dead=true;return}
      if(st.t>=release&&!o.active){
       o.active=true;o.harmless=false;o.quantumPreview=false;o.arm=0;
       o.vx=Math.cos(launch)*speed;o.vy=Math.sin(launch)*speed;
       o.curve=form===0?(k?-.37:.37):form===1?0:layer%2?-.25:.25;
      }
     }
    });
   }
   // A short, clearly telegraphed aimed fan provides the pressure to move.
   for(let j=-3;j<=3;j++){
    const a=aim+j*.145,vel=last?202:164;
    shot(c.x+Math.cos(a)*7,c.y+Math.sin(a)*7,0,0,col,6.0,{kind:"hardKnife",harmless:true,active:false,quantumPreview:true,life:5.5,
     update(o,st){
      if(st.t>=observe&&k!==chosen){o.dead=true;return}
      if(st.t>=release+.15&&!o.active){o.active=true;o.harmless=false;o.quantumPreview=false;o.arm=0;o.vx=Math.cos(a)*vel;o.vy=Math.sin(a)*vel;}
     }
    });
   }
  }
 }
 for(const w of mem.quantumWaves){if(t>=w.observe&&!w.marked){w.marked=true;se("camera")}if(t>=w.release&&!w.launched){w.launched=true;se("enemy")}}
 mem.quantumWaves=mem.quantumWaves.filter(w=>t<w.release+.45);
}
function quantumLayer(ctx,mem,t,W){
 for(const w of mem.quantumWaves??[]){
  for(let k=0;k<2;k++){
   const c=w.cells[k],obs=t>=w.observe,selected=k===w.chosen,col=k?"#ffdb89":"#ffa4b1";
   ctx.save();ctx.translate(c.x,c.y);ctx.strokeStyle=col;ctx.fillStyle=col;
   ctx.globalAlpha=obs&&!selected?.21:1;ctx.lineWidth=obs&&selected?2.2:1;
   if(!obs||!selected)ctx.setLineDash([4,4]);
   ctx.strokeRect(-35,-35,70,70);ctx.setLineDash([]);
   ctx.beginPath();const form=w.forms?.[k]??0;
   for(let j=0;j<=60;j++){const a=j*TAU/60,rad=form===0?28*(.81+.19*Math.cos(a*5)):form===1?23/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))):25;
    if(j===0)ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);else ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);}
   ctx.stroke();
   ctx.font="bold 9px monospace";ctx.textAlign="center";
   ctx.fillText(!obs?"?  /  ?":selected?"OBSERVED":"VOID",0,-42);
   if(obs&&selected){ctx.globalAlpha=.32;ctx.fillRect(-35,-35,70,70);}
   ctx.restore();
  }
 }
}
window.DIFFICULTY=Object.freeze({quantum,quantumLayer,mode,labels,phase,keepEasy,route,isSheep,sheepPhase,sheepArt,create,relic,afterMove,shake,bg,layer,hazard,defeat});
})();
