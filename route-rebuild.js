/* Independently authored route scripts. Normal opening and both Hard routes.
 * Enemy kills cancel later launches; deterministic formations have visible lanes. */
(()=>{
"use strict";
const D=Math.PI/2,TAU=2*Math.PI,mix=(a,b,q)=>a+(b-a)*q,cl=(q,a,b)=>Math.min(b,Math.max(a,q));
const routes={
 normal:[[
 {end:17,mode:"lanternWake",title:"送り火の小径",hint:"灯火を片側へ誘い、来た道を切り返す",gap:3.05},
 {end:35,mode:"mothArch",title:"霧の花輪",hint:"蝶の列が開くところを見つける",gap:3.55},
 {end:48,mode:"wheelMoon",title:"月を回す車輪",hint:"車輪の輪と輪の間は交互に広がる",gap:3.5},
 {end:61,mode:"bellBrook",title:"鈴の渡し船",hint:"横切る鈴の進行方向を読む",gap:3.25},
 {end:70,mode:"kiteFold",title:"風の折紙",hint:"折れる葉の前を避け、折れた跡へ",gap:3.4},
 {end:78,mode:"lanternHall",title:"灯影の番人",hint:"大灯籠を撃ち込み、花輪の隙間を越える",gap:3.7}
 ]],
 hard:[[
 {end:16,mode:"emberStitch",title:"火糸を手繰る森",hint:"赤い糸の先を避け、青くほどけた方へ渡る",gap:3.0},
 {end:32,mode:"mothKaleido",title:"羽衣の裏表",hint:"羽の輪は二度展開する。先の輪の隙間を読む",gap:3.7},
 {end:48,mode:"lampRelay",title:"灯籠を継ぐもの",hint:"止まった鬼火の開く前に隣の灯の影へ",gap:3.9},
 {end:60,mode:"bellSpiral",title:"谷底から響く鈴",hint:"鈴を追わず、発射後に開く交差の隙間へ",gap:3.0},
 {end:70,mode:"kiteLoom",title:"風の紋様",hint:"斜めの網が交差する場所を避ける",gap:3.4},
 {end:78,mode:"wheelCrown",title:"夜霧の王冠",hint:"先に灯る輪を抜け、後から閉じる輪の外へ",gap:3.5}
 ],[
 {end:16,mode:"carpFalls",title:"逆さに泳ぐ鱗",hint:"上昇する鱗と下降する鱗が交差する前に移る",gap:3.3},
 {end:32,mode:"fanCrest",title:"風の裏返し",hint:"扇の先が開く前に光線の予兆を読む",gap:3.8},
 {end:48,mode:"dreamVault",title:"夢を拾うひと",hint:"目覚める順番を見て上下の隙間へ渡る",gap:3.7},
 {end:65,mode:"hourNight",title:"夜明けの来ない時計",hint:"止まった輪は次の拍でほどける。針の方向へは行かない",gap:4.3}
 ]]
};
function segments(route,difficulty){return routes[difficulty==="hard"?"hard":"normal"][route]??[];}
const emit=(S,x,y,a,v,col,r=5.5,kind="round",more={})=>S.shot(x,y,a,v,col,Math.max(5.5,r),{kind,hitR:r*.81,life:6.2,routeRebuilt:true,...more});
const aim=(p,x,y)=>Math.atan2(p.y-y,p.x-x);
function ring(S,x,y,n,a,v,col,r,kind,opt={},skip=()=>false){
 for(let j=0;j<n;j++)if(!skip(j))emit(S,x,y,a+j*TAU/n,v,col,r,kind,opt);
}
function fan(S,x,y,n,a,spread,v,col,r,kind,opt={}){
 for(let j=0;j<n;j++)emit(S,x,y,a+(j-(n-1)/2)*spread,v,col,r,kind,opt);
}
const pal={red:"#ff8f88",gold:"#ffda98",blue:"#9cdefa",violet:"#d6b4fb",green:"#a8efb6",paper:"#f7c6de"};
function route(r,dt,api){
 const {W,H,difficulty,finish,outside,shot,laser}=api,hard=difficulty==="hard",late=r.step.route===1,dur=late?65:78,t=r.time;
 const S={W,H,t,player:r.player,shot,laser,mem:r.mem,dt},stages=segments(r.step.route,difficulty);
 const idx=stages.findIndex(x=>t<x.end),stage=stages[idx];if(!stage){finish(false);return;}
 const m=r.mem,ramp=t/dur;
 if(m.seg!==idx){m.seg=idx;m.wave=0;m.nextWave=t+.35;m.routeFormation=stage.mode;}
 if(t>=m.nextWave&&t<stage.end-1.55){
  const n=m.wave++,side=n%2?-1:1,mode=stage.mode;m.nextWave=t+stage.gap;
  const spawn=(artKind,i,x,y,more={})=>{
   const big=!!more.big,move=more.move??"fall",hp=more.hp??Math.round(big?(hard?72+66*ramp+(late?30:0):53+30*ramp):(hard?18+28*ramp+(late?24:0):12+16*ramp));
   const base=x,dir=more.dir??side;
   const e={x,y,base,y0:y,dx:0,dy:0,age:0,moveAge:0,hp,max:hp,big,side,i,seq:n,stage:late,kind:"minion",mode:move==="cross"?"cross":mode,script:mode,artKind,move,dir,powerGuaranteed:hard&&!late,fire:.48+i*.105,shotsDone:0,strength:ramp,...more};
   r.spawned=(r.spawned??0)+1;r.units.push(e);
  };
  const X=q=>W*q;
  switch(mode){
   case "lanternWake":
    // The procession comes into view from one shoulder, then spreads into a V.
    for(let i=0;i<5;i++)spawn(i===2?"lamp":"moth",i,side>0?X(.13)+i*28:X(.87)-i*28,-22-i*32,{move:"fall",drift:side*54,amp:18,speed:91,fire:.62+i*.055});
    if(n%2===1)spawn("lamp",5,X(.5),-118,{move:"hold",homeY:91,hold:2.3,hp:38,fire:1.1});
    break;
   case "mothArch":
    // Symmetric outer wings followed by a pair drawn toward the middle.
    for(let i=0;i<3;i++)for(const d of [-1,1])spawn("moth",i*2+(d>0?1:0),X(.5)+d*(50+i*37),-20-i*22,{move:"fall",drift:-d*(33+i*7),amp:24,speed:66,fire:.68+i*.18,dir:d});
    break;
   case "wheelMoon":
    for(let i=0;i<2;i++)spawn("wheel",i,n%2?X(.32+i*.36):X(.21+i*.58),-20-i*62,{move:"hold",big:true,homeY:77+i*42,hold:2.9,amp:13,fire:1.15+i*.32});
    for(let i=0;i<3;i++)spawn("moth",i+2,X(.31+i*.19),-100-i*30,{move:"fall",speed:82,amp:13,fire:.74+i*.12,hp:17});
    break;
   case "bellBrook":
    for(let j=0;j<5;j++)spawn(j%2?"lamp":"carp",j,side>0?-22-j*35:W+22+j*35,47+j*28,{move:"cross",dir:side,speed:112,amp:9,fire:.66+j*.22,hp:25+2*j});
    break;
   case "kiteFold":
    for(let j=0;j<5;j++)spawn("kite",j,X(.14+j*.18),-18-j%2*40,{move:"fall",speed:77,amp:35,drift:j%2?28:-28,dir:j%2?1:-1,fire:.65+j*.10});
    break;
   case "lanternHall":
    for(let j=0;j<2;j++)spawn("lamp",j,X(.32+j*.36),-22-j*30,{move:"hold",big:true,homeY:90+j*27,hold:3.5,amp:17,hp:82,fire:1.0+j*.25});
    for(let j=0;j<4;j++)spawn("wheel",j+2,X(.11+j*.26),-80-j*18,{move:"fall",speed:73,amp:15,fire:.65+j*.11,hp:28});
    break;
   case "emberStitch":
    // Two alternating processions weave from opposite edges, not faster Normal enemies.
    for(let j=0;j<5;j++)for(const d of [-1,1])spawn(j%2?"lamp":"moth",j*2+(d>0?1:0),d>0?-18-j*34:W+18+j*34,43+j*18+(d===side?30:0),{move:"cross",dir:d,speed:111+(j%2)*15,amp:18,fire:.53+j*.16});
    break;
   case "mothKaleido":
    for(let j=0;j<3;j++)spawn("moth",j,X([.21,.50,.79][(j+n)%3]),-18-j*41,{move:"hold",big:j===1,homeY:73+j*37,hold:2.9,amp:32,fire:.92+j*.17,hp:j===1?83:42});
    for(let j=0;j<4;j++)spawn("kite",j+3,X(.13+j*.245),-82-j*33,{move:"fall",speed:82,drift:j%2?31:-31,amp:24,fire:.78+j*.13,hp:29});
    break;
   case "lampRelay":
    for(let j=0;j<3;j++)spawn("lamp",j,X([.20,.5,.80][side>0?j:2-j]),-20-j*56,{move:"hold",big:j!==1,homeY:85+j*26,hold:3.2,amp:17,fire:1.05+j*.28,hp:j===1?45:88});
    break;
   case "bellSpiral":
    for(let j=0;j<4;j++)for(const d of [-1,1])spawn("carp",j*2+(d>0?1:0),d>0?-20-j*46:W+20+j*46,56+j*27+(d===side?23:0),{move:"cross",dir:d,speed:93,amp:20,fire:.64+j*.20,hp:43});
    if(n%2===1)spawn("wheel",8,X(.5),-40,{move:"hold",big:true,homeY:88,hold:2.6,fire:1.0,hp:95});
    break;
   case "kiteLoom":
    for(let j=0;j<6;j++){
     const d=j%2?1:-1,xx=X(.13+(j%3)*.37);
     spawn("kite",j,xx,-20-j*23,{move:"fall",dir:d,speed:67,drift:d*43,amp:28,fire:.67+j*.12,hp:45});
    }
    break;
   case "wheelCrown":
    for(let j=0;j<3;j++)spawn(j===1?"lamp":"wheel",j,X(.2+j*.3),-25-j*31,{move:"hold",big:true,homeY:85+(j===1?30:0),hold:3.6,amp:16,fire:1.09+j*.18,hp:102});
    break;
   case "carpFalls":
    for(let j=0;j<4;j++)for(const d of [-1,1])spawn("carp",j*2+(d>0?1:0),X(.20+j*.20)+(d>0?11:-11),-18-j*28+(d>0?-73:0),{move:"fall",dir:d,amp:43,drift:d*28,speed:70+(d>0?16:0),fire:.58+j*.15,hp:59});
    break;
   case "fanCrest":
    // Side sentries cast an origami folding line. It is not aimed; its diagonal shifts each round.
    for(let j=0;j<4;j++){
     const d=j%2===0?side:-side,x=d>0?16:W-16;
     spawn("fan",j,x,-21-j*37,{move:"hold",dir:d,homeY:57+j*29,hold:3.1,amp:12,fire:1.0+j*.18,hp:61});
    }
    break;
   case "dreamVault":
    for(let j=0;j<3;j++)spawn("pillow",j,X(.18+j*.32),-20-j*39,{move:"hold",big:j===1,homeY:70+j*30,hold:3.0,amp:13,dir:(j+n)%2?1:-1,fire:1.04+j*.2,hp:j===1?124:71});
    for(let j=0;j<3;j++)spawn("moth",j+3,X(.19+j*.31),-100-j*39,{move:"fall",speed:88,amp:28,fire:.8+j*.1,hp:50});
    break;
   case "hourNight":
    for(let j=0;j<2;j++)spawn("hour",j,X(.27+j*.46),-20-j*74,{move:"hold",big:true,homeY:87+j*39,hold:4.2,amp:12,fire:1.12+j*.31,hp:140});
    for(let j=0;j<4;j++)spawn(j%2?"wheel":"lamp",j+2,X(.12+j*.25),-80-j*27,{move:"fall",speed:87,amp:19,fire:.73+j*.10,hp:57});
    break;
  }
 }
 // All units use one deterministic movement clock; freeze stops motion only.
 for(const e of r.units){
  if(e.hp<=0)continue;const ox=e.x,oy=e.y;
  e.age+=dt;e.freeze=Math.max(0,(e.freeze??0)-dt);e.moveAge=(e.moveAge??0)+(e.freeze>0?0:dt);const a=e.moveAge;
  if(e.move==="cross"){e.x=e.base+e.dir*a*e.speed;e.y=e.y0+Math.sin(a*2.15+e.i*.52)*(e.amp??15);}
  else if(e.move==="hold"){
   const entry=Math.max(.3,(e.homeY-e.y0)/111),u=cl(a/entry,0,1),go=Math.max(0,a-entry-(e.hold??2.8));
   e.y=mix(e.y0,e.homeY,u)+go*100;
   e.x=cl(e.base+Math.sin(a*1.75+e.i*.8)*(e.amp??14)*u,14,W-14);
  }else {e.y=e.y0+a*(e.speed??82);e.x=cl(e.base+(e.drift??0)*cl(a/3.1,0,1)+(e.amp??22)*Math.sin(a*1.58+e.i*.76),13,W-13);}
  e.dx=(e.x-ox)/dt;e.dy=(e.y-oy)/dt;
  if(e.age>=e.fire&&e.x>=6&&e.x<=W-6&&e.y>=9&&e.y<=255&&e.age<7.4){
   const k=e.shotsDone++,x=e.x,y=e.y,p=S.player,angle=aim(p,x,y),d=e.dir,mode=e.script;
   const next=q=>{e.fire=e.age+q;};e.lastFire=e.age;
   switch(mode){
    case "lanternWake":{
     // Slow coloured outer pair and a quick central bead share one snapshot aim.
     next(1.22);fan(S,x,y,3,angle,.105,137,pal.gold,5.5,"routeGem");
     if(e.artKind==="lamp"&&k%2===0)fan(S,x,y,3,angle,.23,95,pal.red,5.8,"round");
     break;
    }
    case "mothArch":{
     next(1.6);
     for(let j=0;j<4;j++){
      const a=D+d*(.11+j*.21);emit(S,x,y,a,110+j*15,d>0?pal.paper:pal.blue,5.5,"leaf",{curve:d*(k%2?.37:-.29)});
     }
     break;
    }
    case "wheelMoon":{
     if(e.big){next(1.75);const base=k*.38+e.i*.35;ring(S,x,y,18,base,119,pal.gold,6,"star",{},j=>j===5||j===14);ring(S,x,y,11,base+.18,86,pal.violet,5.7,"round");}
     else{next(1.37);fan(S,x,y,3,angle,.20,115,pal.blue,5.5,"routeGem");}
     break;
    }
    case "bellBrook":{
     next(.98);for(let j=0;j<4;j++){
      const a=D+d*(.29+j*.12);emit(S,x,y,a,106+j*12,j%2?pal.blue:pal.gold,5.7,"routeBell",{curve:d*.18});
     }break;
    }
    case "kiteFold":{
     next(1.45);
     for(let j=0;j<5;j++){
      const a=D+d*(.54+j*.12),v=119+j*9,turn=.62+j*.035;
      emit(S,x,y,a,v,pal.green,5.7,"leaf",{update(b,N){
       const q=cl((b.age-turn)/.35,0,1),theta=mix(a,D-d*.26,q);b.vx=Math.cos(theta)*v;b.vy=Math.sin(theta)*v;
      }});
     }break;
    }
    case "lanternHall":{
     if(e.big){next(1.67);const a=D+Math.sin(k*.8+e.i)*.31;fan(S,x,y,11,a,.142,126,pal.gold,5.7,"routeBell");ring(S,x,y,16,k*.24+e.i*.27,94,pal.blue,5.9,"round",{},j=>j%8===0);}
     else{next(1.8);ring(S,x,y,10,k*.4+e.i*.24,102,pal.violet,5.5,"star");}
     break;
    }
    case "emberStitch":{
     next(.96+(e.i%2)*.14);
     // Thread folds back after a short crosswise run; paired lanes visually intertwine.
     for(let j=0;j<4;j++){
      const a=D+d*(.65+j*.095),v=135+j*9,fold=.56+(j%2)*.10,c=d>0?pal.red:pal.blue;
      emit(S,x,y,a,v,c,5.6,j%2?"paper":"routeGem",{update(b,N){
       const q=cl((b.age-fold)/.44,0,1),theta=mix(a,D-d*.47,q);b.vx=Math.cos(theta)*v;b.vy=Math.sin(theta)*v;
      }});
     }
     if(k%3===1)emit(S,x,y,angle,190,pal.gold,6.1,"routeBell");break;
    }
    case "mothKaleido":{
     if(e.artKind==="moth"){
      next(1.9);
      // A coherent wing-shaped wreath fans out and then opens on the tangent.
      for(const s of [-1,1])for(let j=0;j<13;j++){
       const q=j/12,a=D+s*(.17+q*2.37)+k*.22,v=112+(j%4)*19,turn=.75+j*.014;
       emit(S,x,y,a,v,s>0?pal.violet:pal.blue,5.7,"leaf",{curve:s*.68,update(b,N){if(b.age>=turn)b.curve=-s*.22;}});
      }
     }else{next(1.1);fan(S,x,y,4,angle,.21,168,pal.gold,5.7,"routeGem");}
     break;
    }
    case "lampRelay":{
     next(2.05);
     // Distinct lantern cores stop midair then unfurl two offset linked rings.
     for(let j=0;j<2;j++){
      const a=D+(j?1:-1)*.32+d*.16,v=130,hold=.72+j*.18,wake=hold+.75;
      emit(S,x,y,a,v,j?pal.blue:pal.gold,8.7,"routeDream",{life:4.4,update(b,N){
       if(b.age>=wake){b.dead=true;let o=k*.21+e.i*.51;ring({...S,shot:N.shot},b.x,b.y,14,o,132,j?pal.blue:pal.red,5.6,"routeGem");ring({...S,shot:N.shot},b.x,b.y,9,o+.24,88,pal.violet,5.5,"wool");return;}
       const v0=b.age<hold?v:0;b.vx=Math.cos(a)*v0;b.vy=Math.sin(a)*v0;b.dreamHold=b.age>=hold?cl((b.age-hold)/(wake-hold),0,1):0;
      }});
     }
     break;
    }
    case "bellSpiral":{
     if(e.big){next(1.65);ring(S,x,y,25,k*.27,103,pal.gold,5.8,"routeBell",{curve:k%2?.25:-.25});break;}
     next(1.15);
     // Parallel clustered streams turn in opposite directions, leaving a repeated staggered lane.
     for(let j=0;j<5;j++){const a=D+d*(.21+j*.22);emit(S,x,y,a,122+(j%3)*16,d>0?pal.gold:pal.violet,5.8,"routeBell",{curve:d*(k%2?-.48:.42)});}
     break;
    }
    case "kiteLoom":{
     next(1.18);
     // Alternating diagonal woven bands. Every fourth thread deliberately remains open.
     for(let j=0;j<6;j++){if((j+k+e.i)%4===0)continue;const a=D+d*(.59+(j-2.5)*.08),v=137+j*11;emit(S,x,y,a,v,d>0?pal.green:pal.paper,5.7,"paper",{curve:-d*.10});}
     break;
    }
    case "wheelCrown":{
     next(1.76);const rot=k*.42+e.i*.30;
     ring(S,x,y,22,rot,139,pal.gold,6.0,"star",{},j=>j===4||j===5||j===15||j===16);
     ring(S,x,y,18,rot+.12,98,pal.blue,5.8,"routeBell",{curve:e.i%2?.31:-.31});
     break;
    }
    case "carpFalls":{
     next(1.03);
     // Scales rise then fall depending on crest. No simple sinusoidal density increase.
     for(let j=0;j<5;j++){
      const a=D+d*(.30+j*.13),v=134+j*10,turn=.77+j*.07;
      emit(S,x,y,a,v,d>0?pal.blue:pal.green,5.7,"routeGem",{update(b,N){
       const phase=cl((b.age-turn)/.8,0,1),theta=a+d*phase*Math.PI*.77;
       b.vx=Math.cos(theta)*v;b.vy=Math.sin(theta)*v;
      }});
     }
     break;
    }
    case "fanCrest":{
     next(1.35);
     // Folding fans open sideways, then settle into falling diagonals.
     for(let j=0;j<7;j++){
      const a=(d>0?0:Math.PI)+(j-3)*.085, v=156+j%3*15,turn=.62+j*.05;
      emit(S,x,y,a,v,d>0?pal.blue:pal.paper,5.7,"leaf",{update(b,N){
       const phase=cl((b.age-turn)/.45,0,1),theta=mix(a,D+d*(j-3)*.14,phase);b.vx=Math.cos(theta)*v;b.vy=Math.sin(theta)*v;
      }});
     }
     if(laser&&e.i===0&&k%3===1){
      // A whole-field diagonal branch, announced for a full second.
      const a=d>0?.97:Math.PI-.97;
      laser(x,y,x+Math.cos(a)*1100,y+Math.sin(a)*1100,{color:pal.gold,width:9,warn:1.1,live:.49,fade:.27});
     }break;
    }
    case "dreamVault":{
     if(e.artKind==="pillow"){
      next(2.2);
      const a=D+d*.22,v=144,stop=1.20+(e.i%2)*.25,wake=stop+.79;
      emit(S,x,y,a,v,pal.violet,9,"routeDream",{life:4.7,update(b,N){
       if(b.age>=wake){b.dead=true;const nS={...S,shot:N.shot},theta=k*.31+e.i*.37;ring(nS,b.x,b.y,24,theta,145,pal.paper,5.8,"wool",{},i=>i===4||i===5||i===16||i===17);ring(nS,b.x,b.y,15,theta+.13,91,pal.gold,5.5,"routeMoon");return;}
       const v0=b.age<stop?v:0;b.vx=Math.cos(a)*v0;b.vy=Math.sin(a)*v0;b.dreamHold=b.age>=stop?cl((b.age-stop)/(wake-stop),0,1):0;
      }});
     }else{next(1.08);fan(S,x,y,5,angle,.14,151,pal.blue,5.5,"routeGem");}
     break;
    }
    case "hourNight":{
     if(e.artKind==="hour"){
      next(2.3);const a=k*.35+e.i*.47;
      for(let j=0;j<24;j++){if(j%12<2)continue;const th=a+j*TAU/24,hold=.96+j%3*.11,start=hold+.61,v=133;
       emit(S,x,y,th,v,j%2?pal.gold:pal.violet,5.7,j%2?"routeBell":"star",{keep:true,life:6.2,update(b,N){
        const age=b.age,angle=th+(age>start?Math.min((age-start)*.85,.78):0),rr=10+v*Math.min(age,hold)+Math.max(0,age-start)*v*1.13;
        b.vx=(x+Math.cos(angle)*rr-b.x)/N.dt;b.vy=(y+Math.sin(angle)*rr-b.y)/N.dt;
       }});
      }
     }else{
      next(1.15);const a=D+Math.sin(k*.63+e.i)*.76;fan(S,x,y,5,a,.14,157,e.i%2?pal.red:pal.blue,5.5,"routeGem");
     }break;
    }
   }
  }
 }
 r.units=r.units.filter(e=>e.hp>0&&!outside(e));
}
window.ROUTE_REBUILD=Object.freeze({segments,route});
})();