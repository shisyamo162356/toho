(()=>{
"use strict";
const CHARGE=.85, RECOVER=.24, LIFE=2.35, HIT_INTERVAL=.095, MAX_HITS=6, BOMB_TIME=4.5, UP=-Math.PI/2, HALF=1.14;
const BOMB_HITS=10,BOMB_FIRST=.30,BOMB_INTERVAL=.42;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
// Art pack: leaves, wind seals, and an independent traveling wind vortex.
const file=(name)=>{const p="art/lantern/"+name,im=new Image();im.src=window.LOCAL_ART?.[p]||new URL(p,document.baseURI).href;return im;};
const art={
 wind:file("fx/wind.png"),charge:file("fx/charge.png"),vortex:file("fx/wind_vortex.png"),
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
// Spinning spiral is drawn in the same ellipse used for contact, behind hostile bullets.
// If the imported sprite cannot be loaded, the hand-shaped ribbons remain readable.
function vortexArt(ctx,x,y,rx,ry,spin,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);ctx.rotate(spin);ctx.globalAlpha*=alpha;
 if(ready(art.vortex)){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(art.vortex,-1,-1,2,2);
 }else{
  for(let k=0;k<3;k++){
   ctx.beginPath();
   for(let j=0;j<=28;j++){const u=j/28,a=k*Math.PI*2/3+u*3.5,rad=.16+.82*u;
    const sx=Math.cos(a)*rad,sy=Math.sin(a)*rad;if(j===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);}
   ctx.lineCap="round";ctx.strokeStyle="#258c8b55";ctx.lineWidth=.18;ctx.stroke();
   ctx.strokeStyle="#76e1b9a9";ctx.lineWidth=.085;ctx.stroke();
   ctx.strokeStyle="#efffd7";ctx.lineWidth=.029;ctx.stroke();
  }
 }
 ctx.restore();
}
const FOCAL_DISTANCE=210,FOCAL_TIME=.48,STOP_DELAY=.12,LEAF_DAMAGE=4.45;
const setup=()=>({charge:0,recovery:0,trail:[],opts:[],waves:[],traps:new Map(),bomb:null,still:0,orbit:0,focal:false,firing:false,lensHeld:false});
const count=r=>Math.min(4,Math.floor(r.power/20));
function reset(r,relocate=false){
 const c=r.slash;if(!c)return;
 releaseTraps(c);c.charge=c.recovery=0;c.waves=[];
 if(relocate){c.trail=[];c.opts=[];c.still=0;c.focal=false;c.firing=false;}
}
function options(r,dt,focus,lockedLens=false){
 const p=r.player,c=r.slash,n=count(r);
 const prior=c.trail.at(-1),moving=prior&&Math.hypot(p.x-prior[0],p.y-prior[1])>.04;
 c.still=moving||focus?0:Math.min(STOP_DELAY,c.still+dt);
 c.focal=lockedLens||(!focus&&c.still>=STOP_DELAY-1e-8);c.orbit=(c.orbit+dt*2.8)%(Math.PI*2);
 c.trail.push([p.x,p.y]);if(c.trail.length>72)c.trail.shift();c.opts.length=n;
 for(let i=0;i<n;i++){
  const [x,y]=c.trail[Math.max(0,c.trail.length-1-(i+1)*13)],a=c.orbit+i*Math.PI*2/n;
  const radius=30+n*2;
  const tx=focus&&!lockedLens?p.x+(i-(n-1)/2)*5:c.focal?p.x+Math.cos(a)*radius:x+(i%2?6:-6),
        ty=focus&&!lockedLens?p.y-19-i*2:c.focal?p.y+Math.sin(a)*radius*.72:y+12+i*5;
  const o=c.opts[i]??(c.opts[i]={x:p.x,y:p.y+10}),k=1-Math.exp(-dt*(focus&&!lockedLens?26:c.focal?20:17));
  o.x=mix(o.x,tx,k);o.y=mix(o.y,ty,k);
 }
}
function shot(r,dt,input,api){
 const p=r.player,c=r.slash,n=count(r);
 // Enter this shot mode only while a vortex is out, then keep it through the whole button hold.
 if(!input.focus||!input.fire)c.lensHeld=false;
 else if(c.waves.length>0)c.lensHeld=true;
 const lockedLens=c.lensHeld;options(r,dt,input.focus,lockedLens);c.firing=(!input.focus||lockedLens)&&input.fire;
 c.recovery=Math.max(0,c.recovery-dt);
 const active=!r.arrival&&!r.donePhase;
 // A traveling vortex occupies the single charged-shot slot until it disappears.
 if(!active||r.bomb>0||c.waves.length>0||lockedLens)c.charge=0;
 else if(input.focus&&input.fire){
  if(c.recovery<=1e-8){
   const old=c.charge;c.charge=Math.min(CHARGE,c.charge+dt);
   if(old<CHARGE&&c.charge>=CHARGE)api.sfx("slashReady");
  }
 }else if(c.charge>0){
  if(c.charge>=CHARGE&&c.waves.length===0){
   const power=clamp(r.power/20,0,4);
   // Release a forward-traveling vortex; its first contact briefly slows it for repeated hits.
   c.waves.push({x:p.x,y:p.y-15,age:0,travel:0,range:256+power*38,rx:38+power*8,ry:34+power*5,speed:290+power*15,damage:28+power*6,drag:0,gripped:false,flash:0,spin:0,seen:new Map(),wake:[]});
   c.recovery=RECOVER;api.sfx("slashRelease");
  }
  c.charge=0;
 }
 if((!input.focus||lockedLens)&&input.fire){
  // The basic shot remains useful at low POWER; the full set earns roughly 1.5x the standard all-hit DPS.
  if(p.fire<=1e-8){p.fire=.065;for(const side of [-1,1])api.st(p.x+side*4,p.y-12,UP,551,"bladeShot",2.8-.19*n);api.sfx("shot");}
  if(n&&p.fox<=1e-8){p.fox=.105;
   for(let i=0;i<n;i++){
    const o=c.opts[i],y=o.y-5;
    if(c.focal){const dx=p.x-o.x,dy=p.y-FOCAL_DISTANCE-y;
     // All rays meet at the same world point after .48s; thereafter they continue straight, without tracking.
     api.st(o.x,y,Math.atan2(dy,dx),Math.max(1,Math.hypot(dx,dy)/FOCAL_TIME),"spiritShot",LEAF_DAMAGE);
    }else{
     const a=UP+(i-(n-1)/2)*.11+clamp((p.x-o.x)*.0018,-.16,.16);
     api.st(o.x,y,a,425,"windTrail",LEAF_DAMAGE);
    }
   }
  }
 }
}
function fireBomb(r,api){
 reset(r);r.slash.bomb={phase:r.idx,pulse:0,age:0};r.bomb=BOMB_TIME;
 r.player.inv=Math.max(r.player.inv,BOMB_TIME);r.playerCut=1.64;
 api.clear(true);api.sfx("bomb");api.sfx("slashRelease");
}
const bloom=age=>.62+.38*(1-(1-clamp(age/.19,0,1))**2);
function resolve(r,dt,api){
 const c=r.slash,fx=c.bomb;
 if(fx){
  if(r.bomb<=1e-8)c.bomb=null;
  else {
   fx.age=BOMB_TIME-r.bomb;
   // Spread the same total damage over ten distinct gusts.
   if(fx.pulse<BOMB_HITS&&fx.age>=BOMB_FIRST+fx.pulse*BOMB_INTERVAL){
    fx.pulse++;r.bombFx.hit=r.total;api.sfx("slashRelease");
    if(fx.phase===r.idx&&r.intro<=0&&!r.donePhase)
     for(const e of api.targets())api.damage(e,e===r.boss?e.max*.66/BOMB_HITS:660/BOMB_HITS,"bomb");
   }
  }
 }
 if(r.intro>0||r.donePhase){releaseTraps(c);c.waves=[];return;}
 for(const w of c.waves){
  w.age+=dt;w.drag=Math.max(0,w.drag-dt);w.flash=Math.max(0,w.flash-dt);w.spin-=dt*(w.drag>0?14:12);
  const travel=Math.min(Math.max(0,w.range-w.travel),w.speed*(w.drag>0?.21:1)*dt);
  w.y-=travel;w.travel+=travel;
  if(!w.wake.length||w.age-w.wake.at(-1).age>=.045-1e-8){w.wake.push({x:w.x,y:w.y,age:w.age,spin:w.spin});if(w.wake.length>7)w.wake.shift();}
  const scale=bloom(w.age),rx=w.rx*scale,ry=w.ry*scale;
  for(const e of api.targets()){
   if(e.hp<=0)continue;
   const prior=w.seen.get(e);if(prior&&(prior.hits>=MAX_HITS||w.age+1e-8<prior.next))continue;
   const pad=e===r.boss||e.decoy?19:e.big?21:13;
   const dx=(e.x-w.x)/(rx+pad),dy=(e.y-w.y)/(ry+pad);
   if(dx*dx+dy*dy>1)continue;
   if(!w.gripped){w.gripped=true;w.drag=.53;}
   w.seen.set(e,{hits:(prior?.hits??0)+1,next:w.age+HIT_INTERVAL});
   w.flash=.085;api.damage(e,w.damage);api.fx(e.x,e.y,"#a9ffe0",4);
   if(r.donePhase)break;
  }
  if(r.donePhase)break;
 }
 c.waves=r.donePhase?[]:c.waves.filter(w=>w.age<LIFE&&(w.travel<w.range-1e-7||w.drag>0)&&w.y+w.ry>-23);
 if(!c.waves.length)releaseTraps(c);else for(const [b,state] of c.traps)if(b.dead)c.traps.delete(b);
}
// When freed, bullets lose their incoming momentum and drift radially from where they are.
// No position jump, invulnerability, deletion, or lifetime change.
function releaseTrap(b,state){
 if(state.spent)return;
 state.spent=true;if(b.dead)return;
 const dx=b.x-state.wave.x,dy=b.y-state.wave.y;
 const a=Math.hypot(dx,dy)>.01?Math.atan2(dy,dx):state.angle;
 const speed=clamp(state.speed*.28,24,64);
 b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;
}
function releaseTraps(c){
 for(const [b,state] of c.traps)releaseTrap(b,state);
 c.traps.clear();
}
// Only free physical bullets can enter the traveling wind field. They remain hostile,
// with normal lifetime; orbiting overrides position before a slow outward release.
// Eligibility is shared by collision physics and the protector indicator.
// WAITING: not dangerous yet; PROTECTED: cannot be absorbed; FREE: absorbable when in reach.
const WAITING=0,PROTECTED=1,FREE=2;
function absorptionStatus(r,b){
 if(!r.slash||r.donePhase||b.dead||b.harmless||b.active===false||b.age<(b.arm??.05))return WAITING;
 const w=r.slash.waves[0],trap=r.slash.traps.get(b);
 if(r.mem?.dignity||r.mem?.relic||/mirror|dignity|relic|quantum/i.test(r.step?.baseKey??r.step?.key??"")||b.update||b.keep||b.mirrored||b.kind==="mirror"||b.curve||b.ax||b.ay||Math.hypot(b.vx,b.vy)<45||(w&&trap?.wave===w&&trap.spent))return PROTECTED;
 return FREE;
}
function attract(r,b,dt){
 const c=r.slash,w=c?.waves[0];
 if(!w||absorptionStatus(r,b)!==FREE)return;
 const dx=b.x-w.x,dy=b.y-w.y,d=Math.hypot(dx,dy),burst=1-clamp(w.age/.45,0,1);
 let state=c.traps.get(b);
 if(state?.wave!==w){
  const q=Math.max(bloom(w.age),.87),reach=1.75+burst*.45;
  if(Math.hypot(dx/(w.rx*q*reach),dy/(w.ry*q*reach))>=1)return;
  state={wave:w,angle:Math.atan2(dy,dx),radius:clamp(d*.28,14,30),speed:Math.hypot(b.vx,b.vy),held:0,elapsed:0,spent:false};
  c.traps.set(b,state);
 }
 if(state.spent)return;
 state.elapsed+=dt;state.angle-=dt*6.4;
 // Accelerate into a small orbit, then briefly carry the bullet with the moving
 // vortex. Limit each correction so collision sweeps remain meaningful. Release
 // each bullet once, dispersing it outward with reduced speed without recapturing it.
 const tx=w.x+Math.cos(state.angle)*state.radius,ty=w.y+Math.sin(state.angle)*state.radius*.78;
 const vx=tx-b.x,vy=ty-b.y,dist=Math.hypot(vx,vy); const pullProgress=clamp(state.elapsed/.30,0,1); const limit=(135+1050*pullProgress**2)*dt;
 if(dist>1e-6){const k=Math.min(1,limit/dist);b.x+=vx*k;b.y+=vy*k;}
 if(dist<=limit+2)state.held+=dt;
 if(state.held>=.60||state.elapsed>=1.05)releaseTrap(b,state);
}
function trailFlight(s){
 if(s.kind!=="windTrail")return;
 s.windAngle??=s.a;
 s.a=s.windAngle+Math.sin(s.age*13)*.19*Math.exp(-s.age*2.7);
 s.vx=Math.cos(s.a)*s.v;s.vy=Math.sin(s.a)*s.v;
}
function line(ctx,x,y,rx,ry,width,color,angle=HALF){
 ctx.beginPath();ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,UP-angle,UP+angle);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function paint(ctx,r,W,H){
 const c=r.slash,p=r.player,t=r.total;
 ctx.save();
 for(let i=0;i<c.opts.length;i++){
  const o=c.opts[i];vortexArt(ctx,o.x,o.y,13,11,t*(i%2?9:-9)+i*1.7,.88);
 }
 if(c.focal&&c.firing&&c.opts.length&&p.y>FOCAL_DISTANCE+10){
  // A faint focal glint makes the power pocket discoverable without a large targeting reticle.
  ctx.save();ctx.translate(p.x,p.y-FOCAL_DISTANCE);ctx.globalAlpha=.52;ctx.strokeStyle="#b9ffe1";ctx.lineWidth=1;
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-3,-9);ctx.lineTo(0,-12);ctx.lineTo(3,-9);ctx.stroke();}ctx.restore();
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
  const q=bloom(w.age),fade=Math.min(clamp((LIFE-w.age)/.22,0,1),w.drag>0?1:clamp((w.range-w.travel)/42,0,1));
  const rx=w.rx*q,ry=w.ry*q,spin=w.spin;
  ctx.save();ctx.globalAlpha*=fade;
  // Light wake makes it visibly travel, without a solid translucent disc over the enemy.
  for(let i=0;i<w.wake.length;i++){
   const h=w.wake[i],age=w.age-h.age;if(age>.31||age<.06)continue;
   const trail=clamp((.31-age)/.25,0,1);
   vortexArt(ctx,h.x,h.y,rx*.70,ry*.77,h.spin,.12*trail);
  }
  vortexArt(ctx,w.x,w.y,rx,ry,spin,.90);
  if(w.flash>0){
   const a=w.flash/.085;
   ctx.globalAlpha*=a*.45;ctx.strokeStyle="#dfffe8";ctx.lineWidth=1.7;
   ctx.beginPath();ctx.ellipse(w.x,w.y,rx*.86,ry*.86,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.globalAlpha=1;
 if(c.bomb){
  const a=c.bomb.age,tail=clamp(r.bomb/.55,0,1),rise=1-(1-clamp(a/.22,0,1))**2,alpha=tail*rise;
  ctx.fillStyle=`rgba(131,255,235,${.074*alpha})`;ctx.fillRect(0,0,W,H);
  // One large wind seal dominates the playfield, spinning and swaying as a unit.
  // The single seal responds to ten damage pulses; 4.5s invulnerability is unchanged.
  const cx=W*.5+Math.sin(a*5.3)*W*.035,cy=H*.5+Math.sin(a*4.7+.6)*H*.022;
  const size=Math.hypot(W,H)*(1.10+.05*Math.sin(a*3.7))*(.79+.21*rise);
  const pulseGlow=c.bomb.pulse>0?clamp(1-(a-(BOMB_FIRST+(c.bomb.pulse-1)*BOMB_INTERVAL))/.11,0,1):0;
  const angle=a*6.4+.24*Math.sin(a*6.2),opacity=alpha*(.39+.07*Math.cos(a*8)+.075*pulseGlow);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  // This is the original bomb effect, now drawn exactly once at a much larger scale.
  if(!pic(ctx,art.bomb,0,0,size,size,opacity))vortexArt(ctx,0,0,size*.5,size*.5,0,opacity);
  ctx.restore();
 }
 ctx.restore();
}
function bullet(ctx,s){
 if(s.kind!=="bladeShot"&&s.kind!=="spiritShot"&&s.kind!=="windTrail")return false;
 const spirit=s.kind!=="bladeShot";ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a-UP);
 if(pic(ctx,spirit?art.leaf:art.blade,0,0,spirit?16:20,spirit?19:9,.66)){ctx.restore();return true;}
 ctx.beginPath();ctx.moveTo(0,-(spirit?8:10));ctx.quadraticCurveTo(6,0,0,spirit?8:6);ctx.quadraticCurveTo(-6,3,0,-(spirit?8:10));
 ctx.fillStyle=spirit?"#7ce8cd":"#b4f8f0";ctx.fill();
 ctx.fillStyle="#f5ffe9";ctx.fillRect(-.7,-4,1.4,8);ctx.restore();return true;
}
window.SLASH=Object.freeze({setup,reset,shot,resolve,fireBomb,paint,bullet,attract,absorptionStatus,trailFlight,CHARGE});
})();
