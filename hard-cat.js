/* Independent Hard cat spellbook: readable motifs, deterministic choreography. */
(()=>{
"use strict";
const TAU=Math.PI*2,D=Math.PI/2,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const C={red:"#ff8f9c",gold:"#ffdb8d",blue:"#9edcff",violet:"#d5b2ff",jade:"#a7efc9",rose:"#ffc0d1",white:"#e7f8ff"};
const spec={
 spin:{label:"吾輩 ハード通常1 / 双眸の輪",hp:550},
 mirror:{name:"鏡猫「逆映しの帰り路」",hp:735},
 bloom:{label:"吾輩 ハード通常2 / 開花の時差",hp:590},
 tails:{name:"猫又伝承「二尾に残る足音」",hp:820},
 fans:{label:"吾輩 ハード通常3 / 爪痕の往復",hp:610},
 canopy:{name:"梢符「風が梳く猫の昼下がり」",hp:825},
 paws:{label:"吾輩 ハード通常4 / 足跡の行方",hp:680},
 frost:{name:"冬芽「白銀に眠る花の約束」",time:60,hp:0,survive:true},
 square:{label:"吾輩 ハード通常5 / 格子の寝返り",hp:720},
 scales:{name:"鱗紋「六つ鱗、重ねて万華鏡」",hp:900},
 orbitCat:{name:"星猫「引力にほどける銀河」",hp:940},
 zipper:{label:"吾輩 ハード通常6 / 月影の織り目",hp:755}
};
function phase(p){if(!p||!spec[p.key])return p;const b=spec[p.key];const hp=p.key==="frost"?0:Math.round(p.hp*(p.name?1.18:1.10)/10)*10;return {...p,...b,hp,baseKey:p.key,hardCat:true,key:"hard_"+p.key,label:b.label??("吾輩 ハードスペル / "+b.name),name:b.name??""};}
function every(S,key,interval,fn,start=.45){const p=S.mem[key]??={n:0,at:start};if(S.t+1e-8>=p.at){fn(p.n++);p.at+=interval;}}
const aim=(S,x,y)=>Math.atan2(S.player.y-y,S.player.x-x);
const dot=(S,x,y,a,v,col,r=5,kind="routeGem",opts={})=>S.shot(x,y,a,v,col,r,{kind,hardCatAuthored:true,...opts});
const follow=(b,N,x,y)=>{b.vx=(x-b.x)/N.dt;b.vy=(y-b.y)/N.dt;};
const late=S=>S.maxHp>0?S.hp/S.maxHp<.5:S.t>30;
function ring(S,x,y,n,a,v,col,r=4.8,k="routeGem",o={}){for(let j=0;j<n;j++)dot(S,x,y,a+j*TAU/n,v,col,r,k,o);}
function fan(S,x,y,n,a,step,v,col,r=4.9,k="routeGem",o={}){for(let j=0;j<n;j++)dot(S,x,y,a+(j-(n-1)/2)*step,v,col,r,k,o);}
function fullLine(S,x,y,a,o){const q=1000;S.laser(x-q*Math.cos(a),y-q*Math.sin(a),x+q*Math.cos(a),y+q*Math.sin(a),o);}
function trace(S,x,y,a,points,v,col,k,r=4.9,life=6){const ux=Math.cos(a),uy=Math.sin(a),nx=-uy,ny=ux;for(const [u,w] of points)dot(S,x+u*nx+w*ux,y+u*ny+w*uy,a,v,col,r,k,{life});}
const funcs={
 spin(S){
  // Odd eyes: one orbit opens clockwise and the other unwinds counter-clockwise,
  // with a repeating three-beat high-speed central slit.
  const b=S.boss;
  every(S,"eyes",.78,n=>{
   for(const side of [-1,1]){
    const x=b.x+side*32,y=b.y+9,base=n*.25*side;
    for(let j=0;j<13;j++){
     const a=base+j*TAU/13;
     dot(S,x,y,a,102,side<0?C.red:C.gold,5.1,"routeGem",{life:5.9,update(o,N){
      const t=o.age,ang=a+side*1.30*Math.min(t,.87),rad=10+t*105+Math.max(0,t-.87)*24;
      follow(o,N,x+Math.cos(ang)*rad,y+Math.sin(ang)*rad);
     }});
    }
   }
  });
  every(S,"glint",2.34,n=>{
   const a=aim(S,b.x,b.y),side=n%2?-1:1;
   fan(S,b.x,b.y,7,a+side*.21,.17,181,C.white,5.5,"relicBell");
  },1.13);
 },
 mirror(S){
  // Two tilted mirrors move between fixed positions each cycle. A jade path
  // transmits through the first, then the reflected gold ray returns downward.
  const b=S.boss;
  every(S,"planes",late(S)?1.20:1.45,n=>{
   const flip=n%2?1:-1,y1=157+(n%3)*15,y2=298-(n%3)*10,slope=.29*flip;
   S.mem.mirrorPlanes??=[];S.mem.mirrorPlanes.push({y1,y2,slope,at:S.t});
   const x=b.x,y=b.y,a=aim(S,x,y);
   for(let j=-6;j<=6;j++){
    const ang=D+j*.14+Math.sin(n*.5)*.23;
    dot(S,x,y,ang,145,C.jade,4.9,"paper",{life:7.2,update(o,N){
     const f=o.y-y1-slope*(o.x-N.W/2);
     if(!o.first&&f>=0){
      o.first=true;o.color=C.blue;
      const ar=Math.atan2(o.vy,o.vx),aa=2*Math.atan(slope)-ar;
      dot(N,o.x,o.y,aa,116,C.gold,5.2,"paper",{life:7,update(q,M){
       // gold reflections telegraph the return, then re-enter from the upper edge.
       if(q.y<-q.r&&q.vy<0&&q.x>=0&&q.x<=M.W){q.dead=true;dot(M,q.x,M.H+q.r,Math.atan2(q.vy,q.vx),141,C.gold,5.2,"paper",{life:5.5,hardMirrorReturn:true,update(o,N){if(o.y<-o.r)o.dead=true;}});}
      }});
     }
     if(o.first&&!o.second&&o.y>=y2+slope*(N.W/2-o.x)){
      o.second=true;o.vx=-o.vx;o.color=C.violet;
     }
    }});
   }
   if(n%2)fan(S,b.x,b.y,7,a,.15,185,C.rose,5.2,"mirror");
  });
  S.mem.mirrorPlanes=(S.mem.mirrorPlanes??[]).filter(x=>S.t-x.at<3.8);
 },
 bloom(S){
  // Flower cores form a staggered row, freeze and flower into alternating
  // wind directions. Fast narrow shots demand a late lane switch.
  const b=S.boss;
  every(S,"buds",1.6,n=>{
   const slots=n%2?[62,156,250,344]:[36,129,222,315],side=n%2?-1:1;
   for(let j=0;j<4;j++){
    const x=slots[j],hold=1.0+.12*j,open=hold+.65;
    dot(S,x,-13,D+side*.13,140,j%2?C.rose:C.jade,9.2,"routeDream",{hitR:6.7,life:3.5,update(o,N){
     const t=o.age;if(t>=open&&!o.dead){o.dead=true;ring(N,o.x,o.y,15,n*.2+j*.11,117+(j%2)*21,j%2?C.rose:C.jade,5,"petal",{curve:side*.19});return;}
     if(t>=hold)o.vx=o.vy=0;o.dreamHold=t>=hold?cl((t-hold)/.65,0,1):0;
    }});
   }
  });
  every(S,"nectar",1.05,n=>fan(S,b.x,b.y,9,D+Math.sin(n*.83)*.54,.14,171,C.gold,4.9,"routeGem"),.9);
 },
 tails(S){
  // Each wave's two tails chase one recorded position; the second follows a
  // different trail, creating braided lanes with a deliberate 0.7s echo.
  const b=S.boss;
  every(S,"tailbraid",2.05,n=>{
   const x=b.x,y=b.y,a=aim(S,x,y),vx=Math.cos(a),vy=Math.sin(a),nx=-vy,ny=vx;
   const hot=late(S)?1.13:1;
   for(const side of [-1,1])for(let j=0;j<22;j++){
    const delay=(side<0?0:.67)+j*.043;
    dot(S,x,y,a,0,side<0?C.red:C.violet,5,"relicGhost",{life:6.3,keep:true,harmless:true,active:false,update(o,N){
     const z=o.age-delay;if(z<0){o.vx=o.vy=0;return;}
     o.harmless=false;o.active=true;
     const w=side*(19+43*Math.sin(z*3.4+j*.18))*cl(z/.35,0,1),d=z*148*hot;
     follow(o,N,x+vx*d+nx*w,y+vy*d+ny*w);
    }});
   }
  });
  every(S,"backtrail",1.98,n=>{
   const d=n%2?1:-1,x=d>0?-15:S.W+15;
   for(let j=0;j<10;j++)for(let k=0;k<2;k++){
    const y=86+j*32-k*13,angle=d>0?.23+k*.13:Math.PI-.23-k*.13;
    dot(S,x,y,angle,132+k*23,k?C.rose:C.gold,5.1,"paper",{curve:d*.18});
   }
  },1.65);
 },
 fans(S){
  // Scored crescents arrive from the sides. They bend toward the lower field
  // at a marked angle rather than tracking; cross their cut before the next.
  every(S,"claws",1.20,n=>{
   const side=n%2?1:-1,ox=side>0?-16:S.W+16,oy=86+(n%4)*47,a=side>0?.29:Math.PI-.29;
   const pts=[];for(let j=0;j<13;j++){const p=-1.13+j*2.26/12;pts.push([Math.sin(p)*57,Math.cos(p)*31]);}
   for(const [u,w] of pts){
    const x=ox+Math.cos(a)*w-Math.sin(a)*u,y=oy+Math.sin(a)*w+Math.cos(a)*u;
    dot(S,x,y,a,159,side>0?C.red:C.gold,5.5,"hardKnife",{keep:true,life:4.8,update(o){if(!o.bent&&o.age>=.91){o.bent=true;o.curve=side*.65;}if(o.age>1.62)o.curve=0;}});
   }
  });
  const b=S.boss;every(S,"clawbell",1.65,n=>fan(S,b.x,b.y,7,aim(S,b.x,b.y),.21,142,C.jade,5,"routeBell"),1.25);
 },
 canopy(S){
  // Five sunlight shafts shift through known openings. Leaf stream origins
  // remain on branches and bend sideways into the previous opening.
  every(S,"canopylight",3.65,n=>{
   const side=n%2?1:-1,xs=[19,109,199,289,379];
   for(let j=0;j<5;j++)fullLine(S,xs[j]+side*12,0,D+side*.12,{color:C.gold,width:14,warn:1.1+j*.09,live:1.05,fade:.42});
   S.mem.canopyWind={side,at:S.t};
  });
  every(S,"leafdrift",.43,n=>{
   const s=Math.floor(n/5)%2?1:-1;
   for(let j=0;j<11;j++){
    const x=17+j*35+((n%3)-1)*11;
    dot(S,x,-12,D+s*.24,106+j%3*11,j%2?C.jade:"#8cdb9b",5.2,"leaf",{life:6.2,update(o){
     if(!o.turned&&o.age>1.23){o.turned=true;o.curve=-s*.48;}
     if(o.age>2.05)o.curve=s*.12;
    }});
   }
  });
  const b=S.boss;every(S,"branchfall",1.88,n=>{
   ring(S,b.x,b.y,18,n*.17,116,C.rose,5.1,"petal");
   // Leaf whorls drop from two branches, opening sideways beneath the sunbeams.
   for(const d of [-1,1])fan(S,S.W/2+d*112,34,7,D+d*.20,.17,151,C.jade,5.2,"leaf",{curve:d*.13});
  },.9);
 },
 paws(S){
  // Alternating side and descending paw impressions, pads travel as a whole.
  const points=[[0,6],[-20,-9],[-8,-20],[8,-20],[20,-9]];
  every(S,"padtracks",.82,n=>{
   const route=n%4,side=n%2?1:-1,x=route<2?(side>0?-23:S.W+23):S.W*(route===2?.28:.72),y=route<2?115+(n%3)*86:-23,a=route<2?(side>0?.31:Math.PI-.31):D+side*.18;
   for(let j=0;j<points.length;j++){const [u,w]=points[j],c=route<2?C.rose:C.blue;
    const r=j===0?9.1:5.5;
    dot(S,x-Math.sin(a)*u+Math.cos(a)*w,y+Math.cos(a)*u+Math.sin(a)*w,a,150,c,r,"paw",{hitR:r*.88,life:5.6,keep:true});
   }
  });
  const b=S.boss;every(S,"pawprint",1.6,n=>{
   const a=aim(S,b.x,b.y);for(let j=-2;j<=2;j++)trace(S,b.x,b.y,a+j*.34,[[0,0],[-9,-13],[9,-13]],127,C.gold,"routeBell",5.2);
  },.7);
 },
 frost(S){
  // Frost buds crack one by one in alternating quadrants; warm spring petals
  // emerge from the same branches later. Every bud pauses before flowering.
  const q=cl(S.t/60,0,1);
  every(S,"winterbuds",lerp(2.15,1.52,q),n=>{
   const side=n%2?1:-1,cold=q<.47;
   const slots=n%2?[42,161,282]:[104,223,342];
   for(let j=0;j<3;j++){
    const x=slots[j],hold=.87+j*.20,open=hold+.95,v=108+j*9;
    dot(S,x,-12,D+side*.24,v,cold?C.white:C.rose,9.5,"routeDream",{hitR:7.3,life:4.2,update(o,N){
     if(o.age>=open&&!o.dead){
      o.dead=true;const c=cold?C.blue:[C.rose,C.gold,C.jade][(j+n)%3];
      for(let k=0;k<12;k++){const aa=k*TAU/12+n*.23+j*.14;dot(N,o.x,o.y,aa,82+q*36,c,3.65,cold?"frostSnow":"frostPetal",{life:6.4,curve:side*.16,hitR:3.65});}
      return;
     }if(o.age>=hold){o.vx=o.vy=0;o.dreamHold=cl((o.age-hold)/.95,0,1);}
    }});
   }
  });
  every(S,"thaw",lerp(1.66,1.12,q),n=>{
   const side=n%2?1:-1,x=side>0?-15:S.W+15;
   // Alternating wind and staggered tails of petals weave a passage along the floor.
   for(let j=0;j<11;j++)for(let k=0;k<(q>.48?2:1);k++){
    const y=72+j*34+k*12;
    dot(S,x,y,side>0?.22+k*.11:Math.PI-.22-k*.11,105+q*33+k*18,q<.47?C.blue:k?C.rose:C.jade,5.1,k?"petal":"leaf",{curve:-side*.13,life:6.4});
   }
  },1.45);
  every(S,"deepBud",lerp(2.85,1.94,q),n=>{
   const x=S.W*[.23,.50,.77,.50][n%4],hold=1.63,open=hold+.70;
   dot(S,x,-14,D,148,q<.48?C.white:C.gold,10,"routeDream",{hitR:7,life:4.4,update(o,N){
    if(o.age>=open&&!o.dead){o.dead=true;
     for(let k=0;k<19;k++)dot(N,o.x,o.y,k*TAU/19+n*.19,100+q*36,k%2?C.rose:q<.48?C.blue:C.gold,3.9,q<.48?"frostSnow":"frostPetal",{hitR:3.9,life:4.7});
    }else if(o.age>=hold){o.vx=o.vy=0;o.dreamHold=cl((o.age-hold)/.70,0,1);}
   }});
  },2.8);
 },
 square(S){
  // Four diamond vertices carry a woven fence; the entire geometry rotates
  // by quarter turn, then continues out, not a Normal rotating square.
  const b=S.boss;
  every(S,"lattice",1.26,n=>{
   const x=b.x,y=b.y,dir=n%2?1:-1,offset=n*.20;
   for(let side=0;side<4;side++)for(let j=0;j<6;j++){
    const u=j/6,a0=side*TAU/4+offset,a1=(side+1)*TAU/4+offset,
      px=lerp(Math.cos(a0),Math.cos(a1),u),py=lerp(Math.sin(a0),Math.sin(a1),u);
    dot(S,x+px*15,y+py*15,Math.atan2(py,px),106,dir>0?C.blue:C.rose,4.9,"zipperTooth",{life:6.7,update(o,N){
     const z=o.age,rr=15+z*125,tt=dir*(Math.PI/4)*cl((z-.52)/.65,0,1);
     follow(o,N,x+(px*Math.cos(tt)-py*Math.sin(tt))*rr,y+(px*Math.sin(tt)+py*Math.cos(tt))*rr);
    }});
   }
  });
  every(S,"latticekey",2.35,n=>{
   const side=n%2?1:-1;fan(S,b.x,b.y,11,D+side*.42,.14,169,C.gold,4.9,"paper");
  },1.03);
 },
 scales(S){
  // Three equilateral frames expand at different speeds. The blue one rotates
  // 60 degrees, making a brief six-scale rosette before opening into two lanes.
  const b=S.boss;
  every(S,"scaleFrames",late(S)?1.71:2.13,n=>{
   const x=b.x,y=b.y;
   for(let k=0;k<3;k++){
    const rot=n*.18+k*Math.PI/3,vel=[100,134,166][k],delay=[0,.32,.79][k];
    for(let side=0;side<3;side++)for(let j=0;j<8;j++){
     const f=j/8,a=rot+side*TAU/3,aa=a+TAU/3,px=lerp(Math.cos(a),Math.cos(aa),f),py=lerp(Math.sin(a),Math.sin(aa),f);
     dot(S,x+px*10,y+py*10,0,0,[C.gold,C.jade,C.violet][k],4.9,"routeGem",{life:6.5,keep:true,active:false,harmless:true,update(o,N){
      const z=o.age-delay;if(z<0){o.vx=o.vy=0;return;}
      o.active=true;o.harmless=false;
      const rr=10+vel*z,q=(k===1?-1:1)*.55*cl(z/1.5,0,1);
      follow(o,N,x+(px*Math.cos(q)-py*Math.sin(q))*rr,y+(px*Math.sin(q)+py*Math.cos(q))*rr);
     }});
    }
   }
  });
  every(S,"scaleball",2.35,n=>fan(S,b.x,b.y,9,aim(S,b.x,b.y),.14,190,C.white,5.3,"mirror"),1.32);
  every(S,"outerScales",3.5,n=>{
   const d=n%2?1:-1,x=d>0?-54:S.W+54,y=168+(n%3)*48,a=d>0?.08:Math.PI-.08;
   const pts=[];for(let side=0;side<3;side++)for(let j=0;j<9;j++){const t=j/9,u=side*TAU/3-D,v=u+TAU/3;pts.push([lerp(Math.cos(u),Math.cos(v),t)*54,lerp(Math.sin(u),Math.sin(v),t)*54]);}
   trace(S,x,y,a,pts,139,C.gold,"routeGem",4.9,5.5);
  },2.0);
 },
 orbitCat(S){
  // Paired orbital systems: fixed centres lock their orbit before tangential
  // release, while comet lines cross the vacated arc, with a predictable beat.
  every(S,"galaxies",late(S)?1.78:2.15,n=>{
   const centers=n%2?[S.W*.22,S.W*.78]:[S.W*.35,S.W*.65];
   for(let k=0;k<2;k++){
    const x=centers[k],y=115+(n%3)*38,dir=k?-1:1;
    for(let j=0;j<28;j++){
     const a=j*TAU/28+n*.27,hold=.83+(j%3)*.11,rr=20+j%3*11;
     dot(S,x+Math.cos(a)*rr,y+Math.sin(a)*rr,a,0,k?C.gold:C.blue,5.2,"orbitLight",{orbitLayer:k?"orbitAmber":"orbitBlue",life:5.9,update(o,N){
      const z=o.age,theta=a+dir*2.1*Math.min(z,hold);
      if(z<hold){const R=rr+z*30;follow(o,N,x+Math.cos(theta)*R,y+Math.sin(theta)*R);}
      else if(!o.departed){o.departed=true;const a2=theta+dir*D+.32;const v=140+j%3*16;o.vx=Math.cos(a2)*v;o.vy=Math.sin(a2)*v;}
     }});
    }
   }
  });
  const b=S.boss;every(S,"comets",1.48,n=>fan(S,b.x,b.y,11,D+Math.sin(n*.82)*.65,.15,178,C.rose,5.5,"star"),1.08);
  every(S,"orbitReturn",2.66,n=>{
   const d=n%2?1:-1,x=d>0?-17:S.W+17,y=249+58*Math.sin(n*.7);
   for(let j=0;j<15;j++){
    const a=d>0?.17:Math.PI-.17,v=155;
    dot(S,x,y+(j-7)*17,a,v,j%2?C.blue:C.gold,5.0,"orbitLight",{orbitLayer:j%2?"orbitBlue":"orbitAmber",curve:d*.16});
   }
  },1.7);
 },
 zipper(S){
  // Three successive shutters shift along the same travelling gap; alternating
  // horizontal stitches force the player to move instead of camping below.
  every(S,"shutters",1.57,n=>{
   const dir=n%2?1:-1,center=S.W*[.25,.42,.67,.75,.58,.33][n%6];
   for(let row=0;row<3;row++){
    const gap=cl(center+dir*row*18,62,S.W-62);
    for(let j=0;j<20;j++){
     const x=12+j*19;if(Math.abs(x-gap)<(row===2?40:45))continue;
     dot(S,x,-15-row*32,D,135+row*11,row%2?C.rose:C.blue,4.8,"zipperTooth",{life:6.4});
    }
   }
  });
  every(S,"crossseam",2.85,n=>{
   const dir=n%2?1:-1,x=dir>0?-13:S.W+13,y=153+(n%3)*49;
   for(let j=0;j<3;j++)fan(S,x,y+j*48,5,dir>0?.15:Math.PI-.15,.12,148,C.gold,5,"paper");
  },1.05);
 }
};
function fire(key,S){const f=funcs[key];if(!f)throw Error("Unknown Hard cat attack "+key);f(S);}
function move(key,t,W,H){
 const anchor=["mirror","canopy","frost","scales","orbitCat","zipper","square"].includes(key);
 const x=W/2+(anchor?Math.sin(t*.70)*15:Math.sin(t*.91)*64);
 return {x,y:(key==="orbitCat"?115:87)+Math.sin(t*1.36)*(anchor?4:12),grip:anchor?3.9:3.3};
}
function layer(c,r,W,H){
 if(r.donePhase||r.intro>0)return;
 const key=r.step.baseKey,t=r.time,m=r.mem;c.save();
 if(key==="mirror"){
  for(const p of m.mirrorPlanes??[]){
   const age=t-p.at;if(age<0||age>3.8)continue;
   c.globalAlpha=.49*(1-age/3.8);c.strokeStyle=C.jade;c.lineWidth=1.4;
   for(const [yy,s] of [[p.y1,p.slope],[p.y2,-p.slope]]){c.setLineDash([6,4]);c.beginPath();c.moveTo(0,yy-s*W/2);c.lineTo(W,yy+s*W/2);c.stroke();}
  }
 }else if(key==="frost"){
  const q=cl(t/60,0,1);c.globalAlpha=.13;c.fillStyle=q<.47?"#7fd5ff":"#fcca96";c.fillRect(0,0,W,H);
  for(let j=0;j<12;j++){const a=j*TAU/12+t*.08;c.strokeStyle=q<.47?C.blue:C.rose;c.lineWidth=1.25;c.beginPath();c.moveTo(W/2+Math.cos(a)*180,H/2+Math.sin(a)*220);c.lineTo(W/2+Math.cos(a)*240,H/2+Math.sin(a)*280);c.stroke();}
 }else if(key==="canopy"){
  c.globalAlpha=.18;c.fillStyle="#2d884a";for(let j=0;j<12;j++){c.beginPath();c.ellipse(12+j*34,10+6*Math.sin(t*.5+j),24,12,Math.sin(j),0,TAU);c.fill();}
 }else if(key==="orbitCat"){
  c.globalAlpha=.26;c.strokeStyle=C.blue;c.lineWidth=1;
  for(let i=0;i<3;i++){c.beginPath();c.ellipse(W/2,H*.40,102+i*35,42+i*20,t*.09+i*.32,0,TAU);c.stroke();}
 }
 c.restore();
}
window.HARD_CAT=Object.freeze({phase,fire,move,layer,keys:Object.keys(funcs)});
})();
