/* Lantern art pack v1. All changes here are render-only; simulation owns collision. */
(()=>{
"use strict";
const TAU=Math.PI*2;
const baseURL=new URL("art/lantern/",document.currentScript.src);
const images={};
const fxSize={burst:64,capture:64,charge:64,flash:160,focus:64,get:64,magic:160,reflect:64,spell:160,warning:64,wind:160};
const shotNames=["normal_main","normal_bomb","normal_special","power_main","power_option","power_bomb","power_special","photo_main","photo_option","photo_bomb","photo_special"];
const load=name=>{
 const im=new Image(),path="art/lantern/"+name+".png";
 im.src=window.LOCAL_ART?.[path]||new URL(name+".png",baseURL).href;
 images[name]=im;
};
load("atlas");Object.keys(fxSize).forEach(k=>load("fx/"+k));shotNames.forEach(k=>load("shot/"+k));
const loaded=name=>!!(images[name]?.complete&&images[name].naturalWidth>0);
const ready=()=>Object.keys(images).every(loaded);
const rows=["rose","blue","ice","sun","jade","iris"];
// atlas.json specifies 23 columns by 6 rows, 40px cells. These sizes are the
// exact central source rectangles supplied by the art pack; no crop guess.
const names=["small","orb","great","light","tag","rice","bean","scale","knife","laser","oni","fox","bell","wool","star","moon","paw","leaf","frost","flower","mirror","square","horn"];
const sizes=[14,18,30,34,22,18,20,20,26,32,24,24,24,24,26,26,24,22,26,26,28,18,24];
const index=Object.fromEntries(names.map((n,i)=>[n,i]));
// Minimum bright area from per-cell alpha measurement. These describe the
// asset, not gameplay. Circle-core marks are used where a motif has gaps
// rather than silently changing the projectile hit radius.
const center={small:.455,orb:.439,great:.392,light:.323,tag:.251,rice:.307,bean:.276,scale:.247,knife:.174,laser:.235,oni:.238,fox:.159,bell:.308,wool:.401,star:.251,moon:.174,paw:.329,leaf:.289,frost:.251,flower:.358,mirror:.304,square:.362,horn:.029};
const facing=new Set(["tag","rice","bean","scale","knife","oni","fox","leaf","moon","mirror"]);
const colorCache=new Map();
function colorKey(color){
 if(rows.includes(color))return color;
 if(colorCache.has(color))return colorCache.get(color);
 let hex=(typeof color==="string"?color:"").match(/^#([\da-f]{6})/i)?.[1];
 let k="ice";
 if(hex){
  const [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let hue=d===0?0:(max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)*60;
  hue=(hue+360)%360;
  k=d<18?(r>=b?"sun":"ice"):hue<17||hue>=312?"rose":hue<81?"sun":hue<165?"jade":hue<199?"ice":hue<247?"blue":"iris";
 }
 if(colorCache.size>512)colorCache.clear();
 colorCache.set(color,k);return k;
}
function rect(type,color){
 const i=index[type];if(i===undefined)return null;
 const s=sizes[i],off=(40-s)/2,j=rows.indexOf(colorKey(color));
 return [i*40+off,j*40+off,s,s];
}
function sprite(c,type,color,x,y,w,h=w){
 const loc=rect(type,color);if(!loc||!loaded("atlas"))return false;
 c.drawImage(images.atlas,...loc,x-w/2,y-h/2,w,h);return true;
}
function family(b){
 const k=b.kind||"round",s=b.skin;
 // Explicit scripted kinds remain authoritative as a spell transforms.
 const direct={wool:"wool",paper:"tag",ofuda:"tag",leaf:"leaf",seed:"leaf",petal:"flower",frostPetal:"flower",
  frostSnow:"frost",snow:"frost",frostStem:"orb",sun:"light",pastureLight:"light",star:"star",paw:"paw",
  relicGhost:"fox",relicBell:"bell",relicSeed:"oni",hardKnife:"knife",mirror:"mirror",pinwheel:"star",reed:"rice",branch:"rice",
  zipperCap:"mirror",zipperTooth:"square"};
 if(k==="orbitLight")return b.orbitLayer==="orbitAmber"?"moon":"star";
 if(k==="routeGem")return "scale";
 if(k==="routeMoon")return "moon";
 if(k==="routeDream")return "light";
 if(k==="routeBell")return "bell";
 if(direct[k])return direct[k];
 if(k!=="round"&&k!=="rice"&&k!=="needle"&&k!=="orb")return null;
 const narrow=k==="rice"||k==="needle",large=k==="orb";
 switch(s){
 case "sheep1":case "sheepHornsHard":
  return b.color==="#ffd992"?"orb":large?"wool":"rice";
 case "wool":case "sheepKnotsHard":return large?"wool":narrow?"rice":"orb";
 case "sheep2":case "sheepWheelsHard":return large?"wool":narrow?"bean":"orb";
 case "pasture":case "sheepCountHard":return large?"light":narrow?"star":"orb";
 case "sheepFold":case "sheepGateHard":return large?"bell":narrow?"rice":"wool";
 case "sheepLoom":case "sheepHard":return large?"wool":narrow?"tag":"orb";
 case "spin":return large?"great":narrow?"rice":"orb";
 case "mirror":return large?"mirror":narrow?"tag":"orb";
 case "bloom":return large?"flower":narrow?"scale":"orb";
 case "tails":case "dignity":return large?"great":"fox";
 case "fans":return large?"paw":narrow?"scale":"orb";
 case "canopy":return large?"light":narrow?"leaf":"orb";
 case "paws":return large?"paw":"small";
 case "square":return "square";
 case "scales":return b.scalesReturn||b.color==="#80f6df"?"scale":"orb";
 case "catDecoys":case "quantumCat":return large?"great":"orb";
 case "bait":return large?"great":narrow?"rice":"oni";
 case "trail":return large?"light":narrow?"bean":"orb";
 case "cross":case "big":return large?"bell":narrow?"scale":"orb";
 case "fold":return large?"great":narrow?"scale":"orb";
 case "gate":return large?"bell":narrow?"tag":"orb";
 case "weave":return large?"great":narrow?"tag":"orb";
 case "burst":return large?"great":narrow?"oni":"orb";
 default:return large?"great":narrow?"rice":"orb";
 }
}
const hitRadius=b=>Math.max(0,Number.isFinite(b.hitR)?b.hitR:Number.isFinite(b.r)?b.r:0);
function visualSize(b,type){
 const r=Math.max(0,Number.isFinite(b.r)?b.r:0), hit=hitRadius(b),native=sizes[index[type]];
 // Compact clusters still draw separate bright cores. For the usual isolated
 // bullets, minimum cell width 14~20 at a native 640x480 playfield is much
 // more legible than a tiny coloured dot.
 const dense=b.skin==="paws"&&type==="small"||b.skin==="square"||b.kind==="zipperTooth"||b.skin==="scales";
 const min=dense?(type==="small"?10:13):Math.max(14,Math.min(22,native*.88));
 const ratio=Math.max(.40,center[type]||.30);
 return Math.max(min,2.1*r,hit/ratio*1.04);
}
let drawn=0,themeDrawn=0,shots=0,seals=0,beams=0;
function draw(c,b){
 if(b.kind==="bonusFish"){
  // Readable fish-shaped projectile. The round body covers the true hit circle;
  // the tail is decorative and sways independently.
  const r=b.r,hit=hitRadius(b),col=b.color||"#9fe0ff",a=Math.atan2(b.vy,b.vx),wag=Math.sin((b.age||0)*15)*r*.28;
  c.save();c.rotate(a);c.lineWidth=1.2;c.strokeStyle="#263048";c.fillStyle=col;
  c.beginPath();c.moveTo(-r*.65,0);c.lineTo(-r*1.95,-r*.95+wag);c.lineTo(-r*1.72,0+wag*.45);c.lineTo(-r*1.95,r*.95+wag);c.closePath();c.fill();c.stroke();
  c.beginPath();c.ellipse(0,0,r*1.22,Math.max(hit,r*.92),0,0,TAU);c.fill();c.stroke();
  c.fillStyle="#fff5db";c.beginPath();c.ellipse(-r*.13,-r*.23,r*.53,r*.21,-.14,0,TAU);c.fill();
  c.fillStyle="#25314d";c.fillRect(r*.48,-r*.35,1.8,1.8);c.fillStyle="#fff9e9";c.fillRect(r*.48,-r*.44,.8,.8);c.restore();drawn++;themeDrawn++;return true;
 }
 if(!loaded("atlas"))return false;const type=family(b);if(!type)return false;
 const size=visualSize(b,type),hit=hitRadius(b),col=b.color||"#b0d9ff";
 c.save();c.imageSmoothingEnabled=false;
 if(facing.has(type)){
  // Author supplied sprites point up. Velocity is cos/sin in this game.
  const a=type==="leaf"&&Number.isFinite(b.leafAngle)?b.leafAngle:Math.abs(b.vx)+Math.abs(b.vy)>1e-7?Math.atan2(b.vy,b.vx):Math.PI/2;
  c.rotate(a+Math.PI/2);
 }else if(["star","frost","flower","horn","wool"].includes(type))c.rotate((b.age||0)*.32);
 // If a motif is hollow or narrower than the engine's hit circle, retain an
 // opaque luminous core at the exact centre so its danger is unambiguous.
 if(hit>0&&size*(center[type]||.30)<hit){
  sprite(c,"small",col,0,0,Math.max(5,hit/.455*1.05));
 }
 sprite(c,type,col,0,0,size);
 c.restore();drawn++;themeDrawn++;return true;
}
function effect(c,key,x,y,size,frame=0,alpha=1){
 const id="fx/"+key,cell=fxSize[key];
 if(!cell||!loaded(id))return false;
 const i=Math.max(0,Math.min(7,Math.floor(frame)));
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=alpha;
 c.drawImage(images[id],(i%4)*cell,Math.floor(i/4)*cell,cell,cell,x-size/2,y-size/2,size,size);
 c.restore();return true;
}
function option(c,key,x,y,w,h=w,angle=0,alpha=1){
 const id="shot/"+key;if(!loaded(id)||![x,y,w,h,angle,alpha].every(Number.isFinite)||w<=0||h<=0)return false;
 c.save();try{c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.translate(x,y);c.rotate(angle);
 c.drawImage(images[id],-w/2,-h/2,w,h);return true;}catch(err){return false;}finally{c.restore();}
}
function seal(c,x,y,r,t,role,color,strength=1){
 const key=role==="focus"&&r>18?"focus":"magic";
 if(!loaded("fx/"+key))return false;
 c.save();c.translate(x,y);c.rotate(t);
 const frame=((Math.floor(Math.abs(t)*12)%8)+8)%8,alpha=Math.min(.75,strength);
 if(role==="spell"){
  // Magic seal stays behind the boss. A second, thin ring remains readable.
  effect(c,"magic",0,0,r*2,frame,alpha);
  effect(c,"spell",0,0,r*2.04,7,alpha*.68);
 }else effect(c,key,0,0,r*2,frame,alpha);
 c.restore();seals++;return true;
}
function playerShot(c,s,t){
 if(!loaded("atlas"))return false;
 let type,col,size,staticKey;
 switch(s.kind){
 case "flame":type="oni";col="#ffd088";size=15;break;
 case "fox":type="fox";col="#9cefdc";size=17;staticKey="normal_main";break;
 case "bell":case "powerBell":type="bell";col="sun";size=20;break;
 case "rearSeal":type="tag";col="rose";size=16;staticKey="power_main";break;
 case "heavySeal":type="tag";col="sun";size=24;break;
 case "returnSeal":type="tag";col="ice";size=18;break;
 case "photoReturn":case "photoSpecial":type="star";col=s.kind==="photoSpecial"?"sun":"ice";size=16;staticKey=s.kind==="photoSpecial"?"photo_main":null;break;
 default:return false;
 }
 c.save();c.translate(s.x,s.y);c.rotate(s.a+Math.PI/2);c.globalAlpha*=.63;c.imageSmoothingEnabled=false;
 if(!staticKey||!option(c,staticKey,0,0,size,size,0,1))sprite(c,type,col,0,0,size);
 c.restore();shots++;return true;
}
function beam(c,b,ex,ey,fade=1){
 if(!loaded("atlas")||!Number.isFinite(fade)||fade<=0)return false;
 const dx=ex-b.x1,dy=ey-b.y1,len=Math.hypot(dx,dy);
 if(len<.01)return true;
 const actual=Math.max(4,b.width||0),w=actual*32/14,loc=rect("laser",b.color);
 c.save();c.translate(b.x1,b.y1);c.rotate(Math.atan2(dy,dx)-Math.PI/2);c.imageSmoothingEnabled=false;
 c.globalAlpha*=fade;c.drawImage(images.atlas,...loc,-w*.5,0,w,len);
 c.restore();beams++;return true;
}
window.BULLET_ART=Object.freeze({draw,shape:family,theme:family,ready,seal,playerShot,beam,effect,option,visualSize,
 stats:()=>({drawn,themedDrawn:themeDrawn,themeLoaded:loaded("atlas"),cache:colorCache.size,shots,seals,beams})});
})();


