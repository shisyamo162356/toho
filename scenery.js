(()=>{
"use strict";
const TAU=Math.PI*2, clamp=(x)=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x)),lerp=(a,b,t)=>a+(b-a)*t;
const palettes=[
 {sky:"#17243a",mist:"#2d444a",far:"#1a303a",land:"#192e33",road:"#293d3d",edge:"#52645b",tree:"#142a2e",leaf:"#25443b",bark:"#32393a",light:"#dac198"},
 {sky:"#24263c",mist:"#404653",far:"#293747",land:"#233f48",road:"#464448",edge:"#7b6963",tree:"#233341",leaf:"#334750",bark:"#444955",light:"#f2bb8a"},
 {sky:"#29203b",mist:"#4a3944",far:"#333049",land:"#25363c",road:"#4d4240",edge:"#836855",tree:"#1e2c32",leaf:"#35413b",bark:"#59433d",light:"#ffcb86"}
];
function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function poly(c,color,pts){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function line(c,color,lw,x,y,x2,y2){c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function tree(c,x,y,s,n,p){
 const w=(17+hash(n+3)*14)*s, h=(60+hash(n+6)*34)*s;
 ellipse(c,x,y,w*1.3,w*.24,"#101b2266");
 poly(c,p.bark,[[x-w*.18,y],[x+w*.16,y],[x+w*.06,y-h*.9],[x-w*.08,y-h*.9]]);
 if(hash(n+92)>.43){
  // Broad-leaf trees break up the repeated conifer outline; subdued layered crowns.
  line(c,p.bark,Math.max(.6,3.6*s),x,y-h*.42,x-w*.65,y-h*.73);line(c,p.bark,Math.max(.5,3*s),x,y-h*.33,x+w*.64,y-h*.65);
  for(let j=0;j<9;j++){const a=j*2.399,rr=w*(.28+hash(n*11+j)*.66),xx=x+Math.cos(a)*rr,yy=y-h*.72+Math.sin(a)*rr*.74;ellipse(c,xx,yy,w*(.56+hash(n*19+j)*.57),w*(.44+hash(n*13+j)*.49),j%3===0?p.tree:p.leaf);}
  return;
 }
 for(let j=0;j<4;j++){
  const yy=y-h*(.32+j*.175),ww=w*(1.18-j*.16);
  poly(c,j%2?p.leaf:p.tree,[[x-ww,yy+18*s],[x-ww*.69,yy-3*s],[x-ww*.3,yy-18*s],[x+ww*.17,yy-25*s],[x+ww*.83,yy-6*s],[x+ww,yy+13*s],[x+ww*.48,yy+23*s],[x-ww*.47,yy+24*s]]);
 }
}
function lantern(c,x,y,s,p){
 ellipse(c,x,y,13*s,3*s,"#11172288");
 c.fillStyle=p.bark;c.fillRect(x-1.3*s,y-21*s,2.6*s,21*s);
 c.fillStyle="#785e48";c.fillRect(x-5*s,y-29*s,10*s,8*s);
 c.fillStyle=p.light;c.fillRect(x-3.8*s,y-28*s,7.6*s,5.7*s);
 poly(c,"#30303b",[[x-8*s,y-29*s],[x,y-35*s],[x+8*s,y-29*s]]);
 const g=c.createRadialGradient(x,y-25*s,0,x,y-25*s,17*s);g.addColorStop(0,"#ffc77c35");g.addColorStop(1,"#ffc77c00");c.fillStyle=g;c.fillRect(x-17*s,y-42*s,34*s,34*s);
}
function house(c,x,y,s,p){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,12,80,12,"#16212875");
 c.fillStyle="#4b3c3d";c.fillRect(-49,-58,98,70);
 poly(c,"#272a37",[[-67,-54],[0,-101],[67,-54],[56,-47],[-56,-47]]);
 poly(c,"#54454d",[[-57,-58],[0,-97],[57,-58],[0,-64]]);
 c.fillStyle="#2b2b35";c.fillRect(-13,-30,26,42);
 c.fillStyle="#96795c";c.fillRect(-37,-34,18,18);c.fillRect(19,-34,18,18);
 c.fillStyle="#e0ad76";c.fillRect(-35,-32,14,14);c.fillRect(21,-32,14,14);
 for(const xx of [-28,28]){line(c,"#67544e",1,xx,-32,xx,-18);line(c,"#67544e",1,xx-7,-25,xx+7,-25);}
 c.restore();
}
const riverArt=new Image(), riverPath="art/lantern/ui/river.png";riverArt.src=window.LOCAL_ART?.[riverPath]||riverPath;
function scene(c,W,H,t,kind,houseReveal){
 // The delivered river painting is a valley-specific background, not a replacement for the forest or final house.
 if(kind===1&&riverArt.complete&&riverArt.naturalWidth){c.save();c.imageSmoothingEnabled=true;const scale=1.12,ww=W*scale,hh=H*scale;const pan=(1+Math.sin(t*.035))/2,drift=Math.sin(t*.021)*5;c.drawImage(riverArt,-(ww-W)*pan,-(hh-H)*(.5+Math.sin(t*.045)*.39)+drift,ww,hh);c.restore();return;}
 const p=palettes[kind],horizon=H*.17;
 let gr=c.createLinearGradient(0,0,0,H);gr.addColorStop(0,p.sky);gr.addColorStop(.26,p.mist);gr.addColorStop(.46,p.land);gr.addColorStop(1,p.sky);c.fillStyle=gr;c.fillRect(0,0,W,H);
 // Distant ridges move separately from the near ground; their contrast stays low.
 for(let k=0;k<3;k++){const pts=[[0,horizon+35]];for(let x=-20;x<=W+20;x+=16){const y=horizon+6+k*10-Math.sin(x*.014+k*1.9)*17-Math.sin(x*.042+k*3+t*.035)*8;pts.push([x,y]);}pts.push([W,horizon+70],[0,horizon+70]);poly(c,k===0?p.far:k===1?p.tree:p.land,pts);}
 const haze=c.createLinearGradient(0,horizon+33,0,horizon+93);haze.addColorStop(0,p.land+"00");haze.addColorStop(1,p.land);c.fillStyle=haze;c.fillRect(0,horizon+33,W,60);
 const mid=u=>W*.5+Math.sin(t*.13+u*2.7)*(kind===1?16:24)*(1-u*.45);
 const pos=(u)=>horizon+(H-horizon+42)*u*u;
 const half=u=>7+u*u*(kind===1?89:106);
 // Winding trail or suspended wooden bridge.
 const ls=[],rs=[];for(let i=0;i<=36;i++){const u=i/36,y=pos(u),x=mid(u),w=half(u);ls.push([x-w,y]);rs.unshift([x+w,y]);}
 if(kind===1){
  const river=[];for(let i=0;i<=24;i++){const u=i/24;river.push([mid(u)-12-u*W*.9,pos(u)]);}
  poly(c,"#203e50",river.concat([[W,H+42],[W,horizon], [W*.5,horizon]]));
 }
 poly(c,p.road,ls.concat(rs));
 // The rows visibly accelerate and get wider toward the bottom.
 const distance=t*1.2,first=Math.floor(distance),frac=distance-first;
 for(let i=0;i<19;i++){
  const u=(i+frac)/18;if(u>1.05)continue;const z=first-i,y=pos(u),x=mid(u),w=half(u),s=.08+u*u*.86;
  if(kind===1){
   line(c,"#202e367a",Math.max(.4,s*1.4),x-w+1,y,x+w-1,y);
   for(const side of [-1,1]){line(c,p.edge,Math.max(.7,s*2),x+side*w,y-1,x+side*w,y-23*s);line(c,p.edge,Math.max(.6,s*1.2),x+side*w,y-23*s,mid(Math.min(1,u+.053))+side*half(Math.min(1,u+.053)),pos(Math.min(1,u+.053))-23*(.08+(u+.053)**2*.86));}
   for(const side of [-1,1]){const xx=x+side*(w+14+hash(z*3+side)*66*u);line(c,"#6b8d9430",1,xx-10*s,y,xx+10*s,y-2*s);}
  }else if(kind===2){
   line(c,"#25282f99",Math.max(.5,s*1.1),x-w,y,x+w,y);
   line(c,"#72705d35",Math.max(.6,s),x+((Math.abs(z%2))-.5)*w,y,x+((i%2)-.5)*w,pos(Math.min(1.05,u+.052)));
  }else{
   for(const side of [-1,1])for(let j=0;j<2;j++){const xx=x+side*(w+3+s*(8+hash(z*21+j+side)*36));ellipse(c,xx,y,2+s*(1+hash(z+j)*4),Math.max(.5,s*1.3),"#52634c4a");}
  }
  // Secondary layers of vegetation/rock and moving surface detail outside the path.
  for(const side of [-1,1]){
   const edge=x+side*(w+10+s*47),xx=edge+side*hash(z*37+side)*s*135;
   if(kind!==1&&z%2===0)tree(c,xx,y,s*(.76+hash(z*29+side)*.43),z*13+side*91,p);
   if(kind===1){for(let j=0;j<3;j++){const wx=x+side*(w+6+hash(z*21+j+side)*s*124);line(c,"#789aa23b",Math.max(.55,s*.75),wx,y,wx+side*(9+hash(z+j)*21)*s,y);}}
   else{for(let j=0;j<4;j++){const xx=x+side*(w+8+hash(z*13+j+side)*s*118);line(c,"#6c83743a",Math.max(.4,s*.62),xx,y,xx+(hash(z+j)-.5)*5*s,y-3*s);}}
  }
  if(((z%3)+3)%3===0){
   for(const side of [-1,1]){
    const xx=x+side*(w+9+s*(24+hash(z*5+side)*39));
    if(kind!==1||u<.32||hash(z+side)>.60)tree(c,xx,y,s, z+side*29,p);
    else ellipse(c,xx,y,17*s,7*s,"#283842");
   }
  }
  if(((z%3)+3)%3===1&&(kind!==0||hash(z)>.46))for(const side of [-1,1])lantern(c,x+side*(w+5*s+2),y,s,p);
 }
 if(kind===2&&houseReveal>0){
  // A fixed destination emerges through the mist, not another repeating obstacle.
  c.save();c.globalAlpha*=smooth(houseReveal);
  house(c,W*.68-30*houseReveal,horizon+15+20*houseReveal,.38+.42*houseReveal,p);c.restore();
 }
}
const buffer=document.createElement('canvas');
function draw(c,W,H,travel,location,t){
 const l=Math.min(2,Math.max(0,location)),a=Math.floor(l),b=Math.min(2,a+1),mix=smooth(l-a);
 c.save();scene(c,W,H,travel,a,a===2?1:0);
 if(mix>0&&b!==a){if(buffer.width!==W||buffer.height!==H){buffer.width=W;buffer.height=H;}const bc=buffer.getContext('2d');scene(bc,W,H,travel,b,b===2?mix:0);c.globalAlpha=mix;c.drawImage(buffer,0,0);c.globalAlpha=1;}
 // Vignette and veiling mist keep the stage background behind the bullets.
 let fog=c.createLinearGradient(0,0,0,H);fog.addColorStop(0,"#10132722");fog.addColorStop(.43,"#13182816");fog.addColorStop(1,"#0d112645");c.fillStyle=fog;c.fillRect(0,0,W,H);
 const v=c.createRadialGradient(W*.5,H*.48,W*.14,W*.5,H*.48,H*.7);v.addColorStop(0,"#090f1c00");v.addColorStop(1,"#090f1c9a");c.fillStyle=v;c.fillRect(0,0,W,H);
 c.restore();
}
function ring(c,x,y,t,strength,role,spell=false){
 if(strength<.015)return;
 const boss=role==="boss", radius=boss?(spell?48:39):lerp(35,24,strength), color=boss?(spell?"#e7a0f4":"#a6d8ff"):"#ffdfcd";
 if(window.BULLET_ART?.seal(c,x,y,radius*1.13,t*(boss?.19:-.64),boss?(spell?"spell":"boss"):"focus",color,(boss?.5:.62)*strength))return;
 c.save();c.translate(x,y);c.rotate(t*(boss?.19:-.64));c.strokeStyle=color;c.fillStyle=color;c.lineWidth=boss?1.05:.8;
 c.globalAlpha=(boss?.39:.58)*strength;
 for(const r of [radius,radius-5]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();}
 c.globalAlpha=(boss?.25:.43)*strength;c.beginPath();
 for(let j=0;j<12;j++){const a=j*TAU/12;const r1=j%3===0?radius-12:radius-8;c.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);c.lineTo(Math.cos(a)*(radius-1),Math.sin(a)*(radius-1));}c.stroke();
 c.globalAlpha=(boss?.25:.26)*strength;
 const corners=boss?8:4;c.beginPath();for(let j=0;j<corners;j++){const a=j*TAU/corners+Math.PI/corners,x=Math.cos(a)*(radius-8),y=Math.sin(a)*(radius-8);j?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();
 c.rotate(-t*(boss?.37:-.94));c.globalAlpha=(boss?.42:.43)*strength;c.setLineDash([boss?5:2,boss?6:5]);c.beginPath();c.arc(0,0,radius+4,0,TAU);c.stroke();c.restore();
}
window.SCENERY=Object.freeze({draw,ring});
})();
