(()=>{
"use strict";
const TAU=2*Math.PI, UP=-Math.PI/2, clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const mix=(a,b,t)=>a+(b-a)*t, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const RELIC_TIME=96, SWAPS=4, SWAP_PERIOD=9, COLLAPSE=66;
const spells={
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
 const fierce=hp<=maxHp*.5, period=fierce?.56:.76;
 if(t>=(mem.warp??0)){
  const n=mem.seam??0;mem.seam=n+1;mem.warp=t+period;
  const gap=118+151*(.5+.5*Math.sin(n*.43)),dir=n%2?1:-1;
  for(let x=10;x<W;x+=12){
   const base=x+dir*24;
   if(Math.abs(base-gap)<(fierce?31:38))continue;
   shot(x,-14,Math.PI/2-dir*.21,137+(x%3)*12,"#e1a6ff",4.3,{kind:"hardKnife",life:4.1});
  }
  mem.hardSeam={x:gap-dir*24,dx:-dir*28,at:t};
 }
 if(t>=(mem.weft??.85)){
  const n=mem.crossCount??0;mem.crossCount=n+1;mem.weft=t+(fierce?1.61:2.24);
  const side=n%2?1:-1,origin=side<0?W+12:-12,window=192+39*Math.sin(n*1.27);
  for(let i=0;i<18;i++){
   const y=85+i*16;
   if(Math.abs(y-window)<(fierce?33:41))continue;
   shot(origin,y,side===1?.21:Math.PI-.21,98+(i%4)*8,"#ffc887",5.6,{kind:"wool",life:5});
  }
  for(let j=0;j<(fierce?12:8);j++){
   const a=Math.PI/2+(j-(fierce?5.5:3.5))*.15+(n%2?.098:-.098);
   shot(b.x,b.y,a,98+j%2*23,"#a8f1ea",4.8,{kind:"hardKnife",life:5});
  }
 }
}
const create=()=>({stage:-1,swaps:0,wave:-1,called:false,ghosts:[],mirrors:[],nextGhost:0,nextRing:0,nextMirror:0,pulse:0,mirrorSeed:(Math.random()*4294967296)>>>0});
function advanceStage(r,i,api){
 if(r.stage===i)return;
 r.stage=i;r.ghosts=[];r.mirrors=[];api.clear();
}
function haunt(S,r,api){
 const {boss:b,player:p,t,W,dt,shot,fx}=S;
 advanceStage(r,0,api);
 const tracked=r.ghosts.find(o=>o.wait<0&&o.y>b.y+11),tx=clamp(tracked?.x??p.x,18,W-18);
 b.dx=clamp((tx-b.x)*4.8,-370,370);b.dy=0;b.x+=b.dx*dt;b.bank=clamp(b.dx/200,-1,1);
 if(t>=r.nextGhost&&t<29.5){
  r.nextGhost=t+.157;
  r.ghosts.push({x:p.x,y:p.y-9,wait:-1,v:324});
  api.se("shot");
 }
 for(const g of r.ghosts){
  if(g.wait<0){
   const before=g.y;g.y-=g.v*dt;
   if(before>=b.y+26&&g.y<b.y+26&&Math.abs(g.x-b.x)<24){g.y=b.y+26;g.wait=t+.68;fx(g.x,g.y,"#acfce2",2);}
  }else if(t>=g.wait){
   const origin=Math.atan2(p.y-g.y,p.x-g.x);
   shot(g.x,g.y,origin,51,"#f6a5ff",6.1,{kind:"relicGhost",hitR:4.8,life:6.4,arm:.22,origin,update(o,N){
    const a=Math.atan2(o.vy,o.vx),target=Math.atan2(N.player.y-o.y,N.player.x-o.x);
    const candidate=a+clamp(wrap(target-a),-N.dt*2.9,N.dt*2.9);
    const next=o.origin+clamp(wrap(candidate-o.origin),-1.28,1.28),s=Math.min(158,51+o.age*28);
    o.vx=Math.cos(next)*s;o.vy=Math.sin(next)*s;
   }});
   g.y=-100;
  }
 }
 r.ghosts=r.ghosts.filter(g=>g.y>-27);
}
const knifeNames=["収束の扇","左右の刃列","二重の渦","斜めの格子"];
function knife(S,r,api){
 const {t,W,H,boss:b,player:p,shot,fx,dt}=S;
 advanceStage(r,1,api);
 const elapsed=t-30,n=clamp(Math.floor(elapsed/SWAP_PERIOD),0,SWAPS-1),u=elapsed-n*SWAP_PERIOD;
 if(r.wave!==n){
  r.wave=n;r.called=false;r.swapped=false;api.clear();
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
 if(r.swapped)b.dash=Math.max(0,b.dash-dt*2);
}
function collapse(S,r,api){
 const {t,W,H,boss:b,player:p,shot,dt}=S;
 const rand=()=>{r.mirrorSeed=(Math.imul(r.mirrorSeed,1664525)+1013904223)>>>0;return r.mirrorSeed/4294967296;};
 if(r.stage!==2){advanceStage(r,2,api);r.nextMirror=t+.6;r.nextRing=t+.65;api.msg("鏡界崩壊  /  30秒","#f4b3ec");}
 const u=clamp((t-COLLAPSE)/30,0,1);
 b.dx=(W/2-b.x)*dt*5;b.dy=(H*.49-b.y)*dt*5;b.x+=b.dx;b.y+=b.dy;b.bank=0;b.dash=.17;
 r.mirrors=r.mirrors.filter(m=>t<m.until);
 if(t>=r.nextMirror){
  r.nextMirror=t+mix(2.75,.62,u);
  for(let i=0;i<(u>.57&&rand()<u*.69?2:1);i++){
   const a=rand()*TAU,x=29+rand()*(W-58),y=63+rand()*(H-103),len=55+rand()*105;
   r.mirrors.push({x,y,a,len,born:t,live:t+.39,until:t+mix(1.80,2.70,u),id:++r.pulse});
  }
 }
 if(t>=r.nextRing){
  r.nextRing=t+mix(.205,.126,u);
  const k=14+Math.floor(u*4),aim=Math.atan2(p.y-b.y,p.x-b.x),spin=t*3.4;
  for(let j=0;j<k;j++){
   const a=spin+j*TAU/k,h=(t*43+j*21)%360;
   shot(b.x,b.y,a,129+u*48,"hsl("+h+" 86% 68%)",4.2,{kind:"routeGem",hitR:3.25,life:5.4,relicMirror:true,curve:.43});
   const angle=-t*3.05+(j+.5)*TAU/k;
   if(Math.abs(wrap(angle-aim))<.155)continue;
   shot(b.x,b.y,angle,107+u*35,"hsl("+((h+154)%360)+" 90% 74%)",4.4,{kind:"round",hitR:3.45,life:5.4,relicMirror:true,curve:-.54});
  }
 }
}
function relic(S,r,api){
 if(S.t<30-1e-6)haunt(S,r,api);
 else if(S.t<COLLAPSE-1e-6)knife(S,r,api);
 else collapse(S,r,api);
}
function reflect(b,x,y,r,t){
 if(!b.relicMirror||!r||r.stage!==2)return false;
 for(const m of r.mirrors){
  if(t<m.live)continue;
  if(b.mirrorHistory?.has(m.id))continue;
  const c=Math.cos(m.a),s=Math.sin(m.a);
  const d0=(x-m.x)*(-s)+(y-m.y)*c,d1=(b.x-m.x)*(-s)+(b.y-m.y)*c;
  if(d0*d1>=0)continue;
  const u=d0/(d0-d1),cx=mix(x,b.x,u),cy=mix(y,b.y,u);
  if(Math.abs((cx-m.x)*c+(cy-m.y)*s)>m.len)continue;
  (b.mirrorHistory??=new Set()).add(m.id);
  const dot=b.vx*(-s)+b.vy*c;b.vx+=2*dot*s;b.vy-=2*dot*c;
  b.x+=2*d1*s;b.y-=2*d1*c;b.color="#ffe18a";
  return true;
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
    ctx.strokeStyle="#c2ffe1aa";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(g.x,g.y,6+((g.wait-t)*10),0,TAU);ctx.stroke();
   }
   flame?.(ctx,g.x,g.y,t,"flame",UP);
  }
 }else if(r.stage===1&&r.mark){
  if(!r.swapped){
   const x=r.mark.x,y=r.mark.y,a=17+(1+Math.sin(t*8))*4;
   ctx.strokeStyle="#c8f5f4aa";ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(x,y,a,0,TAU);ctx.stroke();ctx.setLineDash([]);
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
 if(b.kind!=="hardKnife"&&b.kind!=="relicGhost")return false;
 ctx.save();ctx.rotate(Math.atan2(b.vy,b.vx));
 if(b.kind==="hardKnife"){
  ctx.fillStyle=b.color;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-3,-3.6);ctx.lineTo(-6,-1);ctx.lineTo(-6,2);ctx.lineTo(-1,3.2);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#fff9df";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,-1);ctx.stroke();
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
window.DIFFICULTY=Object.freeze({mode,labels,phase,keepEasy,route,sheep,create,relic,reflect,shake,bg,layer,hazard,defeat});
})();
