
(()=>{
const TAU=Math.PI*2,UP=-Math.PI/2,MAX=10,WARD=7,POWER_BELL_DAMAGE=2.65,BELL_MAX_MULTIPLIER=3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const TECH=Object.freeze({
 standard:Object.freeze({main:"宵送りの鬼火",options:"道しるべの狐火／暁割りの鈴",bomb:"灯符「百鬼払い」"}),
 power:Object.freeze({main:"焔芯の鬼火",options:"十重鳴らしの鈴／裏参道の散札／足留めの渡り札",bomb:"転符「百札還し」"}),
 photo:Object.freeze({main:"残光写し",options:"写し返し／三ツ巡り",bomb:"写符「夜景一枚返し」"}),
 slash:Object.freeze({main:"灯刃の早矢",options:"風寄せの葉／宵巡りの旋風",bomb:"灯剣「百灯断ち」"})
});
const setup=()=>({charge:0,hold:0,fast:0,seal:0,cycles:0,converted:0,landed:0,lost:0});
function tick(run,dt){
 const s=run.shipState;s.fast=Math.max(0,s.fast-dt);s.seal=Math.max(0,s.seal-dt);
 if(s.hold>0){s.hold-=dt;s.charge=Math.min(MAX,s.charge+dt);}
 else s.charge=Math.max(0,s.charge-dt*.33);
}
function bellHit(run){
 const s=run.shipState;s.hold=.82;s.landed++;
 return 1+(BELL_MAX_MULTIPLIER-1)*s.charge/MAX;
}
function bellMiss(run){const s=run.shipState;s.lost++;s.charge=Math.max(0,s.charge-.035);}
function option(run,i){
 const p=run.player,orbit=i/2===0?0:Math.PI,theta=orbit+run.total*3.3;
 const r=33-p.focus*12;
 return [p.x+Math.cos(theta)*r,p.y+Math.sin(theta)*r*.63,theta];
}
function gates(run){
 const p=run.player,n=Math.max(0,Math.floor(run.power/40));const a=[];
 for(let i=0;i<n;i++)a.push([p.x+(n===1?0:(i===0?-1:1)*(25-p.focus*9)),Math.min(433,p.y+26+i%2*2)]);
 return a;
}
function shoot(run,st,sfx,baseRate){
 const p=run.player,s=run.shipState,n=Math.min(4,Math.floor(run.power/20));
 if(p.fire<=1e-8){p.fire=baseRate;
  for(const sign of [-1,1])st(p.x+sign*2.9,p.y-12,UP,571,"flame",2.18);
  sfx("shot");
 }
 if(n>0&&p.bell<=1e-8){
  p.bell=.118;
  for(let i=0;i<n;i+=2){const [x,y]=option(run,i);st(x,y,UP,530,"powerBell",POWER_BELL_DAMAGE);}
  // Bell jingle is played at impact by the projectile collision handler.
 }
 const gs=gates(run);
 if(gs.length&&s.fast<=1e-8){
  s.fast=.142;
  for(const [x,y] of gs)for(const j of [-1,0,1])st(x,y+9,Math.PI/2+j*(.38-.07*p.focus),430,"rearSeal",1.14*1.7);
 }
 if(gs.length&&s.seal<=1e-8){
  s.seal=1;s.cycles++;
  gs.forEach(([x,y],i)=>st(x,y-9,UP+((s.cycles+i)%2===0?1:-1)*.13,178,"heavySeal",17.8));
  sfx("card");
 }
}
function disk(ctx,x,y,r,col){ctx.beginPath();ctx.fillStyle=col;ctx.arc(x,y,r,0,TAU);ctx.fill();}
function arc(ctx,x,y,r,col,lw=1){ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.arc(x,y,r,0,TAU);ctx.stroke();}
function polygon(ctx,coords,fill,stroke){ctx.beginPath();coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function sigil(ctx,x,y,r,t,color,line=1){
 if(window.BULLET_ART?.seal(ctx,x,y,r*1.10,t,r>20?"ward":"focus",color,r>20?.72:.86))return;
 arc(ctx,x,y,r,color,line);arc(ctx,x,y,r*.83,color,.72);
 for(const k of [0,1])polygon(ctx,Array.from({length:3},(_,i)=>{const a=t+TAU*i/3+Math.PI*k;return [x+Math.cos(a)*r*.87,y+Math.sin(a)*r*.87]}),null,color);
}
function decorate(ctx,run){
 const n=Math.min(4,Math.floor(run.power/20)),t=run.total;
 ctx.save();
 for(const [x,y] of gates(run)){
  if(window.BULLET_ART?.option?.(ctx,"power_bomb",x,y,28,28,0,.93))continue;
  ctx.fillStyle="#65283f";ctx.fillRect(x-8,y-8,4,16);ctx.fillRect(x+4,y-8,4,16);
  ctx.fillStyle="#ef7f75";ctx.fillRect(x-11,y-10,22,3);ctx.fillRect(x-9,y-5,18,2);
  ctx.fillStyle="#fff0b2";ctx.fillRect(x-2,y-9,4,4);
 }
 for(let i=0;i<n;i+=2){const [x,y,a]=option(run,i);disk(ctx,x,y,10,"#da6bac32");sigil(ctx,x,y,9,a,"#ffaac8");disk(ctx,x,y,1.9,"#ffeebf");}
 ctx.restore();
}
function fieldRadius(run){const t=run.ward,age=WARD-t;return 25+52*Math.min(1,Math.max(0,age*5));}
function drawWard(ctx,run){
 const p=run.player,r=fieldRadius(run),f=Math.min(1,run.ward*1.65);ctx.save();
 ctx.globalAlpha=f;disk(ctx,p.x,p.y,r,"#cfa4ff16");
 sigil(ctx,p.x,p.y,r,run.total*.64,"#d6b0ffc0",1.55);
 ctx.setLineDash([3,6]);arc(ctx,p.x,p.y,r-6,"#f5bbd87c");ctx.setLineDash([]);ctx.restore();
}
function bullet(ctx,s,t){
 const kind=s.kind;if(!["powerBell","rearSeal","heavySeal","returnSeal"].includes(kind))return false;
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a+Math.PI/2);
 if(kind==="powerBell"){
  const scale=.86+.16*(s.age<.12?1:0);ctx.scale(scale,scale);
  polygon(ctx,[[-1,-8],[1,-8],[4,-5],[4,1],[6,4],[-6,4],[-4,1],[-4,-5]],"#ffce72","#89504b");
  ctx.fillStyle="#fff1b0";ctx.fillRect(-2,-4,1,5);disk(ctx,0,5.3,1.8,"#fff2bd");
 }else{
  const big=kind==="heavySeal",back=kind==="rearSeal",w=big?4.9:3.3,h=big?10.5:7.6;
  ctx.fillStyle=big?"#ffcd8f":back?"#ef99ab":"#b7e7ff";ctx.fillRect(-w,-h,w*2,h*2);
  ctx.strokeStyle=big?"#fff9cc":back?"#ffcfaa":"#f3eaff";ctx.lineWidth=.8;ctx.strokeRect(-w,-h,w*2,h*2);
  ctx.fillStyle=big||back?"#7b3146":"#6e509b";ctx.fillRect(-.67,-h*.63,1.34,h*1.26);ctx.fillRect(-w*.44,-.65,w*.88,1.3);
 }
 ctx.restore();return true;
}
function drawBurst(ctx,b){
 const q=clamp(b.age/b.life,0,1),r=b.r*(.19+.81*(1-(1-q)**3));ctx.save();ctx.globalAlpha=(1-q)**1.55;
 window.BULLET_ART?.effect?.(ctx,"burst",b.x,b.y,r*2,Math.min(7,Math.floor(q*8)),.9);
 disk(ctx,b.x,b.y,r*.75,b.r===82?"#ffc28654":"#ffb74542");
 arc(ctx,b.x,b.y,r,"#ffe8a5",3*(1-q)+.5);
 arc(ctx,b.x,b.y,r*.69,"#ffa45e",2*(1-q)+.6);
 for(let i=0;i<11;i++){
  const a=i*TAU/11+b.a,inner=r*(i%2?.48:.60),outer=r*(.80+i%3*.093);
  ctx.beginPath();ctx.strokeStyle=i%3===0?"#ffffcf":"#ffcd83";ctx.lineWidth=2*(1-q)+.6;
  ctx.moveTo(b.x+Math.cos(a)*inner,b.y+Math.sin(a)*inner);
  ctx.lineTo(b.x+Math.cos(a)*outer,b.y+Math.sin(a)*outer);ctx.stroke();
 }
 if(q<.25){ctx.globalAlpha=1-q*3;disk(ctx,b.x,b.y,11*(1-q*2),"#fffae0");}
 ctx.restore();
}
function theme(ctx,kind,r,col,age){
 if(!["wool","star","snow","mirror","paw","petal","pinwheel","reed"].includes(kind))return false;
 const coords=(n,inner=1)=>Array.from({length:n},(_,i)=>{const a=-Math.PI/2+TAU*i/n,k=i%2?inner:1;return [Math.cos(a)*r*k,Math.sin(a)*r*k]});
 if(kind==="wool"){polygon(ctx,coords(8),col,"#3b293b");ctx.strokeStyle="#fff4dc";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-r*.61,0);ctx.lineTo(r*.13,-r*.78);ctx.moveTo(-r*.59,r*.44);ctx.lineTo(r*.64,-r*.42);ctx.moveTo(-r*.18,r*.67);ctx.lineTo(r*.73,.04*r);ctx.stroke();}
 else if(kind==="paw"){disk(ctx,0,r*.26,r*.53,col);for(let i=0;i<4;i++){const a=-2.65+i*.73;disk(ctx,Math.cos(a)*r*.76,Math.sin(a)*r*.65,r*.27,col);}}
 else if(kind==="mirror"){polygon(ctx,[[0,-r],[r*.78,0],[0,r],[-r*.78,0]],col,"#f1fffa");ctx.fillStyle="#e6fff6";ctx.fillRect(-.5,-r*.53,1,r);}
 else if(kind==="petal"){ctx.rotate(age*1.85);polygon(ctx,[[0,-r],[-r*.73,-r*.2],[-r*.62,r*.55],[0,r],[r*.62,r*.55],[r*.73,-r*.2]],col,"#643751");disk(ctx,0,-r*.13,r*.29,"#fff4d9");}
 else if(kind==="reed"){ctx.rotate(.45);polygon(ctx,[[0,-r*1.28],[-r*.58,-.1],[-r*.64,r*.57],[0,r],[r*.64,r*.57],[r*.58,-.1]],col,"#692f3b");disk(ctx,0,r*.14,r*.25,"#fff2b6");}
 else {ctx.rotate(age*1.2);polygon(ctx,coords(kind==="snow"?12:kind==="pinwheel"?8:10,kind==="pinwheel"?.33:.43),col,"#1e2943");disk(ctx,0,0,r*.28,"#fff6e0");}
 return true;
}
window.SHIPS={TECH,MAX_BELL_DAMAGE:POWER_BELL_DAMAGE*BELL_MAX_MULTIPLIER,setup,tick,bellHit,bellMiss,option,gates,shoot,WARD,fieldRadius,drawWard,decorate,bullet,drawBurst,theme};
})();
