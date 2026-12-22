/* Post-incident duels. Ten authored spell cards, independent of the main story. */
(()=>{
"use strict";
const TAU=Math.PI*2,D=Math.PI/2,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const P=(bossKind,key,name,hp,time,extra={})=>Object.freeze({bonus:bossKind,bossKind,key,name,label:name,hp,time,...extra});
const phases=Object.freeze([
 P("sheep","bonusSpool","紡符「糸車は逆にも回る」",2800,49),
 P("sheep","bonusFlock","星牧「放牧された星座」",3050,51),
 P("sheep","bonusDream","眠符「夢から覚める順番」",3250,54),
 P("sheep","bonusHorn","角符「角と角のあわい」",3500,57),
 P("sheep","bonusWeave","織界「夜空を縫う最後の一針」",0,48,{survive:true}),
 P("cat","bonusFishing","釣符「浮きが沈むまで」",2900,50),
 P("cat","bonusMirror","鏡遺物「映り込みは倍返し」",3150,53),
 P("cat","bonusDoor","戸符「おかえりを言うのは誰」",3400,56),
 P("cat","bonusBook","栞符「閉じるにはまだ早い頁」",3650,59),
 P("cat","bonusCup","遺物「努力と報酬の杯」",4800,72,{survive:true})
]);
const chapters={
 sheepBonusIn:[
  ["sheep","おお、また来たのか？\nアイツなら今日はちゃんと編集してるぞ。"],
  ["player","異変が解決したのに、弾幕の気配がしたものでね。"],
  ["sheep","ボクだって休むときは休むんだぞ。\n……ただ、借りはそのままにしておけないな。"],
  ["player","言い訳のために練習してたってこと？"],
  ["sheep","失礼だな！　今日はアイツのためでも誰かのためでもない。\nボクの弾幕を、ボクのために見てもらうぞ！"],
  ["player","いいわ。借りは利子込みで返しなさい。"]
 ],
 sheepBonusOut:[
  ["sheep","……利子の計算、間違えたみたいだな。"],
  ["player","次からは現物で返してちょうだい。"],
  ["sheep","羊毛でいいか？　ボクのじゃないぞ！"]
 ],
 catBonusIn:[
  ["cat","なんじゃ、また来たのか。吾輩の動画なら昨日投稿したぞ。"],
  ["player","知ってるわ。異変の原因がなくても戦えるでしょう？"],
  ["cat","懲りぬ奴じゃな。今度は世界を救う大義名分もないぞ。"],
  ["player","あんたにも動画編集から逃げる口実はないものね。"],
  ["cat","……よかろう。今日は貸し物ではなく、吾輩の宝を使ってやる。\nただでは見せぬぞ。"],
  ["player","代金は弾幕払いでお願いね。"]
 ],
 catBonusOut:[
  ["cat","むう。宝の見物代を踏み倒しおったな。"],
  ["player","払ったわ。弾幕を全部見届けたでしょう？"],
  ["cat","ならば次は鑑賞料ではなく、再挑戦料を取ることにするか。"]
 ]
};
function every(S,key,interval,fn,start=.38){const q=S.mem[key]??={n:0,at:start};if(S.t+1e-7>=q.at){fn(q.n++);q.at+=interval;}}
const aim=(S,x,y)=>Math.atan2(S.player.y-y,S.player.x-x);
const emit=(S,x,y,a,v,color,r=4.55,kind="round",opt={})=>S.shot(x,y,a,v,color,r,{kind,bonusAuthored:true,...opt});
function ring(S,x,y,n,base,v,col,r=4.5,kind="round",opt={}){
 for(let j=0;j<n;j++)emit(S,x,y,base+j*TAU/n,v,col,r,kind,opt);
}
function fan(S,x,y,n,a,step,v,col,r=4.5,kind="round",opt={}){
 for(let j=0;j<n;j++)emit(S,x,y,a+(j-(n-1)/2)*step,v,col,r,kind,opt);
}
const palette=["#ffa6bf","#ffd291","#b6f2d7","#a7d3ff","#d8b4fa"];
// Analytic trajectories use the same collision integration as ordinary bullets.
function follow(b,N,x,y){b.vx=(x-b.x)/N.dt;b.vy=(y-b.y)/N.dt;}
const patterns={
 bonusSpool(S){
  const b=S.boss;
  every(S,"spool",.84,n=>{
   const dir=n%2?1:-1,ox=b.x,oy=b.y,base=n*.31,count=42;
   // Beads unwind as two interleaved ribbons, then shoot along the tangent.
   for(let j=0;j<count;j++){
    const side=j%2?1:-1,theta=base+Math.floor(j/2)*TAU/21+side*.065,hold=.78+(j%5)*.055;
    emit(S,ox+Math.cos(theta)*12,oy+Math.sin(theta)*12,theta,100,side>0?"#e6b8ff":"#b7e8ff",4.7,"wool",{life:5.7,
     update(b,N){const z=b.age;if(z<hold){const a=theta+dir*side*2.1*z,rr=12+78*z;follow(b,N,ox+Math.cos(a)*rr,oy+Math.sin(a)*rr);}
      else if(!b.unwound){b.unwound=true;const a=theta+dir*side*2.1*hold+dir*side*.54;b.vx=Math.cos(a)*168;b.vy=Math.sin(a)*168;}
     }});
   }
  });
  every(S,"pin",2.05,n=>{
   const a=aim(S,b.x,b.y);fan(S,b.x,b.y,9,a,.13,187,"#ffd29b",4.9,"routeGem");
   fan(S,b.x,b.y,8,a+.065,.13,136,"#e9c4ff",4.6,"wool");
  },1.20);
  // Two colour threads pass across the lower field, weaving a second bobbin.
  every(S,"crossThread",1.85,n=>{
   const d=n%2?1:-1,x=d>0?-15:S.W+15,y=210+(n%3)*43;
   for(let j=0;j<19;j++)for(const side of [-1,1]){
    const delay=j*.043,phase=j*.32;
    emit(S,x,y,d>0?0:Math.PI,145,side>0?"#ffd6f4":"#b2eaff",4.7,"wool",{keep:true,harmless:true,active:false,life:4.4,update(o,N){
     const z=o.age-delay;if(z<0){o.vx=o.vy=0;return;}
     o.harmless=false;o.active=true;follow(o,N,x+d*150*z,y+side*(23+15*Math.sin(z*5+phase)));
     if(z*150>S.W+30)o.dead=true;
    }});
   }
  },1.9);
 },
 bonusFlock(S){
  every(S,"constellations",.80,n=>{
   const gap=[115,192,269,192][n%4],side=n%2?-1:1;
   // Entire visible constellations snake down the sky; every star maintains its place.
   for(const base of [38,115,192,269,346]){
    if(Math.abs(base-gap)<49)continue;
    const phase=n*.91+base*.011,amp=33;
    for(let j=0;j<6;j++){
     const th=j*TAU/5-D,rr=j===5?0:17;
     emit(S,base+Math.cos(th)*rr,-18+Math.sin(th)*rr,D,115,j===5?"#ffe1a5":"#c3bbff",j===5?6.4:4.9,j===5?"sun":"star",{life:5.4,
      update(b,N){const z=b.age,cy=-18+143*z,cx=base+amp*Math.sin(z*2.1+phase)-amp*Math.sin(phase),a=th+side*z*1.12;follow(b,N,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}
     });
    }
   }
  });
  const b=S.boss;every(S,"starpaths",1.70,n=>{
   ring(S,b.x,b.y,20,n*.21,124,"#a6ddff",4.7,"star");
   ring(S,b.x,b.y,10,n*.21+.15,174,"#ffe1a5",5.2,"sun");
  },.75);
  // Flocks crossing the sky horizontally meet the falling constellations.
  every(S,"migrating",1.65,n=>{
   const d=n%2?1:-1,x=d>0?-35:S.W+35,y=245+(n%3)*48;
   for(let group=0;group<3;group++)for(let j=0;j<6;j++){
    const a=j*TAU/5-D,rr=j===5?0:17,ox=x-d*group*55;
    emit(S,ox+Math.cos(a)*rr,y+Math.sin(a)*rr,d>0?0:Math.PI,130,j===5?"#ffdca5":"#b6e7fb",j===5?6.4:4.9,j===5?"sun":"star",{keep:true,life:5.5,update(o,N){
     const z=o.age,theta=a+d*z*1.15,cx=ox+d*143*z,cy=y+36*Math.sin(z*1.6+group*.48);
     follow(o,N,cx+Math.cos(theta)*rr,cy+Math.sin(theta)*rr);
    }});
   }
  },1.15);
 },
 bonusDream(S){
  every(S,"sleepers",1.36,n=>{
   // Each pair stops on a different band and wakes in consecutive order.
   const src=n%2?[42,117,192,267,342]:[28,104,232,308,374];
   for(let j=0;j<src.length;j++){
    const x=src[j],y=-10,hold=.77+j*.105,burst=hold+.88;
    emit(S,x,y,D,130,"#d7b1fd",8.3,"routeDream",{hitR:6.3,life:3.8,
     update(b,N){if(b.age>=burst){b.dead=true;const a=aim(N,b.x,b.y);
      for(let k=0;k<22;k++)emit(N,b.x,b.y,a+k*TAU/22,k%2?168:117,k%2?"#f2c9ff":"#98d9ff",4.55,k%2?"wool":"routeMoon");
      return;}const v=b.age<hold?130:0;b.vx=0;b.vy=v;b.dreamHold=b.age>=hold?cl((b.age-hold)/(burst-hold),0,1):0;
     }});
   }
  });
  const b=S.boss;every(S,"dreamline",1.22,n=>fan(S,b.x,b.y,7,D+Math.sin(n*.9)*.83,.15,173,"#f6b5ce",4.3,"paper"),1.0);
  // Deep sleepers drift well past the first band before waking; their rings
  // overlap the shallow dream while giving a visible pause before the burst.
  every(S,"deepDream",2.65,n=>{
   const xs=n%2?[80,240]:[144,304];
   for(let j=0;j<2;j++){
    const x=xs[j],hold=1.74+j*.22,burst=hold+.66;
    emit(S,x,-15,D,150,"#f1c7ed",9.0,"routeDream",{hitR:6.4,life:4.5,update(o,N){
     if(o.age>=burst){o.dead=true;const angle=-D+(n%2?.11:-.11);
      for(let k=0;k<20;k++)emit(N,o.x,o.y,angle+k*TAU/20,k%2?166:112,k%2?"#ffd3aa":"#b9a9ff",4.8,k%2?"routeMoon":"wool");
      return;
     }
     o.vx=0;o.vy=o.age<hold?150:0;o.dreamHold=o.age>=hold?cl((o.age-hold)/.66,0,1):0;
    }});
   }
  },1.35);
 },
 bonusHorn(S){
  const b=S.boss;
  // Lock direction only at emission. Both curls travel as one aimed bouquet.
  every(S,"horns",.78,n=>{
   const cx=b.x,cy=b.y,a=aim(S,cx,cy),fx=Math.cos(a),fy=Math.sin(a),rx=fy,ry=-fx;
   const v=n%2?154:138,count=22;
   for(const side of [-1,1])for(let j=0;j<count;j++){
    const u=j/(count-1),theta=u*Math.PI*1.66,radius=38-29*u;
    const ox=side*(41-radius*Math.cos(theta)),oy=radius*Math.sin(theta)-12;
    const color=side<0?"#ffd19e":"#bbddff";
    const scale=.24;
    emit(S,cx+rx*ox*scale+fx*oy*scale,cy+ry*ox*scale+fy*oy*scale,a,v,color,4.7,"routeGem",{life:5.4,hornGroup:n,hornSide:side,hornAim:a,
     update(o,N){
      const z=o.age,q=cl(z/.38,0,1),s=.24+.76*q*q*(3-2*q);
      follow(o,N,cx+fx*(z*v+oy*s)+rx*ox*s,cy+fy*(z*v+oy*s)+ry*ox*s);
     }
    });
   }
  });
  // The supporting ornaments never use beams: curling, offset crescents enter
  // from alternating sides, with clear spaces between the two ribbons.
  every(S,"hornCrescent",1.34,n=>{
   const d=n%2?1:-1,cx=d>0?-25:S.W+25,cy=105+(n%4)*49;
   const angle=d>0?.19:Math.PI-.19,fx=Math.cos(angle),fy=Math.sin(angle),rx=fy,ry=-fx;
   for(const row of [0,1])for(let j=0;j<17;j++){
    const a=-1.22+j*2.44/16,rowOffset=row*20;
    const px=(44+row*12)*Math.sin(a),py=(25+row*12)*Math.cos(a)-rowOffset;
    const v=132+row*18,col=row?"#bcafff":"#9debdc";
    emit(S,cx+rx*px+fx*py,cy+ry*px+fy*py,angle,v,col,4.8,row?"wool":"routeGem",{keep:true,life:5.8,hornCrescent:true,
     update(o,N){
      const z=o.age,bend=d*.30*Math.sin(z*1.6),travel=z*v,wave=21*Math.sin(z*1.9);
      follow(o,N,cx+fx*(travel+py)+rx*(px+wave+bend*travel*.25),cy+fy*(travel+py)+ry*(px+wave+bend*travel*.25));
     }
    });
   }
  },1.05);
  // Small stars orbit outward along two opposed spirals between the horn bundles.
  every(S,"hornStars",1.15,n=>{
   const x=b.x,y=b.y,dir=n%2?1:-1;
   for(let j=0;j<24;j++){
    const a=j*TAU/24+n*.19,side=j%2?1:-1,col=side>0?"#ffda9e":"#b7e8ff",v=98+(j%2)*22;
    emit(S,x,y,a,v,col,5.1,"star",{life:5.7,hornStar:true,update(o,N){
     const z=o.age,theta=a+dir*side*.74*Math.min(z,1.15),rr=11+v*z;
     follow(o,N,x+Math.cos(theta)*rr,y+Math.sin(theta)*rr);
    }});
   }
  },.63);

 },
 bonusWeave(S){
  // Moving warp and weft: alternating curtains are threaded through one opening.
  const slots=[.22,.34,.50,.66,.78,.66,.50,.34],late=S.t>24;
  every(S,"warp",late?.65:.80,n=>{
   const center=S.W*slots[n%slots.length],d=n%2?1:-1,gap=late?27:34;
   for(let x=6;x<S.W;x+=late?13:15)if(Math.abs(x-center)>gap)
    emit(S,x,-12,D,late?156:135,n%2?"#c6b2fb":"#a6eaff",4.7,"wool");
   S.mem.weaveGuide={x:center,born:S.t};
  });
  every(S,"weft",late?1.55:1.95,n=>{
   const d=n%2?1:-1,center=235+83*Math.sin(n*.85),step=16;
   for(let y=36;y<S.H;y+=step)if(Math.abs(y-center)>(late?34:42))
    emit(S,d>0?-12:S.W+12,y,d>0?0:Math.PI,145,"#ffce85",4.25,"paper");
  },1.6);
  every(S,"stitch",2.45,n=>ring(S,S.boss.x,S.boss.y,24,n*.17,103,"#eac1ff",4.5,"star"),.8);
 },
 bonusFishing(S){
  const b=S.boss;
  every(S,"cast",1.75,n=>{
   const side=n%2?1:-1,ox=b.x,oy=b.y,tx=S.W*(side>0?.78:.22),ty=265+22*Math.sin(n*.8);
   // A visible hook made of bell beads arcs into the water, hesitates, and recoils.
   for(let j=0;j<18;j++){
    const k=j/17,theta=k*Math.PI*1.55-.45;
    emit(S,ox,oy,D,90,j%3?"#ffd38e":"#b6eaff",4.7,"routeBell",{life:5.5,keep:true,
     update(o,N){const t=o.age,cast=cl(t/1.38,0,1),returning=cl((t-1.82)/1.52,0,1);
      const z=cast*(1-returning),ease=z*z*(3-2*z),r=12+44*ease;
      const cx=mix(ox,tx,ease),cy=mix(oy,ty,ease)-Math.sin(Math.PI*z)*53;
      const x=cx+Math.cos(theta)*r*side,y=cy+Math.sin(theta)*r;follow(o,N,x,y);
      if(returning>=1){o.dead=true;}
     }});
   }
   S.mem.fishing={ox,oy,tx,ty,at:S.t};
   // Once the hook has reeled all the way back, its catch rains down in loose schools.
   const queue=S.mem.fishingCatch??=[],size=(S.hp<S.maxHp*.50||S.t>25)?5:4;
   for(let group=0;group<3;group++){
    const center=40+group*(S.W-80)/2+(S.rand()-.5)*55;
    for(let j=0;j<size;j++){
     const x=cl(center+(j-(size-1)/2)*14+(S.rand()-.5)*18,10,S.W-10),a=D+(S.rand()-.5)*.52;
     queue.push({x,at:S.t+3.34+group*.16+j*.11+S.rand()*.16,a,v:95+S.rand()*48,col:["#9fe0ff","#f9cf92","#bfeec5"][group]});
    }
   }
  });
  for(const fish of S.mem.fishingCatch??[]){if(fish.done||S.t<fish.at)continue;fish.done=true;
   emit(S,fish.x,-12,fish.a,fish.v,fish.col,5.1,"bonusFish",{life:6.4,curve:(fish.a-D)*.17});
  }S.mem.fishingCatch=(S.mem.fishingCatch??[]).filter(f=>!f.done);
  every(S,"ripples",2.4,n=>{
   const s=n%2?1:-1,x=S.W*(s>0?.78:.22),y=263;
   ring(S,x,y,22,n*.14,115,"#b6e9e7",4.45,"routeGem");
  },1.75);
  every(S,"lineAim",1.85,n=>fan(S,b.x,b.y,5,aim(S,b.x,b.y),.135,154,"#f4b5e0",4.5,"paper"),.9);
 },
 bonusMirror(S){
  const b=S.boss;S.mem.bonusMirror=1;
  every(S,"reflect",.69,n=>{
   const dir=n%2?1:-1,lineY=205+33*Math.sin(Math.floor(n/3)*.75);
   // A diagonal surface visible ahead of the incoming bullets. One daughter
   // continues, the reflection leaves at the symmetrical angle.
   S.mem.mirrorLines??=[];S.mem.mirrorLines=S.mem.mirrorLines.filter(m=>S.t-m.at<4.6);
   const mirror={y:lineY,dir,at:S.t};S.mem.mirrorLines.push(mirror);
   // A smaller upper mirror catches part of the original reflected stream.
   const doubled=n%2===1||S.hp<S.maxHp*.50||S.t>30,upperY=96+18*Math.sin(n*.6);
   if(doubled)S.mem.mirrorLines.push({y:upperY,dir:-dir,at:S.t,echo:true});
   const count=13;for(let j=0;j<count;j++){
    const a=D+(j-6)*.13,dx=Math.cos(a),dy=Math.sin(a);
    emit(S,b.x,b.y,a,144,"#abebda",4.4,"paper",{life:5.2,update(o,N){
     const y=lineY+dir*(o.x-N.W/2)*.29;
     if(!o.split&&o.y>=y){
      o.split=true;const normal=Math.atan2(1,-dir*.29),angle=Math.atan2(o.vy,o.vx);
      const a2=2*(normal-Math.PI/2)-angle;
      // reflected copy follows the mirror angle while the transmitted copy continues down.
      emit(N,o.x,o.y,a2,126,"#ffc78c",4.35,"paper",{life:8.5,mirrorYellow:true,update(q,M){
       // At the top edge, re-enter from below exactly once, retaining motion.
       // A fresh projectile avoids a swept hit across the entire playfield.
       if(q.y < -q.r&&q.vy<0&&q.x>=-q.r&&q.x<=M.W+q.r){
        q.dead=true;emit(M,cl(q.x,0,M.W),M.H+q.r,Math.atan2(q.vy,q.vx),Math.hypot(q.vx,q.vy),q.color,4.35,"paper",{life:8.5,mirrorReturned:true,update(r,K){
         if(r.y<-r.r||r.x<-r.r||r.x>K.W+r.r||r.y>K.H+r.r+4)r.dead=true;
        }});return;
       }
       if(!doubled||q.echoed||q.vy>=0)return;
       const ceiling=upperY-dir*(q.x-M.W/2)*.29;
       if(q.y<=ceiling){q.echoed=true;const a3=2*Math.atan2(-dir*.29,1)-Math.atan2(q.vy,q.vx);
        emit(M,q.x,q.y,a3,121,"#e2b8ff",4.55,"paper",{life:4.6});
       }
      }});
      o.color="#9ec8ff";o.vx=dx*144;o.vy=dy*144;
     }
    }});
   }
  });
  every(S,"mirrorball",2.7,n=>ring(S,b.x,b.y,14,n*.30,98,"#eac4ff",5.3,"mirror"),.7);
 },
 bonusDoor(S){
  const b=S.boss;
  every(S,"portal",2.48,n=>{
   const dir=n%2?1:-1,enter={x:dir>0?10:S.W-10,y:80+(n%3)*25},exit={x:dir>0?S.W-10:10,y:175+(n%3)*25};
   S.mem.doors??=[];const doors={enter,exit,dir,at:S.t};S.mem.doors.push(doors);
   S.mem.doors=S.mem.doors.filter(d=>S.t-d.at<5.4);
   for(let j=0;j<6;j++)for(let k=0;k<7;k++){
    const delay=j*.135,ofs=(k-3)*.14,entryAngle=Math.atan2(enter.y-b.y,enter.x-b.x);
    const ox=b.x,oy=b.y;S.emit?.("paper",ox);emit(S,ox,oy,entryAngle,140,"#b7d9f8",4.45,"paper",{harmless:true,active:false,life:6.3,keep:true,
     update(o,N){const t=o.age-delay;if(t<0){o.vx=o.vy=0;return;}
      if(t<.86){o.harmless=false;o.active=true;const z=t/.86;follow(o,N,mix(ox,enter.x,z),mix(oy,enter.y,z)+(k-3)*8*Math.sin(z*Math.PI));}
      else if(!o.returned){o.returned=true;o.x=exit.x;o.y=exit.y+(k-3)*10;const a=dir>0?D+.55+ofs:D-.55+ofs;o.vx=Math.cos(a)*142;o.vy=Math.sin(a)*142;o.color="#ffd29a";}
     }});
   }
   // At the same pair of doors, another visitor travels the opposite way.
   // It appears later than the original wave, rather than adding another random door.
   if(n>0)for(let j=0;j<5;j++)for(let k=0;k<7;k++){
    const delay=.92+j*.14,ofs=(k-3)*.14,ox=b.x,oy=b.y;
    const a=Math.atan2(exit.y-oy,exit.x-ox);
    emit(S,ox,oy,a,140,"#a8eddb",4.45,"paper",{harmless:true,active:false,life:6.4,keep:true,update(o,N){
      const z=o.age-delay;if(z<0){o.vx=o.vy=0;return;}
      if(z<.86){o.harmless=false;o.active=true;const q=z/.86;follow(o,N,mix(ox,exit.x,q),mix(oy,exit.y,q)+(k-3)*8*Math.sin(q*Math.PI));}
      else if(!o.returned){o.returned=true;o.x=enter.x;o.y=enter.y+(k-3)*10;const a=dir>0?D-.50+ofs:D+.50+ofs;o.vx=Math.cos(a)*138;o.vy=Math.sin(a)*138;o.color="#cbb9ff";}
    }});
   }
  });
  every(S,"keyhole",1.33,n=>fan(S,b.x,b.y,7,aim(S,b.x,b.y),.18,142,"#e4affb",4.8,"routeGem"),1.3);
 },
 bonusBook(S){
  // Both pages keep their typeset grid: turning a page swaps the open margin.
  const late=S.t>27||S.hp<S.maxHp*.50;
  every(S,"page",late?1.37:1.64,n=>{
   const flip=n%2===1,open=[92,192,292,192][n%4],color=flip?"#d0bcfa":"#a5dcf4";
   for(let row=0;row<(late?7:6);row++)for(let col=0;col<19;col++){
    const x=12+col*20,y=-18-row*27;
    const margin=open+(late?(flip?-1:1)*row*5:row*2);
    if(Math.abs(x-margin)<(late?34:40)||col===9&&row%2===0)continue;
    emit(S,x,y,D,136,color,4.55,(col+row)%3===0?"paper":"zipperTooth",{life:5.4,
     update(b,N){const z=cl((b.age-.58)/.50,0,1),dx=(flip?-1:1)*24*z*z*(3-2*z);follow(b,N,x+dx,y+136*b.age);}
    });
   }
   S.mem.bookmark={x:open,at:S.t};
  });
  every(S,"bookmark",2.4,n=>{
   const a=D+(n%2?.48:-.48);
   fan(S,S.boss.x,S.boss.y,11,a,.105,133,"#ffce92",4.65,"paper");
   // A second, slower torn ribbon slides through the previous page.
   fan(S,S.boss.x,S.boss.y,8,D-(n%2?.48:-.48),.12,97,"#ffdba5",4.65,"paper");
  },1.2);
 },
 bonusCup(S){
  const b=S.boss,late=S.t>43||S.hp<S.maxHp*.34,mid=S.t>22||S.hp<S.maxHp*.67;
  // Offer: fix a clearly visible circle at the player's old position. The coins
  // converge on that position after a beat, then burst out again as the reward.
  every(S,"tribute",late?2.45:mid?2.9:3.4,n=>{
   const x=cl(S.player.x,24,S.W-24),y=cl(S.player.y,90,S.H-35),radius=late?112:128,count=late?24:20;
   S.mem.cupMarks??=[];S.mem.cupMarks=S.mem.cupMarks.filter(o=>S.t-o.at<3.6);S.mem.cupMarks.push({x,y,r:radius,at:S.t});
   for(let j=0;j<count;j++){
    const a=j*TAU/count+n*.11;
    emit(S,x+Math.cos(a)*radius,y+Math.sin(a)*radius,a+Math.PI,20,"#ffe2a4",4.7,"routeBell",{harmless:true,active:false,life:4.6,keep:true,
     update(o,N){const t=o.age;
      if(t<.72){o.vx=o.vy=0;return;}
      o.harmless=false;o.active=true;const z=cl((t-.72)/1.08,0,1),rr=radius*(1-z)+13*z;
      if(t<1.80){follow(o,N,x+Math.cos(a)*rr,y+Math.sin(a)*rr);}
      else if(!o.released){o.released=true;o.color="#ffe7c8";o.vx=Math.cos(a+.18)*134;o.vy=Math.sin(a+.18)*134;}
     }});
   }
  });
  every(S,"cupRays",late?.56:mid?.73:.94,n=>{
   const dir=n%2===0?1:-1;
   ring(S,b.x,b.y,late?20:16,n*.22,mid?128:106,palette[n%5],4.6,"paw",{curve:dir*.10});
  });
  every(S,"cupAimed",late?1.25:2.05,n=>fan(S,b.x,b.y,late?7:5,aim(S,b.x,b.y),.19,159,"#ffc183",4.6,"routeGem"),1.4);
 }
};
function fire(key,S){const f=patterns[key];if(!f)throw Error("Unknown bonus card "+key);f(S);}
function move(key,t,W){
 const staticBoss=["bonusWeave","bonusBook","bonusFlock","bonusDoor"].includes(key);
 const a=staticBoss?0:key==="bonusCup"?72:52;
 return {x:W/2+Math.sin(t*.77)*a,y:91+(staticBoss?4:14)*Math.sin(t*1.3),grip:3.4};
}
function layer(c,r,W,H){
 if(r.donePhase||r.intro>0)return;const m=r.mem,t=r.time;
 c.save();c.lineWidth=1.3;
 if(m.weaveGuide){const a=t-m.weaveGuide.born;if(a<.60){c.strokeStyle="#ffe4b3";c.globalAlpha=.67*(1-a/.60);c.setLineDash([5,4]);c.beginPath();c.moveTo(m.weaveGuide.x-33,14);c.lineTo(m.weaveGuide.x+33,14);c.stroke();c.setLineDash([]);}}
 for(const l of m.mirrorLines??[]){const age=t-l.at;if(age>3.3)continue;c.globalAlpha=.48*Math.min(1,age*6)*(1-age/3.3);c.strokeStyle=l.echo?"#e5bbff":"#b8f8dc";c.setLineDash(l.echo?[4,5]:[7,5]);c.beginPath();c.moveTo(0,l.y-l.dir*W*.145);c.lineTo(W,l.y+l.dir*W*.145);c.stroke();c.setLineDash([]);}
 for(const d of m.doors??[]){const age=t-d.at;if(age>4.8)continue;c.globalAlpha=.65*(1-cl((age-3.5)/1.3,0,1));for(const [p,col] of [[d.enter,"#b1dcff"],[d.exit,"#ffda9d"]]){c.strokeStyle=col;c.fillStyle=col+"20";c.beginPath();c.ellipse(p.x,p.y,13,41,0,0,TAU);c.fill();c.stroke();c.beginPath();c.ellipse(p.x,p.y,9,34,0,0,TAU);c.stroke();}}
 if(m.fishing){const f=m.fishing,a=t-f.at;if(a<3.34){const z=cl(a/1.38,0,1)*(1-cl((a-1.82)/1.52,0,1)),ease=z*z*(3-2*z),x=mix(f.ox,f.tx,ease),y=mix(f.oy,f.ty,ease)-Math.sin(Math.PI*z)*53;c.globalAlpha=.33;c.strokeStyle="#bde8ee";c.beginPath();c.moveTo(f.ox,f.oy);c.quadraticCurveTo((f.ox+x)/2,y-23,x,y);c.stroke();c.globalAlpha=.85;c.fillStyle="#ffd59b";c.beginPath();c.arc(x,y,4,0,TAU);c.fill();}}
 if(m.bookmark){const a=t-m.bookmark.at;if(a<.8){c.globalAlpha=.40*(1-a/.8);c.fillStyle="#ffdba5";c.fillRect(m.bookmark.x-2,0,4,80);}}
 for(const o of m.cupMarks??[]){const a=t-o.at;if(a>1.80)continue;const q=cl((a-.72)/1.08,0,1),rr=mix(o.r,13,q);c.globalAlpha=.45*(1-q*.5);c.strokeStyle="#ffe2a5";c.setLineDash([6,5]);c.beginPath();c.arc(o.x,o.y,rr,0,TAU);c.stroke();c.setLineDash([]);}
 c.restore();
}
window.BONUS=Object.freeze({phases,chapters,fire,move,layer});
})();
