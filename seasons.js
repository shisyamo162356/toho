(()=>{
"use strict";
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>clamp(v)**2*(3-2*clamp(v)),lerp=(a,b,t)=>a+(b-a)*t;
const hash=n=>{const v=Math.sin(n*91.17+31.7)*43758.5453123;return v-Math.floor(v)};
const rgb=(a,b,t)=>"rgb("+a.map((x,i)=>Math.round(lerp(x,b[i],t))).join(",")+")";
const petals=[[197,105,138],[226,155,139],[223,184,103],[185,132,198],[144,178,198],[225,196,182]];
const flowers=Array.from({length:224},(_,i)=>{
 const depth=.07+hash(i*3+30)*.93,side=i%2?1:-1;
 return {depth,side,offset:.15+hash(i*6+8)*.85,r:1.8+hash(i+75)*2.2,kind:i%6,open:.16+hash(i*11+6)*.73,angle:hash(i*7+40)*TAU}
}).sort((a,b)=>a.depth-b.depth);
function poly(c,col,pts){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function oval(c,x,y,rx,ry,col,a=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.02,rx),Math.max(.02,ry),a,0,TAU);c.fill();}
function line(c,col,w,pts){c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function branchTree(c,x,y,k,n,p){
 const growth=ease((p-.24)/.54),trunk=18*k,ht=82*k, bark=rgb([50,68,91],[70,65,60],p);
 line(c,bark,trunk*.44,[[x,y],[x-3*k,y-ht*.52],[x+1*k,y-ht]]);
 for(let j=0;j<6;j++){
  const sg=j%2?1:-1, y0=y-ht*(.35+j*.10),xl=x+sg*(20+hash(n*11+j)*23)*k,yl=y0-(14+hash(n+j*8)*22)*k;
  line(c,bark,(2.8-j*.22)*k,[[x-1*k,y0],[x+sg*11*k,y0-11*k],[xl,yl],[xl+sg*5*k,yl-10*k]]);
  line(c,bark,1.2*k,[[x+sg*11*k,y0-11*k],[xl-sg*8*k,yl-20*k]]);
  c.save();c.globalAlpha=(1-growth)*.75;line(c,"#b2cbdc",(2.2-j*.13)*k,[[x+sg*10*k,y0-13*k],[xl,yl-2*k],[xl+sg*5*k,yl-12*k]]);c.restore();
  if(growth>.01){
   c.save();c.globalAlpha=growth;
   for(let m=0;m<9;m++){
    const angle=hash(n*29+j*19+m)*TAU, rr=(3+hash(n*86+j*5+m)*16)*k;
    const px=xl+Math.cos(angle)*rr,py=yl+Math.sin(angle)*rr*.7;
    oval(c,px,py,(8+hash(m+j)*6)*k,(6+hash(m+n)*5)*k,rgb([65,94,87],[78,119,84],p));
    if(m%3===0)oval(c,px,py-2*k,5*k,3.5*k,rgb([139,110,138],petals[(n+j)%6],p));
   }
   c.restore();
  }
 }
}
function draw(c,W,H,seconds,total=60){
 const p=clamp(seconds/total),melt=ease((p-.05)/.75),spring=ease((p-.34)/.62),groundY=H*.28;
 c.save();
 const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,rgb([30,42,65],[53,64,80],melt));sky.addColorStop(.35,rgb([80,105,135],[124,137,124],spring));sky.addColorStop(1,rgb([42,64,91],[51,81,65],spring));c.fillStyle=sky;c.fillRect(0,0,W,H);
 // The dormant moon becomes a warm diffuse spring sun.
 const halo=c.createRadialGradient(W*.68,H*.21,7,W*.68,H*.21,128);
 halo.addColorStop(0,rgb([136,166,196],[196,174,128],spring)+"");
 halo.addColorStop(1,"#bec9d100");c.save();c.globalAlpha=.36;c.fillStyle=halo;c.fillRect(0,0,W,H);c.restore();
 for(let l=0;l<3;l++){
  const pts=[[0,groundY+30]];for(let x=-12;x<=W+12;x+=12){const y=groundY+12+l*16-Math.sin(x*.019+l)*15-Math.sin(x*.043+l*5)*7;pts.push([x,y])}
  pts.push([W,H],[0,H]);poly(c,rgb([43+l*5,61+l*7,84+l*8],[40+l*8,71+l*8,62+l*5],melt),pts);
 }
 const gr=c.createLinearGradient(0,groundY,0,H);gr.addColorStop(0,rgb([75,100,123],[86,111,86],melt));gr.addColorStop(1,rgb([35,56,78],[42,72,61],melt));c.fillStyle=gr;c.beginPath();c.moveTo(0,groundY+39);c.quadraticCurveTo(W*.54,groundY+8,W,groundY+40);c.lineTo(W,H);c.lineTo(0,H);c.fill();
 // A gently curving stream: cold ice-blue in winter, warmer flowing water as it thaws.
 const riverLeft=[],riverRight=[];
 for(let i=0;i<=40;i++){
  const d=i/40,y=groundY+20+(H-groundY-10)*d,mid=W*.50+Math.sin(1.1+d*3.6)*34*d,w=6+57*d*d;
  riverLeft.push([mid-w,y]);riverRight.unshift([mid+w,y]);
 }
 poly(c,rgb([85,113,144],[55,104,112],melt),riverLeft.concat(riverRight));
 line(c,rgb([139,161,184],[105,145,123],melt),1,riverLeft);line(c,rgb([139,161,184],[105,145,123],melt),1,riverRight);
 for(let j=0;j<27;j++){const d=(j+.5)/27,y=groundY+20+(H-groundY-10)*d,x=W*.5+Math.sin(1.1+d*3.6)*34*d,w=(6+57*d*d)*.68;line(c,rgb([115,143,166],[93,144,144],melt),.7+d*.65,[[x-w,y],[x+w*.2,y+1.2],[x+w,y]]);}
 // Ground frost: broad crystalline planes, not luminous dots that could be mistaken for bullets.
 c.save();c.globalAlpha=(1-melt)*.63;
 for(let i=0;i<34;i++){
  const side=i%2?1:-1,d=.18+hash(i*31+4)*.82,y=groundY+28+d*(H-groundY-25),x=W*.5+side*(36+hash(i*3+12)*(W*.49-36)),r=(13+hash(i*7)*27)*d;
  poly(c,"#8eb2cc44",[[x-r,y],[x+r*.1,y-r*.66],[x+r,y-r*.03],[x+r*.1,y+r*.46]]);
  line(c,"#b2d3e260",.55+d*.5,[[x-r,y],[x+r*.1,y-r*.66],[x+r,y-r*.03],[x+r*.1,y+r*.46],[x-r,y]]);
  line(c,"#aac9df61",.6,[[x+r*.1,y-r*.66],[x+r*.1,y+r*.46]]);
 }c.restore();
 // Trees frame the playfield like scenery, while the area near the boss stays readable.
 for(let j=0;j<10;j++){
  const d=.06+j*.09,y=groundY+15+d*(H-groundY+16),scale=.24+d*.86;
  for(const side of [-1,1]){
   const x=W*.5+side*(38+78*d+hash(j*13+side)*38);
   branchTree(c,x,y,scale,j*2+(side<0?0:1),p);
  }
 }
 // Flowers awaken individually over the minute; each is grounded by a stem.
 for(const f of flowers){
  const d=f.depth,stem=ease((p-f.open+.11)/.20),bloom=ease((p-f.open)/.14);
  if(stem<=.01)continue;
  const mid=W*.5+Math.sin(1.1+d*3.6)*34*d,w=10+57*d*d;
  const x=mid+f.side*(w+5+f.offset*(W*.49-w-5)),y=groundY+23+d*(H-groundY-19),sc=.22+.82*d,rr=f.r*sc*bloom,ht=(6+f.r*2.1)*sc*stem;
  line(c,rgb([76,106,88],[100,147,82],spring),.7*sc,[[x,y],[x+.7*sc,y-ht]]);
  oval(c,x-2*sc,y-ht*.39,3.3*sc*stem,1.25*sc,"#668e59",.35);oval(c,x+2.3*sc,y-ht*.57,3*sc*stem,1.1*sc,"#80a267",-.55);
  if(bloom<.015)continue;
  for(let i=0;i<5;i++){const a=f.angle+i*TAU/5;oval(c,x+Math.cos(a)*rr*.56,y-ht+Math.sin(a)*rr*.43,rr*.61,rr*.38,rgb([113,119,133],petals[f.kind],bloom),a);}
  oval(c,x,y-ht,rr*.29,rr*.27,rgb([129,124,115],[222,198,119],bloom));
 }
 // Subdue the scenery; enemy bullets and white hit markers remain dominant.
 const veil=c.createRadialGradient(W*.5,H*.48,30,W*.5,H*.48,H*.70);veil.addColorStop(0,"#111c3933");veil.addColorStop(1,"#0b142f87");c.fillStyle=veil;c.fillRect(0,0,W,H);
 c.restore();
}
function flash(c,W,H,age,reduce){
 if(age<0||age>1.03)return;
 const a=age<.33?ease(age/.33):1-ease((age-.42)/.61);
 c.save();c.globalAlpha=a*(reduce?.38:.96);c.fillStyle="#fffaf0";c.fillRect(0,0,W,H);c.restore();
}
function title(c,W,H,age){
 if(age<.44||age>=2.10)return;
 const alpha=ease((age-.44)/.28)*(1-ease((age-1.68)/.42));if(alpha<=.01)return;
 c.save();c.globalAlpha=alpha;const y=H*.565;
 const haze=c.createLinearGradient(0,y-42,0,y+34);haze.addColorStop(0,"#1b243b00");haze.addColorStop(.5,"#2732419e");haze.addColorStop(1,"#1c263800");c.fillStyle=haze;c.fillRect(21,y-42,W-42,76);
 c.textAlign="center";c.textBaseline="middle";c.font='600 30px "Yu Mincho","Hiragino Mincho ProN",serif';
 const text="冬が明ける",letters=[...text],gap=36;const g=c.createLinearGradient(0,y-18,0,y+12);g.addColorStop(0,"#fffdf1");g.addColorStop(1,"#dcf0c9");c.fillStyle=g;c.strokeStyle="#192b33b5";c.lineWidth=2.0;c.shadowColor="#fff5ca66";c.shadowBlur=12;
 for(let i=0;i<letters.length;i++){const x=W/2+(i-(letters.length-1)/2)*gap;c.strokeText(letters[i],x,y);c.fillText(letters[i],x,y);}
 c.shadowBlur=0;
 for(const s of [-1,1]){const x=W/2+s*103;line(c,"#f6e0ad",.85,[[x,y],[x+s*25,y]]);poly(c,"#e5e9bf",[[x+s*29,y],[x+s*33,y-3],[x+s*37,y],[x+s*33,y+3]]);}
 c.restore();
}
window.SEASONS=Object.freeze({draw,flash,title});
})();
