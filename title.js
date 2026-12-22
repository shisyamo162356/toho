
(()=>{
const KEY="lantern-extra-volume-v1",defaults={bgm:100,se:100};
let v={...defaults},shown="",entered=0;
try{const last=JSON.parse(localStorage.getItem(KEY));for(const k of Object.keys(v))if(Number.isFinite(last?.[k]))v[k]=Math.round(Math.max(0,Math.min(100,last[k])))}catch{}
const by=id=>document.getElementById(id), art=by("titleArt"), c=art.getContext("2d");
const motion=matchMedia("(prefers-reduced-motion: reduce)");

const hero=new Image();hero.src=window.LOCAL_ART?.["art/dialogue-player.png"]||"art/dialogue-player.png";
const nightArt=new Image(),nightPath="art/lantern/ui/night.png";nightArt.src=window.LOCAL_ART?.[nightPath]||nightPath;
const ink=document.createElement("canvas");let silhouetteReady=false;
function prepareInk(){
 if(!hero.complete||!hero.naturalWidth||silhouetteReady)return;
 ink.width=hero.naturalWidth;ink.height=hero.naturalHeight;
 const a=ink.getContext("2d");a.drawImage(hero,0,0);
 a.globalCompositeOperation="source-in";a.fillStyle="#784e88";a.fillRect(0,0,ink.width,ink.height);
 silhouetteReady=true;
}
// Separate the cool fox fires from the warmer will-o'-the-wisps.
const flames=[
 [365,171,1.03,-1,0],[587,180,.86,1,1],[616,270,1.03,1,0],[383,279,.88,-1,1],
 [337,344,.91,-1,0],[610,385,1.20,1,1],[362,416,1.02,1,1],[558,430,.78,-1,0],[472,92,.67,1,0]
];
function flute(x,y,size,flip,warm,t,i){
 const beat=motion.matches?0:Math.sin(t*1.65+i*1.71), sway=motion.matches?0:Math.sin(t*1.15+i*.74);
 const a=warm?["#eb8e66","#ffb867","#fff0b6"]:["#5c9dba","#83f2d7","#d7fff1"];
 c.save();c.translate(x+sway*5,y+beat*6);c.scale(size*flip,size);
 const glow=c.createRadialGradient(0,0,1,0,0,29);glow.addColorStop(0,a[1]+"7a");glow.addColorStop(.52,a[0]+"37");glow.addColorStop(1,a[0]+"00");
 disc(0,0,29,glow);
 const path=(s,color)=>{
 c.save();c.scale(s,s);c.fillStyle=color;c.beginPath();c.moveTo(0,12);
 c.bezierCurveTo(-11,11,-15,-1,-7,-8);c.bezierCurveTo(-7,-2,-3,-2,-3,-7);
 c.bezierCurveTo(-5,-15,5,-16,6+beat*2,-26);c.bezierCurveTo(15,-13,4,-11,10,-7);
 c.bezierCurveTo(16,-3,12,8,0,12);c.fill();c.restore();
 };
 path(.96,a[0]);path(.68,a[1]);path(.33,a[2]);
 c.fillStyle=a[2];c.globalAlpha=.68;disc(4+sway*3,-25+beat*5,1.24,a[2]);disc(-8,-16,.8,a[1]);c.restore();
}

const stars=Array.from({length:118},(_,i)=>[(i*213.61)%640,(i*173.23)%416,.6+i%4*.27]);
function change(k,n){
 if(!Number.isFinite(Number(n)))return;
 v[k]=Math.max(0,Math.min(100,Math.round(Number(n))));
 try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}
 sync();
}
function sync(){for(const k of ["bgm","se"]){const input=by(k+"Volume"),out=by(k+"Value");if(input)input.value=v[k];if(out)out.textContent=v[k]+"%"}}
for(const k of ["bgm","se"]){by(k+"Volume")?.addEventListener("input",e=>change(k,e.target.value));}
function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function tree(x,y,h,sp,col){
 c.fillStyle=col;c.beginPath();c.moveTo(x-2,y);c.lineTo(x-2,y-h*.57);c.lineTo(x-sp*.54,y-h*.15);
 c.lineTo(x-sp*.34,y-h*.49);c.lineTo(x-sp*.53,y-h*.42);c.lineTo(x-sp*.27,y-h*.75);
 c.lineTo(x-sp*.36,y-h*.69);c.lineTo(x,y-h);c.lineTo(x+sp*.36,y-h*.69);
 c.lineTo(x+sp*.27,y-h*.75);c.lineTo(x+sp*.53,y-h*.42);c.lineTo(x+sp*.34,y-h*.49);
 c.lineTo(x+sp*.54,y-h*.15);c.lineTo(x+2,y-h*.57);c.lineTo(x+2,y);c.closePath();c.fill();
}
function draw(now){
 if(!["boot","title","practice","settings","config","help"].includes(shown)||art.hidden)return;
 const box=art.getBoundingClientRect(),dpr=Math.min(2.4,window.devicePixelRatio||1);
 const pw=Math.max(640,Math.round(box.width*dpr)),ph=Math.max(480,Math.round(box.height*dpr));
 if(art.width!==pw||art.height!==ph){art.width=pw;art.height=ph;}
 c.setTransform(pw/640,0,0,ph/480,0,0);c.imageSmoothingEnabled=false;
 const t=motion.matches?2:(now-entered)/1000;
 const loaded=nightArt.complete&&nightArt.naturalWidth;
 if(loaded){c.imageSmoothingEnabled=true;c.drawImage(nightArt,0,0,640,480);c.imageSmoothingEnabled=false;}
 else{
 const night=c.createLinearGradient(0,0,0,480);
 night.addColorStop(0,"#070a19");night.addColorStop(.58,"#1c1836");night.addColorStop(1,"#191721");
 c.fillStyle=night;c.fillRect(0,0,640,480);
 const halo=c.createRadialGradient(484,139,41,484,139,216);
 halo.addColorStop(0,"#f0a9b044");halo.addColorStop(.46,"#98618939");halo.addColorStop(1,"#86579400");
 c.fillStyle=halo;c.fillRect(220,0,420,450);
 const moon=c.createLinearGradient(460,68,510,204);moon.addColorStop(0,"#ffefca");moon.addColorStop(.65,"#e7b7b9");moon.addColorStop(1,"#ab6f9a");
 disc(486,133,74,moon);
 c.save();c.beginPath();c.arc(486,133,74,0,Math.PI*2);c.clip();
 for(let j=0;j<26;j++){
  const x=419+(j*31.33)%133,y=67+(j*73.1)%128;
  c.globalAlpha=.07+(j%4)*.022;c.fillStyle=j%2?"#775b89":"#fff5d9";
  c.beginPath();c.ellipse(x,y,16+j%6*3,7+j%3*2,.2,0,Math.PI*2);c.fill();
 }
 c.restore();
 for(const [i,[x,y,r]] of stars.entries()){
  c.globalAlpha=.18+.34*(.5+.5*Math.sin(t*.78+i*.83));disc(x,y,r,i%3===0?"#ffcf9b":"#d4d0ff");
 }
 c.globalAlpha=1;
 for(let layer=0;layer<3;layer++){
  const amplitude=26+layer*17, y=334+layer*44, color=["#27223c","#1a202f","#111824"][layer];
  c.fillStyle=color;c.beginPath();c.moveTo(0,480);
  for(let x=0;x<=640;x+=8)c.lineTo(x,y+Math.sin(x*.018+layer*2.1)*amplitude*.42+Math.sin(x*.047+layer)*amplitude*.16);
  c.lineTo(640,480);c.closePath();c.fill();
  for(let i=0;i<20;i++){
   const x=(i*47.1+layer*77)%678-15, top=y+Math.sin(x*.018+layer*2.1)*amplitude*.42;
   tree(x,top+14,25+((i*17+layer*23)%79),15+(i%4)*9,color);
  }
 }
 for(let j=0;j<15;j++){
  const x=(j*96.37+t*(6+j%4*3))%694-24,y=284+(j*41.1)%161+Math.sin(t*.6+j*4)*11;
  c.globalAlpha=.14+.24*(.5+.5*Math.sin(t*1.3+j));disc(x,y,1.9+j%3*.9,"#ffe0aa");c.globalAlpha=1;
 }
 }
 if(shown==="title"){
  const appear=Math.min(1,Math.max(0,(t-.21)*2.05)),e=1-(1-appear)**3;
  const x=489+(1-e)*36,y=441+Math.sin(t*1.5)*1.8;
  c.save();c.globalAlpha=e;
  c.strokeStyle="#edbfb34a";c.lineWidth=.75;
  for(const r of [116,141]){c.beginPath();c.arc(487,222,r,-2.28,2.62);c.stroke()}
  for(const [i,f] of flames.entries())if(i<5)flute(...f,t,i);
  prepareInk();
  if(silhouetteReady){
   const h=384,w=h*hero.naturalWidth/hero.naturalHeight;
   c.globalAlpha=e*.89;
   c.drawImage(ink,x-w/2+26,y-h+7,w*1.08,h*1.08);
   c.globalAlpha=e;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
   c.drawImage(hero,x-w/2,y-h,w,h);
   c.imageSmoothingEnabled=false;
  }else window.ART?.portrait?.(c,"player",x,y,t,{scale:2.26,pose:"spell"});
  for(const [i,f] of flames.entries())if(i>=5)flute(...f,t,i);
  c.restore();
 }
 const fog=c.createLinearGradient(0,0,640,0);fog.addColorStop(0,"#090a21ae");fog.addColorStop(.53,"#11102453");fog.addColorStop(1,"#0c0c2100");
 c.fillStyle=fog;c.fillRect(0,0,640,480);

}
window.TITLE={screen(id){if(shown!==id){shown=id;entered=performance.now()}art.hidden=!["boot","title","practice","settings","config","help"].includes(id);},draw,sync,
 volume(k){return (v[k]??100)/100},reset(){for(const k of Object.keys(defaults))change(k,defaults[k])}};
sync();
})();
