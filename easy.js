/* Easy is an independent route and spell book. No per-bullet thinning is used.
   All formations are emitted whole, with generous gaps and predictable timing. */
(()=>{
"use strict";
const TAU=Math.PI*2,D=Math.PI/2,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const BOSS_INTERVAL=.56, ROUTE_WAVE_INTERVAL=.92, ROUTE_SHOT_INTERVAL=.88;
const names={
 wool:"毛糸符「ひと結びの夢」",pasture:"夢羊「星を数える柵」",sheepLoom:"織符「夜明け前のひと織り」",
 mirror:"手加減「鏡越しの猫じゃらし」",tails:"手加減「影を追う一本の尾」",
 canopy:"手加減「木陰の昼寝」",frost:"手加減「雪解けの庭」",scales:"手加減「追い重なる三つ鱗」",
 orbitCat:"手加減「小さな星の軌道」",catDecoys:"手加減「招き猫の道案内」",dignity:"手加減「二又、春風にほどける」"
};
function phase(p){
 if(!p)return p;
 if(p.route!==undefined)return {...p,easy:true,label:p.label+" / Easy"};
 const key=p.key,name=names[key]??"",survive=p.survive;
 const hp=key==="dignity"?2880:p.hp?Math.max(80,Math.round(p.hp*(name?.60:.66)/10)*10):0;
 const time=key==="dignity"?75:key==="frost"?45:Math.max(38,Math.round((p.time??50)*.82));
 return {...p,key:"easy_"+key,baseKey:key,easy:true,hp,time,name,label:name||p.label.split(" /")[0]+" / Easy",survive};
}
function every(S,key,gap,fn,start=.4){
 const q=S.mem[key]??=( {n:0,at:start} );
 if(S.t+1e-8>=q.at){fn(q.n++);q.at+=gap*BOSS_INTERVAL;}
}
const emit=(S,x,y,a,v,color,r=4.5,kind="round",opts={})=>S.shot(x,y,a,v,color,r,{kind,easyAuthored:true,...opts});
function ring(S,x,y,n,offset,v,col,r=4.4,kind="round",opts={}){
 for(let i=0;i<n;i++)emit(S,x,y,offset+i*TAU/n,v,col,r,kind,opts);
}
function fan(S,x,y,n,a,step,v,col,r=4.5,kind="round",opts={}){
 for(let i=0;i<n;i++)emit(S,x,y,a+(i-(n-1)/2)*step,v,col,r,kind,opts);
}
const aim=(S,x,y)=>Math.atan2(S.player.y-y,S.player.x-x);
const slots=[.28,.50,.72,.50];
const palette=["#ffb0c0","#ffd69a","#a9e8d6","#b8ccff","#d7b7f8"];
function growShape(S,points,center,x,y,v,spin,col,kind,r=4.1,start=10){
 for(const [px,py] of points){
  const a=Math.atan2(py,px),rr=Math.hypot(px,py);
  emit(S,x+start*px,y+start*py,a,v,col,r,kind,{life:5.5,update(b,N){
   const t=b.age,s=start+v*t,theta=spin*t+center;
   const tx=x+(px*Math.cos(theta)-py*Math.sin(theta))*s;
   const ty=y+(px*Math.sin(theta)+py*Math.cos(theta))*s;
   b.vx=(tx-b.x)/N.dt;b.vy=(ty-b.y)/N.dt;
  }});
 }
}
function polygon(sides,perSide,rotation=0){
 const vs=Array.from({length:sides},(_,i)=>[Math.cos(rotation+i*TAU/sides),Math.sin(rotation+i*TAU/sides)]);
 return vs.flatMap((p,i)=>Array.from({length:perSide},(_,k)=>{const q=vs[(i+1)%sides],f=k/perSide;return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];}));
}
const squares=polygon(4,6,Math.PI/4),triUp=polygon(3,6,-D),triDown=polygon(3,6,D);
function dream(S,x,y,dir,count,color,radius=8.0,delay=.70,speed=91,kind="leaf"){
 emit(S,x,y,dir,100,color,radius,"routeDream",{hitR:radius*.72,life:3.7,update(b,N){
  if(b.age>delay+.64){
   b.dead=true;
   for(let j=0;j<count;j++)emit(N,b.x,b.y,dir+j*TAU/count+.12,speed,color,4.25,kind,{life:4.5});
   return;
  }
  const v=b.age<delay?100*(1-.75*clamp((b.age-delay+.19)/.19,0,1)):0;
  b.vx=Math.cos(dir)*v;b.vy=Math.sin(dir)*v;b.dreamHold=b.age>delay?clamp((b.age-delay)/.64,0,1):0;
 }});
}
function rewind(S,x,y,n,base,v,turn,col,col2,kind="routeBell"){
 for(let j=0;j<n;j++){
  const a=base+j*TAU/n;emit(S,x,y,a,v,col,4.3,kind,{keep:true,life:5.8,update(b,N){
   const z=b.age,back=z>turn+.30;
   const p=z<turn?z:back?Math.max(0,turn-(z-turn-.30)*1.12):turn;
   if(back&&p<=.01){b.dead=true;return;}
   const rr=10+v*p,ang=a+.25*p,tx=x+Math.cos(ang)*rr,ty=y+Math.sin(ang)*rr;
   b.vx=(tx-b.x)/N.dt;b.vy=(ty-b.y)/N.dt;if(back)b.color=col2;
  }});
 }
}
function mirror(S,x,y,a,v,col,r=4.1,kind="paper",line=204){
 emit(S,x,y,a,v,col,r,kind,{life:6,update(b){if(!b.easyTurn&&b.y>=line){b.easyTurn=true;b.vx=-b.vx;b.color="#ffcf92";}}});
}
const shots={
 sheep1(S){const b=S.boss;every(S,"horns",1.38,n=>{
  for(const side of [-1,1])fan(S,b.x+side*18,b.y,5,D+side*.40,.135,104,n%2?"#cbb5fa":"#b0e5f9",4.8,"wool",{curve:side*.16});
 });},
 wool(S){const b=S.boss;every(S,"loops",1.72,n=>{
  const side=n%2?-1:1,x=b.x+side*40;
  ring(S,x,b.y+10,14,D+n*.18,85,"#dac2f7",4.9,"wool");
  if(n%2===1)ring(S,x,b.y+10,10,D+.14,120,"#f7c6d7",4.25,"routeGem");
 });},
 sheep2(S){const b=S.boss;every(S,"roll",1.45,n=>{
  for(const side of [-1,1])for(let j=0;j<4;j++)emit(S,b.x+side*20,b.y,D+side*(.27+j*.15),93+j*12,"#ffcaa4",5.5,"wool",{curve:side*.22});
 });},
 pasture(S){const b=S.boss;every(S,"stars",1.75,n=>{
  const center=S.W*slots[n%slots.length];
  // Each constellation is a complete five-point group with a broad lane between groups.
  for(const x of [center-94,center+94])for(let i=0;i<5;i++){
   const a=-D+i*TAU/5;emit(S,clamp(x,22,S.W-22)+Math.cos(a)*17,-12+Math.sin(a)*17,D,103,"#b4d9ff",6.1,"star");
  }
  fan(S,b.x,b.y,3,D+(n%2?.44:-.44),.23,100,"#ffe1a9",5,"sun");
 });},
 sheepFold(S){every(S,"fold",1.65,n=>{
  const gap=S.W*slots[n%4],d=n%2?-1:1;
  for(let x=10;x<S.W;x+=22)if(Math.abs(x-gap)>60)emit(S,x,-10,D+d*.13,112,"#b9ece6",4.4,"paper");
 });},
 sheepLoom(S){every(S,"seam",1.32,n=>{
  const gap=S.W*[.28,.37,.50,.63,.72,.63,.50,.37][n%8];
  for(let x=10;x<S.W;x+=22)if(Math.abs(x-gap)>67)emit(S,x,-10,D,114,n%2?"#e2bef4":"#b9dcfa",4.8,"wool");
 });},
 spin(S){const b=S.boss;every(S,"spin",.82,n=>{
  ring(S,b.x,b.y,10,n*.20,91,palette[n%5],4.5,"round");
  if(n%4===2)ring(S,b.x,b.y,5,n*.20+.24,124,"#ffcf9d",6.8,"orb");
 });},
 mirror(S){const b=S.boss;S.mem.easyMirror=204;every(S,"glass",1.20,n=>{
  const s=n%2?-1:1,base=n%2?aim(S,b.x,b.y):D+s*.20;
  for(let j=0;j<7;j++)mirror(S,b.x+(j-3)*8,b.y,base+(n%2?1:s)*(j-3)*.14,103,"#a9e8d6",4.5,"paper");
 });},
 bloom(S){const b=S.boss;every(S,"bloom",2.25,n=>{
  const s=n%2?-1:1;dream(S,b.x,b.y,D+s*.47,10,palette[n%5],7.5,.78,104,"petal");
  dream(S,b.x,b.y,D-s*.39,10,palette[(n+2)%5],7.5,.96,92,"petal");
 });},
 tails(S){const b=S.boss;every(S,"tail",.25,n=>{
  const phase=Math.sin(n*.42)*.45;
  for(const side of [-1,1]){
   const a=D+side*(.40+phase*.55);
   emit(S,b.x+side*14,b.y,a,110,side<0?"#ff9c96":"#c6b2fb",4.5,"relicGhost",{curve:side*(n%12<6?.18:-.18)});
  }
 });},
 fans(S){const b=S.boss;every(S,"fan",1.42,n=>{
  const a=aim(S,b.x,b.y);
  fan(S,b.x,b.y,5,a,.21,110,"#ffc797",4.7,"routeGem");
  if(n%3===2)fan(S,b.x,b.y,4,D,.29,88,"#f4bdd9",5.5,"orb");
 });},
 canopy(S){const b=S.boss;every(S,"sunbeam",4.5,n=>{
  const xs=n%2?[52,192,332]:[99,285];
  for(const x of xs)S.laser(x,0,x+(n%2?16:-16),S.H,{color:"#fff0bc",width:18,warn:.95,live:.86,fade:.34,grow:.34});
 });every(S,"fall",.75,n=>{
  const xs=n%2?[25,126,258,359]:[68,162,224,316];
  for(const x of xs)emit(S,x,-9,D+(n%2?.14:-.14),91,"#95e8a5",4.8,"leaf",{curve:n%2?.10:-.10});
 });},
 paws(S){const b=S.boss;every(S,"paw",1.43,n=>{
  const side=n%2?-1:1,base=D+side*(.36+Math.sin(n*.60)*.18),v=108,c=palette[n%5];
  // A linked paw: an actual pad and four toe pads, launched at the same velocity.
  const dx=Math.cos(base),dy=Math.sin(base),nx=-dy,ny=dx;
  const pts=[[0,8,7],[-14,-4,4.4],[-5,-13,4.4],[5,-13,4.4],[14,-4,4.4]];
  for(const [u,w,r] of pts)emit(S,b.x+nx*u+dx*w,b.y+ny*u+dy*w,base,v,c,r,"paw");
 });},
 frost(S){every(S,"frost",3.2,n=>{
  const x=S.W*[.20,.50,.80,.50][n%4],s=n%2?-1:1,late=S.t>22;
  const c=late?palette[n%5]:"#bceaff",y=84+(n%2)*22,ex=x+s*29;
  S.laser(x,0,ex,y,{color:late?"#a8eabb":"#c8e7ff",width:7,warn:.72,live:1.08,fade:.4,grow:.65});
  for(const dir of [-1,1]){
   const tx=clamp(ex+dir*62,12,S.W-12),ty=y+74;
   S.laser(ex,y,tx,ty,{color:late?"#bbf2b2":"#dbf2ff",width:5.5,warn:1.05,live:.82,fade:.38,grow:.5});
   // First blossom stays geometric; the alternating windblown flower aims once at release.
   // Later in the thaw every tree has one such sprig, rather than increasing bullet speed.
   (S.mem.easySprigs??=[]).push({x:tx,y:ty,dir,c,late,at:S.t+1.52,drift:(late||n%2===0)&&dir===s});
  }
 });
  for(const p of S.mem.easySprigs??[]){
   if(p.done||S.t<p.at)continue;p.done=true;
   for(let j=0;j<5;j++)emit(S,p.x,p.y,D+p.dir*(-.21+j*.17),76+j*6,p.c,5.0,"frostPetal");
   if(p.drift){
    const a=aim(S,p.x,p.y),color=p.late?"#ffc49f":"#e1eeff";
    // Three readable petals laid out with a broad graze-safe escape lane. Fixed direction after launch.
    fan(S,p.x,p.y,3,a,.25,114,color,5.2,"frostPetal");
   }
  }
  S.mem.easySprigs=(S.mem.easySprigs??[]).filter(p=>!p.done);
 },
 square(S){const b=S.boss;every(S,"square",1.82,n=>growShape(S,squares,n*.10,b.x,b.y,92,.13,palette[n%5],"zipperTooth",4.1,9));},
 scales(S){const b=S.boss;every(S,"tri",3.3,n=>{
  const x=b.x,y=b.y,rot=n%2?.08:-.08;
  growShape(S,triUp,rot,x,y,84,.04,"#ffdb9c","routeGem",4.25,10);
  S.mem.easyTri={x,y,rot,at:S.t+.46};
 });const p=S.mem.easyTri;if(p&&S.t>=p.at){growShape(S,triDown,p.rot,p.x,p.y,112,.04,"#a6eadf","routeGem",4.25,10);S.mem.easyTri=null;}},
 orbitCat(S){const b=S.boss;every(S,"orbit",1.86,n=>{
  const x=b.x,y=b.y,dir=n%2?1:-1,count=12;
  for(let i=0;i<count;i++){
   const theta=i*TAU/count+n*.14;
   emit(S,x+Math.cos(theta)*12,y+Math.sin(theta)*12,theta,86,"#b5d7ff",4.9,"orbitLight",{orbitLayer:i%2?"orbitAmber":"orbitBlue",life:5.7,update(b,N){
    const a=theta+dir*Math.min(b.age,1.18)*.88,rr=12+b.age*86;
    const tx=x+Math.cos(a)*rr,ty=y+Math.sin(a)*rr;
    b.vx=(tx-b.x)/N.dt;b.vy=(ty-b.y)/N.dt;
   }});
  }
 });},
 zipper(S){every(S,"zip",1.72,n=>{
  const gap=S.W*slots[n%4];
  for(let j=0;j<16;j++){const x=12+j*24;if(Math.abs(x-gap)>63)emit(S,x,-12,D,122,n%2?"#ffc6db":"#beedff",4.5,"zipperTooth");}
 });},
 catDecoys(S){every(S,"shade",2.35,n=>{
  const side=n%2?-1:1,x=side>0?S.W*.76:S.W*.24,y=148;
  S.mem.easyShade={x,y,at:S.t,release:S.t+.65,side}; 
 });const g=S.mem.easyShade;if(g&&!g.fired&&S.t>=g.release){g.fired=true;fan(S,g.x,g.y,7,D+g.side*.22,.24,108,"#dfc1ff",4.7,"paw");}
  const b=S.boss;every(S,"real",2.35,n=>fan(S,b.x,b.y,3,aim(S,b.x,b.y),.20,126,"#ffad98",5.0,"routeGem"),1.51);
 },
 dignity(S){const b=S.boss,stage=S.t>50||S.hp<S.maxHp/3?2:S.t>25||S.hp<S.maxHp*2/3?1:0;
  // Alternating visible mirror: gaps are real, not just a visual effect.
  const cycle=(S.t+(stage===2?.22:0))%(stage===2?2.85:3.6),active=stage>0&&cycle<(stage===2?1.72:2.10);
  if(active)S.mem.easyMirror=223;else delete S.mem.easyMirror;
  every(S,"lastTail",.54,n=>{
   for(const side of [-1,1]){
    const a=D+side*(.36+.25*Math.sin(n*.42)),x=b.x+side*15,y=b.y;
    emit(S,x,y,a,111,side>0?"#c6baff":"#ffa994",4.6,"relicGhost",{life:6,curve:stage>0?0:side*.14,update(o,N){
     if(!o.easyTurn&&N.mem.easyMirror===223&&o.y<223&&o.y+o.vy*N.dt>=223){o.easyTurn=true;o.vx=-o.vx;o.color="#ffcf92";}
    }});
   }
  });
  every(S,"lastBell",stage===2?2.35:3.2,n=>ring(S,b.x,b.y,stage===2?12:8,n*.19,91,"#ffdda0",5.1,"routeBell"),1.6);
 }
};
// Five linked grains per ray, emitted together. Never five separate rotating rings.
const upperKeys=new Set(["spin","mirror","bloom","tails","fans","canopy","paws","frost","square","scales","orbitCat","zipper","catDecoys","dignity"]);
function upper(S,key){
 if(!upperKeys.has(key))return;
 const m=S.mem,p=S.player,b=S.boss,t=S.t;
 m.easyTopStay=p.y<=b.y+10?(m.easyTopStay??0)+S.dt:0;
 const w=m.easyTopCue;
 if(w&&t>=w.fire){
  m.easyTopCue=null;const count=16;
  for(const e of w.sources)for(let i=0;i<count;i++){
   const angle=e.angle+i*TAU/count;
   for(let j=0;j<5;j++){const distance=8+j*12.6, a=angle+(j-2)*.025*e.side;
    emit(S,e.x+Math.cos(a)*distance,e.y+Math.sin(a)*distance,a,114,e.color,4.7,"round",{life:5.8,easyTopChain:true,chainSpoke:i,chainIndex:j,chainSide:e.side});
   }
  }
 }
 if(m.easyTopStay>=2.4&&!m.easyTopCue&&t>=(m.easyTopNext??0)){
  const y=34,sources=[{x:6,y,color:"#ff9c91",side:-1},{x:S.W-6,y,color:"#ffdb91",side:1}];
  for(const e of sources)e.angle=aim(S,e.x,e.y);
  m.easyTopCue={sources,at:t,fire:t+.78};m.easyTopNext=t+6.0;
 }
}
function fire(key,S){const f=shots[key];if(!f)throw Error("Unknown Easy attack: "+key);f(S);upper(S,key);}
function move(key,t,W){
 const stationary=["sheepLoom","pasture","canopy","frost","square","scales","orbitCat","zipper","catDecoys"].includes(key);
 return {x:W/2+(stationary?0:Math.sin(t*.69)*44),y:(key==="orbitCat"?123:90)+Math.sin(t*1.6)*3,grip:3};
}
function layer(c,r,W,H){
 const m=r.mem;if(r.donePhase||r.intro>0)return;
 if(m.easyMirror!==undefined){
  const y=m.easyMirror;c.save();
  const g=c.createLinearGradient(0,y-10,0,y+10);g.addColorStop(0,"#9cf8d700");g.addColorStop(.5,"#9cf8d736");g.addColorStop(1,"#9cf8d700");
  c.fillStyle=g;c.fillRect(0,y-10,W,20);c.strokeStyle="#b6f9e0ce";c.lineWidth=1.3;c.setLineDash([8,5]);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();c.restore();
 }
 const cue=m.easyTopCue;
 if(cue){const u=clamp((r.time-cue.at)/.78,0,1);c.save();c.lineWidth=1.6;
  for(const e of cue.sources){c.strokeStyle=e.color;c.globalAlpha=.55+.4*u;c.beginPath();c.arc(e.x,e.y,21-9*u,0,TAU);c.stroke();
   c.globalAlpha=.35+.55*u;c.beginPath();for(let i=0;i<16;i++){const a=e.angle+i*TAU/16;c.moveTo(e.x+Math.cos(a)*8,e.y+Math.sin(a)*8);c.lineTo(e.x+Math.cos(a)*(17+8*u),e.y+Math.sin(a)*(17+8*u));}c.stroke();}
  c.restore();}
 const v=m.easyShade;if(v&&r.time-v.at<1.45){
  const age=r.time-v.at;c.save();c.globalAlpha=age<.65?.36:.25*(1-clamp((age-.65)/.8,0,1));
  ART.draw(c,"cat",v.x,v.y,r.total);c.strokeStyle="#e5cbff";c.lineWidth=1.3;c.beginPath();c.arc(v.x,v.y,18+age*8,0,TAU);c.stroke();c.restore();
 }
}
const routeSegments=[
 [{end:17,mode:"lampWelcome",gap:3.8},{end:35,mode:"mothPath",gap:4.0},{end:48,mode:"wheelStar",gap:3.9},{end:61,mode:"carpLane",gap:3.65},{end:70,mode:"kiteDrift",gap:3.85},{end:78,mode:"bigLantern",gap:4.0}],
 [{end:16,mode:"river",gap:3.8},{end:32,mode:"wind",gap:4.0},{end:48,mode:"sleep",gap:4.3},{end:65,mode:"clock",gap:4.6}]
];
function segments(route){return routeSegments[route];}
function route(r,dt,api){
 const {W,H,shot,finish,outside}=api,S={W,H,shot,mem:r.mem,t:r.time,player:r.player,dt},m=r.mem,t=r.time,stages=segments(r.step.route);
 const idx=stages.findIndex(s=>t<s.end),stage=stages[idx];if(!stage){finish(false);return}
 if(m.seg!==idx){m.seg=idx;m.wave=0;m.nextWave=t+.5;}
 if(t>=m.nextWave&&t<stage.end-1.9){
  const n=m.wave++,mode=stage.mode,side=n%2?-1:1;m.nextWave=t+stage.gap*ROUTE_WAVE_INTERVAL;
  const spawn=(artKind,i,x,y,extra={})=>{
   const big=!!extra.big,hp=big?Math.round(40+24*t/(r.step.route?65:78)):Math.round(12+18*t/(r.step.route?65:78));
   r.spawned=(r.spawned??0)+1;
   r.units.push({x,y,base:x,y0:y,age:0,dx:0,dy:0,hp,max:hp,big,i,side,seq:n,stage:r.step.route===1,kind:"minion",mode,artKind,fire:.78+i*.12,shotsDone:0,...extra});
  };
  const left=side>0?1:-1;
  if(mode==="lampWelcome")for(let i=0;i<4;i++)spawn("lamp",i,side>0?42+i*37:W-42-i*37,-18-i*27);
  else if(mode==="mothPath")for(let i=0;i<5;i++)spawn("moth",i,48+i*72,-22-i*19);
  else if(mode==="wheelStar")for(let i=0;i<3;i++)spawn("wheel",i,81+i*111,-15-i*41,{big:i===1});
  else if(mode==="carpLane")for(let i=0;i<5;i++)spawn("carp",i,side>0?-18-i*28:W+18+i*28,78+i*17,{mode:"cross",dir:side,fire:.7+i*.25});
  else if(mode==="kiteDrift")for(let i=0;i<4;i++)spawn("kite",i,55+i*88,-16-i*31);
  else if(mode==="bigLantern")for(let i=0;i<2;i++)spawn("lamp",i,120+i*144,-22-i*30,{big:true});
  else if(mode==="river"){
   [104,280].forEach((base,j)=>{for(let k=0;k<2;k++){const y=-20-k*60-j*12,amp=34,phase=n*Math.PI;spawn("carp",j*2+k,base+amp*Math.sin(y*.017+phase),y,{base,amp,phase,fire:.35});}});
  }else if(mode==="wind"){
   for(let i=0;i<3;i++)spawn(i%2?"kite":"fan",i,side>0?-20:W+20,-20-i*25,{dir:side,turn:side>0?65+i*69:W-65-i*69,homeY:60+i*28,fire:1.05+i*.13});
  }else if(mode==="sleep"){
   for(let i=0;i<3;i++)spawn("pillow",i,84+i*108,-16-i*36,{homeY:80+i%2*26});
   spawn("moth",3,side>0?42:W-42,-80);
  }else{
   spawn("hour",0,n%2?120:264,-20,{big:true,homeY:94,fire:1.1});
   for(let i=0;i<3;i++)spawn(i%2?"lamp":"wheel",i+1,76+i*116,-49-i*25);
  }
 }
 for(const e of r.units){
  if(e.hp<=0)continue;const ox=e.x,oy=e.y;e.age+=dt;
  e.freeze=Math.max(0,(e.freeze??0)-dt);e.moveAge=(e.moveAge??0)+(e.freeze>0?0:dt);const a=e.moveAge;
  if(e.mode==="cross"){e.x=e.base+e.dir*a*91;e.y=e.y0+Math.sin(a*1.8)*12;}
  else if(e.mode==="river"){e.y=e.y0+a*70;e.x=e.base+e.amp*Math.sin(e.y*.017+e.phase);}
  else if(e.mode==="wind"){const u=clamp(a/.9,0,1);e.x=e.base+((e.dir>0?22:W-22)-e.base)*(1-(1-u)**3);e.y=e.y0+(e.homeY-e.y0)*u+Math.max(0,a-3.7)*91;}
  else if(e.big||e.artKind==="pillow"){e.x=e.base+17*Math.sin(a*1.1+e.seq);e.y=Math.min(e.homeY??104,e.y0+a*90)+Math.max(0,a-4.2)*85;}
  else {e.x=clamp(e.base+Math.sin(a*1.3+e.i)*27,15,W-15);e.y=e.y0+a*65;}
  e.dx=(e.x-ox)/dt;e.dy=(e.y-oy)/dt;
  if(e.age>=e.fire&&e.x>=7&&e.x<W-7&&e.y>7&&e.y<234&&e.age<6.3){
   const k=e.shotsDone++;e.lastFire=e.age;
   const f=(delay)=>{e.fire=e.age+delay*ROUTE_SHOT_INTERVAL;},x=e.x,y=e.y;
   if(e.mode==="lampWelcome"){f(1.48);fan(S,x,y,3,aim(S,x,y),.25,96,"#ffdb9c",4.7,"round");}
   else if(e.mode==="mothPath"){f(1.3);for(const side of [-1,1])emit(S,x,y,D+side*.40,93,"#ecc4f8",4.5,"leaf",{curve:side*.30});}
   else if(e.mode==="wheelStar"){f(e.big?1.5:1.95);ring(S,x,y,e.big?12:8,k*.18,87,"#b8e2ff",4.6,"star");}
   else if(e.mode==="cross"){f(.42);emit(S,x,y,D+e.dir*.45,108,"#86d6fb",4.4,"routeGem",{curve:-e.dir*.24});}
   else if(e.mode==="kiteDrift"){f(1.18);fan(S,x,y,3,D+e.side*.58,.18,95,"#a4eacf",4.7,"paper");}
   else if(e.mode==="bigLantern"){f(1.72);ring(S,x,y,12,k*.23,93,"#ffe1ab",5.0,"routeBell");}
   else if(e.mode==="river"){
    f(.21);const phase=e.phase,base=e.base,amp=e.amp;
    emit(S,x,y,D,106,e.i%2?"#aceee5":"#8fd0ff",4.4,"routeGem",{update(b,N){const ty=b.y+106*N.dt;b.vx=(base+amp*Math.sin(ty*.017+phase)-b.x)/N.dt;b.vy=106;}});
   }else if(e.mode==="wind"){
    f(.39);const d=e.dir,turn=e.turn-d*13;
    emit(S,x,y,d>0?0:Math.PI,130,"#8de4ac",4.3,"leaf",{update(b){if(b.bendAt===undefined&&d*(b.x-turn)>=0)b.bendAt=b.age;const u=b.bendAt===undefined?0:clamp((b.age-b.bendAt)/.33,0,1),a=d>0?u*D:Math.PI-u*D;b.vx=Math.cos(a)*130;b.vy=Math.sin(a)*130;}});
   }else if(e.mode==="sleep"&&e.artKind==="pillow"){f(2.0);dream(S,x,y,D+(k%2?.25:-.25),8,"#d1b5f6",7.8,.68,91,"routeMoon");}
   else if(e.mode==="sleep"){f(1.6);fan(S,x,y,3,aim(S,x,y),.21,98,"#f7bfd7",4.4,"routeGem");}
   else if(e.artKind==="hour"){f(2.8);rewind(S,x,y,12,D+k*.22,117,1.9,"#ffd28c","#a8dfff");}
   else {f(1.25);emit(S,x,y,D+Math.sin(k*.7)*.5,104,"#ffd8a0",4.6,"routeBell");}
  }
 }
 r.units=r.units.filter(e=>e.hp>0&&!outside(e));
}
window.EASY=Object.freeze({phase,fire,move,layer,segments,route,keys:Object.keys(shots),names});
})();
