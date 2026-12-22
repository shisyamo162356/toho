(()=>{"use strict";
const TAU=Math.PI*2,MAX_AIM=1.12,MAX_RANGE=214,SPECIAL_COST=100,AUTO_COST=150,AUTO_TIME=25,AUTO_INTERVAL=.40,AUTO_RADIUS=43,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function setup(){return {film:100,portrait:true,heading:-Math.PI/2,down:false,aim:null,flash:null,lock:0,shots:0,valid:0,charge:0,specials:0,autoCharge:0,auto:null};}
const axes=i=>[(i.right?1:0)-(i.left?1:0),(i.down?1:0)-(i.up?1:0)];
function box(cam,x,y,a,age=0){
 const scale=1-.42*clamp((age-.10)/(MAX_AIM-.10),0,1);
 return {x,y,angle:a+Math.PI/2,w:(cam.portrait?106:154)*scale,h:(cam.portrait?154:106)*scale};
}
function coords(f,x,y){
 const dx=x-f.x,dy=y-f.y,c=Math.cos(f.angle),s=Math.sin(f.angle);return [c*dx+s*dy,c*dy-s*dx];
}
function contains(f,x,y){const [u,v]=coords(f,x,y);return Math.abs(u)<=f.w/2&&Math.abs(v)<=f.h/2;}
function readyTarget(r){return r.boss&&!r.donePhase&&r.intro<=0&&!r.arrival?r.boss:null;}
const quota=(r,e)=>e===r.boss&&r.step.easy?(r.step.name?r.step.baseKey==="dignity"?6:3:2):e===r.boss&&r.step.bonus?(r.step.survive?7:6):e===r.boss?r.step.name?(r.step.key==="relicHard"?22:r.step.key==="dignity"?14:r.step.key==="orbitCat"?6:5):3:e.decoy?2:e.big?2:1;
function lower(r,amount){r.photo.film=clamp(r.photo.film+amount,0,100);}
function eraseBeams(beams,f,whole,probe=false){
 const out=[],removed=[];
 for(const b of beams){
  if(!whole&&(b.age<b.warn||b.age>=b.warn+b.live||b.grow>0&&b.age<b.grow)){out.push(b);continue;}
  const [x,y]=coords(f,b.x1,b.y1),[x2,y2]=coords(f,b.x2,b.y2),dx=x2-x,dy=y2-y;
  let lo=0,hi=1,ok=true;
  for(const [p,d,h] of [[x,dx,f.w/2],[y,dy,f.h/2]]){
   if(Math.abs(d)<1e-9){if(Math.abs(p)>h)ok=false;continue;}
   const a=(-h-p)/d,z=(h-p)/d;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));
  }
  if(!ok||hi-lo<=1e-6){out.push(b);continue;}
  if(probe)return true;
  const at=(lo+hi)*.5;removed.push({x:b.x1+(b.x2-b.x1)*at,y:b.y1+(b.y2-b.y1)*at});
  const add=(v,w)=>{const m={...b,grow:0,x1:b.x1+(b.x2-b.x1)*v,y1:b.y1+(b.y2-b.y1)*v,x2:b.x1+(b.x2-b.x1)*w,y2:b.y1+(b.y2-b.y1)*w};if(Math.hypot(m.x2-m.x1,m.y2-m.y1)>2)out.push(m)};
  if(lo>0)add(0,lo);if(hi<1)add(hi,1);
 }
 return probe?false:{out,removed};
}
function erase(r,f,api,mode="manual"){
 const special=mode==="special";
 const c=r.photo;let erased=0;
 const boss=readyTarget(r),foes=boss?(boss.hp>0?[boss]:[]):r.units.filter(e=>e.hp>0&&e.x>=0&&e.x<=api.W&&e.y>=0&&e.y<=api.H);
 for(const b of r.bullets)if(!b.dead&&!b.quantumPreview&&contains(f,b.x,b.y)){
  b.dead=true;erased++;api.reflect(b.x,b.y,foes,special);
 }
 const beams=eraseBeams(r.beams,f,special);r.beams=beams.out;
 for(const b of beams.removed){erased++;api.reflect(b.x,b.y,foes,special);}
 if(!special){
  const prev=c.charge;c.charge=Math.min(SPECIAL_COST,c.charge+erased);
  if(prev<SPECIAL_COST&&c.charge===SPECIAL_COST){api.sfx("photoReady");api.msg("全画面撮影 READY","#aef6ff");}
 }
 if(mode==="manual"&&erased){
  c.autoCharge=Math.min(AUTO_COST,c.autoCharge+erased);
  if(c.autoCharge===AUTO_COST&&!c.auto)startAuto(c,api);
 }
 return erased;
}
function startAuto(c,api){
 c.autoCharge=0;c.auto={age:0,next:.20,index:0,flashes:[]};
 api.sfx("photoReady");api.msg("三ツ巡り  /  オートフィルム ×3","#ddbbff");
}
function filmAt(a,p,i){
 const angle=-Math.PI/2+a.age*3.5+i*TAU/3;
 return {x:p.x+Math.cos(angle)*AUTO_RADIUS,y:p.y+Math.sin(angle)*AUTO_RADIUS,angle:angle+Math.PI/2,w:84,h:90};
}
function tickAuto(r,dt,allowed,api){
 const c=r.photo,a=c.auto;if(!a||!allowed)return;
 a.age+=dt;a.flashes=a.flashes.filter(f=>(f.left-=dt)>0);
 if(a.age+1e-8>=AUTO_TIME){
  c.auto=null;
  if(c.autoCharge>=AUTO_COST)startAuto(c,api);
  return;
 }
 if(a.age+1e-8<a.next)return;
 for(let offset=0;offset<3;offset++){
  const index=(a.index+offset)%3,f=filmAt(a,r.player,index);
  const danger=r.bullets.some(b=>!b.dead&&!b.harmless&&b.active!==false&&(b.x-f.x)**2+(b.y-f.y)**2<=3789&&contains(f,b.x,b.y));
  if(!danger&&!eraseBeams(r.beams,f,false,true))continue;
  if(!erase(r,f,api,"auto"))continue;
  a.index=(index+1)%3;a.next=a.age+AUTO_INTERVAL;
  a.flashes.push({...f,left:.19});api.sfx("autoSnap");break;
 }
}
function specialShot(r,api){
 const c=r.photo,f={x:api.W/2,y:api.H/2,w:api.W,h:api.H,angle:0};
 c.charge=0;c.specials++;c.aim=null;
 const erased=erase(r,f,api,"special");
 c.flash={...f,left:.32,wide:true,hits:0,exposed:false};
 r.player.inv=Math.max(r.player.inv,.32);r.playerCut=1.64;
 api.sfx("camera");api.sfx("photoWide");api.sfx("spellPlayer");
}
function shutter(r,f,api,exposed=false){
 const c=r.photo;c.aim=null;c.shots++;let erased=0, hits=0,decoys=0,near=1;
 if(!exposed){
  erased=erase(r,f,api);
  const boss=readyTarget(r),targets=boss?(r.mem.cats?.filter(e=>e.hp>0)??[boss]):r.units.filter(e=>e.hp>0&&e.y>0&&e.y<api.H&&e.x>0&&e.x<api.W);
  for(const e of targets){
   if(!contains(f,e.x,e.y)||(e===boss&&!r.step.hp))continue;
   const total=quota(r,e);e.photoHits=(e.photoHits??0)+1;
   if(e.decoy)decoys++;
   else{hits++;const [u,v]=coords(f,e.x,e.y);near=Math.min(near,Math.hypot(u/f.w,v/f.h));}
   api.damage(e,e.photoHits>=total?e.hp+1:e.max/total);
  }
 }
 if(hits)c.valid++;
 c.film=hits||decoys?0:exposed?12:38;
 c.flash={...f,left:.32,hits,exposed};
 const score=hits?700+Math.min(60,erased)*25+Math.round(650*(1-clamp(near*2,0,1))):0;
 r.score+=score;
 api.sfx("camera");
 if(hits){api.sfx("photoHit");const boss=r.boss;api.msg(boss&&r.step.hp?"撮影 "+(boss.photoHits??0)+" / "+quota(r,boss)+"  ＋"+score:"有効写真 ×"+hits+"  ＋"+score,"#ffe0a1");}
 else api.msg(decoys?"有効写真なし":exposed?"感光：撮影失敗":erased?"弾消し "+erased:"被写体なし","#a9dce8");
}
function tick(r,dt,input,rotate,api){
 const c=r.photo,p=r.player,[ix,iy]=axes(input),len=Math.hypot(ix,iy)||1,edge=input.fire&&!c.down;
 c.down=!!input.fire;if(c.flash){c.flash.left-=dt;if(c.flash.left<=0)c.flash=null;}
 const allowed=!r.arrival&&r.intro<=0&&!r.donePhase;
 tickAuto(r,dt,allowed,api);
 if(rotate){
  if(allowed&&!input.focus&&c.charge>=SPECIAL_COST){specialShot(r,api);return 1;}
  c.portrait=!c.portrait;api.sfx("whirl");
 }
 if(!allowed){c.aim=null;lower(r,dt*28);return 1;}
 const wind=input.fire&&input.focus&&!c.aim; 
 if(!c.aim){
  c.lock=Math.max(0,c.lock-dt);
  if(input.focus){
   const target=readyTarget(r)??api.nearest(p.x,p.y,r.units.filter(e=>e.hp>0&&e.y>=0));
   if(target){c.heading=Math.atan2(target.y-p.y,target.x-p.x);c.lock=.26;}
  }else if(c.lock<=0&&(ix||iy))c.heading=Math.atan2(iy,ix);
  if(!edge||input.focus||c.film<99.999){lower(r,dt*(wind?64:10));return wind?.48:1;}
  c.aim={x:p.x+Math.cos(c.heading)*23,y:p.y+Math.sin(c.heading)*23,a:c.heading,age:0};
  return 0;
 }
 const a=c.aim;
 if(!input.fire){shutter(r,box(c,a.x,a.y,a.a,a.age),api);return 0;}
 a.age+=dt;
 if(a.age>=MAX_AIM){shutter(r,box(c,a.x,a.y,a.a,a.age),api,true);return 0;}
 if(a.age>.075){
  a.x+=ix/len*dt*229;a.y+=iy/len*dt*229;
  const dx=a.x-p.x,dy=a.y-p.y,range=Math.hypot(dx,dy);
  if(range>MAX_RANGE){a.x=p.x+dx*MAX_RANGE/range;a.y=p.y+dy*MAX_RANGE/range;}
  a.x=clamp(a.x,0,api.W);a.y=clamp(a.y,0,api.H);
 }
 return a.age>.075?.22:0;
}
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
function frame(ctx,f,color,alpha,flash){
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.globalAlpha=alpha;
 if(flash){ctx.fillStyle=f.wide?"#dcfbff":"#fff8df";ctx.globalAlpha*=f.wide?(reduceMotion.matches?.12:.33):.42;ctx.fillRect(-f.w/2,-f.h/2,f.w,f.h);ctx.globalAlpha=alpha;}
 ctx.strokeStyle=color;ctx.lineWidth=1.4;
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const x=dx*(f.w/2-(f.wide?8:0)),y=dy*(f.h/2-(f.wide?8:0)),corner=f.wide?28:10;ctx.beginPath();ctx.moveTo(x-dx*corner,y);ctx.lineTo(x,y);ctx.lineTo(x,y-dy*corner);ctx.stroke();
 }
 ctx.restore();
}
function orbitArt(ctx,a,p){
 ctx.save();ctx.strokeStyle="#bf93f74f";ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,AUTO_RADIUS,0,TAU);ctx.stroke();
 for(const f of a.flashes)frame(ctx,f,"#e9c6ff",f.left/.19*.78,false);
 for(let i=0;i<3;i++){
  const f=filmAt(a,p,i),lit=i===a.index%3;
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);
  if(window.BULLET_ART?.option?.(ctx,"photo_option",0,0,24,24,0,lit?1:.8)){ctx.restore();continue;}
  ctx.fillStyle=lit?"#472d68":"#272537";ctx.fillRect(-8,-6,16,12);ctx.strokeStyle=lit?"#ffe6ff":"#bbaeec";ctx.strokeRect(-7.5,-5.5,15,11);
  ctx.fillStyle=lit?"#edb7ff":"#a88aea";ctx.fillRect(-4,-2,8,4);
  ctx.fillStyle="#ffe5d0";for(const x of [-6,0,5])for(const y of [-4,3])ctx.fillRect(x,y,2,1);ctx.restore();
 }
 ctx.restore();
}
function draw(ctx,r){
 const c=r.photo,p=r.player,aim=c.aim;
 if(c.auto)orbitArt(ctx,c.auto,p);
 if(c.flash)frame(ctx,c.flash,c.flash.hits?"#ffe6a7":"#bfeeff",c.flash.left/.32,!c.flash.exposed);
 if(r.intro>0||r.arrival||r.donePhase)return;
 if(aim){
  const f=box(c,aim.x,aim.y,aim.a,aim.age);
  const tgt=readyTarget(r),good=tgt?r.step.hp&&contains(f,tgt.x,tgt.y):r.units.some(e=>e.hp>0&&contains(f,e.x,e.y));
  frame(ctx,f,good?"#ff8d99":"#b8f6ff",.88,false);
  ctx.strokeStyle="#e7fcfd";ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(aim.x,aim.y,7,-Math.PI/2,-Math.PI/2+TAU*(1-aim.age/MAX_AIM));ctx.stroke();
 }else{
  const ready=c.film>=99.999,xx=p.x+Math.cos(c.heading)*22,yy=p.y+Math.sin(c.heading)*22;
  if(ready)frame(ctx,{x:xx,y:yy,w:c.portrait?14:21,h:c.portrait?21:14,angle:c.heading+Math.PI/2},"#b8f5ff",.72,false);
  ctx.fillStyle=ready?"#f1ffd8":"#bce9f2";ctx.font="600 8px monospace";ctx.textAlign="center";ctx.fillText(Math.floor(c.film+.001)+"%",p.x,Math.min(438,p.y+21));
 }
}
function gear(ctx,p){if(window.BULLET_ART?.option?.(ctx,"photo_option",p.x+12,p.y+1,20,20,0))return;ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.fillStyle="#16283f";ctx.fillRect(7,-2,10,7);ctx.fillStyle="#98d9d8";ctx.fillRect(8,-1,8,5);ctx.fillStyle="#306983";ctx.fillRect(11,0,3,3);ctx.fillStyle="#f4f6cc";ctx.fillRect(12,0,1,1);ctx.restore();}
window.PHOTO=Object.freeze({setup,tick,draw,gear,quota,lower,contains,SPECIAL_COST,AUTO_COST,AUTO_TIME,worldScale:r=>r.photo?.aim?.age>.075?.38:1});
})();
