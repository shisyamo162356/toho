(()=>{
"use strict";
const CHARGE=.85, RECOVER=.24, LIFE=.37, BOMB_TIME=4.5, UP=-Math.PI/2, HALF=1.14;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const setup=()=>({charge:0,recovery:0,trail:[],opts:[],waves:[],bomb:null});
const count=r=>Math.min(4,Math.floor(r.power/20));
function reset(r,relocate=false){
 const c=r.slash;if(!c)return;
 c.charge=c.recovery=0;c.waves=[];
 if(relocate){c.trail=[];c.opts=[];}
}
function options(r,dt,focus){
 const p=r.player,c=r.slash,n=count(r);
 c.trail.push([p.x,p.y]);if(c.trail.length>72)c.trail.shift();c.opts.length=n;
 for(let i=0;i<n;i++){
  const [x,y]=c.trail[Math.max(0,c.trail.length-1-(i+1)*13)];
  const tx=focus?p.x+(i-(n-1)/2)*5:x+(i%2?4:-4),ty=focus?p.y-19-i*2:y+10+i*7;
  const o=c.opts[i]??(c.opts[i]={x:p.x,y:p.y+10}),k=1-Math.exp(-dt*(focus?26:17));
  o.x=mix(o.x,tx,k);o.y=mix(o.y,ty,k);
 }
}
function shot(r,dt,input,api){
 const p=r.player,c=r.slash,n=count(r);options(r,dt,input.focus);
 c.recovery=Math.max(0,c.recovery-dt);
 const active=!r.arrival&&!r.donePhase;
 if(!active||r.bomb>0)c.charge=0;
 else if(input.focus&&input.fire){
  if(c.recovery<=1e-8){
   const old=c.charge;c.charge=Math.min(CHARGE,c.charge+dt);
   if(old<CHARGE&&c.charge>=CHARGE)api.sfx("slashReady");
  }
 }else if(c.charge>0){
  if(c.charge>=CHARGE){
   const power=clamp(r.power/20,0,4);
   // Use displayed POWER, including fractional pickups. Drawing and collision share these axes.
   c.waves.push({x:p.x,y:p.y-5,age:0,reach:213+power*24,width:91+power*24,damage:110+n*25,seen:new Set()});
   c.recovery=RECOVER;api.sfx("slashRelease");
  }
  c.charge=0;
 }
 if(!input.focus&&input.fire){
  if(p.fire<=1e-8){p.fire=.065;for(const side of [-1,1])api.st(p.x+side*4,p.y-12,UP,551,"bladeShot",1.56);api.sfx("shot");}
  if(n&&p.fox<=1e-8){p.fox=.105;for(const o of c.opts)api.st(o.x,o.y-5,UP,425,"spiritShot",1.12);}
 }
}
function fireBomb(r,api){
 reset(r);r.slash.bomb={phase:r.idx,pulse:0,age:0};r.bomb=BOMB_TIME;
 r.player.inv=Math.max(r.player.inv,BOMB_TIME);r.playerCut=1.64;
 api.clear(true);api.sfx("bomb");api.sfx("slashRelease");
}
const sweep=age=>.12+.88*(1-(1-clamp(age/.24,0,1))**1.65);
function resolve(r,dt,api){
 const c=r.slash,fx=c.bomb;
 if(fx){
  if(r.bomb<=1e-8)c.bomb=null;
  else {
   fx.age=BOMB_TIME-r.bomb;
   const times=[.30,.78,1.31];
   if(fx.pulse<times.length&&fx.age>=times[fx.pulse]){
    fx.pulse++;r.bombFx.hit=r.total;api.sfx("slashRelease");
    if(fx.phase===r.idx&&r.intro<=0&&!r.donePhase)
     for(const e of api.targets())api.damage(e,e===r.boss?e.max*.22:220,"bomb");
   }
  }
 }
 if(r.intro>0||r.donePhase){c.waves=[];return;}
 for(const w of c.waves){
  const prev=sweep(w.age);w.age+=dt;const next=sweep(w.age);
  for(const e of api.targets()){
   if(w.seen.has(e)||e.hp<=0)continue;
   const x=(e.x-w.x)/w.width,y=(w.y-e.y)/w.reach,q=Math.hypot(x,y);
   if(y<-.035||Math.abs(Math.atan2(x,y))>HALF+.08||q>next+.106||q<prev-.13)continue;
   w.seen.add(e);api.damage(e,w.damage);api.fx(e.x,e.y,"#a9ffe0",8);
   if(r.donePhase)break;
  }
  if(r.donePhase)break;
 }
 c.waves=r.donePhase?[]:c.waves.filter(w=>w.age<LIFE);
}
function line(ctx,x,y,rx,ry,width,color,angle=HALF){
 ctx.beginPath();ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,UP-angle,UP+angle);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function paint(ctx,r,W,H){
 const c=r.slash,p=r.player,t=r.total;
 ctx.save();
 for(const o of c.opts){
  const g=ctx.createRadialGradient(o.x-1,o.y-2,1,o.x,o.y,12);
  g.addColorStop(0,"#f8fff0");g.addColorStop(.27,"#caffda");g.addColorStop(.63,"#48dec285");g.addColorStop(1,"#1b9c9f00");
  ctx.fillStyle=g;ctx.fillRect(o.x-12,o.y-12,24,24);
  ctx.fillStyle="#d3fff7";ctx.beginPath();ctx.ellipse(o.x,o.y+1,2.5,5.2,Math.sin(t*5)*.3,0,Math.PI*2);ctx.fill();
 }
 if(c.charge>0){
  const q=c.charge/CHARGE,x=p.x,y=p.y-8,rad=17+3*q;
  line(ctx,x,y,rad+3,rad*.6,3,"#17353d");
  ctx.beginPath();ctx.ellipse(x,y,rad+3,rad*.6,0,UP-HALF,UP-HALF+2*HALF*q);ctx.lineWidth=2.5;ctx.strokeStyle=q>=1?"#f6ffd8":"#85ffd8";ctx.stroke();
  if(q>=1){ctx.fillStyle="#e5ffc3";ctx.beginPath();ctx.moveTo(x,y-19);ctx.lineTo(x+4,y-15);ctx.lineTo(x,y-11);ctx.lineTo(x-4,y-15);ctx.closePath();ctx.fill();}
 }
 for(const w of c.waves){
  const q=sweep(w.age),fade=clamp((LIFE-w.age)/.22,0,1);
  for(let i=2;i>=0;i--){
   const a=Math.max(.06,q-.08*i);ctx.globalAlpha=fade*(1-i*.24);
   line(ctx,w.x,w.y,w.width*a,w.reach*a,18-i*3,"#1dc6c95c");
   line(ctx,w.x,w.y,w.width*a,w.reach*a,Math.max(1,4-i),i?"#74ede0":"#eaffd3");
  }
 }
 ctx.globalAlpha=1;
 if(c.bomb){
  const a=c.bomb.age,tail=clamp(r.bomb/.55,0,1);
  ctx.fillStyle="#83ffeb13";ctx.fillRect(0,0,W,H);
  for(let i=0;i<5;i++){
   const time=a-i*.16;if(time<0)continue;
   const f=(time*.79)%1,sign=i%2?1:-1;
   ctx.save();ctx.translate(W/2,H*(f*.88+.05));ctx.rotate(sign*(.60-i*.055));ctx.globalAlpha=tail*Math.sin(f*Math.PI)*.42;
   line(ctx,0,72,W*.78,83,24,"#49ffd68c",1.25);
   line(ctx,0,72,W*.78,83,3,"#effff2",1.25);ctx.restore();
  }
 }
 ctx.restore();
}
function bullet(ctx,s){
 if(s.kind!=="bladeShot"&&s.kind!=="spiritShot")return false;
 const spirit=s.kind==="spiritShot";ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a-UP);
 ctx.beginPath();ctx.moveTo(0,-(spirit?8:10));ctx.quadraticCurveTo(6,0,0,spirit?8:6);ctx.quadraticCurveTo(-6,3,0,-(spirit?8:10));
 ctx.fillStyle=spirit?"#7ce8cd":"#b4f8f0";ctx.fill();
 ctx.fillStyle="#f5ffe9";ctx.fillRect(-.7,-4,1.4,8);ctx.restore();return true;
}
window.SLASH=Object.freeze({setup,reset,shot,resolve,fireBomb,paint,bullet,CHARGE});
})();
