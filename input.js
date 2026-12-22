
(()=>{"use strict";
const actions=[["left","左"],["right","右"],["up","上"],["down","下"],["fire","ショット"],["focus","低速"],["bomb","ボム"],["pause","ポーズ"]];
const defaults={left:["ArrowLeft",["b14","a0-"]],right:["ArrowRight",["b15","a0+"]],up:["ArrowUp",["b12","a1-"]],down:["ArrowDown",["b13","a1+"]],fire:["KeyZ",["b0"]],focus:["ShiftLeft",["b4"]],bomb:["KeyX",["b2"]],pause:["Escape",["b9"]]};
const fresh=()=>JSON.parse(JSON.stringify(defaults)), store="lantern-extra-controls-v1";
let binds=fresh(), capture=null, captureReady=false, menuBefore=null, padIndex=null, padReady=false, marked=null;
let oldNav={}, repeatDir="",repeatAt=0, lastPad=new Set(), axisBase=[];
const keys=new Set(),quietKeys=new Set(),quietPad=new Set();
try{const saved=JSON.parse(localStorage.getItem(store));for(const [a] of actions)if(typeof saved?.[a]?.[0]==="string"&&Array.isArray(saved[a][1])&&saved[a][1].every(v=>/^(?:b\d+|a\d+[+-])$/.test(v)))binds[a]=saved[a];}catch{}
const save=()=>{try{localStorage.setItem(store,JSON.stringify(binds));return true}catch{return false}};
const btnName=k=>k[0]==="a"?"軸 "+k.slice(1):"ボタン "+k.slice(1);
const keyName=k=>k.replace(/^Key/,"").replace(/^Digit/,"").replace("Arrow","").replace("ShiftLeft","左Shift").replace("ShiftRight","右Shift");
const status=t=>document.getElementById("bindStatus").textContent=t;
function focus(el,pad=false,reveal=true){
 if(!el)return;
 marked?.removeAttribute("data-pad-focus");marked=null;
 if(pad){el.setAttribute("data-pad-focus","");marked=el;}
 el.focus({preventScroll:true,focusVisible:pad});
 if(reveal)el.scrollIntoView({block:"nearest",inline:"nearest"});
}
function render(target){
 const host=document.getElementById("bindings");host.replaceChildren();
 for(const [id,label] of actions){
  const row=document.createElement("div");row.className="bindrow";
  const title=document.createElement("label");title.textContent=label;row.append(title);
  for(let j=0;j<2;j++){
   const b=document.createElement("button");
   b.type="button";b.dataset.bind=id+":"+j;
   b.textContent=j?binds[id][1].map(btnName).join(" / ")||"未設定":keyName(binds[id][0]);
   b.onclick=()=>{capture={id,j};captureReady=false;status(j?"パッドを一度離してから、ボタン・トリガー・方向を入力（Escで中止）":"キー入力を待っています（Escで中止）");};
   row.append(b);
  }
  host.append(row);
 }
 if(target)focus(host.querySelector('[data-bind="'+target+'"]'),target.endsWith(":1"));
}
function assign(code){
 const {id,j}=capture, old=binds[id][j];capture=null;
 for(const [a] of actions){
  if(a===id)continue;
  if(!j&&binds[a][0]===code)binds[a][0]=old;
  if(j&&binds[a][1].includes(code))binds[a][1]=[...new Set([...binds[a][1].filter(x=>x!==code),...old.filter(x=>x!==code&&!binds[a][1].includes(x))])];
 }
 binds[id][j]=j?[code]:code;
 if(j)for(const k of lastPad)quietPad.add(k);else quietKeys.add(code);
 const ok=save();render(id+":"+j);status(ok?"保存しました":"このタブに反映しました。保存できませんでした");
}
window.addEventListener("keydown",e=>{
 if(capture){
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==="Escape"){capture=null;quietKeys.add(e.code);status("変更を中止しました");return;}
  if(!capture.j&&e.code)assign(e.code);
  return;
 }
 if(e.isTrusted){marked?.removeAttribute("data-pad-focus");marked=null;}
 // Text fields (including Japanese IME composition) must never feed game/menu bindings.
 if(e.isComposing||e.target?.matches?.("input[type=text],textarea,[contenteditable=true]"))return;
 // Let the browser operate form controls with its regular keyboard behavior.
 if(e.target?.matches?.("select,input")&&(e.code.startsWith("Arrow")||e.code==="Space"))return;
 if(!e.repeat)keys.add(e.code);
 if(!window.GAME?.hasMenu()&&(e.code.startsWith("Arrow")||e.code==="Space"||actions.some(([a])=>binds[a][0]===e.code)))e.preventDefault();
},true);
window.addEventListener("keyup",e=>{keys.delete(e.code);quietKeys.delete(e.code);},true);
window.addEventListener("pointerdown",()=>{marked?.removeAttribute("data-pad-focus");marked=null;},true);
window.addEventListener("blur",()=>{keys.clear();quietKeys.clear();padReady=false;oldNav={};repeatDir="";});
function pads(){
 let p;try{const list=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);p=list.find(x=>x.index===padIndex)||list.find(x=>x.mapping==="standard")||list[0];}catch{}
 if(!p){padIndex=null;padReady=false;lastPad=new Set();return lastPad;}
 if(padIndex!==p.index){
  padIndex=p.index;padReady=false;lastPad=new Set();
  axisBase=Array.from(p.axes,(v,i)=>p.mapping!=="standard"&&i>1&&Math.abs(v)>=.97?v:0);
 }
 const result=new Set();
 Array.from(p.buttons).forEach((b,i)=>{
  const k="b"+i;
  if(typeof b==="number"?b>(lastPad.has(k)?.40:.56):b?.pressed||b?.value>(lastPad.has(k)?.40:.56))result.add(k);
 });
 Array.from(p.axes).forEach((value,i)=>{
  if(!Number.isFinite(value))return;
  const base=axisBase[i]||0,d=value-base;
  const span=d>=0?1-base:1+base, n=span>0?d/span:0;
  const k="a"+i+(n<0?"-":"+");
  if(Math.abs(n)>(lastPad.has(k)?.39:.57))result.add(k);
 });
 lastPad=result;
 return result;
}
const physical=(codes,set)=>codes.some(k=>set.has(k));
const keyOn=k=>keys.has(k)&&!quietKeys.has(k);
function menuNodes(m){return [...m.querySelectorAll("button,select,input,a[href]")].filter(el=>!el.disabled&&!el.closest("[hidden],[inert]")&&el.getClientRects().length);}
function move(m,dx,dy,usingPad){
 const opts=menuNodes(m),current=document.activeElement;
 if(!opts.length)return;
 if(!opts.includes(current)){focus(opts[0],usingPad);return;}
 if(dx&&current.type==="range"){
  if(dx>0)current.stepUp(5);else current.stepDown(5);
  current.dispatchEvent(new Event("input",{bubbles:true}));current.dispatchEvent(new Event("change",{bubbles:true}));return;
 }
 if(dx&&current.tagName==="SELECT"){
  const n=Math.max(0,Math.min(current.length-1,current.selectedIndex+dx));
  if(n!==current.selectedIndex){current.selectedIndex=n;current.dispatchEvent(new Event("change",{bubbles:true}));}return;
 }
 const point=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
 const [x,y]=point(current);let candidate=null,best=Infinity;
 for(const el of opts){
  if(el===current)continue;
  const [nx,ny]=point(el),along=dx?(nx-x)*dx:(ny-y)*dy, off=dx?Math.abs(ny-y):Math.abs(nx-x);
  if(along<3)continue;
  const score=along+off*2.4+(off>along*2.5?90:0);
  if(score<best){best=score;candidate=el;}
 }
 if(!candidate&&dy){
  const n=opts.indexOf(current)+dy;if(n>=0&&n<opts.length)candidate=opts[n];
 }
 focus(candidate,usingPad);
}
function navigate(m,pad,changed){
 const at=document.activeElement, form=at?.matches?.("select,input");
 const dev=(std,action)=>physical(std,pad)||physical(binds[action][1],pad);
 const nav={
  u:dev(["b12","a1-"],"up")||!form&&keyOn("ArrowUp"), d:dev(["b13","a1+"],"down")||!form&&keyOn("ArrowDown"),
  l:dev(["b14","a0-"],"left")||!form&&keyOn("ArrowLeft"),r:dev(["b15","a0+"],"right")||!form&&keyOn("ArrowRight"),
  ok:dev(["b0"],"fire")||!form&&keyOn(binds.fire[0]),
  back:dev(["b1"],"bomb")||!at?.matches?.("input[type=text]")&&keyOn(binds.bomb[0]),
  pause:dev(["b9"],"pause")||keyOn("Escape")||keyOn(binds.pause[0])
 };
 const old=oldNav, edge=k=>nav[k]&&!old[k];oldNav=nav;
 if(!m||capture){repeatDir="";return;}
 if(changed){repeatDir="";return;}
 if(edge("back")||edge("pause")&&m.id!=="boot"){window.GAME.menuBack();return;}
 const padUse=pad.size>0, opts=menuNodes(m);
 if(edge("ok")||m.id==="boot"&&edge("pause")){
  const active=opts.includes(at)?at:opts[0];
  if(active&&!active.matches("select,input[type=range]")){
   if(padUse)focus(active,true,false);
   active.click();
   const dest=window.GAME?.activeMenu();
   if(dest&&dest!==m&&padUse){const next=menuNodes(dest);focus(next.includes(document.activeElement)?document.activeElement:next[0],true,false);}
  }
  return;
 }
 const dx=Number(nav.r)-Number(nav.l),dy=Number(nav.d)-Number(nav.u);
 const axis=dx?(dx>0?"r":"l"):dy?(dy>0?"d":"u"):"";
 const now=performance.now();
 if(!axis){repeatDir="";return;}
 if(axis!==repeatDir||padUse&&now>=repeatAt){const first=axis!==repeatDir;repeatDir=axis;repeatAt=now+(first?320:103);move(m,dx,dx?0:dy,padUse);}
}
function poll(){
 const raw=pads();
 if(window.GAME?.activeMenu()?.id==="config"){
  const out=document.getElementById("padLive");const line=padIndex===null?"パッド未検出。接続後にボタンを一度押してください。":raw.size?"パッド検出中： "+[...raw].map(btnName).join(" / "):"パッド検出済み。ボタン・トリガー・スティックを押すとここに表示。";
  if(out&&out.textContent!==line)out.textContent=line;
 }
 for(const k of quietPad)if(!raw.has(k))quietPad.delete(k);
 if(!padReady&&padIndex!==null&&!raw.size)padReady=true;
 let menu=window.GAME?.activeMenu()??null;
 const changed=menu!==menuBefore;
 if(changed){
  for(const k of keys)quietKeys.add(k);
  for(const k of raw)quietPad.add(k);
  menuBefore=menu;
 }
 const blank=()=>Object.fromEntries([...actions.map(([id])=>[id,false]),["confirm",false]]);
 if(capture){
  if(capture.j===1&&padIndex!==null){
   if(!raw.size)captureReady=true;
   if(captureReady&&raw.size)assign([...raw][0]);
  }
  oldNav={};repeatDir="";return blank();
 }
 const pad=padReady?new Set([...raw].filter(k=>!quietPad.has(k))):new Set();
 if(menu){
  navigate(menu,pad,changed);
  const after=window.GAME?.activeMenu()??null;
  if(after!==menu){for(const k of keys)quietKeys.add(k);for(const k of raw)quietPad.add(k);menuBefore=after;oldNav={};repeatDir="";}
  return blank();
 }
 oldNav={};repeatDir="";
 const state={};
 for(const [a] of actions){
  const [code,codes]=binds[a];state[a]=keyOn(code)||(a==="focus"&&code==="ShiftLeft"&&keyOn("ShiftRight"))||physical(codes,pad);
 }
 state.confirm=keyOn("Enter");return state;
}
window.INPUT={poll,render,reset(){binds=fresh();const ok=save();render();status(ok?"初期値に戻しました":"このタブの初期値に戻しました")},cancel(){capture=null;status("")}};
})();
