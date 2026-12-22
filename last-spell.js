/* Normal last spell — twin tails, one oath. Independent of Easy / Hard. */
(()=>{
"use strict";
const PI=Math.PI,TAU=PI*2,D=PI/2,cl=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=n=>cl(n)**2*(3-2*cl(n));
const C={red:"#ff6391",purple:"#cf9cff",gold:"#ffe287",jade:"#8ce6cc",blue:"#96ccff",rose:"#ffafc9"};
const PERIOD=[2.82,2.65,2.48,2.14],TIME=180;
const setVel=(b,N,x,y)=>{b.vx=(x-b.x)/N.dt;b.vy=(y-b.y)/N.dt;};
function create(W,H){
 const s={W,H,age:0,stage:0,stageAt:0,volley:0,streams:[],warnings:[],nextTail:.4,nextRing:1.7,nextPaper:0,nextThread:0,nextChime:0};
 s.core={
  boss(){const t=s.age;return {x:W/2+W*(.18+.02*s.stage)*Math.sin(t*.63)+16*Math.sin(t*1.33),y:83+15*Math.sin(t*.79)+8*Math.sin(t*1.74)};},
  tier:()=>s.stage,time:()=>s.age,left:()=>Math.max(0,TIME-s.age),
  fragments:()=>0,rumble:()=>0
 };
 return s;
}
// A tail is a *traveling ribbon* of separate, generously sized grains.
// Both tails have a shared centre, but their opposite arcs and half-beat
// offset are readable and never change direction in response to late input.
function castTail(S,s){
 const n=s.volley++,b=S.boss,origin={x:b.x,y:b.y},target=cl(S.player.x,32,S.W-32);
 const sign=n%2?-1:1,center=cl(target+(n%3-1)*24,44,S.W-44);
 for(const side of [-1,1]){
  s.streams.push({origin,center,side,sign,n,idx:0,at:s.age+(side===sign?0:.24),count:s.stage>=3?21:19,v:126+7*s.stage,spread:108+6*s.stage});
 }
}
function tickTails(S,s){
 for(const ribbon of s.streams){
  while(ribbon.idx<ribbon.count&&ribbon.at<=s.age+1e-8){
   const {side,sign,origin,center,v,spread,n}=ribbon,i=ribbon.idx++;
   ribbon.at+=.084;
   const color=side===sign?C.red:C.purple;
   S.shot(origin.x+side*7,origin.y+6,D,v,color,i%6===0?6.1:4.9,{kind:i%6===0?"relicGhost":"routeGem",life:4.2,tailNormal:true,
    update(b,N){
     const t=b.age,u=cl(t/2.8),travel=ease(cl(t/2.1));
     // two opposite loops grow, cross at the waist, then open again.
     const curve=Math.sin(PI*1.74*u)*Math.sin(PI*.83*u+.26);
     const cx=origin.x+(center-origin.x)*travel;
     const x=cx+side*(7*(1-u)+spread*curve)+17*Math.sin(u*PI*2+n*.45)*u;
     const y=origin.y+6+v*t;
     setVel(b,N,x,y);
     if(y>N.H+25)b.dead=true;
    }});
  }
 }
 s.streams=s.streams.filter(r=>r.idx<r.count);
}
function ring(S,s){
 const b=S.boss,n=s.volley,size=[24,26,30,32][s.stage];
 for(let j=0;j<size;j++){
  const a=j*TAU/size+n*.21;
  S.shot(b.x,b.y,a,79+s.stage*8,j%2?C.jade:C.blue,5.1,{kind:j%5===0?"relicBell":"star",curve:(j%2?1:-1)*.07,life:6.5});
  }
 if(s.stage===3){
  // A softer, slower inner ring makes the outer stars' gaps drift rather than vanish.
  for(let j=0;j<16;j++){
   const a=j*TAU/16-n*.23+.12;
   S.shot(b.x,b.y,a,64,C.rose,5.7,{kind:"relicGhost",curve:.06,life:7.1});
  }
 }
}
// Folded ofuda float into the field from alternating edges. An immobile
// fan-shaped warning marks the emitter well before the actual bullets.
function paperGate(S,s){
 const n=s.warnings.length+s.volley,side=(s.paperN??=0)%2?-1:1;s.paperN++;
 const x=side>0?-12:S.W+12,y=56+((s.paperN*47)%108);
 s.warnings.push({type:"paper",at:s.age+.78,x,y,side,n});
}
function releaseGate(S,s,g){
 const a=g.side>0?D-.82:D+.82;
 for(let j=-5;j<=5;j++){
  S.shot(g.x,g.y,a+j*.135,120+(j%3+3)%3*12,j%2?C.rose:C.blue,5.3,{kind:"paper",life:5.4,curve:g.side*.065});
 }
}
// The two tails are an aspiration; a single golden trail is the truth.
// Its target is latched at the visible warning, leaving time to step away.
function thread(S,s){
 const x=cl(S.player.x,16,S.W-16);
 s.warnings.push({type:"thread",at:s.age+.92,x,y:-16,
  offset:s.threadN++%2?1:-1});
}
function releaseThread(S,s,g){
 const speed=199;
 for(let j=0;j<13;j++){
  S.shot(g.x,-13-j*18,D,speed,C.gold,j%4===0?6.8:5.2,{kind:j%4===0?"relicBell":"paper",life:4.8,keep:true});
 }
 // One pair of broad leaf curtains bends towards the single thread but
 // leaves a genuine gap next to it, rather than blocking every route.
 for(let side of [-1,1])for(let j=0;j<6;j++){
  const x=cl(g.x+side*(48+j*31),-60,S.W+60);
  if(x<-20||x>S.W+20)continue;
  S.shot(x,-15,D-side*.10,114,C.jade,5.1,{kind:"leaf",curve:side*.045,life:5.3});
 }
}
function chime(S,s){
 s.chimeN??=0;const j=s.chimeN++,side=j%2?1:-1;
 const x=side>0?S.W-38:38,y=60+24*(j%3);
 s.warnings.push({type:"chime",x,y,at:s.age+.76,side,n:j});
}
function releaseChime(S,s,g){
 for(let j=0;j<24;j++){
  const a=j*TAU/24+g.n*.26;
  S.shot(g.x,g.y,a,103,j%3?C.gold:C.purple,5.3,{kind:"relicBell",curve:g.side*.15,life:6});
 }
}
function fire(S,s){
 s.age=S.t;
 const hp=S.maxHp>0?S.hp/S.maxHp:1;
 const target=cl(Math.max(Math.floor(S.t/45),Math.floor((1-hp)*4)),0,3);
 if(target>s.stage){
  s.stage=target;s.stageAt=s.age;
  // Separate newly introduced layers by a beat, rather than all spawning together.
  if(target>=1)s.nextPaper=Math.max(s.nextPaper,s.age+1.1);
  if(target>=2){s.nextThread=Math.max(s.nextThread,s.age+2.2);s.threadN??=0;}
  if(target>=3)s.nextChime=Math.max(s.nextChime,s.age+3.2);
  S.fx(S.boss.x,S.boss.y,C.gold,18);
 }
 if(s.age>=s.nextTail){castTail(S,s);s.nextTail=s.age+PERIOD[s.stage];}
 tickTails(S,s);
 if(s.age>=s.nextRing){ring(S,s);s.nextRing=s.age+[3.5,3.1,2.7,2.1][s.stage];}
 if(s.stage>=1&&s.age>=s.nextPaper){paperGate(S,s);s.nextPaper=s.age+(s.stage===3?2.75:3.35);}
 if(s.stage>=2&&s.age>=s.nextThread){thread(S,s);s.nextThread=s.age+(s.stage===3?4.35:5.3);}
 if(s.stage>=3&&s.age>=s.nextChime){chime(S,s);s.nextChime=s.age+3.1;}
 s.warnings=s.warnings.filter(g=>{
  if(s.age<g.at)return true;
  if(g.type==="paper")releaseGate(S,s,g);
  else if(g.type==="thread")releaseThread(S,s,g);
  else releaseChime(S,s,g);
  return false;
 });
}
function afterMove(){return false;}
const reduced=()=>!!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const seed=i=>((Math.sin(i*91.731+53.29)*9173.748)%1+1)%1;
// The final battle ascends from the moonlit mountains into the cat's celestial realm.
// The textures already belong to this game's art pack; no network, new download or save.
const skyArt={};
for(const id of [4,9,11,"cloud"]){
 const im=new Image(),path="art/flight/bg/"+id+".png";im.src=window.LOCAL_ART?.[path]||path;skyArt[id]=im;
}
const loaded=id=>skyArt[id]?.complete&&skyArt[id].naturalWidth>0;
let mountainTexture=null;
function mountains(){
 if(mountainTexture||!loaded(4))return mountainTexture;
 const tex=document.createElement("canvas");tex.width=512;tex.height=338;
 const cc=tex.getContext("2d");cc.drawImage(skyArt[4],0,174,512,338,0,0,512,338);
 const mask=cc.createLinearGradient(0,0,0,338);mask.addColorStop(0,"transparent");mask.addColorStop(.045,"rgba(0,0,0,.45)");mask.addColorStop(.18,"#000");mask.addColorStop(1,"#000");
 cc.globalCompositeOperation="destination-in";cc.fillStyle=mask;cc.fillRect(0,0,512,338);mountainTexture=tex;return tex;
}
const fade=(x,a,b)=>ease(cl((x-a)/(b-a)));
function moonRealm(c,s,hp){
 const {W,H}=s,t=reduced()?0:s.age,progress=cl(Math.max(s.age/TIME,1-hp)),stage=s.stage,
  ascent=fade(progress,.04,.88),eclipse=fade(progress,.59,.97),illum=fade(progress,.22,.72);
 c.fillStyle="#100f28";c.fillRect(0,0,W,H);
 // Rotating painted nebula, moving very slowly so it reads as sky, never a hazard.
 c.save();c.translate(W/2,H/2);c.rotate(.08*Math.sin(t*.023)+.14*ascent);
 const g=c.createRadialGradient(0,-110,15,0,35,340);
 g.addColorStop(0,"#433451");g.addColorStop(.45,"#1d254b");g.addColorStop(1,"#0b1026");
 c.fillStyle=g;c.fillRect(-W,-H,W*2,H*2);
 if(loaded(11)){c.globalAlpha=.78+.10*illum;c.imageSmoothingEnabled=true;const side=590+110*ascent;c.drawImage(skyArt[11],-side/2+12*Math.sin(t*.03),-side/2+15*Math.cos(t*.021),side,side);}
 c.restore();
 // Two broad auroral tails wind through the stars. These are intentionally
 // diffuse sheets, not thin high-contrast curves like projectile trails.
 for(const side of [-1,1]){
  c.save();c.globalCompositeOperation="screen";c.lineCap="round";
  const v=c.createLinearGradient(0,0,0,H);
  v.addColorStop(0,side<0?"#934c73":"#594888");v.addColorStop(.48,side<0?"#6c354d":"#3e376e");v.addColorStop(1,side<0?"#282138":"#21243e");
  for(let j=0;j<4;j++){
   c.globalAlpha=(.10+.025*illum)*(1-j*.19);
   c.strokeStyle=v;c.lineWidth=56-j*12;
   c.beginPath();c.moveTo(W/2+side*(42+j*7),-42);
   c.bezierCurveTo(W/2+side*(244+j*7),70+14*Math.sin(t*.14+side),W/2-side*(124+j*3),210+25*Math.sin(t*.095+side),W/2+side*(55+j*12),H+30);
   c.stroke();
  }
  c.restore();
 }
 // Mountain silhouette recedes as the arena climbs above the clouds.
 const hills=mountains();if(hills){
  c.save();c.globalAlpha=.75*(1-ascent)+.17;
  const yy=218+130*ascent,ww=W+80;
  c.imageSmoothingEnabled=true;c.drawImage(hills,-40+9*Math.sin(t*.027),yy,ww,345);
  c.restore();
 }
 if(loaded(9)){
  for(let side of [-1,1]){
   c.save();c.imageSmoothingEnabled=true;c.globalAlpha=.18+.13*illum;
   const xx=side<0?-200:W-235;const yy=H-125+50*ascent+18*Math.sin(t*.07+side);
   c.drawImage(skyArt[9],xx+23*Math.sin(t*.11+side),yy,440,210);
   c.restore();
  }
 }
 if(loaded("cloud")){
  for(let j=0;j<4;j++){
   const wide=230+j*47,span=W+wide,xx=((t*(3+j*2)+j*137)%span)-wide;
   c.globalAlpha=(.08+j*.018)*(1-.5*ascent);c.drawImage(skyArt.cloud,xx,156+j*57+50*ascent,wide,wide*.24);
  }
 }
 c.globalAlpha=1;
 // A textured moon, with the rim gradually becoming a gilded eclipse.
 const mx=W/2+24*Math.sin(t*.033),my=116-21*ascent,r=64+42*ascent;
 c.save();const halo=c.createRadialGradient(mx,my,r*.67,mx,my,r*2.04);
 halo.addColorStop(0,"rgba(255,216,161,0.0)");halo.addColorStop(.38,"rgba(228,146,91,"+(.17+.30*eclipse)+")");halo.addColorStop(.64,"rgba(119,62,93,.12)");halo.addColorStop(1,"rgba(90,40,80,0)");
 c.fillStyle=halo;c.fillRect(0,0,W,H);
 c.beginPath();c.arc(mx,my,r,0,TAU);c.clip();
 if(loaded(4)){
  c.globalAlpha=.88;c.imageSmoothingEnabled=true;
  // Source art contains the full painted moon at (338,108), radius 37.
  c.drawImage(skyArt[4],301,71,74,74,mx-r,my-r,2*r,2*r);
 }else{c.fillStyle="#e4b68d";c.fillRect(mx-r,my-r,2*r,2*r);}
 c.globalAlpha=.12+.73*eclipse;c.fillStyle="#15192e";c.fillRect(mx-r,my-r,2*r,2*r);
 c.restore();
 c.save();c.globalAlpha=.22+.42*eclipse;c.strokeStyle="#ffcb90";c.lineWidth=1.2+1.5*eclipse;c.beginPath();c.arc(mx,my,r+1,0,TAU);c.stroke();c.restore();
 // A fiery corona blooms along the eclipsed rim, its petals stretching
 // outward before fading. The light never crosses into the bullet layer.
 if(eclipse>.02){
  c.save();c.translate(mx,my);c.globalCompositeOperation="screen";
  const corona=c.createRadialGradient(0,0,r*.97,0,0,r*1.58);
  corona.addColorStop(0,"rgba(255,206,131,0)");corona.addColorStop(.08,"rgba(249,169,87,.48)");corona.addColorStop(.33,"rgba(220,105,61,.15)");corona.addColorStop(1,"rgba(180,81,80,0)");
  c.globalAlpha=eclipse*.75;c.fillStyle=corona;
  for(let i=0;i<36;i++){
   const a=i*TAU/36+t*.023,spread=.065,tip=r*(1.21+.23*(.5+.5*Math.sin(i*2.3+t*.37)));
   c.beginPath();c.moveTo(Math.cos(a-spread)*r,Math.sin(a-spread)*r);
   c.quadraticCurveTo(Math.cos(a-.1)*tip,Math.sin(a-.1)*tip,Math.cos(a+.13)*tip,Math.sin(a+.13)*tip);
   c.quadraticCurveTo(Math.cos(a+spread)*r*1.2,Math.sin(a+spread)*r*1.2,Math.cos(a+spread)*r,Math.sin(a+spread)*r);
   c.closePath();c.fill();
  }
  c.strokeStyle="#ffdba1";c.lineWidth=2.2;c.globalAlpha=eclipse*.46;c.beginPath();c.arc(0,0,r+1,0,TAU);c.stroke();
  c.restore();
 }
 // Astral seal: double rings, engraved arcs, and subtle scalloped orbit.
 // Late phases form a larger golden sun-wheel without covering the bullets.
 c.save();c.translate(mx,my);c.rotate(t*.037*(1+illum));
 for(let ring=0;ring<3;ring++){
  let R=r+13+ring*(15+7*eclipse);
  c.globalAlpha=.12+.065*ring+.16*eclipse;c.strokeStyle=ring===1?"#dfb1d6":"#e7bf8e";c.lineWidth=ring===0?1.6:.7;
  c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
  if(ring===1)for(let j=0;j<54;j++){
    const a=TAU*j/54,len=j%6===0?11:4;
    c.beginPath();c.moveTo(Math.cos(a)*(R-2),Math.sin(a)*(R-2));c.lineTo(Math.cos(a)*(R+len),Math.sin(a)*(R+len));c.stroke();
  }
 }
 c.globalAlpha=.14+.18*eclipse;c.lineWidth=1;
 for(let i=0;i<12;i++){
   c.save();c.rotate(i*TAU/12);
   const rr=r+35+14*eclipse;c.strokeStyle="#f5ca9d";
   c.beginPath();c.moveTo(rr-4,-10);c.quadraticCurveTo(rr+14,0,rr-4,10);c.quadraticCurveTo(rr+2,0,rr-4,-10);c.stroke();c.restore();
 }
 c.restore();
 // A soft central ray and radial shafts emerge only in the final act.
 if(illum>.03){
  c.save();c.globalCompositeOperation="screen";c.translate(mx,my);
  const rays=c.createRadialGradient(0,0,r,0,0,H*.95);rays.addColorStop(0,"rgba(255,205,119,.12)");rays.addColorStop(1,"rgba(185,113,62,0)");
  c.globalAlpha=.35+.52*eclipse;c.fillStyle=rays;
  for(let j=0;j<12;j++){const a=j*TAU/12+t*.018,spread=.035+.028*eclipse;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a-spread)*H*1.2,Math.sin(a-spread)*H*1.2);c.lineTo(Math.cos(a+spread)*H*1.2,Math.sin(a+spread)*H*1.2);c.fill();}
  c.restore();
 }
 // Background dust is much smaller and dimmer than any playable bullet.
 for(let i=0;i<72;i++){
  const x=(seed(i)*W+7*Math.sin(t*.08+i)+W)%W,y=(seed(i+70)*H+t*(.9+i%4*.45))%H;
  c.globalAlpha=(.09+.07*illum)*(.6+.4*Math.sin(t*.7+i)**2);c.fillStyle=i%4?"#ddd8ed":"#ffe0aa";c.fillRect(x,y,i%11?1:1.5,i%11?1:1.5);
 }
 // Preserve readable projectiles below the moon. Black-purple, not black.
 c.globalAlpha=1;const veil=c.createLinearGradient(0,0,0,H);veil.addColorStop(0,"rgba(12,14,30,.20)");veil.addColorStop(.35,"rgba(12,14,30,.16)");veil.addColorStop(1,"rgba(12,14,30,.38)");c.fillStyle=veil;c.fillRect(0,0,W,H);
 if(stage&&s.age-s.stageAt<1.2){c.globalAlpha=.13*(1-(s.age-s.stageAt)/1.2);c.fillStyle="#fff0bc";c.fillRect(0,0,W,H);}
 c.globalAlpha=1;
}
// Keep the costly painted/corona background on its own low-frequency
// buffer; all sprites, collision, and warning animation stay full-rate.
let realmBuffer=null,realmOwner=null,realmTime=-Infinity,realmHp=1,realmStage=-1,realmAssets="";
function draw(c,s,hp){
 const {W,H}=s;
 if(!realmBuffer||realmBuffer.width!==W||realmBuffer.height!==H){
  realmBuffer=document.createElement("canvas");realmBuffer.width=W;realmBuffer.height=H;realmOwner=null;
 }
 const assets=[4,9,11,"cloud"].map(loaded).join(",");
 const changed=realmOwner!==s||realmStage!==s.stage||realmAssets!==assets||Math.abs(hp-realmHp)>.025;
 if(changed||s.age-realmTime>=1/30-1e-6||s.age<realmTime){
  const bg=realmBuffer.getContext("2d",{willReadFrequently:true});
  if(typeof bg.reset==="function")bg.reset();else{bg.setTransform(1,0,0,1,0,0);bg.globalAlpha=1;bg.globalCompositeOperation="source-over";bg.clearRect(0,0,W,H);}
  moonRealm(bg,s,hp);realmOwner=s;realmTime=s.age;realmHp=hp;realmStage=s.stage;realmAssets=assets;
 }
 c.save();c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(realmBuffer,0,0);

 for(const q of s.warnings){
  const p=cl(1-(q.at-s.age)/.92);
  if(q.type==="thread"){
   c.save();c.strokeStyle="#ffe19c";c.globalAlpha=.22+.34*p;c.setLineDash([5,8]);c.lineWidth=2;
   c.beginPath();c.moveTo(q.x,0);c.lineTo(q.x,H);c.stroke();c.setLineDash([]);
   c.fillStyle="#fff0bd";c.beginPath();c.moveTo(q.x-9,8);c.lineTo(q.x+9,8);c.lineTo(q.x,19);c.fill();c.restore();
  }else{
   c.save();c.globalAlpha=.38+.45*p;c.strokeStyle=q.type==="chime"?C.gold:C.rose;c.lineWidth=1.8;
   const x=cl(q.x,5,W-5),y=q.y;
   c.beginPath();c.arc(x,y,22-12*p,0,TAU);c.stroke();
   c.beginPath();c.arc(x,y,5+8*p,0,TAU);c.stroke();c.restore();
  }
 }
 c.restore();
}
function aura(c,s,b){
 const t=reduced()?0:s.age,k=s.stage;
 c.save();c.translate(b.x,b.y);c.globalAlpha=.25+.055*k;
 for(const side of [-1,1]){
  c.strokeStyle=side>0?C.red:C.purple;c.lineWidth=4+k;
  c.beginPath();c.moveTo(side*8,7);
  c.bezierCurveTo(side*55,28,side*(55+6*k),-28,side*27,-22+5*Math.sin(t*2+side));c.stroke();
 }
 c.globalAlpha=.28+.08*k;c.strokeStyle=C.gold;c.lineWidth=1.5;
 c.beginPath();c.arc(0,0,27+3*k,0,TAU);c.stroke();c.restore();
}
window.DIGNITY=Object.freeze({create,fire,afterMove,draw,aura});
})();
