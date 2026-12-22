// All drawing is inside the 384 × 448 field. t in seconds, p = 0..1.
const FlightSky=(()=>{
const {sin,cos,PI}=Math,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x))
const names=['霧の森','鈴渡りの谷','谷の上空','森の奥','明けぬ雲海','木漏れ日の昼寝猫','凍てつきもまた新芽の前触れなり','廻る宇宙猫','禁忌にして最強最悪の遺物','共通スペル・二尾の刻']
function above(c,I,t,spell=0,collapse=0,alpha=1){
 const v=ease(collapse),s=cl(spell),b=c.globalAlpha*alpha
 c.save();c.beginPath();c.rect(0,0,384,448);c.clip()
 c.globalAlpha=b
 let x=-64+12*sin(t*.17),y=-28+6*cos(t*.21)
 c.drawImage(I['bg/4'],x,y)
 if(v>0){
 for(let j=0;j<64;j++){
  c.save();c.translate(192+v*(14*sin(j*.35+t*3)+36*v*cos(j*21+t)),7*j)
  if(sin(j*.33+t*1.55)>1.15-v)c.scale(-1,1)
  c.drawImage(I['bg/4'],0,j*7-y,512,7,-256,0,512,7);c.restore()
 }}
 for(let j=0;j<5;j++){
 let w=238+j*73,h=w*.24,span=384+w,u=(t*(9+j*7)+j*177)%span
 c.globalAlpha=b*(.45+j*.1);c.drawImage(I['bg/cloud'],384-u,16+25*j+6*sin(t*.28+j),w,h)
 }
 // Project the moving cloud map in horizontal strips.
 for(let j=0;j<2;j++){
 let map=I['bg/9']
 for(let r=0;r<272;r+=3){
 let q=(r+24)/296,src=(70/q+t*(31+j*24))%510,sw=175/(q+.28),sx=255-sw/2+27*sin(t*.27+j)+v*83*sin(r*.034+t*3)
 c.globalAlpha=b*(j?.76:.62)*ease(r/42)
 let pos=0
 while(pos<sw){let start=((sx+pos)%512+512)%512,dx=Math.min(512-start,sw-pos);if(dx<.0001)break
 c.drawImage(map,start,src,dx,Math.min(2,1.55/(q+.3)),384*pos/sw,176+r,384*dx/sw+.4,3);pos+=dx}
 }}
 c.globalAlpha=b*(.26+.26*s);c.fillStyle='#0a0c29';c.fillRect(0,0,384,448)
 if(s>0){
 for(let side of [-1,1]){
 c.save();c.translate(192+side*172,220);c.rotate(-side*.15)
 c.globalAlpha=b*.135*s;c.fillStyle=side==1?'#df83bb':'#9ac7ff'
 for(let n=-5;n<7;n++){
 let h=64*n-((t*29)%64)
 c.fillRect(-22,h,44,2)
 for(let l of [-1,1]){c.fillRect(l*22,h,1,64);for(let j=0;j<4;j++)c.fillRect(l*17-2,h+j*16+5,4,8)}
 }
 c.restore()
 }
 c.save();c.translate(192,214)
 for(let j of [-1,1]){
 c.save();c.rotate(t*.21*j+.25*j+v*sin(t*2))
 let r=152+j*28+5*sin(t*1.1+j)
 c.globalAlpha=b*.31*s;c.strokeStyle=c.fillStyle=j<0?'#e49bcb':'#a990ef';c.lineWidth=1.6
 for(let rad of [r,r+10]){c.beginPath();c.arc(0,0,rad,0,6.283);c.stroke()}
 for(let n=0;n<60;n++){c.fillRect(r+2,-1,n%5?4:8,n%5?2:4);c.rotate(PI/30)}
 c.rotate(j*1.8);c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(0,-r+22);c.bezierCurveTo(r*.83,-r+20,r+7,0,r*.47,49);c.bezierCurveTo(r*.25,70,r*.22,16,r*.39,26);c.stroke()
 c.restore()}
 c.restore()}
 if(v>0){c.save();c.globalCompositeOperation='difference';c.fillStyle='#992d78';c.globalAlpha=b*.55*v;c.fillRect(0,0,384,448);c.restore()}
 c.restore()
}

