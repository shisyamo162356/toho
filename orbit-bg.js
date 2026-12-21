/* Local backdrop of 廻る宇宙猫. Decoration only, never part of collision. */
(() => {
  "use strict";
  const TAU=2*Math.PI;
  const seeded=(()=>{
    let s=0x638d923e;
    return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/2**32);
  })();
  const stars=Array.from({length:104},(_,i)=>{
    const x=seeded(), y=seeded(), z=seeded(), phase=seeded()*TAU;
    return {x,y,z,phase,r:i%23===0?.96:i%7===0?.68:.38};
  });
  let cached=null;
  function nebula(g,W,H,x,y,extent,color){
    const R=W*extent, grad=g.createRadialGradient(W*x,H*y,0,W*x,H*y,R);
    grad.addColorStop(0,color);
    grad.addColorStop(.55,color.replace("0.18","0.075"));
    grad.addColorStop(1,"rgba(0,0,20,0)");
    g.fillStyle=grad;g.fillRect(0,0,W,H);
  }
  function foundation(g,W,H){
    const sky=g.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,"#0d1630");sky.addColorStop(.50,"#0a1229");sky.addColorStop(1,"#080d1e");
    g.fillStyle=sky;g.fillRect(0,0,W,H);
    nebula(g,W,H,.19,.23,.63,"rgba(54,83,155,0.18)");
    nebula(g,W,H,.83,.44,.54,"rgba(118,59,121,0.18)");
    nebula(g,W,H,.42,.69,.59,"rgba(43,96,121,0.18)");
    const veil=g.createLinearGradient(0,H*.7,0,H);
    veil.addColorStop(0,"rgba(7,10,23,0)");veil.addColorStop(1,"rgba(7,10,23,.42)");
    g.fillStyle=veil;g.fillRect(0,H*.7,W,H*.3);
  }
  function getBackdrop(W,H){
    if(cached&&cached.W===W&&cached.H===H)return cached.canvas;
    const canvas=typeof OffscreenCanvas==="function"?new OffscreenCanvas(W,H):
      typeof document==="object"?document.createElement("canvas"):null;
    if(!canvas)return null;
    canvas.width=W;canvas.height=H;
    const context=canvas.getContext("2d");
    if(!context)return null;
    foundation(context,W,H);
    cached={W,H,canvas};return canvas;
  }
  function draw(ctx,W,H,t){
    if(!(W>0&&H>0))return;
    t=Number.isFinite(t)?t:0;
    ctx.save();
    try {
      const image=getBackdrop(W,H);
      if(image)ctx.drawImage(image,0,0,W,H);
      else foundation(ctx,W,H);
      // Faint, incomplete orbit lines hug the outer bands so they cannot be
      // mistaken for a telegraphed beam or a route down the center.
      ctx.lineWidth=.72;
      ctx.strokeStyle="rgba(102,153,191,.19)";
      ctx.beginPath();ctx.ellipse(W*.38,H*.54,W*.70,H*.17,-.71,2.55,4.35);ctx.stroke();
      ctx.strokeStyle="rgba(139,105,171,.20)";
      ctx.beginPath();ctx.ellipse(W*.58,H*.45,W*.69,H*.203,-.71,-.43,1.55);ctx.stroke();
      ctx.strokeStyle="rgba(114,151,207,.13)";
      ctx.beginPath();ctx.ellipse(W*.50,H*.47,W*.77,H*.22,-.71,.31,1.16);ctx.stroke();
      // Tiny slow-moving layers; contrast and radius deliberately sit below
      // every enemy projectile, including the smallest warm/cool mote.
      for(const s of stars){
        const speed=.65+s.z*1.2;
        const x=((s.x*W+t*speed)%(W+3)+(W+3))%(W+3)-1.5;
        const y=((s.y*H+t*.23*speed)%(H+3)+(H+3))%(H+3)-1.5;
        const shade=.13+s.z*.28+.04*Math.sin(s.phase+t*(.51+s.z*.18));
        ctx.globalAlpha=shade*(y>H*.72?.68:1);
        ctx.fillStyle=s.z>.60?"#a6bde6":"#7290bd";
        ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill();
      }
    } finally {ctx.restore();}
  }
  window.ORBIT_BG=Object.freeze({draw});
})();