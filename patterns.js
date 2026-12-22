/* Lantern Extra: browser-native projectile patterns; no external assets. */
(() => {
  "use strict";
  const TAU=Math.PI*2, DOWN=Math.PI/2;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const dAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const norm=(a)=>((a%TAU)+TAU)%TAU;
  const P=(key,label,hp,time,name="")=>Object.freeze({key,label,hp,time,name});
  const phases=Object.freeze([
    P("sheep1","中ボス 通常1",350,32),
    P("wool","中ボス スペル1",430,38,"毛糸符「ほどける星の糸」"),
    P("sheep2","中ボス 通常2",375,34),
    P("pasture","中ボス スペル2",480,40,"夢羊「まどろみの星牧場」"),
    P("sheepFold","中ボス 通常3",410,55),
    P("sheepLoom","中ボス ラストスペル",850,64,"夜織「眠れぬ羊の綾織り」"),
    P("spin","吾輩 通常1 / 05＋大玉",440,39),
    P("mirror","吾輩 スペル1 / 14",550,44,"鏡符「逆さ鏡のねこだまし」"),
    P("bloom","吾輩 通常2 / 10＋11",475,42),
    P("tails","吾輩 スペル2 / 30",575,47,"猫又ごっこ「二本目は影に聞け」"),
    P("fans","吾輩 通常3 / 03＋12",490,43),
    P("canopy","吾輩 スペル3 / 木漏れ日",615,49,"葉隠れ「木漏れ日の昼寝猫」"),
    P("paws","吾輩 肉球弾 / 23＋24",545,45),
    P("frost","吾輩 スペル4 / 21・60秒耐久",0,60,"凍てつきもまた新芽の前触れなり"),
    P("square","吾輩 通常4（耐久後）/26",565,48),
    P("scales","吾輩 スペル5 / 28",680,55,"刹那の六つ鱗"),
    P("orbitCat","吾輩 スペル6",700,68,"廻る宇宙猫"),
    P("zipper","吾輩 通常5",580,46),
    P("catDecoys","吾輩 スペル7",700,72,"猫に化かされる"),
    Object.freeze({...P("dignity","吾輩 ラストスペル",4200,180,"長寿「威厳の二又。誠の一筋」"),survive:true})
  ]);
  function every(S,id,interval,fn,start=.18){
    let e=S.mem[id];
    if(!e){e={at:start,n:0};S.mem[id]=e;}
    if(S.t+1e-8<e.at)return;
    fn(e.n++);e.at=S.t+interval;
  }
  const boss=(S)=>S.boss;
  const aim=(S,x,y)=>Math.atan2(S.player.y-y,S.player.x-x);
  const rnd=(S,a,b)=>mix(a,b,S.rand());
  function ring(S,x,y,n,base,speed,color,r=3,opt={},omit=()=>false){
    for(let i=0;i<n;i++){
      const a=base+i*TAU/n;
      if(!omit(a,i))S.shot(x,y,a,speed,color,r,opt);
    }
  }
  function fan(S,x,y,n,a,step,speed,color,r=3,opt={}){
    for(let i=0;i<n;i++)S.shot(x,y,a+(i-(n-1)/2)*step,speed,color,r,opt);
  }
  function cue(S,x,y,c){if(S.fx)S.fx(x,y,c);}
  const rotate=(b,a)=>{const v=b.vx,w=b.vy,c=Math.cos(a),s=Math.sin(a);b.vx=v*c-w*s;b.vy=v*s+w*c;};
  const cycle=(a,n)=>a[n%a.length];
  const squarePoints=[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]
    .flatMap(([x1,y1,x2,y2])=>Array.from({length:8},(_,u)=>[mix(x1,x2,u/8),mix(y1,y2,u/8)]));
const weavePhase=t=>.91*t+.0105*Math.min(t,42)**2+.882*Math.max(0,t-42);
  const loomX=(t,y,w)=>w*.5+w*.28*Math.sin(weavePhase(t)+(448-y)*.0058);
  const loomRadius=(t,hard=false)=>Math.max(18,29-t*.19-(hard?4:0));
  const shots={
    sheepFold(S){
      const {W}=S;
      every(S,"foldFence",.74,n=>{
        const slots=[.24,.36,.52,.67,.76,.64,.48,.33],gap=W*cycle(slots,n),speed=128+(n%2)*9;
        S.mem.sheepFence={x:gap,until:S.t+.42};
        for(const row of [0,1])for(let i=-1;i<26;i++){
          const x=i*16+row*7;
          if(Math.abs(x-gap)<(row?39:37))continue;
          S.shot(x,-8-row*17,DOWN,speed,row?"#eac3ff":"#b2deff",4.7,{kind:row?"wool":"routeGem",life:4.5});
        }
      },.59);
      every(S,"hop",1.44,n=>{
        const side=n%2?1:-1;
        for(let j=0;j<5;j++){
          const x=side>0?-15-j*23:W+15+j*23;
          for(const dy of [0,24])S.shot(x,237+dy+4*j,Math.atan2(-126,side*152),Math.hypot(126,152),dy?"#ffe8a5":"#ffa893",6.3,{kind:"wool",ay:103,life:3.55});
        }
      },1.09);
    },
    sheepLoom(S){
      const hard=S.hp<=S.maxHp*.50;
      const emit=(n,gold)=>{
        const {W,t}=S,step=gold?22:hard?15:18,start=gold?-23:-9;
        const half=loomRadius(t,hard);
        for(let j=-Math.ceil(W/step);j<=Math.ceil(W/step);j++){
          const offset=j*step+(gold?(n%2?8:-8):(n%2?-4:4));
          if(Math.abs(offset)<half+5)continue;
          const x=loomX(t,start,W)+offset;
          if(x<-W*.33||x>W*1.33)continue;
          S.shot(x,start,DOWN,gold?191:hard?164:137,gold?"#ffda9d":n%2?"#c5a7fb":"#a6c5ff",gold?5.35:4.65,{
            kind:gold?"wool":"routeGem",keep:true,life:3.85,update(b,N){
              const center=loomX(N.t,b.y,N.W);
              b.x=center+offset+(gold?Math.sign(offset)*3*Math.sin(b.age*4)**2:0);
              if(b.y>N.H+20)b.dead=true;
            }
          });
        }
      };
      every(S,"warp",hard?.27:.37,n=>emit(n,false),.64);
      every(S,"weft",hard?.36:.57,n=>emit(n,true),.95);
      S.mem.loom={hard,half:loomRadius(S.t,hard),center:[20,75,130,185,240,295,350,405,448].map(y=>({x:loomX(S.t,y,S.W),y}))};
    },

    sheep1(S) {
      const {x,y}=boss(S);
      // Paired curls leave broad wedges between the horns; aiming fan drifts between waves.
      every(S,"horn",.45,n=>{
        for(const side of [-1,1])fan(S,x+side*19,y+1,11,DOWN+side*.33,.137,122,n%2?"#f9a28e":"#c5adff",3,{kind:"rice",curve:side*.27});
      });

      every(S,"glance",.43,n=>{
        const k=n%8;
        if(k===4)S.mem.hornBait=aim(S,x,y);
        if(k>=4&&k<=6)fan(S,x,y,3,S.mem.hornBait,.078,174,"#ffd992",3,{kind:"rice"});
      },.85);
    },
    wool(S) {
      const {x,y}=boss(S);
      // A spool unwinds into two colors after a readable pause.
      every(S,"spool",.61,n=>{
        const a=cycle([2.36,.78,DOWN,DOWN],n);
        const update=(b,N)=>{
          if(b.age>.72&&!b.stop){b.stop=1;b.vx=0;b.vy=0;cue(N,b.x,b.y,"#fae1ff");}
          if(b.age<1.04)return;
          const gap=cycle([.97,2.16,1.57,1.57],n);
          ring(N,b.x,b.y,24,n*.28,109,"#c0a5ff",3,{kind:"rice",curve:n%2?.19:-.19},p=>Math.abs(dAngle(p,gap))<.29);
          ring(N,b.x,b.y,15,n*.28+.18,127,"#ffbda1",2.8,{},p=>Math.abs(dAngle(p,gap))<.24);
          b.dead=true;
        };
        S.shot(x,y,a,148,"#ffd88f",7,{kind:"wool",life:1.3,update});
      });
      every(S,"stitches",1.22,n=>{
        // Two stationary stitch lines drop vertically. Gaps repeat left, right, centre.
        const gap=S.W*cycle([.27,.72,.50,.50],n);
        for(let j=0;j<41;j++){
          const px=(j+.5)*S.W/41,py=22+(j%2)*10;
          if(Math.abs(px-gap)<53)continue;
          S.shot(px,py,DOWN,0,j%2?"#a39df9":"#dbbdff",2.65,{kind:"rice",arm:.32,update(b){if(b.age>.31)b.vy=113+14*(j%2);}});
        }
      },1.16);
    },
    sheep2(S){
      const {x,y}=boss(S);
      every(S,"wool",.108,n=>{
        const a=n*.28,sgn=n%2?1:-1;
        ring(S,x,y,10,a,126,n%2?"#e98cf9":"#9de8ff",3.4,{kind:"rice",curve:sgn*.15});
      });
      every(S,"petalSweep",.97,n=>{
        const gap=DOWN+cycle([-.65,-.32,0,.32,.65,.32,0,-.32],n),side=n%4<2?1:-1;
        for(let j=0;j<3;j++)ring(S,S.W*.5,72,23,n*.20+j*.09,100+j*22,j%2?"#e8b7fb":"#92f4de",3.1,{kind:"rice",curve:side*.19},a=>Math.abs(dAngle(a,gap))<.36);
      },1.31);
      every(S,"aim",1.72,n=>{
        for(let j=0;j<2;j++)fan(S,x,y,5,aim(S,x,y),.15,155+j*24,"#ffad91",3.3);
      },1.12);
    },
    pasture(S){
      const {W,H}=S;
      every(S,"curtain",.58,n=>{
        const p=clamp(S.t/38,0,1), step=mix(20,15,p);
        const gap=W*cycle([.26,.32,.44,.56,.68,.74,.68,.56,.44,.32],n);
        for(let j=0;j<=Math.ceil(W/step);j++){
          const x=j*step+(n%2)*step*.5;
          if(Math.abs(x-gap)<mix(49,38,p))continue;
          const tint=j%2?"#f8ceff":"#abcbff";
          const drift=Math.sin(j*1.7+n)*12;
          S.shot(x,3,DOWN-.13*Math.sin(n),mix(95,124,p),tint,3.8,{kind:"rice",update(b){if(b.age>.55)b.vx=drift+17*Math.sin(3*b.age+j);}});
        }
        cue(S,gap,12,"#ece3ff");
      });
      every(S,"shepherd",1.47,n=>{const {x,y}=boss(S),a=DOWN+Math.sin(n*.8)*.46;ring(S,x,y,27,n*.21,124,"#ebabb9",3.1,{},i=>Math.abs(dAngle(i,a))<.31);},1.65);
      every(S,"sheeps",.79,n=>{
        for(let j=0;j<6;j++){
          const x=(j+.5)*W/6,gap=W*cycle([.74,.61,.45,.31,.37,.52,.67,.78],n);
          if(Math.abs(x-gap)>57)S.shot(x,35+(j%2)*16,DOWN,117,"#ffe299",15,{kind:"pastureLight",hitR:8,curve:j%2?.08:-.08});
        }
      },1.5);
    },
    spin(S){
      const {x,y}=boss(S);
      every(S,"spin",.091,n=>{ring(S,x-14,y,10,(n%20)*Math.PI/25,134,n%2?"#ffa7d1":"#fa667d",3.2,{kind:"rice"});if(n%2===0)ring(S,x+14,y,8,-(n%20)*Math.PI/24+.18,162,"#aae9fd",2.8,{kind:"rice"});});
      every(S,"orb",.33,n=>{
        if(n%6!==5)S.shot(x,y,rnd(S,.27,Math.PI-.27),rnd(S,101,148),"#fff1af",8,{kind:"orb"});
      },.62);
    },
    mirror(S){
      const {x,y}=boss(S),line=S.H*.48;
      const reflect=(b,N)=>{
        if(b.mirrored||b.y<line||b.vy<=0)return;
        b.mirrored=true;b.x=N.W-b.x;b.vx=-b.vx;b.color="#66edbb";b.kind="mirror";
      };
      every(S,"reflectRing",.44,n=>{
        const gap=DOWN+cycle([-.58,-.30,0,.30,.58,.30,0,-.30],n);
        ring(S,x,y,32,(n%8)*.19,139,n%2?"#ffcd7b":"#ff8199",3.6,{kind:"round",update:reflect},a=>Math.abs(dAngle(a,gap))<.21);
      });
      every(S,"rain",.63,n=>{
        for(let i=0;i<20;i++){
          const x=S.W*(.026+.049*i)+(n%2?3:0);if(Math.abs(x-S.W*cycle([.25,.36,.49,.62,.75,.63,.5,.37],n))<44)continue;
          S.shot(x,5,DOWN+cycle([.24,.24,-.24,-.24],n),141,"#ffce84",3,{kind:"rice",update:reflect});
        }
      },.85);
    },
    bloom(S){
      const {x,y}=boss(S);
      every(S,"timeSplit",.68,n=>{
        const angle=cycle([1.12,1.26,1.96,1.42,1.66,1.57],n)+(n%5===4?rnd(S,-.29,.29):0),speed=cycle([128,149,134,144,152,125],n);
        S.shot(n%3===1?12:n%3===2?S.W-12:x,n%3===0?y:34,angle,speed,"#ffd283",6.8,{kind:"seed",life:1.52,update(b,N){
          if(b.age>.82&&!b.stop){b.stop=1;b.vx=b.vy=0;cue(N,b.x,b.y,"#ffd283");}
          if(b.age>1.23){ring(N,b.x,b.y,23,n*.38,128,"#ff96c7",3,{kind:"petal"});b.dead=true;}
        }});
      });
      every(S,"corridor",.78,n=>{
        const spring=[-1,0,1];
        for(let j=0;j<spring.length;j++){
          const delay=1.06+j*.18,a=DOWN+spring[j]*.29+(n%6===5?rnd(S,-.23,.23):0);
          S.shot(S.W*cycle([.23,.51,.77,.66,.43],n)+spring[j]*39,18,a,112+j*10,"#93e8ea",5,{kind:"seed",life:2,update(b,N){
            if(b.age>.75+j*.13&&!b.stop){b.stop=1;b.vx=b.vy=0;cue(N,b.x,b.y,"#93e8ea");}
            if(b.age<delay)return;
            const hole=DOWN+cycle([-.5,0,.5,.32,-.22],n)+spring[j]*.21;
            ring(N,b.x,b.y,19,n*.41+j*.27,105,"#b6fff1",2.9,{kind:"petal"},a=>Math.abs(dAngle(a,hole))<.35);
            b.dead=true;
          }});
        }
      },.47);
    },
    tails(S){
      const tier=Number.isFinite(S.hp)&&Number.isFinite(S.maxHp)
        ?clamp(Math.floor(4*(1-S.hp/S.maxHp)),0,3):clamp(Math.floor(S.t/10),0,3);
      const delay=[2.05,1.75,1.47,1.26][tier];
      if(!S.mem.stream)S.mem.stream=[];
      if(!S.mem.papers)S.mem.papers=[];
      every(S,"pair",delay,n=>{
        for(let i=0;i<(tier===3?4:2);i++)S.mem.stream.push({i,at:S.t+[0,.27,.14,.42][i],mirror:(i%2?-1:1)*(n%2?-1:1),k:0,n,tier});
      },.38);
      for(const p of S.mem.stream){
        const {i,mirror,n}=p,ghost=i%2!==0,outer=i>=2;
        if(S.t+1e-8<p.at||p.k>=(outer?19:25))continue;
        const k=p.k++, a=(ghost?.43:.51)-(outer?.20:0)+(k%4===0?.014:-.005)+.017*Math.sin((n%4)*1.9), {x,y}=boss(S);
        const c=["#ff5c85","#b97bf6","#ff90ae","#867cf7"][i];
        p.at+=ghost?.053:.045;
        S.shot(x+mirror*(outer?9:6),y+5,mirror===1?a:Math.PI-a,((ghost?218:232)+(outer?44:0))*.78,c,k%5===0?3.55:2.9,{life:5,update(b,N){
          const age=b.age, fade=clamp((1.95-age)/.62,0,1);
          rotate(b,fade*N.dt*mirror*((ghost?1.63:1.83)-(outer?.36:0)+(outer?.23:.35)*Math.sin(age*2.85+(ghost?.75:0))));
          const left=b.x<-4,right=b.x>N.W+4,top=b.y<-4,low=b.y>N.H+4;
          if(!left&&!right&&!top&&!low)return;
          const onLeft=left||low&&!right&&b.x<N.W*.5, order=k%9-4;
          const sx=top?clamp(b.x,48,N.W-48):onLeft?-8:N.W+8;
          const sy=top?-8:clamp(low?90+(k*37+i*41)%(N.H-145):b.y+order*9,54,N.H-50);
          const ang=top?DOWN+order*.106:(onLeft?0:Math.PI)+(onLeft?1:-1)*(.09+order*.15);
          N.mem.papers.push({at:N.t+.30+(k%5)*.042,x:sx,y:sy,a:ang,speed:88+p.tier*7+(k%4)*8,c});
          cue(N,clamp(sx,4,N.W-4),Math.max(sy,4),c);
          b.dead=true;
        }});
      }
      S.mem.stream=S.mem.stream.filter(p=>p.k<(p.i>=2?19:25));
      S.mem.papers=S.mem.papers.filter(p=>{
        if(S.t+1e-8<p.at)return true;
        S.shot(p.x,p.y,p.a,p.speed,p.c,4,{kind:"paper"});
        return false;
      });
    },
    fans(S){
      const {x,y}=boss(S);
      every(S,"fan",.33,n=>{
        const k=n%8;if(k===0)S.mem.fanBait=aim(S,x,y);
        const a=k===7?aim(S,x,y):S.mem.fanBait+cycle([-.24,-.12,0,.12,.24,.12,0,0],k);
        fan(S,x,y,13,a,.118,155,k===7?"#fff1a2":"#ff957c",3.2,{kind:"rice"});
      });
      every(S,"slow",1.46,n=>{
        S.mem.chase={due:S.t+.55,n,x,y};
        const gap=DOWN+cycle([-.48,-.24,0,.24,.48,.24,0,-.24],n);
        ring(S,x,y,31,n*.22,93,"#a2eaff",3.8,{},a=>Math.abs(dAngle(a,gap))<.29);
      },.38);
      const q=S.mem.chase;
      if(q&&S.t>=q.due){
        S.mem.chase=null;
        const gap=DOWN+cycle([-.48,-.24,0,.24,.48,.24,0,-.24],q.n);
        ring(S,q.x,q.y,29,q.n*.22+.14,167,"#ffac80",3.3,{kind:"rice"},a=>Math.abs(dAngle(a,gap))<.31);
      }
    },
    canopy(S){
      const p=clamp(S.t/49,0,1),W=S.W,H=S.H;
      // Five openings in the canopy sweep together, then trade quiet lanes.
      const lanes=[.100,.300,.500,.700,.900],sequence=[-.82,-.38,.14,.76,.55,.05,-.44,-.77];
      const beat=3.60,k=Math.floor(S.t/beat),phase=(S.t/beat)%1,ease=phase*phase*(3-2*phase);
      const quietPair=cycle([[0,2],[1,3],[2,4],[0,3],[1,4]],k);
      const shafts=lanes.map((f,j)=>{
        const x=W*f+Math.sin(S.t*.91+j*1.72)*mix(5,9,p);
        const y=66+(j%2)*7+Math.sin(S.t*.68+j*1.9)*4;
        const sweep=mix(sequence[k%8],sequence[(k+1)%8],ease);
        const bottomX=x+sweep*mix(36,50,p)+Math.sin(S.t*1.11+j*.74)*mix(5,9,p);
        const quiet=phase>.10&&phase<.48&&quietPair.includes(j);
        return {x,y,bottomX,width:mix(26,35,p),quiet,strength:quiet?.28:.71+.22*Math.cos(S.t*2.1+j*1.79)};
      });
      S.mem.canopyLight=shafts;
      every(S,"sunDrops",mix(.213,.154,p),n=>{
        for(let j=0;j<shafts.length;j++){
          const lane=shafts[j],m=(n+j*3)%12,heavy=m===0||m===6;
          if(lane.quiet||m===5||m===11)continue;
          const a=Math.atan2(H-lane.y,lane.bottomX-lane.x),palette=["#fff7ab","#ffe184","#fff0b1","#ffdd72"];
          const center=cycle([0,.016,-.017,.030,-.027,.021,-.023,.011,-.014,.022,.008,-.012],m);
          const tint=palette[(n+j)%palette.length],sp=mix(143,189,p)+(heavy?14:0)+(j%3-1)*8;
          S.shot(lane.x,lane.y,a+center,sp,tint,heavy?5.1:3.7,{kind:"sun",hitR:heavy?3.6:2.55,life:12});
          if(m%3===0||p>.75&&m%2===0)for(const sign of [-1,1]){
            S.shot(lane.x+sign*2.4,lane.y+4,a+center+sign*mix(.026,.041,p),sp-11,tint,2.75,{kind:"sun",hitR:1.72,life:12});
          }
        }
      },.48);
      // The crown is built from the same collidable leaf bullets as the falling ones.
      // Each cell follows its corresponding gap between the five light shafts.
      const green=["#67b987","#88d59a","#55ac85","#b1d985","#7ed2ad","#9bc96d"];
      const easy=S.difficulty==="easy";
      if(!S.mem.canopySlots){
        S.mem.canopySlots=[];
        for(let group=0;group<6;group++){
          const cols=group===0||group===5?2:4;
          for(let row=0;row<6;row++)for(let col=0;col<cols;col++){
            if(row===5&&cols===4&&(col===0||col===3))continue;
            const index=group*31+row*5+col;
            if(easy&&(row+col+group)%2)continue;
            S.mem.canopySlots.push({group,row,col,cols,index,at:0});
          }
        }
      }
      const cells=S.mem.canopySlots;
      const alive=new Set(S.bullets);
      for(const cell of cells){
        const {group,row,col,cols,index}=cell;
        const lo=group===0?1:shafts[group-1].x+10,hi=group===5?W-1:shafts[group].x-10;
        const u=(col+.5+(row%2?.11:-.11))/cols;
        cell.x=mix(lo,hi,u)+Math.sin(S.t*.8+index*1.63)*1.4;
        cell.y=12+row*11.7+Math.sin(index*2.13)*2.2+Math.sin(S.t*.72+index*.61)*1.65;
        if(cell.b&&(cell.b.dead||!alive.has(cell.b))){cell.b=null;cell.at=Math.max(cell.at,S.t+.40+(index%6)*.07)}
        if(!cell.b&&S.t>=cell.at&&!S.bombActive){
          const c=green[(row+group+col*3)%green.length];
          cell.b=S.shot(cell.x,cell.y,0,0,c,4.7,{kind:"leaf",hitR:2.65,arm:.35,harmless:true,active:false,life:Infinity,keep:true,crownLeaf:true,leafAngle:index*1.7,
            update(b,N){
              b.x=cell.x;b.y=cell.y;b.vx=b.vy=0;
              b.leafAngle=index*1.7+Math.sin(N.t*1.12+index)*.18;
              if(b.age>=.35){b.active=true;b.harmless=false;}
            }
          });
        }
      }
      // Detach actual cells from the lower crown, preserving the original wave
      // count, 0.29 sec pause, drift, falling speed, hit radius, and timing.
      every(S,"fallLeaves",mix(.60,.38,p),n=>{
        const order=[1,3,0,2,3,1,2,0],i=cycle(order,n),which=n%2===0?1:-1;
        let released=0;
        for(let j=0;j<4+(p>.68);j++){
          if(easy&&(j+n)%2)continue;
          const left=shafts[i],right=shafts[i+1],x=mix(left.x,right.x,.46)+j*9-13.5,y=mix(left.y,right.y,.45)-19+j*2;
          const pool=cells.filter(c=>c.group===i+1&&c.b&&!c.b.dead&&c.b.active);
          const cell=pool.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
          if(!cell)continue;
          const b=cell.b;cell.b=null;cell.at=S.t+.42+(j%3)*.12;
          b.age=0;b.life=15;b.keep=false;b.arm=.32;b.crownLeaf=false;b.leafAngle=undefined;b.vx=b.vy=0;b.harmless=false;b.active=true;
          b.update=function(b){
            if(b.age<.29)return;
            const t=b.age-.29;
            b.vx=which*mix(22,43,p)+38*Math.sin(t*2.6+j*.91+n%3);
            b.vy=mix(78,111,p)+Math.min(15,t*16)+j*3;
          };
          released++;
        }
        if(released)S.emit("leaf",mix(shafts[i].x,shafts[i+1].x,.5));
      },1.24);
    },
    paws(S){
      const paw=(x,y,a,sp,col,mode)=>{
        // All pellets keep the center velocity; their world geometry reads as a paw.
        const cs=Math.cos(a-DOWN),sn=Math.sin(a-DOWN);
        const emit=(u,v,r,kind="round")=>{
          const px=x+u*cs-v*sn,py=y+u*sn+v*cs;
          S.shot(px,py,a,sp,col,r,{kind});
        };
        if(mode===0){
          for(let j=0;j<4;j++)emit(-15+j*10,-8+(j===0||j===3?3:0),3.1);
          emit(0,4,5.2,"paw");
        }else{
          for(let j=0;j<4;j++)for(let k=0;k<7;k++){
            const w=k*TAU/7;
            emit(-15+j*10+3*Math.cos(w),-8+(j===0||j===3?3:0)+3*Math.sin(w),1.45);
          }
          for(let k=0;k<13;k++){const w=k*TAU/13;emit(10*Math.cos(w),6+6*Math.sin(w),1.57);}
        }
      };
      every(S,"pawCloud",.47,n=>{
        const {x,y}=boss(S), a=DOWN+cycle([-.49,-.23,.18,.46,.18,-.23],n);
        for(let j=0;j<6;j++){
          const u=j*TAU/6+n*.6;
          paw(x+Math.cos(u)*23,y+Math.sin(u)*23,a+.33*Math.cos(u),85+(j%4)*13,j%2?"#e6aff9":"#ff93b4",0);
        }
      });
      every(S,"pawStamp",.53,n=>{
        const {x,y}=boss(S), a=DOWN+cycle([.66,-.63,0,-.36,.38,0],n);
        paw(x,y,a,106+(n%5)*9,n%2?"#c6a2ff":"#ffd498",1);
        if(n%3===2){
          const side=n%2?1:-1;
          paw(S.W*(side>0?.78:.22),54,side===1?2.07:1.07,n%9===8?rnd(S,110,155):126,n%2?"#ffd498":"#f3a5cd",1);
        }
      },.65);
    },
    frost(S){
      const p=clamp(S.t/60,0,1), period=mix(2.22,.98,p);
      const queue=S.mem.treeQueue??=[];
      every(S,"tree",period,n=>{
        // The tree is a connected graph of actual lasers. Children start only
        // after the animated tip of the parent passes their joint.
        const W=S.W,H=S.H,edge=n%5,start=S.t,green=p>.38;
        // Every trunk enters from the ceiling; mirrored slants read differently but share no side emitters.
        const x=W*[.12,.88,.29,.71,.50][edge],y=3;
        S.mem.frostRoot=x;
        const a=[1.03,2.11,1.24,1.90,1.57][edge]+(p>.80&&n%10===9?rnd(S,-.096,.096):0);
        const span=H*[.59,.59,.62,.62,.69][edge];
        const end=(u,v,angle,len)=>[clamp(u+Math.cos(angle)*len,3,W-3),clamp(v+Math.sin(angle)*len,3,H*.82)];
        const [tx,ty]=end(x,y,a,span),theta=Math.atan2(ty-y,tx-x);
        const ice=["#91caff","#b6baf9","#cbdeff","#b3eefa"];
        const bloom=["#ffb34c","#ff7475","#ffea70","#ff98c3","#a8ee79","#ffd994"];
        const trunk=green?"#6cdb8b":ice[n%ice.length], width=mix(8,10,p);
        const grow=mix(.62,.49,p), on=start+grow+.49, off=on+mix(.48,.62,p);
        const live=(at,x1,y1,x2,y2,w,c,g)=>{
          if(Math.hypot(x2-x1,y2-y1)<8)return false;
          queue.push({type:"laser",at,x1,y1,x2,y2,width:w,color:c,grow:g,fireAt:on,off});
          return true;
        };
        live(start,x,y,tx,ty,width,trunk,grow);
        const flower=(at,x,y,a,j)=>{
          if(x<=5||x>=W-5||y<=5||y>H*.80)return;
          const c=p>cycle([.32,.40,.49,.43,.53,.44],j)?bloom[(n+j)%bloom.length]:ice[(n+j)%ice.length];
          queue.push({type:"flower",at,x,y,a,c,p,n});
        };
        // Each bough tapers in two connected segments, then forks onto a thinner twig.
        const levels=p>.67?5:4;
        for(let j=0;j<levels;j++)for(const side of [-1,1]){
          if(p<.43&&side===1&&(j+n)%3===0)continue;
          const f=.19+j*.63/(levels-1),ux=mix(x,tx,f),uy=mix(y,ty,f);
          const at=start+grow*f+.018+(side===1?.025:0);
          const bend=theta+side*(.64+.15*Math.sin(j*1.34+n%5));
          const len=mix(43,65,p)+(j%2)*11, [mx,my]=end(ux,uy,bend,len*.56);
          const g1=mix(.18,.14,p),g2=mix(.18,.13,p),g3=mix(.18,.14,p);
          const [ex,ey]=end(mx,my,bend-side*.14,len*.44);
          if(!live(at,ux,uy,mx,my,width*.53,green?"#82e8a0":ice[(n+j)%ice.length],g1))continue;
          if(live(at+g1,mx,my,ex,ey,width*.33,green?"#9de5a7":ice[(n+j+1)%ice.length],g2)){
            flower(on+.13+(j%2)*.10+(side===1?.035:0),ex,ey,bend,j*2+(side===1?1:0));
          }
          if((j+n)%3!==0||p>.64){
            const ax=bend+side*.64,[vx,vy]=end(mx,my,ax,len*.48);
            if(live(at+g1+.025,mx,my,vx,vy,width*.21,green?"#c6f3a3":ice[(n+j+2)%ice.length],g3)&&((j+n+side)%3===0||p>.80)){
              flower(on+.23+(j%2)*.09,vx,vy,ax,j*3+3);
            }
          }
        }
        cue(S,x,y,trunk);
      });
      S.mem.treeQueue=queue.filter(q=>{
        if(q.at>S.t+1e-8)return true;
        if(q.type==="laser"){
          if(S.laser)S.laser(q.x1,q.y1,q.x2,q.y2,{color:q.color,width:q.width,grow:q.grow,warn:Math.max(q.grow,q.fireAt-S.t),live:q.off-q.fireAt,fade:.26});
          return false;
        }
        // These are free petals rather than temporary glowing branch pieces.
        // Gravity keeps them moving until the engine culls them beyond the screen.
        cue(S,q.x,q.y,q.c);
        const spring=q.p>.38, arms=spring?5:4,bias=q.a+(q.n%5)*.22;
        // Budget 29 petals across each five late blossoms (~2,000 in 30 seconds).
        // Rotate separated gaps and preserve the trajectories of retained pellets.
        const late=S.t>=30?(S.mem.lateFlowerIndex=(S.mem.lateFlowerIndex??-1)+1):-1;
        const previousLateTotal=(n)=>Math.floor(n*493/100)-Math.floor(n*40/69);
        const keep=late<0?arms*2:Math.floor(previousLateTotal(late+1)/2)-Math.floor(previousLateTotal(late)/2);
        const omit=late<0?[]:[late%10,(late+3)%10,(late+7)%10,(late+5)%10,(late+1)%10,(late+8)%10,(late+2)%10,(late+4)%10,(late+6)%10,(late+9)%10].slice(0,arms*2-keep);
        for(let j=0;j<arms;j++){
          const axis=bias+j*TAU/arms;
          for(const k of [-1,1]){
            if(omit.includes(2*j+(k===1?1:0)))continue;
            const a=axis+k*.18,r=spring?8:6,speed=mix(32,54,q.p),fallScale=.75;
            // Slow the blossom pellets vertically without changing their sideways spread.
            S.shot(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r,a,speed,q.c,k===1?3.55:2.70,{kind:spring?"frostPetal":"frostSnow",hitR:k===1?2.55:1.84,life:40,ax:Math.cos(a)*8,vy:Math.sin(a)*speed*fallScale,ay:(Math.sin(a)*8+mix(26,41,q.p))*fallScale});
          }
        }
        return false;
      });
      if(p>.34)every(S,"fallingSeeds",mix(2.01,1.29,p),n=>{
        const x=S.mem.frostRoot??S.W*.5,y=3;
        fan(S,x,y,9,(p>.75&&n%6===5?aim(S,x,y):DOWN+cycle([-.28,-.08,.31,.12],n)),.137,mix(117,158,p),["#edff8e","#f9aa78","#eeb3d6"][n%3],3.6,{kind:"frostStem",hitR:2.75,life:40});
      },21.5);
    },
    square(S){
      const routeY=S.H-56,mid=S.W*.5,tapSec=8/120,span=106*tapSec,margin=7.1,v=125;
      const taper=2/2.66,rampEmits=2.66+2*2.66;
      const emitTime=(j)=>j<=rampEmits?.34+(-1+Math.sqrt(1+4*taper*j))/(2*taper):3+(j-rampEmits)/5;
      const plan=S.mem.squarePlan??=Array.from({length:14*22},(_,i)=>{
        const epoch=Math.floor(i/22),wave=i%22,dir=epoch%2===0?1:-1;
        const fromX=mid+(dir>0?wave:22-wave)*span,safeX=fromX+dir*span;
        const hitTime=(Math.hypot(routeY-89,fromX-mid)-15)/v;
        const t=epoch*6+emitTime(wave+1)+hitTime-.13;
        return {t,fromX,safeX,routeY,dir,epoch,wave,tapSec,cueAt:t-.12};
      });
      S.mem.squareTap=plan.find(z=>z.t+tapSec+.02>=S.t)??null;
      function lineAt(t){
        let a=0,b=plan.length;
        while(a<b){const m=(a+b)>>1;if(plan[m].t<=t)a=m+1;else b=m;}
        if(a===0)return mid;
        const z=plan[a-1];
        return mix(z.fromX,z.safeX,clamp((t-z.t)/tapSec,0,1));
      }
      const route=(t)=>{
        const l=lineAt(t-.029),h=lineAt(t+.029);
        return [Math.min(l,h),Math.max(l,h)];
      };
      const points=squarePoints;
      function fitsRoute(angle,speed,from){
        // Rotate the entire equally spaced outline. Ordinary spaces between
        // beads cross the pocket; no pellet is skipped or made harmless.
        const radius=Math.hypot(routeY-q.y,Math.abs(q.x-mid)+22*span+margin);
        const begin=Math.max(.12,(Math.abs(routeY-q.y)/Math.SQRT2-15-2*margin)/speed);
        const end=(radius-15+2*margin)/speed;
        const tStep=.035;
        let oldY=Infinity,oldX=Infinity;
        for(const [ux,uy] of points){
          oldY=Infinity;oldX=Infinity;
          for(let age=begin;age<=end+tStep;age+=tStep){
            const theta=angle+q.turn*age,c=Math.cos(theta),s=Math.sin(theta),r=15+age*speed;
            const x=q.x+r*(ux*c-uy*s),y=q.y+r*(ux*s+uy*c);
            if(Number.isFinite(oldX)&&Math.min(oldY,y)<=routeY+margin&&Math.max(oldY,y)>=routeY-margin){
              const [l,h]=route(from+age-tStep),[l2,h2]=route(from+age);
              const lo=Math.min(l,l2),hi=Math.max(h,h2),dx=x-oldX,dy=y-oldY,den=dx*dx+dy*dy||1;
              const endpoint=(i,j)=>Math.hypot(i-clamp(i,lo,hi),j-routeY);
              if(endpoint(oldX,oldY)<=margin||endpoint(x,y)<=margin)return false;
              for(const cx of [lo,hi]){
                const k=clamp(((cx-oldX)*dx+(routeY-oldY)*dy)/den,0,1);
                if(Math.hypot(oldX+dx*k-cx,oldY+dy*k-routeY)<=margin)return false;
              }
              if(dy!==0){
                const t=(routeY-oldY)/dy;
                if(t>=0&&t<=1&&oldX+dx*t>=lo&&oldX+dx*t<=hi)return false;
              }
            }
            oldX=x;oldY=y;
          }
        }
        return true;
      }
      function align(desired,speed){
        for(let k=0;k<=28;k++){
          const offset=k*.014;
          if(fitsRoute(desired+offset,speed,S.t))return desired+offset;
          if(k&&fitsRoute(desired-offset,speed,S.t))return desired-offset;
        }
        // Extreme bait positions are capped by a complete sweep of one quadrant.
        for(let k=0;k<40;k++){
          const angle=k*TAU/160;
          if(fitsRoute(angle,speed,S.t))return angle;
        }
        return desired;
      }
      const epoch=Math.floor(S.t/6),elapsed=S.t-epoch*6;
      let q=S.mem.squareCycle;
      if(!q||q.epoch!==epoch){
        const {x,y}=boss(S),turn=epoch%2===0?.42:-.42;
        // Mark where the center was when the bait was sampled. All of this cycle's
        // squares keep that origin even while the boss moves, for reproducibility.
        q=S.mem.squareCycle={epoch,gain:0,n:0,x,y,turn,v};
        S.mem.squareReset={x,y,t:S.t,safeX:plan[epoch*22]?.safeX??mid,routeY,tapWindow:.65};
        cue(S,x,y,"#c1deff");
      }
      const rate=elapsed<.34?0:1+4*clamp((elapsed-.34)/2.66,0,1);
      S.mem.squareRate=rate;
      q.gain+=rate*S.dt;
      while(q.gain+1e-8>=1){
        q.gain-=1;
        const n=q.n++,R0=15,speed=q.v,entry=plan[22*epoch+n];
        const tx=entry?.fromX??mid,dist=Math.hypot(routeY-q.y,tx-q.x);
        const near=Math.atan2(routeY-q.y,tx-q.x)-DOWN-q.turn*(dist-R0)/speed;
        const angle=align(near,speed);
        const color=cycle(["#a1bfff","#e0aaff","#b6e7fc","#c8baff"],n);
        for(const [ux,uy] of points){
          const v0=Math.cos(angle),w0=Math.sin(angle),dx=ux*v0-uy*w0,dy=ux*w0+uy*v0;
          S.shot(q.x+R0*dx,q.y+R0*dy,0,0,color,3.1,{kind:"round",squareWave:n,squareEpoch:epoch,hitR:2.8,arm:.12,keep:true,life:5.8,update(b,N){
            const a=angle+q.turn*b.age,v=Math.cos(a),w=Math.sin(a),r=R0+b.age*speed;
            const dx=ux*v-uy*w,dy=ux*w+uy*v;
            b.vx=speed*dx-r*q.turn*dy;b.vy=speed*dy+r*q.turn*dx;
            b.x=q.x+r*dx-b.vx*N.dt;b.y=q.y+r*dy-b.vy*N.dt;
            // All angles lie beyond the arena when radius exceeds its far corner.
            if(r>Math.hypot(N.W,N.H)+85)b.dead=true;
          }});
        }
      }
    },
    orbitCat(S){
      // Two independent, counter-rotating streams; do not add radial volleys.
      const {x,y}=boss(S),rings=[
        {key:"orbitViolet",dir:1,turn:.73,pulse:.108,arms:5,r:42,speed:137,tint:["#c4adff","#a8ddff"],phase:.18},
        {key:"orbitAmber",dir:-1,turn:.36,pulse:.172,arms:5,r:52,speed:107,tint:["#ffe298","#ffc4a4"],phase:.57}
      ];
      S.mem.orbitHubs=rings.map(o=>({x,y,r:o.r,angle:o.phase+o.dir*o.turn*Math.max(0,S.t-.5),tint:o.tint[0],arms:o.arms}));
      for(const o of rings)every(S,o.key,o.pulse,n=>{
        const pivot=o.phase+o.dir*o.turn*Math.max(0,S.t-.5);
        for(let i=0;i<o.arms;i++){
          const a=pivot+TAU*i/o.arms,angle=a+o.dir*(Math.PI*.50-.10);
          const bx=x+Math.cos(a)*o.r,by=y+Math.sin(a)*o.r;
          S.shot(bx,by,angle,o.speed,o.tint[(i+(n%8===0?1:0))%2],4.6,
            {kind:"orbitLight",orbitLayer:o.key,arm:.08,hitR:2.85,life:5.5});
        }
      },o.dir>0?.54:.67);
    },
    scales(S){
      const hard=Number.isFinite(S.hp)&&Number.isFinite(S.maxHp)
        ?S.hp<=S.maxHp*.5:S.t>=27;
      const queue=S.mem.scalesQueue??=[];
      const lag=.7,initial=15,baseV=86,zigV=140,apex=1.48,delta=TAU/6;
      const vertices=(n,i)=>{
        const a=n.theta+i*delta;
        return {x:Math.cos(a),y:Math.sin(a)};
      };
      const tip=(n,i)=>{
        const a=n.theta+(i+.5)*delta;
        return {x:apex*Math.cos(a),y:apex*Math.sin(a)};
      };
      // Dots on each edge inherit an exactly scaled copy of that edge.
      function edge(n,p1,p2,dots,speed,color,type,r=2.85,seedX=n.x,seedY=n.y){
        for(let j=0;j<dots;j++){
          const f=j/dots,ux=mix(p1.x,p2.x,f),uy=mix(p1.y,p2.y,f);
          const norm=Math.hypot(ux,uy);
          S.shot(seedX+ux*initial,seedY+uy*initial,Math.atan2(uy,ux),speed*norm,color,r,{kind:type,hitR:r-.30,arm:.10,life:10});
        }
      }
      every(S,"scalesHex",hard?1.58:2.55,i=>{
        const {x,y}=boss(S),n={x,y,i,theta:cycle([0,.19,-.13,.29,-.26],i),hard};
        // Both meshes start at the same radius. The faster one catches the
        // first at the exact same point despite the boss drifting elsewhere.
        cue(S,x,y,"#ffdf83");
        for(let h=0;h<6;h++)edge(n,vertices(n,h),vertices(n,h+1),hard?13:10,baseV,"#ffcf71","round");
        queue.push({at:S.t+lag,n,kind:"zig"});
        if(hard)queue.push({at:S.t+lag*zigV/(zigV-baseV)+.12,n,kind:"return"});
      },.33);
      S.mem.scalesQueue=queue.filter(q=>{
        if(q.at>S.t+1e-8)return true;
        const n=q.n;
        if(q.kind==="zig"){
          cue(S,n.x,n.y,"#9bffe4");
          for(let h=0;h<6;h++){
            const a=vertices(n,h),b=tip(n,h),c=vertices(n,h+1);
            edge(n,a,b,n.hard?10:8,zigV,"#80f6df","round",2.65);
            edge(n,b,c,n.hard?10:8,zigV,"#80f6df","round",2.65);
          }
        }else{
          const to=boss(S),catchR=initial+baseV*lag*zigV/(zigV-baseV);
          for(let h=0;h<6;h++){
            const a=vertices(n,h),b=tip(n,h),c=vertices(n,h+1);
            const mx=(a.x+b.x+c.x)/3,my=(a.y+b.y+c.y)/3;
            const ox=n.x+catchR*mx,oy=n.y+catchR*my;
            const angle=Math.atan2(to.y-oy,to.x-ox),speed=147;
            const stop=Math.max(.2,Math.hypot(to.x-ox,to.y-oy)/speed);
            // The detached six scales remain triangles while returning inwards,
            // then exit naturally on the far side; each tip is a bright marker.
            for(const [u,v] of [[a,b],[b,c],[c,a]])for(let j=0;j<7;j++){
              const f=j/7, px=ox+(mix(u.x,v.x,f)-mx)*41, py=oy+(mix(u.y,v.y,f)-my)*41;
              S.shot(px,py,angle,speed,"#f79794",j===0?3.45:2.65,{kind:"round",scalesReturn:true,hitR:j===0?2.9:2.15,arm:.17,keep:true,life:Math.min(6,stop+2.2)});
            }
          }
        }
        return false;
      });
    },
    catDecoys(S){
      const cats=S.mem.cats, repr=S.mem.catReprisals;
      const shapes=[{sides:0,n:16,color:"#ffb9db"},{sides:3,n:15,color:"#a7e9ff"},{sides:4,n:16,color:"#ffd995"}];
      // All cats use matching geometry; only the phase angle reveals which aims at the player.
      // The slower inner outline follows the first from the same origin.
      every(S,"catShapes",1.82,n=>{
        S.mem.catWave={at:S.t,shape:shapes[n%3],next:0,
          angles:cats.map(c=>aim(S,c.x,c.y))};
      },.56);
      const wave=S.mem.catWave;
      // A full 2.5 seconds after the square echo, not just its first row.
      if(wave?.shape.sides===4&&wave.next===0)S.mem.catShapes.at=wave.at+.21+2.5;
      if(wave){
        const {sides,n,color}=wave.shape, step=TAU/n;
        while(wave.next<2&&S.t-wave.at+1e-7>=wave.next*.21){
          const echo=wave.next++,speed=echo?86:115;
          for(const [i,c] of cats.entries()){
            if(c.hp<=0)continue;
            const a=wave.angles[i]+(c.decoy?step/2:0);
            for(let j=0;j<n;j++){
              const th=j*step,corner=sides?TAU/sides:0;
              const radius=sides?Math.cos(corner/2)/Math.cos(th%corner-corner/2):1;
              S.shot(c.x,c.y,a+th,speed*radius,color,echo?4:4.5,{arm:.09,life:7.8});
            }
          }
        }
      }
      // 75 opposing pairs per second, 225 pairs total. No drops or clear credit.
      for(const p of repr){
        while(p.n<225&&S.t+1e-7>=p.at+p.n/75){
          const a=p.n++*.52;
          S.shot(p.x,p.y,DOWN+a,244,"#9fed80",4.7,{kind:"leaf",curve:.31});
          S.shot(p.x,p.y,DOWN-a+Math.PI,278,"#e9cb72",4.7,{kind:"leaf",curve:-.31});
        }
      }
      S.mem.catReprisals=repr.filter(p=>S.t<p.at+3);
    },
    zipper(S){
      const W=S.W,H=S.H,heat=clamp(S.t/44,0,1),band=S.mem.zipperBand??=[];
      const yAt=(z,side,a)=>side===0?z.y0+z.va*a:z.y1+z.vb*a;
      const slit=(z,side,a)=>{
        const u=clamp(a/z.meet,0,1),smooth=u*u*(3-2*u);
        return {x:z.x+(side===0?1:-1)*z.dir*z.offset*(1-smooth),r:mix(z.h0,z.h1,smooth)};
      };
      // Accelerate the cadence as time or HP progresses, without altering the two converging openings.
      const damageHeat=S.maxHp>0?clamp(1-S.hp/S.maxHp,0,1):0,pressure=Math.max(clamp(S.t/35,0,1),damageHeat);
      every(S,"zipper",mix(1.66,.86,pressure),n=>{
        // The two openings disagree at first. Watch the colored stopper pairs:
        // the slow row gets caught and both teeth share ONE surviving slit.
        const order=[.29,.68,.42,.72,.46,.30,.61,.38,.70,.51];
        const y0=24,y1=-36,va=mix(182,196,heat),vb=va+47;
        const z={id:n,at:S.t,x:W*cycle(order,n),y0,y1,va,vb,meet:(y0-y1)/(vb-va),
          dir:n%2===0?1:-1,offset:mix(52,64,heat),h0:34,h1:mix(24,20,heat)};
        band.push(z);
        for(const side of [0,1]){
          const color=side===0?"#ff9bb9":"#83edfa",end=side===0?"#ffe0b8":"#dcfffa";
          const start=slit(z,side,0),spd=side===0?z.va:z.vb,y=side===0?z.y0:z.y1;
          for(const face of [-1,1])for(let i=0;i<51;i++){
            const o=i*10.6+((i>0&&side===1)?4.7:0),edge=i===0;
            const stagger=edge?0:(i%2===0?-2:2)*(side===0?1:-1);
            const atX=start.x+face*(start.r+o);
            // Distant parts of the comb are decoration outside the board until
            // its slit slides. Keep only teeth that can enter the visible plane.
            if(atX<-90||atX>W+90)continue;
            S.shot(atX,y+stagger,DOWN,spd,edge?end:color,edge?5.3:3.53,
              {kind:edge?"zipperCap":"zipperTooth",hitR:edge?4:3.44,arm:.06,keep:true,life:3.25,update(b,N){
                const h=slit(z,side,b.age),next=h.x+face*(h.r+o);
                b.vx=(next-b.x)/N.dt;b.vy=spd;
                if(b.y>H+32)b.dead=true;
              }});
          }
        }
        cue(S,z.x,y0,"#daf4ff");
      },.32);
      S.mem.zipperBand=band.filter(z=>yAt(z,0,S.t-z.at)<H+35);
      S.mem.zipperLocks=S.mem.zipperBand.map(z=>{
        const age=S.t-z.at,A=slit(z,0,age),B=slit(z,1,age);
        return {id:z.id,leftA:A.x-A.r,rightA:A.x+A.r,yA:yAt(z,0,age),leftB:B.x-B.r,rightB:B.x+B.r,
          yB:yAt(z,1,age),meetX:z.x,meetY:yAt(z,0,z.meet),progress:clamp(age/z.meet,0,1),meetIn:z.meet-age,
          lowerLead:z.at+(H-56-z.y1)/z.vb,lowerTrail:z.at+(H-56-z.y0)/z.va};
      });
    }
  };
  const fire=(key,S)=>{const f=shots[typeof key==="string"?key:key.key];if(f)f(S);};
  // Optional lightweight generic route support; stage controls scheduling.
  const waves=(key,S)=>{
    const {x,y}=boss(S);
    if(key==="ring")return ring(S,x,y,12,S.t*.51,108,"#94ccff",3);
    fan(S,x,y,key==="aim"?5:7,key==="aim"?aim(S,x,y):DOWN,.17,125,"#ffd49a",2.8,{kind:"rice"});
  };
  window.PATTERNS=Object.freeze({phases,fire,waves,loomX});
})();