function draw(c,I,k,t,p=0,alpha=1){
 if(k===4||k===8||k===9)return above(c,I,t,k===4?0:1,k===8?p:0,alpha);
 c.save();c.beginPath();c.rect(0,0,384,448);c.clip();c.imageSmoothingEnabled=true
 const op=c.globalAlpha*cl(alpha),a=v=>c.globalAlpha=op*cl(v)
 function mist(x,y,w,h,col,f){c.save();a(f);c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
 function plate(i,f=1){
 let z=1+.035*sin(t*.24)+([0,1,3,4].includes(k)?.095*p:0),size=480*z
 a(f);c.drawImage(I['bg/'+i],192-size/2+13*sin(t*.31),224-size/2+7*sin(t*.25),size,size)}
 if(k!==8)plate([0,1,2,3,4,5,6,8,9][k])
 if(k==6)plate(7,ease((p-.22)/.53))
 if(k==7){a(.29);c.save();c.translate(192,224);c.rotate(t*.047);c.drawImage(I['bg/11'],-340,-340,680,680);c.restore()}
 if(k==8){
 let v=ease(p),q=v*v
 plate(9,.83*v)
 for(let i=0;i<56;i++){
 let x=192+sin(i*.27+t*3)*v*18+sin(i*17+t*4)*q*26
 c.save();c.translate(x,i*8);if(sin(i*.38+t*1.6)>1.17-v*.74)c.scale(-1,1)
 a(v*.62);c.drawImage(I['bg/9'],0,i*9,512,10,-244,0,488,9)
 c.restore()
 }
 c.save();c.globalCompositeOperation='difference';a(.28*v);c.fillStyle='#85b7bb';c.fillRect(0,0,384,448);c.restore()
 }
 if(k==1||k==2){
 for(let i=0;i<47;i++){let y=246+i*4,x=196+32*sin(i*24)+sin(t*1.5+i)*11
 a(.085+.07*cos(i*13+t*2));c.fillStyle='#c3dbff';c.fillRect(x,y,7+14*sin(i),1)}
 }
 if(k==5){for(let j=0;j<7;j++){a(.076);c.fillStyle='#fff0a2';c.beginPath();c.moveTo(230+j*17,0);c.lineTo(-120+j*39+22*sin(t*.6+j),448);c.lineTo(-40+j*39,448);c.fill()}}
 if(k!=7)for(let i=0;i<7;i++)mist(192+200*sin(i*4+t*.2),90+i*51+22*sin(i+t*.36),256,48,k==5?'#fff3aa':'#abcfee',k==0?.24:k==3?.2*(1-p):.095)
 if([0,1,3,4,5].includes(k)){
 for(let i=0;i<9;i++){
 let u=(i/9+t*(k==4?.023:.121))%1,z=.12+1.35*u*u,side=i%2?1:-1
 c.save();c.translate(192+side*(95+97*z),44+450*u*u);c.scale(-side*z,z);c.rotate(.09*sin(i+t))
 a(.8*sin(PI*u)**.6);c.fillStyle=k==5?'#153f30':'#091629'
 for(let j=0;j<5;j++){
 let x=68-j*12,y=26-j*22
 c.beginPath();c.moveTo(-72,y-65);c.lineTo(x,y);c.lineTo(-70,y-22);c.fill()
 for(let l=0;l<9;l++){c.beginPath();c.ellipse(x-10*l,y-3*l+7*cos(l*7+i+j),13,5+3*sin(l*3+j),.53,0,7);c.fill()}}
 c.restore()
 }
 }
 if(k==2)for(let j=0;j<10;j++){
 let u=(t*.059+j*.1)%1
 mist(192+(j%2?1:-1)*(73+150*u),124+381*u*u,55+175*u,8+42*u,'#ccbdee',.33*sin(PI*u))
 }
 if([0,1,3].includes(k))for(let j=0;j<14;j++){
 let u=(t*.119+j/14)%1,side=j%2?1:-1,r=14+114*u*u
 c.save();c.translate(192+side*(85+160*u*u+19*sin(j*4+t*.4)),92+465*u*u)
 c.rotate(.23*sin(t+j));c.beginPath()
 for(let n=0;n<66;n++){let h=n*2*PI/66,l=r*(.88+.09*sin(h*9+j)+.048*cos(h*21));c.lineTo(l*cos(h),l*sin(h))}
 c.closePath();c.clip();a(.38*ease(u*3)*ease((1-u)*7));c.drawImage(I['bg/10'],j*31%290,j*79%267,200,200,-r,-r,2*r,2*r);c.restore()
 }
 if(k==0||k==3)for(let i=0;i<7;i++){
 let x=192+(i%2?1:-1)*(106+52*cos(i*32+t*.55)),y=(t*16+i*133)%490-22+10*cos(t+i)
 let col=i%2?'#62eed7':'#67aaff';mist(x,y,24,27,col,.52);mist(x,y,7,10,col,.85);mist(x+2*sin(t*5+i),y-6,4,11,col,.74)}
 if(k==7||k==8)for(let i=0;i<163;i++){
 let u=(t*(k==7?.067:.04+.13*p)+i*.618)%1,theta=i*135+t*(k==7?.055:-.14*p),r=u*u*323
 a((.12+u*.27)*(k==8?ease(p):1));c.fillStyle=i%2?'#c8aaff':'#99ecff';c.fillRect(192+r*cos(theta),206+r*sin(theta),1+u,1+u)}
 if(k==6){
 for(let i=0;i<63;i++){let u=(i*71+t*39)%476-12,x=(i*139)%384+14*sin(i+t)
 a((1-ease(p*2))*.28);c.fillStyle='#fff';c.fillRect(x,u,2,2)
 let z=ease((p-.46-.003*(i%55))/.22)
 if(z>0){a(.36);c.fillStyle=i%2?'#ff94ba':'#fff4bc';let x2=i%2?(i*33)%88:384-(i*31)%88
 for(let j=0;j<5;j++){let h=j*1.257+t*.2;c.beginPath();c.arc(x2+4*z*sin(h),14+i*37%426+4*z*cos(h),3*z,0,7);c.fill()}}}
 }
 a([.24,.29,.24,.2,.18,.49,.48,.23,.30*p][k]);c.fillStyle='#090e24';c.fillRect(0,0,384,448)
 // Existing SEASONS.flash handles white-out after settlement.
 c.restore()
}
return {draw,names,ease,above}
})();


