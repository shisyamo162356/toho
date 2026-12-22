/* Lantern Extra — original hand-pixel artwork from the character sheets.
   Coordinates are source pixels; polygons are scan converted without smoothing.
   Motion uses discrete poses so the silhouettes stay crisp. */
(() => {
  'use strict';
  const cache = new Map();
  const ink = '#281b35';
  function make(w,h,paint) {
    const image = document.createElement('canvas');
    image.width=w; image.height=h;
    const ctx = image.getContext('2d',{willReadFrequently:true});
    const rect = (color,x,y,w,h) => {
      ctx.fillStyle=color; ctx.fillRect(x,y,w,h);
    };
    function poly(color,...xy) {
      ctx.fillStyle=color;
      const rows=xy.filter((_,i)=>i%2===1);
      for(let y=Math.max(0,Math.min(...rows));y<Math.min(h,Math.max(...rows));y++){
        const hits=[], m=y+.5;
        for(let j=0;j<xy.length;j+=2){
          const k=(j+2)%xy.length;
          const x0=xy[j], y0=xy[j+1], x1=xy[k], y1=xy[k+1];
          if((y0<=m&&y1>m)||(y1<=m&&y0>m))
            hits.push(x0+(m-y0)*(x1-x0)/(y1-y0));
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i+1<hits.length;i+=2){
          const a=Math.ceil(hits[i]-.5), b=Math.ceil(hits[i+1]-.5);
          ctx.fillRect(a,y,b-a,1);
        }
      }
    }
    paint(rect,poly);
    return image;
  }

  function fox(backSwing,trail,heel,powered=false) {
    return make(38,40,(rawR,rawP)=>{
      const festival={'#a94052':'#aa6569','#f36569':'#ffb76c','#d17b77':'#b293b6','#f5ada1':'#e5c7df','#f8bcb1':'#f2d8e5','#e64758':'#d77d51','#473043':'#55465d','#2aada7':'#91b68b','#54e6cf':'#fff1a6','#a65649':'#bc7778','#f7cc9b':'#ffe7bc','#e19f75':'#f0bc7d'};
      const r=(color,...args)=>rawR(powered?(festival[color]||color):color,...args);
      const p=(color,...args)=>rawP(powered?(festival[color]||color):color,...args);
      // Tail is behind the body, distinct from the cape: burnt orange and ivory tip.
      const a=trail;
      p(ink,19,26,14,22,8+a,22,3+a,27,2+a,34,5+a,38,10+a,38,16,33);
      p('#d97744',18,26,13,24,8+a,24,4+a,28,4+a,35,7+a,37,11+a,36,16,32);
      p('#f6c496',5+a,27,8+a,28,8+a,32,12+a,33,10+a,37,6+a,36,4+a,34);
      p('#ffe6be',5+a,30,7+a,31,7+a,34,9+a,35,7+a,36,5+a,34);
      // Two boots, with the original design's dark left boot and red right boot.
      p(ink,12,28,18,28,18,33+heel,17,38+heel,12,38+heel,10,35+heel);
      p('#4f4256',13,32,17,32,16,37+heel,12,37+heel,11,35+heel);
      r('#bba68a',12,35+heel,4,1);
      p(ink,19,28,25,28,27,36-heel,25,39-heel,20,38-heel);
      p('#aa484a',20,32,24,31,26,36-heel,24,38-heel,21,37-heel);
      r('#e39a63',22,34-heel,2,2);
      // Red ribbons behind the head swing opposite to the movement.
      p('#a94052',8,11,3+backSwing,13,4+backSwing,18,7,16,10,16);
      p('#f36569',28,10,35+backSwing,12,34+backSwing,17,32,14,28,15);
      p(ink,8,20,11,16,26,16,28,21,33,25,30,30,26,29,25,34,14,34,10,29,6,30,4,26);
      p('#d17b77',10,20,14,17,24,17,28,22,31,25,29,28,25,27,24,32,15,32,12,27,8,28,6,26);
      p('#f5ada1',8,21,12,21,14,24,12,27,8,27,6,25);
      p('#f8bcb1',25,19,28,22,30,25,27,27,25,25);
      p('#e64758',6,23,9,25,9,28,7,28,5,26);
      p('#e64758',29,23,32,25,31,27,29,29,27,28,29,26);
      p('#473043',15,19,22,19,24,30,23,32,15,31);
      r('#2aada7',12,19,2,6);r('#54e6cf',13,18,2,5);
      r('#2aada7',24,19,2,6);r('#54e6cf',24,18,2,5);
      r('#6c4547',14,29,11,2);r('#f8bc66',18,29,4,2);
      r('#f8bc66',10,28,2,2);r('#ffe8a3',10,28,1,1);
      // Fox ears and layered blond bob seen from behind; deliberately no face.
      p(ink,7,12,6,7,9,0,14,3,18,7,21,6,27,0,31,6,30,12,32,15,28,20,23,22,14,21,8,19,5,16);
      p('#a65649',7,8,9,1,14,5,18,9,12,11);
      p('#a65649',22,8,27,1,30,5,29,10,26,12);
      p('#efae75',8,8,10,3,15,7,14,10);
      p('#efae75',24,8,27,3,29,7,28,10);
      p('#fff0d2',9,8,10,4,13,7,13,9);
      p('#fff0d2',25,7,27,4,28,7,28,9);
      p('#cc865d',6,15,10,13,13,9,20,7,26,9,29,13,31,15,27,16,28,18,24,17,24,21,15,21,14,18,10,19,11,16);
      p('#f7cc9b',7,15,12,12,13,9,20,8,25,9,28,12,29,15,26,15,27,17,23,16,22,20,16,20,15,17,11,18,12,15);
      p('#fff0d1',12,12,15,9,21,8,25,10,26,12,22,11,19,10,16,11,15,14);
      p('#e19f75',13,15,15,13,16,17,18,20,16,20);
      p('#e6a275',23,11,25,13,26,16,23,17,23,20,21,20,22,16);
      r('#ffe8c3',18,12,2,2);r('#fff4dc',21,13,2,1);
      r('#f9b751',8,12,2,3);r('#ffd782',8,12,1,2);
      r('#f8be5e',28,11,2,3);r('#fff09d',28,11,1,1);
    });
  }

  function sheep(swing,step) {
    return make(44,52,(r,p)=>{
      const a=swing;
      // Lower half is an original extension: a blue pleated dress and hoof-tone boots.
      p(ink,13,35,23,34,32,36,37,43,33,47,30,51-step,24,51-step,23,45,20,45,19,51+step,12,51+step,12,46,7,43);
      p('#43384d',13,44,19,44,18,50+step,13,50+step);
      p('#55405a',25,43,31,44,31,49-step,29,50-step,25,50-step);
      r('#936c7c',13,48+step,4,1);r('#ae7689',26,48-step,4,1);
      p('#5b609d',12,34,22,32,31,34,36,43,30,46,22,45,17,46,9,43);
      p('#8d94cc',16,36,22,34,28,35,28,42,32,44,23,44,21,41,18,44,12,43);
      p('#b0baf1',19,37,22,37,21,42,17,43);p('#c3c5ec',29,41,32,42,34,43,31,44);
      // Pink coat, black-brown fleece collar, coral knot and practical belt hardware.
      p(ink,12,25,20,23,26,23,32,26,34+a,32,42+a,38,38+a,43,30,41,25,35,20,35,16,41,7-a,44,2-a,40,8-a,33);
      p('#91465c',13,26,22,24,31,27,33+a,33,40+a,38,38+a,41,30,39,25,33,20,33,15,40,7-a,42,4-a,40,9-a,33);
      p('#db7d80',13,27,17,28,15,35,11-a,39,6-a,39,10-a,34);
      p('#ef9a8c',30,28,27,29,30,35,35+a,39,38+a,39,33+a,35);
      p('#f5c4b8',6-a,39,12-a,38,13-a,40,7-a,42);
      p('#f5c4b8',34+a,37,39+a,38,40+a,40,36+a,41);
      p('#4f374c',11,25,18,22,27,22,32,25,32,30,29,34,25,34,22,32,19,34,15,34,11,31);
      p('#7e6665',13,25,19,24,25,24,30,26,31,29,28,32,26,31,22,30,18,32,15,32,13,30);
      r('#f28b84',21,31,4,3);p('#d35c75',22,33,23,33,21,40,18,41);p('#ec8090',23,33,25,34,26,39,24,38);
      r('#d79a79',9-a,37,3,2);r('#d79a79',32+a,36,3,2);
      // Curled coral horns, drawn before lilac-white hair.
      p(ink,12,7,9,4,4,5,1,9,1,18,4,23,9,24,14,19,16,13);
      p(ink,30,7,34,4,39,5,42,9,43,17,40,22,35,24,30,21,28,14);
      p('#a1435c',11,7,8,5,4,7,2,11,3,18,5,22,9,22,13,18,14,12);
      p('#a1435c',31,8,34,5,38,6,41,10,42,16,39,21,35,22,30,19,29,12);
      p('#e06e76',4,9,7,7,10,8,12,12,9,12,7,10,5,11,5,15,10,15,10,18,6,19,4,16);
      p('#f69488',32,8,35,7,38,8,40,11,40,16,37,19,33,18,33,15,37,15,38,12,36,10,34,12,31,12);
      r('#ffb2a2',4,10,2,2);r('#ffb2a2',37,9,2,2);
      p(ink,10,8,15,3,25,2,32,5,36,10,36,21,38,25,35,30,31,30,28,27,16,27,13,30,8,29,6,25,9,21);
      p('#a78acb',11,8,16,4,25,3,31,6,35,11,34,21,37,25,34,29,31,29,29,25,16,25,12,29,9,28,7,25,10,20);
      p('#eac2bd',15,14,30,14,31,21,27,26,19,27,13,23);
      p('#fff0de',15,15,28,15,30,20,27,24,18,25,14,22);
      // Purple, half-lidded eyes, pale green lower reflection.
      r('#44265d',15,18,5,4);r('#44265d',25,18,5,4);
      r('#8867b3',16,19,3,3);r('#8867b3',26,19,3,3);
      r('#c8ecb8',18,21,1,1);r('#c8ecb8',28,21,1,1);
      r('#f5daca',16,19,1,1);r('#f5daca',26,19,1,1);
      r('#e898aa',13,22,3,1);r('#e898aa',28,22,3,1);r('#aa617b',22,24,3,1);
      p('#e9ddf7',10,15,11,8,16,5,25,4,31,7,34,12,33,20,36,24,34,27,31,26,31,21,28,18,26,14,24,11,24,16,21,20,18,18,16,15,15,19,11,22,12,25,10,27,8,25,10,21);
      p('#fff2fa',12,10,17,6,26,5,30,7,32,10,28,9,25,8,22,9,19,13,16,15,16,12,13,17,11,19);
      r('#c5f0bc',12,12,2,2);r('#c5f0bc',27,8,3,1);r('#d4f8ca',31,12,2,2);
      r('#fff3ac',20,6,3,1);
    });
  }

  function cat(sway,step,blink,bank,dash) {
    const trail = -bank*(dash ? 6 : 3);
    const tuck = dash ? 3 : bank ? 1 : 0;
    const cape = -bank*(dash ? 5 : 2);
    return make(68,56,(fillRect,fillPoly)=>{
      const project=(x,y)=>Math.round(x)+11+Math.round(bank*(26-y)*(dash ? .235 : .125));
      const r=(col,x,y,w,h)=>{
        for(let i=0;i<h;i++)fillRect(col,project(x,y+i),y+i+2,w,1);
      };
      const p=(col,...xy)=>fillPoly(col,...xy.map((v,i)=>i%2?v+2:project(v,xy[i+1])));
      // The tips follow the body on a delayed pose, farther behind on a dash.
      p(ink,15,31,10+trail*.5,29,6+sway+trail,25+tuck,2+sway+trail,24+tuck,0+sway+trail,28+tuck,4+sway+trail,29+tuck,8+trail*.5,35,15,37);
      p('#e84940',14,32,9+trail*.5,31,5+sway+trail,26+tuck,3+sway+trail,25+tuck,1+sway+trail,27+tuck,5+sway+trail,28+tuck,9+trail*.5,34,14,36);
      r('#69364b',1+sway+trail,25+tuck,4,3);
      p(ink,32,34,37+trail*.5,34,41-sway+trail,30,42-sway+trail,24+tuck,46-sway+trail,23+tuck,47-sway+trail,28+tuck,45-sway+trail,34,40+trail*.5,40,31,40);
      p('#ed5143',33,35,38+trail*.5,35,42-sway+trail,31,43-sway+trail,25+tuck,45-sway+trail,24+tuck,46-sway+trail,28+tuck,44-sway+trail,33,39+trail*.5,39,33,39);
      r('#6e3545',43-sway+trail,24+tuck,3,4);
      // Apron, green shorts, ankle boots and split overskirt.
      p(ink,11,27,34,27,34,35,40+cape,47-tuck,34+cape,51-tuck,27,48,25,50-step-tuck,20,50-step-tuck,18,48+step,13,50+step-tuck,6+cape,50-tuck,3+cape,47-tuck);
      p('#57323a',11,33,17,32,18,41,12+cape,48-tuck,7+cape,49-tuck,5+cape,47-tuck);
      p('#744642',28,32,34,33,38+cape,47-tuck,34+cape,48-tuck,29,45,27,39);
      p('#b06858',12,38,11+cape,44,9+cape,48-tuck,7+cape,48-tuck);p('#ae6a5b',34,37,36+cape,43,37+cape,46-tuck,35+cape,46-tuck);
      p('#b75e45',13,42,19,43,18,49+step-tuck,13,49+step-tuck);
      p('#a95645',23,43,28,42,30,48-step-tuck,24,49-step-tuck);
      r('#f39b6c',14,44+step,3,1);r('#df8f65',25,45-step,3,1);
      p('#658951',16,37,29,36,29,42,26,44,23,44,22,41,20,43,15,43);
      p('#a2bc83',17,39,22,39,20,43,16,42);p('#8fb57a',24,39,28,38,28,42,24,43);
      p('#51768b',12,29,20,25,28,26,34,34,33,38,27,41,17,41,10,37);
      p('#a3d1d5',13,31,19,27,26,28,32,33,32,36,27,39,17,40,12,37);
      r('#f28572',20,35,6,3);r('#f28572',19,33,2,2);r('#f28572',22,32,2,2);r('#f28572',26,33,2,2);
      // Russet checked cape and cream collar.
      p(ink,11,23,19,20,28,20,35,24,40+sway+cape,32-tuck,34+sway+cape,35-tuck,27,33,23,29,19,33,10-sway+cape,35-tuck,5-sway+cape,31-tuck);
      p('#9a4f40',11,24,18,22,28,22,34,25,38+sway+cape,31-tuck,34+sway+cape,33-tuck,27,32,23,28,19,32,11-sway+cape,33-tuck,7-sway+cape,31-tuck);
      r('#c8775e',11-sway+cape*.6,28-tuck,4,2);r('#c8775e',15,25,4,2);r('#c8775e',16,31,3,1);
      r('#c8775e',30,26,4,2);r('#c8775e',28,29,4,2);r('#c8775e',35+sway+cape,30-tuck,2,2);
      p('#ffe0d3',12,24,17,22,28,22,33,25,31,28,26,28,23,26,20,28,15,28);
      r('#ffbe66',22,27,3,3);r('#cf894c',23,30,1,3);
      // Pointed ears & red hair, then facial detail and orange/red-gold heterochromia.
      p(ink,7,16,8,8,10,0,19,6,25,5,34,0,37,6,37,12,40,15,37,19,38,24,34,28,27,27,23,24,19,27,11,27,7,23,8,19,5,16);
      p('#9d3942',9,12,9,6,11,1,18,6,17,10);p('#9d3942',27,8,34,1,36,5,36,12,31,11);
      p('#f9c8ad',10,8,11,3,16,7,15,9);p('#f9c8ad',30,6,34,3,35,7,34,10);
      p('#e2493e',8,14,13,9,17,6,26,6,33,9,36,13,38,15,34,17,36,23,33,26,28,26,24,23,18,26,12,26,9,23,10,18,6,16);
      p('#ffd0b6',14,16,19,14,27,14,32,16,32,21,29,25,20,25,15,22);
      r('#6d352f',15,18,6,1);r('#6d352f',26,18,6,1);
      if(!blink) {
        r('#ae392b',16,19,4,3);r('#de8534',27,19,4,3);
        r('#fa6451',17,20,2,2);r('#ffe27a',28,20,2,2);r('#fff6cc',17,19,1,1);r('#fff6cc',28,19,1,1);
      }
      r('#f49b86',14,22,3,1);r('#f49b86',30,22,3,1);
      r('#8b473e',22,23,3,1);
      p('#ff5b4b',9,14,14,9,19,7,25,7,31,9,34,12,36,16,33,15,33,19,30,17,29,13,26,15,24,20,21,17,19,14,17,16,14,17,12,21,10,23,10,19,12,16,8,17);
      p('#ff8066',13,12,17,9,23,8,28,9,31,10,31,12,27,11,23,10,20,11,17,14,14,15);
      p('#fa5246',13,21,18,23,19,26,17,32,13+sway,34,12,30);
      p('#fa5246',29,23,33,22,34,28,33-sway,34,30,32,28,27);
      r('#ffd27b',14,26,4,2);r('#ffd27b',29,26,4,2);
      r('#fff0a7',14,26,1,1);r('#fff0a7',29,26,1,1);
    });
  }

  const lantern=make(14,18,(r,p)=>{
    p('#302131',4,1,10,1,10,5,13,7,13,14,10,17,4,17,1,14,1,7,4,5);
    r('#bb8258',5,2,4,2);
    p('#e48d4c',4,5,10,5,12,8,12,13,10,16,4,16,2,13,2,8);
    p('#ffce70',5,6,9,6,11,8,11,13,9,15,5,15,3,13,3,8);
    p('#fff0a8',7,7,10,10,10,12,7,14,5,12,5,10);
    r('#fff8d6',7,10,2,3);r('#67434b',6,5,1,10);r('#67434b',3,14,8,1);
  });
  const minion=make(21,19,(r,p)=>{
    p('#29213c',0,8,5,7,4,2,11,5,16,1,16,7,21,9,17,14,12,17,5,15);
    p('#767fc3',1,9,6,8,6,4,11,6,15,3,15,8,20,9,16,13,12,16,6,14);
    p('#b8b9e9',5,10,8,7,12,7,15,9,15,13,11,15,7,13);
    r('#f9d78b',9,10,3,2);r('#fff0cc',10,10,1,1);
    p('#698cab',6,13,9,15,10,18,5,17,3,14);p('#8a9eca',14,13,17,13,16,17,12,18,12,16);
  });

  const sugar=make(21,19,(r,p)=>{
    p('#40293c',0,8,4,3,8,6,10,4,13,5,17,2,21,6,19,11,15,12,14,15,10,17,6,15,4,12,1,12);
    p('#d6819d',1,8,4,4,7,7,6,11,2,11);p('#d6819d',14,7,17,3,20,6,18,10,15,11);
    p('#ffb995',6,8,8,6,12,5,15,7,16,10,14,14,10,16,7,14,5,11);
    p('#ffe6ae',7,9,9,7,12,7,14,8,14,11,12,13,9,14,7,12);
    r('#f2a6c0',8,8,1,1);r('#83e0bc',12,9,1,1);r('#f7ffff',10,10,1,1);r('#84d4d6',8,12,2,1);
    r('#96536a',10,14,2,1);r('#fff0c9',4,6,1,1);r('#fff0c9',17,5,1,1);
  });


  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function draw(ctx,kind,x,y,t=0,dx=0,dy=0,flight={}) {
    if(kind==='boss')kind='cat';
    const moving = Math.abs(dx)+Math.abs(dy) > .03;
    const dir = Math.abs(dx) > .03 ? Math.sign(dx) : 0;
    const beat = Math.floor(t * (moving?11:5));
    const wobble = [0,1,0,-1][(beat%4+4)%4];
    const swing=clamp(dir+wobble,-1,1), step=moving?wobble:0;
    const blink=kind==='cat'&&(((t%5)+5)%5)>4.85;
    const bank = kind === 'cat' ? Math.round(clamp(flight.bank ?? dir,-1,1)*2)/2 : 0;
    const dash = kind === 'cat' ? clamp(flight.dash ?? 0,0,1) : 0;
    const dashPose = dash > .32;
    const pose=[kind,swing,step,+blink,bank,+dashPose].join('/');
    let im=cache.get(pose);
    if(!im) {
      const paint = kind==='player'||kind==='powerPlayer' ? ()=>fox(-swing,swing,step,kind==='powerPlayer')
        : kind==='sheep' ? ()=>sheep(swing,step)
        : kind==='cat' ? ()=>cat(swing,step,blink,bank,dashPose)
        : kind==='lantern' ? ()=>lantern : kind==='sugar' ? ()=>sugar : ()=>minion;
      im=paint();cache.set(pose,im);
    }
    const lean=kind==='cat'?bank*(2+dash*2):dir*(kind==='player'||kind==='powerPlayer'?1:2);
    const rise=kind==='cat'?(dash>.32?-Math.round(dash*3):Math.round(Math.sin(t*5)*2)):moving?(Math.sign(dy)||0):wobble;
    const ix=Math.round(x-im.width/2+lean), iy=Math.round(y-im.height/2+rise);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    if(kind==='cat' && dash>.42 && bank!==0 && ctx.globalAlpha>.01) {
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*(dash-.42)*.19;
      ctx.drawImage(im,ix-Math.sign(bank)*Math.round(13+dash*4),iy+2);
      ctx.globalAlpha=alpha*(dash-.42)*.34;
      ctx.drawImage(im,ix-Math.sign(bank)*Math.round(6+dash*3),iy+1);
      ctx.globalAlpha=alpha;
    }
    ctx.drawImage(im,ix,iy);
    ctx.restore();
  }
  // Deliberate arcade chibi: this art has real 5-pixel cells at its default size.
  const portraits = new Map();
  function paintPortrait(kind,spell,blink=false) {
    return make(22,26,(r,p)=>{
      const edge='#322138', skin='#ffe1c2';
      const fringe=kind==='cat'?'#f05f55':kind==='sheep'?'#e6d8fc':'#ffd09c';
      const hairShade=kind==='cat'?'#c74758':kind==='sheep'?'#af9cd7':'#dc936d';
      const suit=kind==='cat'?'#9b6354':kind==='sheep'?'#d27c91':'#c66072';
      const ice=kind==='cat'?'#91c9c6':kind==='sheep'?'#a5a9ef':'#59dccc';
      if(kind==='cat'){
        // Tiny dark-tipped tails; never more detail than the costume silhouettes.
        p(edge,5,23,2,24,0,22,0,18,3,17,4,19,2,20,3,21,6,20);
        p('#ec6559',5,22,2,23,1,22,1,19,3,18,3,19,2,20,3,22,6,21);
        p(edge,16,22,19,22,20,19,19,18,20,16,22,17,22,22,18,25);
        p('#ec6559',17,22,19,23,21,21,21,18,20,17,20,19,20,21,18,23);
      }
      p(edge,2,26,3,21,6,18,10,17,13,17,17,19,20,22,21,26);
      p(suit,3,26,4,21,8,18,13,18,16,19,19,22,20,26);
      if(kind==='cat'){
        p('#ba7b67',4,22,7,19,10,20,9,23,5,24);r('#e39b7c',5,22,2,1);r('#d89579',15,21,2,1);
        p('#ffeece',6,19,10,17,15,18,17,20,15,22,12,21,10,22,7,21);
        p(ice,8,24,11,22,15,22,17,26,7,26);r('#ee8b7b',11,24,3,2);r('#eec877',11,21,2,1);
      } else if(kind==='sheep'){
        p(ice,7,25,9,20,15,20,17,26,7,26);
        p('#604453',5,20,8,18,15,18,19,21,17,23,14,23,11,22,9,23,6,22);
        r('#f69a8b',10,22,3,1);p('#ed8a91',11,23,12,23,12,25,9,25);
      } else {
        p('#534052',6,22,9,18,14,18,17,23,17,26,6,26);
        p(ice,5,22,7,19,9,20,7,24,5,24);p(ice,15,20,17,20,18,24,16,24);
        r('#e1a366',9,24,5,1);r('#ffda84',10,24,2,1);
      }
      if(kind==='sheep'){
        // Two curled horns, warm and rounded against the pale fleece.
        p(edge,0,8,3,5,7,5,9,10,7,14,3,15,1,13);
        p('#b85f70',1,8,3,6,6,6,8,9,7,13,4,14,2,13);
        p('#ef9b8d',2,8,4,7,6,8,6,10,4,11,4,12,6,12,5,13,3,13,2,11);
        p(edge,14,9,17,5,20,5,22,8,22,12,19,15,16,14);
        p('#b85f70',15,9,17,6,20,6,21,8,21,12,19,14,17,13);
        p('#f1a393',17,8,19,7,20,8,20,11,18,13,17,12,19,10,19,9,17,10);
      }else{
        p(edge,2,9,2,4,3,0,6,1,10,6,13,6,17,1,20,0,20,9,17,11,6,11);
        p(hairShade,3,9,3,4,4,1,6,2,9,6,6,10);
        p(hairShade,14,7,17,2,19,1,19,9,17,10);
        p('#ffdcbb',4,4,5,2,8,6,5,8);p('#ffdcbb',16,6,18,2,19,5,18,8);
        if(kind==='player'){r('#f06167',2,8,4,2);r('#f06167',16,7,4,2);r('#ffc971',4,7,2,2);r('#ffc971',17,7,2,2);}
      }
      // Big soft-square head, two dark pixel eyes, barely any anatomical detail.
      p(edge,2,10,5,6,10,4,15,4,18,6,20,10,20,15,18,18,15,20,7,20,3,18,1,15);
      p(hairShade,3,10,6,7,10,5,15,5,18,7,19,10,19,15,17,18,15,19,7,19,4,17,2,15);
      p(skin,5,10,8,8,14,8,17,9,18,12,18,16,16,18,8,19,5,17,4,15);
      p(fringe,3,10,6,7,10,5,15,5,18,7,19,10,17,12,15,11,14,9,12,12,10,13,10,11,8,10,6,12,5,15,3,15);
      r(kind==='cat'?'#ff8c71':kind==='sheep'?'#fcf2ff':'#ffe8ba',8,7,5,1);
      r(kind==='cat'?'#ff8c71':kind==='sheep'?'#fcf2ff':'#ffe8ba',6,8,2,1);
      if(kind==='cat'){r('#ffd080',4,16,2,1);r('#ffd080',17,15,2,1);}
      if(kind==='sheep'){r('#c3e4bb',5,10,2,1);r('#c3e4bb',15,8,2,1);p('#c7b5e7',3,14,5,14,6,18,4,20,2,19,2,17);}
      if(blink){r(edge,7,14,3,1);r(edge,14,14,3,1);}
      else{
        const pupil=kind==='sheep'?'#60467d':kind==='cat'?'#a94643':'#a74c6b';
        r(edge,7,13,2,3);r(pupil,7,15,2,1);
        r(edge,14,12,2,3);r(kind==='cat'?'#df9745':pupil,14,14,2,1);
        r('#fff6de',7,13,1,1);r('#fff6de',14,12,1,1);
      }
      r('#ed9b9c',5,16,2,1);r('#ed9b9c',16,15,2,1);
      if(spell&&kind==='player'){r('#874155',10,16,3,2);r('#e89891',11,17,1,1);}
      else if(spell&&kind==='cat'){r('#843e4b',10,16,4,1);r('#843e4b',11,17,2,1);r('#fff2d6',13,16,1,1);}
      else {r('#8d5263',10,16,1,1);r('#8d5263',11,17,2,1);}
      if(kind==='player'){
        p(edge,1,20,5,20,5,21,7,22,7,25,6,26,1,26,0,24,0,22);
        p('#c48354',2,21,4,21,4,22,6,22,6,25,2,25,1,24,1,22);
        r('#ffe299',2,22,3,2);r('#fff1b1',3,22,1,2);
      } else if(spell&&kind==='sheep'){
        p(edge,3,26,2,25,2,22,3,20,4,19,5,20,5,22,6,20,7,20,7,23,6,25,5,26);
        p(skin,3,25,3,22,4,21,4,23,5,23,6,21,6,23,5,25);
      } else if(spell&&kind==='cat'){
        p(edge,2,26,2,23,3,21,4,21,5,19,7,19,8,20,7,22,6,25,5,26);
        p(skin,3,25,3,23,4,22,5,22,6,20,7,20,6,23,5,25,5,26);
      }
    });
  }

  function portrait(ctx,kind,x,y,t=0,{scale=1,pose='spell'}={}) {
    if(kind==='boss')kind='cat';
    if(!['player','sheep','cat'].includes(kind)||!(scale>0))return;
    const spell=pose==='spell';
    const blink=(t%4.2)>4.06;
    const key=[kind,spell,blink].join('/');
    if(!portraits.has(key))portraits.set(key,paintPortrait(kind,spell,blink));
    const im=portraits.get(key), h=Math.round(132*scale), w=Math.round(110*scale);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(im,Math.round(x-w/2),Math.round(y-h),w,h);
    ctx.restore();
  }

  // A clear bright core, with one darker forked wake. Visual only; no hitbox changes.
  function flame(ctx,x,y,t=0,kind='flame',a=-Math.PI/2) {
    const fox=kind==='fox', cycle=Math.sin(t*52+x*.12+y*.035);
    const d=fox?1:0;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(a+Math.PI/2);
    function shape(color,...points) {
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fill();
    }
    const flick=cycle*(fox?1.6:1.15);
    shape(fox?'#42e6cf38':'#ff743d40',0,-6-d,-4-d,-2,-4-d,3,-2,7,0,9+d,3,6,4+d,0);
    shape(fox?'#53dfcd':'#ff8e54',0,-5-d,-2.8,-3,-3.1-d,0,-2.6,4,-.3+flick,7+d,1+flick,4,3.1+d,1,2.6,-2);
    shape(fox?'#acf8e1':'#ffd586',-1,-4,1.4,-3.3,2.2,-.2,1.4,2.4,0,4.8,-1.9,1.9,-2.1,-.5);
    shape(fox?'#f3fff3':'#fff5c9',-1,-3,.9,-2.5,1.1,-.3,.2,.9,-1,.5);
    if(fox)shape('#42cbda',-1.2+flick,4.4,-2.9+flick,7.4,-2.6+flick,9.2,-.7+flick,7);
    ctx.restore();
  }



  // Route-only 4x4 sprite sheets. Existing player, sheep and cat sprites stay unchanged.
  const routeSheets=Object.fromEntries(["moth","lamp","kite","wheel","carp","pillow","fan","hour"].map(kind=>{
    const im=new Image(),path=(["carp","pillow","fan","hour"].includes(kind)?"art/flight/enemy/":"art/lantern/enemy/")+kind+".png";
    im.src=window.LOCAL_ART?.[path]||path;
    return [kind,im];
  }));
  function routeKind(e) {
    if(e.artKind)return e.artKind;
    if(e.big)return e.stage?"hour":"wheel";
    // New route artwork uses existing attack and collision logic.
    if(e.mode==="cross"&&e.i%2===0)return "carp";
    if(e.mode==="fold"&&e.i%2===0)return "pillow";
    if(e.mode==="weave"&&e.i%2===0)return "fan";
    if(e.stage&&e.mode==="burst"&&e.i%3===0)return "hour";
    if(e.mode==="bait"||e.mode==="trail")return "moth";
    if(e.mode==="cross"||e.mode==="fold"||e.mode==="weave")return "kite";
    return "lamp";
  }
  function routeReady(im){return im?.complete&&im.naturalWidth===192&&im.naturalHeight===192;}
  function routeFrame(ctx,e,row,frame) {
    const im=routeSheets[routeKind(e)];
    if(!routeReady(im))return false;
    // Blank 48px cell padding is part of the authored sheet. Render the
    // core at the original roughly 22px / 30px collision silhouette scale.
    const size=e.big?38:28,x=Math.round(e.x-size/2),y=Math.round(e.y-size/2);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(im,frame*48,row*48,48,48,x,y,size,size);
    ctx.restore();
    return true;
  }
  function route(ctx,e,t=0) {
    const moving=Math.abs(e.dx??0)+Math.abs(e.dy??0)>.03;
    const age=Number.isFinite(e.age)?e.age:t;
    // e.fire is the next existing gameplay shot. Recover the last shot time
    // only for the artwork; no timing or unit state is changed here.
    const interval={bait:.84,trail:1.20,cross:1.03,fold:1.12,burst:e.big?1.13:1.62,gate:1.92,weave:1.92}[e.mode]??1.92;
    const initial=(e.big?.95:1.02)+(e.i??0)*.17;
    const since=e.lastFire!==undefined?age-e.lastFire:e.fire>initial+.05?age-(e.fire-interval):Infinity;
    const attack=since>=0&&since<4/12&&e.y>5&&e.y<300;
    const fps=moving?12:8;
    const frame=attack?Math.min(3,Math.floor(since*12)):Math.floor(age*fps)%4;
    const row=attack?2:moving?1:0;
    if(!routeFrame(ctx,e,row,Math.max(0,frame)))draw(ctx,e.mode==="cross"||e.mode==="fold"?"sugar":"minion",e.x,e.y,t,e.dx,e.dy);
  }
  function routeBreak(ctx,e){
    if(!e.mode||!routeReady(routeSheets[routeKind(e)]))return false;
    const frame=Math.floor(e.age*16);
    if(frame<4)routeFrame(ctx,e,3,Math.max(0,frame));
    return true;
  }

  window.ART=Object.freeze({draw,portrait,flame,route,routeBreak,routeKind});
})();