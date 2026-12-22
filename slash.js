(()=>{
"use strict";
const CHARGE=.85, RECOVER=.24, LIFE=.37, BOMB_TIME=4.5, UP=-Math.PI/2, HALF=1.14;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
// Art pack: static leaves/crescents and frame-by-frame wind seals.
// Only presentation changes here. Collision and sweep constants stay independent.
const file=(name)=>{const p="art/lantern/"+name,im=new Image();im.src=window.LOCAL_ART?.[p]||new URL(p,document.baseURI).href;return im;};
const art={
 wind:file("fx/wind.png"),charge:file("fx/charge.png"),
 blade:file("shot/iai_main.png"),leaf:file("shot/iai_option.png"),
 special:file("shot/iai_special.png"),bomb:file("shot/iai_bomb.png")
};
const ready=im=>im.complete&&im.naturalWidth>0;
function pic(ctx,im,x,y,w,h,alpha=1,frame=null){
 if(!ready(im))return false;
 ctx.save();ctx.imageSmoothingEnabled=w>im.naturalWidth/(frame===null?1:4)*1.4||h>im.naturalHeight/(frame===null?1:2)*1.4;ctx.imageSmoothingQuality="high";ctx.globalAlpha*=alpha;
 if(frame===null)ctx.drawImage(im,x-w/2,y-h/2,w,h);
 else{const sw=im.naturalWidth/4,sh=im.naturalHeight/2,i=Math.max(0,Math.min(7,Math.floor(frame)));
  ctx.drawImage(im,(i%4)*sw,Math.floor(i/4)*sh,sw,sh,x-w/2,y-h/2,w,h);}
 ctx.restore();return true;
}
// Crescent follows exactly the leading edge of the expanding attack ellipse.
function windArc(ctx,x,y,rx,ry,alpha,angle=HALF,frame=0){
 if(!ready(art.blade))return false;
 const side=rx*Math.sin(angle),height=Math.max(3,ry*(1-Math.cos(angle))+ry*.045);
 // Material's center leads upward; its outer tips approximately meet the fan boundary.
 ctx.save();ctx.translate(x,y);ctx.imageSmoothingEnabled=false;
 pic(ctx,art.blade,0,-ry+height/2,2*side,height,alpha);
 // The pack's animated segmented ring reinforces wind direction behind the leading edge.
 if(ready(art.special)||ready(art.wind)){
  ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-side,-ry*Math.cos(angle));ctx.lineTo(-side,-ry*1.04);
  ctx.lineTo(side,-ry*1.04);ctx.lineTo(side,-ry*Math.cos(angle));ctx.closePath();ctx.clip();
  pic(ctx,ready(art.special)?art.special:art.wind,0,0,rx*2,ry*2,alpha*.28,frame);
  ctx.restore();
 }
 ctx.restore();return true;
}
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
  if(p.fire<=1e-8){p.fire=.065;for(const side of [-1,1])api.st(p.x+side*4,p.y-12,UP,551,"bladeShot",1.56*1.3);api.sfx("shot");}
  if(n&&p.fox<=1e-8){p.fox=.105;for(const o of c.opts)api.st(o.x,o.y-5,UP,425,"spiritShot",1.12*1.3);}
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
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(Math.sin(t*5)*.23);
  if(!pic(ctx,art.leaf,0,0,22,22,.92)){
   const g=ctx.createRadialGradient(-1,-2,1,0,0,12);
   g.addColorStop(0,"#f8fff0");g.addColorStop(.27,"#caffda");g.addColorStop(.63,"#48dec285");g.addColorStop(1,"#1b9c9f00");
   ctx.fillStyle=g;ctx.fillRect(-12,-12,24,24);
   ctx.fillStyle="#d3fff7";ctx.beginPath();ctx.ellipse(0,1,2.5,5.2,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 if(c.charge>0){
  const q=c.charge/CHARGE,x=p.x,y=p.y-8,rad=17+3*q;
  // Eight source frames explicitly track the charge fraction. A separate ring
  // rotates faster when ready; the progress stroke below remains an exact timer.
  const chargeFrame=Math.min(7,Math.floor(q*7));
  ctx.save();ctx.translate(x,y);
  ctx.rotate(t*(q>=1?2.7:1.25));
  pic(ctx,art.charge,0,0,44+q*11,44+q*11,.44+.32*q,chargeFrame);
  pic(ctx,art.wind,0,0,31+q*16,31+q*16,.19+.19*q,Math.floor(t*12)%8);
  ctx.restore();
  line(ctx,x,y,rad+3,rad*.6,3,"#17353d");
  ctx.beginPath();ctx.ellipse(x,y,rad+3,rad*.6,0,UP-HALF,UP-HALF+2*HALF*q);ctx.lineWidth=2.5;ctx.strokeStyle=q>=1?"#f6ffd8":"#85ffd8";ctx.stroke();
  if(q>=1){ctx.fillStyle="#e5ffc3";ctx.beginPath();ctx.moveTo(x,y-19);ctx.lineTo(x+4,y-15);ctx.lineTo(x,y-11);ctx.lineTo(x-4,y-15);ctx.closePath();ctx.fill();}
 }
 for(const w of c.waves){
  const q=sweep(w.age),fade=clamp((LIFE-w.age)/.22,0,1);
  // The blade is a gust of air, not a drawn sword. Its brightest edge
  // expands along the same ellipse as the attack; the echoes trail behind.
  if(ready(art.blade)){
   for(let i=2;i>=0;i--){
    const a=Math.max(.06,q-.09*i);
    ctx.globalAlpha=1;
    windArc(ctx,w.x,w.y,w.width*a,w.reach*a,fade*(i===0?.94:i===1?.27:.13),HALF,Math.min(7,Math.floor(w.age/LIFE*8)));
   }
   // Fine pale ridge marks the advancing hit front without hiding enemy bullets.
   ctx.globalAlpha=fade*.67;
   line(ctx,w.x,w.y,w.width*q,w.reach*q,1.35,"#d8ffed");
  }else{
   for(let i=2;i>=0;i--){
    const a=Math.max(.06,q-.08*i);ctx.globalAlpha=fade*(1-i*.24);
    line(ctx,w.x,w.y,w.width*a,w.reach*a,18-i*3,"#1dc6c95c");
    line(ctx,w.x,w.y,w.width*a,w.reach*a,Math.max(1,4-i),i?"#74ede0":"#eaffd3");
   }
  }
 }
 ctx.globalAlpha=1;
 if(c.bomb){
  const a=c.bomb.age,tail=clamp(r.bomb/.55,0,1);
  ctx.fillStyle="#83ffeb13";ctx.fillRect(0,0,W,H);
  // The pack's six-point gust blossoms around the player during the three
  // existing bomb pulses. Visual pulses don't drive the damage timer.
  for(let i=0;i<5;i++){
   const time=a-i*.16;if(time<0)continue;
   const f=(time*.79)%1,sign=i%2?1:-1,opacity=tail*Math.sin(f*Math.PI);
   ctx.save();ctx.translate(W/2,H*(f*.88+.05));ctx.rotate(sign*(a*.9+i*.37));
   const size=W*(.57+f*.42);
   if(!pic(ctx,art.bomb,0,0,size,size,opacity*.39)){
    ctx.globalAlpha=opacity*.42;
    line(ctx,0,72,W*.78,83,24,"#49ffd68c",1.25);
    line(ctx,0,72,W*.78,83,3,"#effff2",1.25);
   }
   pic(ctx,art.wind,0,0,size*.84,size*.84,opacity*.22,Math.floor(time*12)%8);
   ctx.restore();
  }
 }
 ctx.restore();
}
function bullet(ctx,s){
 if(s.kind!=="bladeShot"&&s.kind!=="spiritShot")return false;
 const spirit=s.kind==="spiritShot";ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a-UP);
 if(pic(ctx,spirit?art.leaf:art.blade,0,0,spirit?16:20,spirit?19:9,.66)){ctx.restore();return true;}
 ctx.beginPath();ctx.moveTo(0,-(spirit?8:10));ctx.quadraticCurveTo(6,0,0,spirit?8:6);ctx.quadraticCurveTo(-6,3,0,-(spirit?8:10));
 ctx.fillStyle=spirit?"#7ce8cd":"#b4f8f0";ctx.fill();
 ctx.fillStyle="#f5ffe9";ctx.fillRect(-.7,-4,1.4,8);ctx.restore();return true;
}
window.SLASH=Object.freeze({setup,reset,shot,resolve,fireBomb,paint,bullet,CHARGE});
})();