// Flight/SkyBattle background packs: rendering only. No gameplay or main character changes.
(()=>{
"use strict";
const ids=[0,1,2,3,4,5,6,7,8,9,10,11,"cloud"], I={};
for(const n of ids){const key="bg/"+n,path="art/flight/"+key+".png",im=new Image();im.src=window.LOCAL_ART?.[path]||path;I[key]=im;}
const ready=k=>({0:[0,10],1:[1,10],2:[2],3:[3,10],4:[4,9,"cloud"],5:[5],6:[6,7],7:[8,11],8:[4,9,"cloud"],9:[4,9,"cloud"]}[k]||[]).every(n=>I["bg/"+n]?.complete&&I["bg/"+n].naturalWidth===(n==="cloud"?640:512));
const clamp=v=>Math.min(1,Math.max(0,v));
const newCanvas=()=>{const c=document.createElement("canvas");c.width=384;c.height=448;return c};
const current=newCanvas(), previous=newCanvas(), frame=newCanvas(), c=current.getContext("2d",{willReadFrequently:true}),old=previous.getContext("2d",{willReadFrequently:true}),out=frame.getContext("2d",{willReadFrequently:true});
let owner=null,lastKey=null,lastSwap=0,frames=0,bossEpoch=null,lastTime=0,spellMix=0,skyMode=null,skyFrameTime=-Infinity,skyFrameId=null;
const skyBuffer=newCanvas(),skyCtx=skyBuffer.getContext("2d",{willReadFrequently:true});
function selection(r,routeB,thaw){
 const key=r.step.baseKey??r.step.key,time=r.time||0;
 if(r.step.bonus==="sheep")return {id:2,t:r.total*.33,p:0};
 if(key==="frost"&&(!r.seasonExit||thaw<.38))return {id:6,t:time,p:Math.min(.90,clamp(time/r.step.time))};
 if(r.mem.dignity)return {id:"dignity"};
 if(key==="orbitCat")return {id:7,t:time,p:clamp(time/r.step.time)};
 if(key==="canopy")return {id:5,t:time,p:clamp(time/r.step.time)};
 if(r.mem.relic&&r.mem.relic.stage===3)return {id:8,t:time,p:clamp(.4+.6*((r.mem.relic.progress??time/r.step.time)-.75)/.25)};
 if(r.step.route===0){const id=time>=48||r.mem.chapter?.number===1?1:0;return {id,t:r.sceneryTravel||0,p:clamp((time-(id?48:0))/(id?30:48))}}
 if(r.idx<routeB)return {id:2,t:r.total*.33,p:0};
 if(r.step.route===1)return {id:3,t:r.sceneryTravel||0,p:clamp(time/65)};
 return {id:r.step.name&&!r.donePhase?9:4};
}
function draw(ctx,r,routeB,thaw,fallback){
 const s=selection(r,routeB,thaw),id=s.id,now=r.total||0;
 if(owner!==r){owner=r;lastKey=null;lastSwap=now;bossEpoch=null;lastTime=now;spellMix=id===9||id===8?1:0;skyMode=null;skyFrameTime=-Infinity;skyFrameId=null;}
 if(r.idx>routeB&&bossEpoch===null)bossEpoch=now;
 const elapsed=Math.max(0,now-(bossEpoch??now)),dt=clamp(now-lastTime);lastTime=now;
 const wantsSpell=id===9||id===8,aim=wantsSpell?1:0;
 spellMix=aim>spellMix?Math.min(aim,spellMix+dt/.45):Math.max(aim,spellMix-dt/.35);
 skyMode=id===4||id===9||id===8?id:null;
 const usable=typeof id==="number"&&ready(id);
 const renderKey=usable?(skyMode!==null?"sky":id):"old:"+id;
 if(lastKey!==renderKey){if(lastKey!==null){old.clearRect(0,0,384,448);old.drawImage(frame,0,0);lastSwap=now;}else lastSwap=now-.65;lastKey=renderKey;}
 c.clearRect(0,0,384,448);
 c.fillStyle="#101827";c.fillRect(0,0,384,448);
 if(!usable)fallback(c,id);
 if(usable&&skyMode!==null){
  // Background only at 30 Hz; the game, hit detection and replay stay at their normal rate.
  if(now-skyFrameTime>=1/30-1e-6||skyFrameId!==id||lastKey!=="sky"){
   skyCtx.clearRect(0,0,384,448);skyCtx.fillStyle="#101827";skyCtx.fillRect(0,0,384,448);
   FlightSky.above(skyCtx,I,elapsed,FlightSky.ease(spellMix),id===8?s.p:0);skyFrameTime=now;skyFrameId=id;
  }
  c.drawImage(skyBuffer,0,0);
 }else if(usable){FlightSky.draw(c,I,id,s.t,s.p);skyFrameId=null;}
 out.clearRect(0,0,384,448);out.drawImage(current,0,0);
 const mix=FlightSky.ease((now-lastSwap)/.65);
 if(mix<1){out.save();out.globalAlpha=1-mix;out.drawImage(previous,0,0);out.restore();}
 ctx.drawImage(frame,0,0);frames++;
 return id===8&&usable;
}
window.FLIGHT_BG=Object.freeze({draw,selection,ready,stats:()=>({frames,lastKey,skyMode,spellMix,loaded:ids.filter(n=>I["bg/"+n].complete&&I["bg/"+n].naturalWidth).length})});
})();
