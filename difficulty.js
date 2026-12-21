(()=>{
"use strict";
const TAU=2*Math.PI, UP=-Math.PI/2, clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const mix=(a,b,t)=>a+(b-a)*t, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const HAUNT_TIME=60, SWAPS=4, SWAP_PERIOD=15, COLLAPSE=HAUNT_TIME+SWAPS*SWAP_PERIOD, RELIC_TIME=COLLAPSE+30;
const spells={
 sheep1:{key:"sheepHornsHard",label:"迷える子羊？ ハード通常1 / ほぐれ玉"},
 wool:{key:"sheepKnotsHard",label:"迷える子羊？ ハードスペル1",name:"毛糸符「結び目はほどけない」"},
 sheep2:{key:"sheepWheelsHard",label:"迷える子羊？ ハード通常2 / 転がる糸車"},
 pasture:{key:"sheepCountHard",label:"迷える子羊？ ハードスペル2",name:"夢羊「柵越しの数え歌」"},
 sheepFold:{key:"sheepGateHard",label:"迷える子羊？ ハード通常3 / 斜めの追い込み"},
 sheepLoom:{key:"sheepHard",label:"迷える子羊？ ハード・ラストスペル",name:"縫界「逃げ道まで縫い閉じて」"},
 dignity:{key:"relicHard",label:"吾輩 ハード・ラストスペル",name:"悪用厳禁【禁忌にして最強最悪の遺物】",hp:0,time:RELIC_TIME,survive:true}
};
const mode=k=>["easy","normal","hard"].includes(k)?k:"normal";
const labels={easy:"イージー",normal:"ノーマル",hard:"ハード"};
const phase=(p,k)=>k==="hard"&&spells[p?.key]?{...p,...spells[p.key]}:p;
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

const create=()=>({stage:-1,swaps:0,wave:-1,called:false,ghosts:[],mirrors:[],nextGhost:0,nextRing:0,nextMirror:0,pulse:0,mirrorSeed:(Math.random()*4294967296)>>>0});
function advanceStage(r,i,api){
 if(r.stage===i)return;
 r.stage=i;r.ghosts=[];r.mirrors=[];api.clear();
}
const returns=[
 {kind:"relicGhost",color:"#f6a5ff",r:6.1,hitR:4.8,start:47,top:148,acc:28,turn:2.70,life:6.4},
 {kind:"ofuda",color:"#ff9dc2",r:5.5,hitR:4.0,start:55,top:173,acc:32,turn:2.18,life:6.0},
 {kind:"relicBell",color:"#ffcf7c",r:6.4,hitR:4.5,start:33,top:193,acc:41,turn:1.92,life:6.4},
 {kind:"hardKnife",color:"#93e4ff",r:5.5,hitR:3.8,start:65,top:188,acc:38,turn:1.77,life:5.8},
 {kind:"leaf",color:"#aaffbe",r:5.7,hitR:3.6,start:42,top:164,acc:29,turn:2.63,life:6.3},
 {kind:"routeGem",color:"#c9a5ff",r:5.5,hitR:4.0,start:62,top:185,acc:38,turn:2.38,life:5.8}
];
const ghostPatterns=[
 [[0,0,0]],
 [[-5,-.095,0],[5,.095,1]],
 [[-8,-.20,1],[8,.20,2]],
 [[-12,.075,0],[0,0,2],[12,-.075,3]],
 [[-13,-.25,4],[0,0,2],[13,.25,3]],
 [[-15,.24,1],[-5,-.06,5],[5,.06,2],[15,-.24,4]]
];
function haunt(S,r,api){
 const {boss:b,player:p,t,W,H,dt,shot,fx}=S;
 if(r.stage!==0){advanceStage(r,0,api);r.ghostTier=-1;r.ghostSide=p.y<160?1:-1;}
 const tier=clamp(Math.floor((t+1e-6)/10),0,5);
 if(tier!==r.ghostTier){r.ghostTier=tier;api.msg("鬼火返し  "+(tier+1)+" / 6","#bcffe5");}
 if(p.y<147)r.ghostSide=1;
 else if(p.y>205)r.ghostSide=-1;
 const side=r.ghostSide,tracked=r.ghosts.find(o=>o.wait<0&&o.y>b.y+22&&Math.abs(o.x-p.x)<63);
 const targetX=clamp(mix(p.x,tracked?.x??p.x,side<0?.56:.12)+Math.sin(t*1.19)*22,20,W-20);
 const targetY=clamp(p.y+side*(139+16*Math.sin(t*1.08)),42,H-29);
 b.dx=clamp((targetX-b.x)*4.9,-292,292);b.dy=clamp((targetY-b.y)*3.8,-224,224);
 b.x+=b.dx*dt;b.y+=b.dy*dt;b.bank=clamp(b.dx/198,-1,1);b.dash=clamp(Math.abs(b.dy)/265,0,.58);
 if(t>=r.nextGhost&&t<HAUNT_TIME-.20){
  const n=r.ghostWave=(r.ghostWave??0)+1;
  r.nextGhost=t+[.193,.174,.156,.141,.120,.108][tier];
  const phase=tier?(n%2?1:-1)*(.02+tier*.012):0;
  for(const [o,a,baseType] of ghostPatterns[tier]){
   const type=n%3===0?(baseType+Math.floor(n/3))%(tier+1):baseType;
   const heading=UP+a+phase,v=308+(n%3)*17+tier*7;
   r.ghosts.push({x:clamp(p.x+o,5,W-5),y:Math.max(6,p.y-9),wait:-1,vx:Math.cos(heading)*v,vy:Math.sin(heading)*v,heading,type});
  }
  api.se("shot");
 }
 for(const g of r.ghosts){
  if(g.wait<0){
   const ox=g.x,oy=g.y;g.x+=g.vx*dt;g.y+=g.vy*dt;
   if(g.x<4||g.x>W-4){g.x=clamp(g.x,4,W-4);g.vx=-g.vx;g.heading=Math.atan2(g.vy,g.vx);}
   const cy=b.y+26;
   if(oy>=cy&&g.y<cy&&Math.abs(mix(ox,g.x,(oy-cy)/(oy-g.y))-b.x)<27){
    g.y=cy;g.wait=t+.60+g.type*.028;g.source="boss";fx(g.x,g.y,"#acfce2",2);
   }else if(g.y<=6){
    g.y=6;g.wait=t+.59+g.type*.028;g.source="ceiling";fx(g.x,g.y,"#c5c0ff",2);
   }
  }else if(t>=g.wait){
   const profile=returns[g.type],offset=Math.sin((g.x+g.wait*50)*.103)*(.05+g.type*.018);
   let origin=Math.atan2(p.y-g.y,p.x-g.x)+offset;
   if(g.source==="ceiling")origin=clamp(origin,.20,Math.PI-.20);
   shot(g.x,g.y,origin,profile.start,profile.color,profile.r,{
    kind:profile.kind,hitR:profile.hitR,life:profile.life,arm:.17,origin,ghostSource:g.source,ghostType:g.type,update(o,N){
     const a=Math.atan2(o.vy,o.vx),target=Math.atan2(N.player.y-o.y,N.player.x-o.x);
     const wobble=g.type===4?Math.sin(o.age*11)*.29:g.type===5?Math.sin(o.age*8.5)*.20:0;
     const candidate=a+clamp(wrap(target+wobble-a),-N.dt*profile.turn,N.dt*profile.turn);
     const next=o.origin+clamp(wrap(candidate-o.origin),-1.26,1.26);
     const v=Math.min(profile.top,profile.start+o.age*profile.acc);
     o.vx=Math.cos(next)*v;o.vy=Math.sin(next)*v;
    }
   });
   g.y=-100;
  }
 }
 r.ghosts=r.ghosts.filter(g=>g.y>=0);
}
const knifeNames=["収束の扇","左右の刃列","二重の渦","斜めの格子"];
function knifePressure(S,r,n,u){
 const {W,H,t,shot,player:p}=S;
 const marks=[4.55,6.67,8.77,10.86,12.89],i=r.knifeBeat??0;
 if(i>=marks.length)return;
 if(!r.knifeNotice&&u>=marks[i]-.68){
  const side=(i+n)%2,vertical=n===0||n===2&&i%2===1;
  r.knifeNotice={index:i,side,vertical,gap:vertical?clamp(p.x+(side?43:-43),61,W-61):clamp(p.y+(side?37:-37),89,H-45),until:t+.78};
 }
 if(!r.knifeNotice||u<marks[i])return;
 const v=r.knifeNotice;r.knifeNotice=null;r.knifeBeat=i+1;
 const scale=n===2?.91:1,spd=(170+i*6)*scale,color=v.side?"#b5a9ff":"#ffb78c";
 if(v.vertical){
  const top=true,axis=n===2?(v.side?.32:-.32):0;
  for(let row=0;row<2;row++)for(let x=9+7*row;x<W;x+=16){
   const gap=v.gap+(row?12:0)*(v.side?-1:1);
   if(Math.abs(x-gap)<(i<2?36:31))continue;
   shot(x,-12-row*29,Math.PI/2+axis,spd+row*14,color,5.3,{kind:"hardKnife",hitR:3.65,life:4.8,knifeExtra:n});
  }
 }else{
  const ox=v.side?W+15:-15,a=(v.side?Math.PI:0)+(n===3?(v.side?-.31:.31):0);
  for(let row=0;row<2;row++)for(let y=42+8*row;y<H;y+=18){
   const gap=v.gap+(row?16:0)*(v.side?-1:1);
   if(Math.abs(y-gap)<(i<2?42:34))continue;
   shot(ox+(v.side?1:-1)*row*31,y,a,spd+row*16,color,5.2,{kind:"hardKnife",hitR:3.65,life:4.8,knifeExtra:n});
  }
 }
}
function knife(S,r,api){
 const {t,W,H,boss:b,player:p,shot,fx,dt}=S;
 advanceStage(r,1,api);
 const elapsed=t-HAUNT_TIME,n=clamp(Math.floor(elapsed/SWAP_PERIOD),0,SWAPS-1),u=elapsed-n*SWAP_PERIOD;
 if(r.wave!==n){
  r.wave=n;r.called=false;r.swapped=false;r.knifeNotice=null;r.knifeBeat=0;api.clear();
  const ax=[W*.5,W*.29,W*.71,W*.5][n],ay=[136,167,149,187][n];r.mark={x:ax,y:ay};
  api.msg("逆転 "+(n+1)+" / 4・"+knifeNames[n],"#ffc5e0");
 }
 if(!r.swapped){
  b.dx=(r.mark.x-b.x)*Math.min(5,1/dt);b.dy=(r.mark.y-b.y)*Math.min(5,1/dt);
  b.x+=b.dx*dt;b.y+=b.dy*dt;b.bank=clamp(b.dx/170,-1,1);
 }
 if(u>=1.12&&!r.called){
  r.called=true;const x=r.mark.x,y=r.mark.y;
  const emit=(ox,oy,tx,ty,travel,color)=>{const a=Math.atan2(ty-oy,tx-ox),v=Math.hypot(tx-ox,ty-oy)/travel;if(v>0.1)shot(ox,oy,a,v,color,5.2,{kind:"hardKnife",hitR:3.8,life:7.7,keep:true});};
  if(n===0){
   // Collapse into the swap point; step across the gap between broad fans.
   for(const side of [-1,1])for(let j=0;j<13;j++){const a=UP+side*(.32+j*.068),d=232+j%3*38;emit(x+Math.cos(a)*d,y+Math.sin(a)*d,x,y,3.35+j%3*.24,side<0?"#ff9dca":"#ffc292");}
   for(let j=0;j<9;j++){const a=.52+j*.26;emit(x+Math.cos(a)*230,y+Math.sin(a)*230,x,y,4.33,"#cea6ff");}
  }else if(n===1){
   // Left, then right; the circulating gap rises as the rows cross.
   for(const side of [-1,1])for(let z=0;z<3;z++)for(let j=-6;j<=6;j++){
    if(Math.abs(j-(side<0?z-1:2-z))<=1)continue;
    const yy=y+j*14,ox=side<0?-28-z*19:W+28+z*19;
    emit(ox,yy+(side<0?18:-18),x+side*68,yy,3.37+z*.36+(side>0?.56:0),side<0?"#79ddff":"#ffadcf");
   }
  }else if(n===2){
   // Two rotating rings with displaced openings.
   for(let z=0;z<3;z++)for(let j=0;j<22;j++){
    if((j+2*z)%11<2)continue;
    const a=j*TAU/22+z*.24,d=131+z*44;
    emit(x+Math.cos(a)*d,y+Math.sin(a)*d,x+Math.cos(a+Math.PI/2)*18,y+Math.sin(a+Math.PI/2)*18,3.15+z*.58,z%2?"#e9a9ff":"#fbc57d");
   }
  }else{
   // Crossed diagonal shutters with offset gaps.
   for(const side of [-1,1])for(let z=0;z<4;z++)for(let j=-7;j<=7;j++){
    if(Math.abs(j-(z%2===0?-2:2))<=1)continue;
    const shift=j*15,d=190+z*21,yy=y+shift;
    emit(x+d*side,yy-d*.72,x-49*side,yy+48,3.22+z*.43+(side===1?.28:0),side===1?"#f58ee4":"#74f0df");
   }
  }
 }
 if(u>=2.8&&!r.swapped){
  r.swapped=true;r.swaps++;
  const px=p.x,py=p.y;p.x=clamp(b.x,9,W-9);p.y=clamp(b.y,30,H-14);
  b.x=px;b.y=py;b.dx=b.dy=b.bank=0;b.dash=.65;
  r.swapFlash=t;api.se("card");fx(p.x,p.y,"#a9fbff",12);fx(b.x,b.y,"#ffadc9",12);
 }
 if(r.swapped){b.dash=Math.max(0,b.dash-dt*2);knifePressure(S,r,n,u);}
}
const ROOT_SPEED=82, EVO_EDGE=11, MIRROR_LIMIT=3;
const skins=[
 {kind:"relicSeed",color:"#adf5f1",r:5.5,hitR:3.45},
 {kind:"ofuda",color:"#f5a8d0",r:5.3,hitR:3.5},
 {kind:"relicBell",color:"#ffd478",r:6.6,hitR:4.1}
];
function evolvedShot(shot,x,y,a,v,form,history=null,edge=null){
 const look=skins[form];
 return shot(x,y,a,v,look.color,look.r,{kind:look.kind,hitR:look.hitR,life:Infinity,keep:true,
  evo:form,edge,mirrorHistory:history?new Set(history):null});
}
function collapse(S,r,api){
 const {t,W,H,boss:b,shot,dt}=S;
 if(r.stage!==2){advanceStage(r,2,api);r.nextMirror=COLLAPSE+15;r.nextRing=t+.58;api.msg("鏡界崩壊  /  30秒","#f4b3ec");}
 const u=clamp((t-COLLAPSE)/30,0,1);
 const rand=()=>{r.mirrorSeed=(Math.imul(r.mirrorSeed,1664525)+1013904223)>>>0;return r.mirrorSeed/4294967296;};
 b.dx=(W/2-b.x)*dt*5;b.dy=(H*.49-b.y)*dt*5;b.x+=b.dx;b.y+=b.dy;b.bank=0;b.dash=.17;
 r.mirrors=r.mirrors.filter(m=>t<m.until);
 if(t>=r.nextMirror-1e-7){
  const q=clamp((u-.5)*2,0,1);
  r.nextMirror=t+mix(2.45,.92,q);
  if(!r.welcomedMirror){r.welcomedMirror=true;api.msg("逆転の鏡  /  進化を巻き戻す","#d2bbff");}
  const n=q>.70&&rand()<.40?2:1;
  for(let i=0;i<n&&r.mirrors.length<MIRROR_LIMIT;i++){
   const a=rand()*TAU,x=29+rand()*(W-58),y=63+rand()*(H-103),len=53+rand()*93;
   r.mirrors.push({x,y,a,len,born:t,live:t+.57,until:t+mix(1.9,2.8,q),id:++r.pulse});
  }
 }
 if(t>=r.nextRing){
  const spin=(t-COLLAPSE)*.61;
  r.nextRing=t+mix(1.34,1.16,u);
  for(let j=0;j<8;j++)evolvedShot(shot,b.x,b.y,spin+j*TAU/8,ROOT_SPEED,0);
 }
}
function relic(S,r,api){
 if(S.t<HAUNT_TIME-1e-6)haunt(S,r,api);
 else if(S.t<COLLAPSE-1e-6)knife(S,r,api);
 else collapse(S,r,api);
}
function afterMove(b,x,y,S,r){
 if(b.evo==null||!r||r.stage!==2)return false;
 const {W,H,t,shot,fx}=S;
 const edgeDist=[-b.x,b.x-W,-b.y,b.y-H],edge=edgeDist.indexOf(Math.max(...edgeDist));
 // Give a new form room to enter before checking mirrors or the next exit.
 if(b.edge!==null){if(Math.max(...edgeDist)<=0)b.edge=null;else return false;}
 if(t>=(b.reverseLock??0))for(const m of r.mirrors){
  if(t<m.live||b.mirrorHistory?.has(m.id))continue;
  const c=Math.cos(m.a),s=Math.sin(m.a);
  const d0=(x-m.x)*(-s)+(y-m.y)*c,d1=(b.x-m.x)*(-s)+(b.y-m.y)*c;
  if(!(d0*d1<0||d0!==0&&d1===0))continue;
  const u=d0/(d0-d1),cx=mix(x,b.x,u),cy=mix(y,b.y,u);
  if(cx<0||cx>W||cy<0||cy>H||Math.abs((cx-m.x)*c+(cy-m.y)*s)>m.len)continue;
  (b.mirrorHistory??=new Set()).add(m.id);
  const a=Math.atan2(-b.vy,-b.vx);
  b.vx=Math.cos(a)*ROOT_SPEED;b.vy=Math.sin(a)*ROOT_SPEED;
  b.x=cx+Math.cos(a)*.28;b.y=cy+Math.sin(a)*.28;
  b.evo=0;Object.assign(b,skins[0]);b.reverseLock=t+.16;
  fx(cx,cy,"#c0fff3",2);return true;
 }
 if(edgeDist[edge]<EVO_EDGE)return false;
 b.dead=true;
 if(b.evo>=2)return false;
 const next=b.evo+1,inward=[0,Math.PI,Math.PI/2,UP][edge];
 const sideways=edge<2,px=sideways?(edge===0?-EVO_EDGE:W+EVO_EDGE):clamp(b.x,25,W-25);
 const py=sideways?clamp(b.y,25,H-25):(edge===2?-EVO_EDGE:H+EVO_EDGE);
 // No player tracking: the outgoing tangential speed biases where the next fan bends inward.
 const tan=sideways?b.vy:b.vx,sign=edge===1||edge===2?-1:1;
 const aim=inward+sign*clamp(tan/240,-.29,.29);
 const spread=next===1?[-.44,0,.44]:[-.28,.28],offset=next===1?9:7;
 for(let j=0;j<spread.length;j++){
  const k=(j-(spread.length-1)/2)*offset;
  const sx=px+(sideways?0:k),sy=py+(sideways?k:0);
  evolvedShot(shot,sx,sy,aim+spread[j],next===1?104+j%2*7:129+j*10,next,b.mirrorHistory,edge);
 }
 return false;
}
function reduced(){return matchMedia("(prefers-reduced-motion: reduce)").matches;}
function shake(r,t){
 const n=r?.stage===2?clamp((t-COLLAPSE)/30,0,1):0;
 return reduced()||!n?[0,0]:[Math.sin(t*35)*n*5.2,Math.cos(t*28)*n*4];
}
function bg(ctx,r,t,W,H){
 if(r?.stage!==2)return;
 const q=clamp((t-COLLAPSE)/30,0,1),h=(t*54)%360;
 ctx.save();ctx.globalAlpha=.12+q*.28;ctx.fillStyle="hsl("+h+" 68% 29%)";ctx.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){
  const a=i*TAU/14+t*.09,k=38+((i*53+t*102)%200);
  ctx.strokeStyle="hsl("+((h+i*23)%360)+" 90% 63%)";
  ctx.lineWidth=i%3+1;ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*k,H/2+Math.sin(a)*k);
  ctx.lineTo(W/2+Math.cos(a+.18)*k*1.38,H/2+Math.sin(a+.18)*k*1.38);ctx.lineTo(W/2+Math.cos(a-.08)*k*2.7,H/2+Math.sin(a-.08)*k*2.7);ctx.stroke();
 }
 ctx.restore();
}
function layer(ctx,r,t,W,H,flame){
 if(!r)return;
 ctx.save();
 if(r.stage===0){
  for(const g of r.ghosts){
   if(g.wait>=0){
    ctx.strokeStyle=g.source==="ceiling"?"#a8c8ff":"#c2ffe1aa";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(g.x,g.y,6+((g.wait-t)*10),0,TAU);ctx.stroke();
   }
   flame?.(ctx,g.x,g.y,t,g.type%2?"fox":"flame",g.heading);
  }
 }else if(r.stage===1&&r.mark){
  if(!r.swapped){
   const x=r.mark.x,y=r.mark.y,a=17+(1+Math.sin(t*8))*4;
   ctx.strokeStyle="#c8f5f4aa";ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(x,y,a,0,TAU);ctx.stroke();ctx.setLineDash([]);
  }
  const k=r.knifeNotice;
  if(k){
   ctx.strokeStyle="#e6bdffb5";ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();
   if(k.vertical){const y=32;ctx.moveTo(4,y);ctx.lineTo(k.gap-35,y);ctx.moveTo(k.gap+35,y);ctx.lineTo(W-4,y);}
   else{const x=k.side?W-8:8;ctx.moveTo(x,42);ctx.lineTo(x,k.gap-37);ctx.moveTo(x,k.gap+37);ctx.lineTo(x,H-10);}
   ctx.stroke();ctx.setLineDash([]);
  }
  const since=t-(r.swapFlash??-5);
  if(since<.25&&!reduced()){ctx.fillStyle="rgba(188,205,255,"+(.22*(1-since/.25))+")";ctx.fillRect(0,0,W,H);}
 }else for(const m of r.mirrors){
  const c=Math.cos(m.a)*m.len,s=Math.sin(m.a)*m.len,live=t>=m.live;
  ctx.setLineDash(live?[]:[4,6]);ctx.lineCap="round";
  for(const [w,color] of [[live?7:2,live?"#cb8fff51":"#e0b2ed79"],[1,live?"#f3daff":"#dfc3ff"]]){
   ctx.beginPath();ctx.moveTo(m.x-c,m.y-s);ctx.lineTo(m.x+c,m.y+s);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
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
function defeat(ctx,b,age,paint){
 const q=clamp(age/.93,0,1),s=1+.19*Math.sin(q*TAU*.7);
 ctx.save();ctx.translate(b.x,b.y-24*q);ctx.scale(s,s);ctx.rotate(Math.sin(q*7)*q*.42);
 ctx.globalAlpha=(1-q)**.85;paint();
 ctx.restore();ctx.save();ctx.translate(b.x,b.y-12*q);
 for(let i=0;i<2;i++){
  ctx.globalAlpha=(1-q)*(.8-i*.32);ctx.strokeStyle=b.kind==="cat"?"#ffc0cf":"#cdc3ff";ctx.lineWidth=3-i;
  ctx.beginPath();ctx.arc(0,0,12+q*(84+i*28),0,TAU);ctx.stroke();
 }
 for(let i=0;i<21;i++){
  const a=i*TAU/21,q2=q*(28+i%5*10);
  ctx.globalAlpha=.86*(1-q);ctx.fillStyle=i%2?"#ffdfac":"#ffc3ea";ctx.fillRect(Math.cos(a)*q2,Math.sin(a)*q2,2.8,2.8);
 }
 ctx.restore();
}
window.DIFFICULTY=Object.freeze({mode,labels,phase,keepEasy,route,isSheep,sheepPhase,sheepArt,create,relic,afterMove,shake,bg,layer,hazard,defeat});
})();
