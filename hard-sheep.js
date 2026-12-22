/* Independent Hard mid-boss: wool, moving constellations and interwoven corridors.
   Each pattern is authored for Hard. No global count or speed multiplier. */
(()=>{
"use strict";
const TAU=Math.PI*2,D=Math.PI/2,cl=(n,l,h)=>Math.min(h,Math.max(l,n)),mix=(a,b,t)=>a+(b-a)*t;
const defs={
 sheep1:{label:"迷える子羊？ Hard 通常1 / 糸巻きの往還",hp:380,time:34},
 wool:{label:"迷える子羊？ Hard スペル1",name:"毛糸符「結び目はほどけない」",hp:570,time:44},
 sheep2:{label:"迷える子羊？ Hard 通常2 / 転がる星車",hp:410,time:36},
 pasture:{label:"迷える子羊？ Hard スペル2",name:"夢羊「柵越しの数え歌」",hp:640,time:49},
 sheepFold:{label:"迷える子羊？ Hard 通常3 / 羊列の足踏み",hp:440,time:45},
 sheepLoom:{label:"迷える子羊？ Hard ラストスペル",name:"縫界「逃げ道まで縫い閉じて」",hp:980,time:70}
};
const phase=p=>defs[p?.key]?{...p,...defs[p.key],hp:Math.round(p.hp*(p.name?1.18:1.10)/10)*10,time:Math.max(p.time,defs[p.key].time),key:"hard_"+p.key,baseKey:p.key,hardSheep:true}:p;
const C={gold:"#ffd69b",lav:"#dfbbff",blue:"#b3e5ff",sea:"#a2f2d9",pink:"#ffb3c8",night:"#b5b4ff"};
const fireBullet=(S,x,y,a,v,c,r=5,kind="wool",o={})=>S.shot(x,y,a,v,c,r,{kind,hardSheepShot:true,...o});
function every(S,k,iv,f,start=.36){
 const v=S.mem[k]??={at:start,n:0};
 if(S.t+1e-7<v.at)return;
 f(v.n++);v.at+=iv;
}
const aim=(S,x,y)=>Math.atan2(S.player.y-y,S.player.x-x);
const late=S=>S.maxHp>0&&S.hp<S.maxHp*.48;
const follow=(b,N,x,y)=>{b.vx=(x-b.x)/N.dt;b.vy=(y-b.y)/N.dt;};
const stage={
 sheep1(S){
  // Paired balls of yarn drift diagonally downwards and unwind as two ribbons.
  // The other ball leaves from the opposite side on the next beat.
  every(S,"twirl",1.22,n=>{
   const sign=n%2===0?1:-1,cx=S.W*(sign>0?.24:.76),cy=-17;
   for(let j=0;j<24;j++){
    const thread=j%2?1:-1,u=Math.floor(j/2)/12*TAU+.18*thread;
    const col=thread===1?C.gold:C.lav;
    fireBullet(S,cx,cy,D,105,col,4.8,"wool",{life:5.8,keep:true,update(o,N){
     const t=o.age,cy0=cy+t*108,cx0=cx+sign*(68*t+29*Math.sin(t*1.6));
     const a=u+sign*thread*Math.min(1.4,t)*1.42,rr=13+Math.min(.84,t)*32;
     let x=cx0+Math.cos(a)*rr,y=cy0+Math.sin(a)*rr*.74;
     if(t>1.4){const z=t-1.4;x+=Math.cos(a+sign*.45)*31*z;y+=22*z;}
     follow(o,N,x,y);
    }});
   }
  });
  every(S,"reelPin",.84,n=>{
   const b=S.boss,a=aim(S,b.x,b.y)+(n%2?-.14:.14);
   for(let j=-2;j<=2;j++)fireBullet(S,b.x,b.y,a+j*.17,152+Math.abs(j)*8,j%2?C.sea:C.blue,5.1,"routeGem");
  },.75);
 },
 wool(S){
  // Every knot is an entire bow/lemniscate, two colours joined at the waist.
  // The two independent bows cross each other and then leave the field.
  every(S,"bows",late(S)?1.42:1.69,n=>{
   const flip=n%2?1:-1;
   for(const side of [-1,1]){
    const cx=S.W/2+side*88,cy=side===flip?-15:-58,heading=D+side*.23;
    for(let i=0;i<38;i++){
     const a=i*TAU/38,xx=56*Math.sin(a),yy=38*Math.sin(a)*Math.cos(a);
     const col=i<19?(side<0?C.lav:C.blue):(side<0?C.pink:C.sea);
     fireBullet(S,cx+xx*.38,cy+yy*.38,heading,108,col,4.75,"wool",{life:5.6,keep:true,update(o,N){
      const t=o.age,q=cl(t/.6,0,1),scale=.38+.62*q;
      const angle=side*(t*.40+.17)+flip*.17,c=Math.cos(angle),s=Math.sin(angle);
      follow(o,N,cx+Math.cos(heading)*115*t+(xx*c-yy*s)*scale,cy+Math.sin(heading)*115*t+(xx*s+yy*c)*scale);
     }});
    }
    S.mem.knotCues??=[];S.mem.knotCues.push({x:cx,y:cy+37,t:S.t,side});
   }
  });
  every(S,"loose",1.18,n=>{
   const b=S.boss,a=aim(S,b.x,b.y);
   // Two loose thread-ends flank the aimed path; do not fire through its centre.
   for(const side of [-1,1])for(let j=0;j<4;j++)
    fireBullet(S,b.x+side*12,b.y-5,a+side*(.24+j*.095),late(S)?169:149,side<0?C.gold:C.blue,4.7,"routeGem",{curve:side*.15});
  },.91);
  S.mem.knotCues=(S.mem.knotCues??[]).filter(o=>S.t-o.t<.8);
 },
 sheep2(S){
  // A wheel enters from each alternate edge, rolls down, turns in a smooth arc,
  // and leaves intact. Its spokes shine outwards at regular points on the path.
  every(S,"wheel",1.34,n=>{
   const d=n%2===0?1:-1,ox=d>0?-22:S.W+22,oy=73+(n%3)*26;
   const v=128,vert=77;
   for(let j=0;j<20;j++){
    const a=j*TAU/20;
    fireBullet(S,ox,oy,d>0?0:Math.PI,v,j%2?C.blue:C.gold,5.05,"star",{life:4.6,keep:true,update(o,N){
     const z=o.age,cx=ox+d*v*z,cy=oy+vert*z+18*Math.sin(z*2.4),theta=a+d*z*2.05;
     follow(o,N,cx+Math.cos(theta)*31,cy+Math.sin(theta)*31);
     if(j===0&&(o.next==null||z>=o.next)&&cx>22&&cx<N.W-22){
      o.next=z+.58;
      for(let k=0;k<5;k++)fireBullet(N,cx,cy,D+d*(.26+k*.15),115+k*9,C.pink,4.8,"routeMoon",{curve:d*.15});
     }
    }});
   }
  });
  every(S,"rainStar",1.3,n=>{
   const b=S.boss,a=aim(S,b.x,b.y);
   for(const side of [-1,1])for(let k=0;k<3;k++)fireBullet(S,b.x,b.y,a+side*(.1+k*.18),165+k*12,side<0?C.lav:C.sea,5.1,"star");
  },1.12);
 },
 pasture(S){
  // The stars are actual outlines of five pointed constellations. Their flock
  // migrates between gaps in the golden fence, not a flat increase in density.
  every(S,"flock",late(S)?1.02:1.25,n=>{
   const hole=[.28,.50,.72,.50][n%4],centers=[.09,.29,.50,.71,.91],sign=n%2?1:-1;
   for(const u of centers){
    if(Math.abs(u-hole)<.14)continue;
    const origin=S.W*u,oy=-26-(n%2===0?Math.round(u*45):Math.round((1-u)*45));
    for(let k=0;k<10;k++)for(let j=0;j<2;j++){
     const th=k*TAU/10-D,th2=(k+1)*TAU/10-D,R=k%2===0?24:10,R2=k%2===0?10:24;
     const x=mix(Math.cos(th)*R,Math.cos(th2)*R2,j/2),y=mix(Math.sin(th)*R,Math.sin(th2)*R2,j/2);
     fireBullet(S,origin+x,oy+y,D,118,k%2?C.lav:C.blue,4.85,"star",{life:5.55,keep:true,update(o,N){
      const z=o.age,phi=sign*.62*z+n*.12,c=Math.cos(phi),s=Math.sin(phi);
      const xx=origin+29*Math.sin(z*1.74+n*.9)-29*Math.sin(n*.9);
      follow(o,N,xx+x*c-y*s,oy+(late(S)?132:119)*z+x*s+y*c);
     }});
    }
    fireBullet(S,origin,oy,D,119,C.gold,7.2,"sun",{life:5.5,keep:true,update(o,N){
     const z=o.age;follow(o,N,origin+29*Math.sin(z*1.74+n*.9)-29*Math.sin(n*.9),oy+(late(S)?132:119)*z);
    }});
   }
  });
  every(S,"fenceBeat",2.85,n=>{
   // Complete paired light rails from left/right. Their step is marked in the
   // margin while the warning appears. Lines extend beyond both boundaries.
   const direction=n%2?1:-1,slot=[.26,.5,.74,.5][n%4],pivot=S.W*slot;
   const angle=D+direction*.23,c=Math.cos(angle),s=Math.sin(angle);
   const length=1000;
   for(const side of [-1,1]){
    const x=pivot+side*52,y=S.H*.48;
    S.laser(x-c*length,y-s*length,x+c*length,y+s*length,{color:side>0?C.gold:C.lav,width:8.5,warn:1.18,live:.68,fade:.24});
   }
   S.mem.fence={at:S.t,x:pivot};
  },1.1);
  every(S,"count",2.0,n=>{
   const b=S.boss,base=n*.31;
   for(let j=0;j<13;j++)fireBullet(S,b.x,b.y,base+j*TAU/13,102+((j+n)%2)*23,C.gold,5.1,"routeMoon");
  },1.6);
 },
 sheepFold(S){
  // Two herds of chevron-shaped hoofprints hop along preset lanes. The end
  // of every chevron is staggered; follow the alternation, not a random gap.
  every(S,"hoof",1.1,n=>{
   const gap=[.30,.48,.69,.48][n%4],sign=n%2?1:-1;
   for(const u of [.13,.32,.52,.72,.9]){
    if(Math.abs(u-gap)<.145)continue;
    const x=S.W*u,y=-31-15*((n+Math.floor(u*10))%3);
    const pts=[];
    for(const side of [-1,1])for(let j=0;j<5;j++)pts.push([side*(7+j*5),-j*8]);
    for(const [px,py] of pts){
     fireBullet(S,x+px,y+py,D,133,sign>0?C.gold:C.sea,5.1,"routeGem",{life:5.25,keep:true,update(o,N){
      const z=o.age,dx=sign*(33*Math.sin(z*1.2)+16*Math.sin(z*2.5));
      follow(o,N,x+px+dx,y+py+128*z+13*Math.sin(z*5));
     }});
    }
   }
  });
  every(S,"shepherd",1.54,n=>{
   const b=S.boss,a=aim(S,b.x,b.y),side=n%2?1:-1;
   for(let j=0;j<8;j++)fireBullet(S,b.x,b.y,a+side*(.11+j*.13),143+j%3*15,C.lav,4.9,"wool",{curve:side*.12});
  },.8);
 },
 sheepLoom(S){
  // Continuous warp and weft form a woven grid. The openings follow two
  // different, continuous functions, leaving a moving real intersection.
  // Both can be learned: horizontal opening cycles slowly, vertical faster.
  // No bullet is spawned on a player; all threads come in from beyond an edge.
  const severe=late(S),W=S.W,H=S.H;
  const spineX=(t,y)=>W*.50+W*.265*Math.sin(t*.89+(H-y)*.0058);
  const spineY=(t,x)=>H*.66+H*.14*Math.cos(t*.73+(x-W/2)*.009);
  const xgap=severe?34:42,ygap=severe?35:46;
  every(S,"warp",severe?.51:.65,n=>{
   const t0=S.t,base=spineX(t0,-16),spacing=15.5,v=severe?159:144;
   const delta=n%2?spacing*.45:0;
   for(const side of [-1,1])for(let j=0;j<16;j++){
    const dx=side*(xgap+delta+j*spacing);
    fireBullet(S,base+dx,-16,D,v,n%2?C.blue:C.lav,4.9,"wool",{keep:true,life:4.2,update(o,N){
     const y=-16+v*o.age;follow(o,N,spineX(t0+o.age,y)+dx,y);
    }});
   }
  },.32);
  every(S,"weft",severe?1.02:1.31,n=>{
   const side=n%2?1:-1,t0=S.t,ox=side>0?-17:W+17,base=spineY(t0,ox),v=severe?154:139;
   for(const vert of [-1,1])for(let j=0;j<16;j++){
    const dy=vert*(ygap+j*17+(n%2?7:0));
    fireBullet(S,ox,base+dy,side>0?0:Math.PI,v,side>0?C.gold:C.pink,4.9,"paper",{keep:true,life:3.7,update(o,N){
     const x=ox+side*v*o.age;follow(o,N,x,spineY(t0+o.age,x)+dy);
    }});
   }
  },.98);
  // Soft fringe, tracing the same available corridor rather than filling it.
  // Display on the edge only: it communicates which opening is about to arrive.
  S.mem.loomGuide={x:spineX(S.t,-12),yl:spineY(S.t,-8),yr:spineY(S.t,W+8),xgap,ygap};
 }
};
function fire(key,S){const f=stage[key];if(f)f(S);}
function move(key,t,W,H){
 const pos={
  sheep1:[40,.83,90,12],
  wool:[26,.74,85,9],
  sheep2:[64,1.2,88,18],
  pasture:[34,.69,86,9],
  sheepFold:[53,.92,93,14],
  sheepLoom:[17,.61,83,7]
 }[key]??[30,.9,90,9];
 return {x:W/2+pos[0]*Math.sin(t*pos[1]),y:pos[2]+pos[3]*Math.sin(t*1.67),grip:3.5};
}
function layer(c,r,W,H){
 if(r.donePhase||r.intro>0)return;
 const m=r.mem,t=r.time;c.save();
 for(const o of m.knotCues??[]){
  const age=t-o.t;if(age>.8)continue;
  c.save();c.translate(o.x,o.y);c.globalAlpha=(1-age/.8)*.48;
  c.strokeStyle=o.side<0?C.lav:C.blue;c.lineWidth=1.1;c.setLineDash([4,6]);
  c.beginPath();
  for(let i=0;i<=80;i++){const a=i*TAU/80,x=56*Math.sin(a),y=38*Math.sin(a)*Math.cos(a);i?c.lineTo(x,y):c.moveTo(x,y);}
  c.stroke();c.restore();
 }
 if(m.fence&&t-m.fence.at<1.18){
  const f=m.fence;c.save();c.strokeStyle=C.gold;c.globalAlpha=.58*(1-(t-f.at)/1.18);c.lineWidth=1.4;c.beginPath();
  c.moveTo(f.x-52,12);c.lineTo(f.x+52,12);c.stroke();c.restore();
 }
 if(m.loomGuide){
  const g=m.loomGuide;c.globalAlpha=.35;c.lineWidth=1.5;c.strokeStyle=C.lav;c.beginPath();c.moveTo(g.x-g.xgap,10);c.lineTo(g.x+g.xgap,10);c.stroke();
  c.strokeStyle=C.gold;c.beginPath();c.moveTo(7,g.yl-g.ygap);c.lineTo(7,g.yl+g.ygap);c.moveTo(W-7,g.yr-g.ygap);c.lineTo(W-7,g.yr+g.ygap);c.stroke();
 }
 c.restore();
}
window.HARD_SHEEP=Object.freeze({phase,fire,move,layer,keys:Object.keys(stage)});
})();
