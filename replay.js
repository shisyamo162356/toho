(()=>{"use strict";
// Input replay stores deterministic controls and page timing. Legacy videos remain readable.
const key="lantern-extra-replays", api={};
let db,active=null,previewURL="",storeNotice="";
api.localAudioNotice=()=>location.protocol==="file:"?"（ファイル直接起動はBGMの録音対象外。Live Server推奨）":"";
const by=id=>document.getElementById(id);
function open(){
 if(!db)db=new Promise((resolve,reject)=>{
  const req=indexedDB.open(key,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("runs"))req.result.createObjectStore("runs",{keyPath:"id"});};
  req.onsuccess=()=>{const conn=req.result;conn.onversionchange=()=>{conn.close();db=null};resolve(conn)};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error("他のタブが録画データを開いています。"));
 }).catch(e=>{db=null;throw e});
 return db;
}
async function tx(mode,op){
 const conn=await open();
 return new Promise((resolve,reject)=>{
  const t=conn.transaction("runs",mode),q=op(t.objectStore("runs"));
  t.oncomplete=()=>resolve(q.result);t.onabort=t.onerror=()=>reject(t.error||q.error);
 });
}
api.reason=()=>typeof MediaRecorder!=="function"||!HTMLCanvasElement.prototype.captureStream?"このブラウザはゲーム画面の録画に対応していません。":"";
api.start=audioTrack=>{
 api.stop(true);storeNotice=api.reason();if(storeNotice)return;
 const buffer=document.createElement("canvas");buffer.width=640;buffer.height=480;
 let rec,canvasTrack;
 try{
  const stream=buffer.captureStream(30);canvasTrack=stream.getVideoTracks()[0];if(audioTrack)stream.addTrack(audioTrack);
  const mimeType=["video/webm;codecs=vp8,opus","video/webm","video/mp4"].find(s=>MediaRecorder.isTypeSupported(s));
  rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:1250000,audioBitsPerSecond:96000});
  const session={buffer,ctx:buffer.getContext("2d",{alpha:false}),canvasTrack,rec,chunks:[],discard:false,bytes:0,error:"",last:-Infinity};
  session.done=new Promise(resolve=>{session.resolve=resolve;rec.onstop=()=>{
   canvasTrack.stop();
   const blob=new Blob(session.chunks,{type:rec.mimeType||session.chunks[0]?.type||"video/webm"});
   resolve(!session.error&&!session.discard&&blob.size?blob:null);
  };});
  rec.ondataavailable=e=>{if(e.data.size&&!session.error&&!session.discard){session.bytes+=e.data.size;
   if(session.bytes>220*1024*1024){session.error="録画サイズの上限に達しました。";session.chunks=[];if(rec.state!=="inactive")rec.stop();}
   else session.chunks.push(e.data);
  }};
  rec.onerror=()=>{session.error="ブラウザで録画を続けられませんでした。";session.resolve(null);canvasTrack.stop()};
  rec.start(1000);active=session;
 }catch{canvasTrack?.stop();storeNotice="録画を開始できませんでした。"}
};
api.frame=(canvas,now)=>{
 const a=active;if(!a||a.rec.state!=="recording"||now-a.last<31)return;
 a.last=now;a.ctx.drawImage(canvas,0,0,640,480);
};
api.paused=value=>{
 const r=active?.rec;if(!r)return;
 try{if(value&&r.state==="recording")r.pause();if(!value&&r.state==="paused")r.resume()}catch{}
};
api.stop=(discard=false)=>{
 const a=active;active=null;if(!a)return Promise.resolve(null);
 a.discard=discard;
 if(a.rec.state!=="inactive"){try{a.rec.stop()}catch{a.canvasTrack.stop();a.resolve(null)}}
 if(discard)a.chunks=[];
 let timer;
 const timeout=new Promise(resolve=>{timer=setTimeout(()=>{a.canvasTrack.stop();a.error="録画の終了処理が応答しませんでした。";resolve(null)},6000)});
 return Promise.race([a.done,timeout]).then(blob=>{clearTimeout(timer);if(!blob&&!discard)storeNotice=a.error||"録画データを作れませんでした。";return blob});
};
api.lastReason=()=>storeNotice;

const REPLAY_VERSION="LER-1-20261224-hit-cleanup-01",INPUT_TYPE="application/x-lantern-replay+json",INPUT_NAMES=["left","right","up","down","fire","focus","bomb","pause","confirm"];
let inputLog=null;
api.version=REPLAY_VERSION;api.inputType=INPUT_TYPE;
api.isInput=blob=>blob?.type===INPUT_TYPE;
api.pack=(input,edge=false)=>INPUT_NAMES.reduce((m,k,i)=>m|((input?.[k]?1:0)<<i),edge?512:0);
api.unpack=m=>Object.fromEntries(INPUT_NAMES.map((k,i)=>[k,!!(m&(1<<i))]));
api.beginInput=config=>{inputLog={format:"lantern-input-replay",version:REPLAY_VERSION,config:{...config},events:[],checks:[],ticks:0};};
api.discardInput=()=>{inputLog=null;};
api.recordTick=(input,edge)=>{
 if(!inputLog)return;const m=api.pack(input,edge),list=inputLog.events,last=list.at(-1);
 if(last?.[0]===0&&last[1]===m&&last[2]<65535)last[2]++;else list.push([0,m,1]);inputLog.ticks++;
};
api.recordTalk=(dt,input,before)=>{if(inputLog)inputLog.events.push([1,api.pack(input),api.pack(before),dt]);};
api.checkInput=snap=>{if(inputLog&&inputLog.ticks%600===0)inputLog.checks.push([inputLog.ticks,...snap]);};
api.endInput=(result,snap,ending)=>{
 const data=inputLog;inputLog=null;if(!data||!data.events.length)return null;
 data.events.push([2]);data.result={...result};data.final=snap;if(ending?.length)data.ending=[...ending];return new Blob([JSON.stringify(data)],{type:INPUT_TYPE});
};
api.parseInput=async blob=>{
 if(!blob||blob.size>20*1024*1024)throw Error("リプレイデータの容量が不正です。");
 const d=JSON.parse(await blob.text());
 if(d.format!=="lantern-input-replay"||d.version!==REPLAY_VERSION)throw Error("異なるゲームバージョンのリプレイです。");
 const c=d.config;if(!c||!["standard","power","photo","slash"].includes(c.ship)||!["easy","normal","hard"].includes(c.difficulty)||!Number.isSafeInteger(c.at)||c.at<0||c.at>100||!Number.isInteger(c.catSeed)||!Number.isFinite(c.best)||!["practice","god","story","spellPractice","single"].every(k=>typeof c[k]==="boolean"))throw Error("開始条件が不正です。");
 if(!Array.isArray(d.events)||d.events.length>700000||!Array.isArray(d.checks)||d.checks.length>3000||!Array.isArray(d.final)||!d.result||d.events.at(-1)?.[0]!==2)throw Error("リプレイ形式が不正です。");
 if(d.ending!==undefined&&(!d.result.win||c.practice||c.bonus||!Array.isArray(d.ending)||!d.ending.length||d.ending.length>512||!d.ending.every(t=>Number.isSafeInteger(t)&&t>=0&&t<=86400000)))throw Error("エンディングの再生時間が不正です。");
 let ticks=0,dialogueTime=0;
 const mask=n=>Number.isInteger(n)&&n>=0&&n<1024;
 for(let i=0;i<d.events.length;i++){const e=d.events[i];if(!Array.isArray(e))throw Error("操作データが不正です。");
  if(e[0]===0&&e.length===3&&mask(e[1])&&Number.isInteger(e[2])&&e[2]>0&&e[2]<=65535)ticks+=e[2];
  else if(e[0]===1&&e.length===4&&mask(e[1])&&mask(e[2])&&Number.isFinite(e[3])&&e[3]>=0&&e[3]<=.065001)dialogueTime+=e[3];
  else if(e[0]!==2||i!==d.events.length-1||e.length!==1)throw Error("操作データが不正です。");
 }
 if(ticks!==d.ticks||ticks>1500000||dialogueTime>3600)throw Error("再生時間が不正です。");
 if(!d.checks.every((x,i)=>Array.isArray(x)&&x[0]===(i+1)*600&&x.slice(1).every(Number.isFinite))||!d.final.every(Number.isFinite))throw Error("検証データが不正です。");
 return d;
};

api.save=async(blob,details)=>{
 const id=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
 const row={schema:api.isInput(blob)?2:1,id,created:Date.now(),...details,blob};
 await tx("readwrite",s=>s.add(row));return row;
};
api.rows=()=>tx("readonly",s=>s.getAll());
// A previously saved normal/hard no-continue main CLEAR is valid evidence of the unlock.
api.qualifiedClear=async mainLast=>{
 const conn=await open();return new Promise((resolve,reject)=>{
  const t=conn.transaction("runs","readonly"),q=t.objectStore("runs").openCursor();let qualified=false;
  q.onsuccess=()=>{const c=q.result;if(!c)return;const v=c.value;
   if(v.win===true&&v.practice===false&&!v.bonus&&!v.imported&&v.phase===mainLast&&["normal","hard"].includes(v.difficulty)){qualified=true;return;}
   c.continue();
  };t.oncomplete=()=>resolve(qualified);t.onerror=t.onabort=()=>reject(t.error);
 });
};
api.load=id=>tx("readonly",s=>s.get(id));
api.rename=async(id,name)=>{
 const conn=await open();
 return new Promise((resolve,reject)=>{
  const t=conn.transaction("runs","readwrite"),s=t.objectStore("runs"),q=s.get(id);let found=false;
  q.onsuccess=()=>{const row=q.result;if(!row){t.abort();return}found=true;row.name=String(name??"").trim().slice(0,60);s.put(row);};
  t.oncomplete=()=>resolve(found);t.onabort=t.onerror=()=>reject(t.error||new Error("missing replay"));
 });
};
api.remove=id=>tx("readwrite",s=>s.delete(id));
api.download=(blob,name)=>{
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name+(api.isInput(blob)?".lreplay.json":blob.type.includes("mp4")?".mp4":".webm");
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
api.close=()=>{
 const v=by("replayVideo");v.pause();v.removeAttribute("src");v.load();v.hidden=true;
 if(previewURL){URL.revokeObjectURL(previewURL);previewURL=""}
};
api.play=blob=>{api.close();const v=by("replayVideo");previewURL=URL.createObjectURL(blob);v.src=previewURL;v.hidden=false;void v.play().catch(()=>{});};
window.REPLAYS=api;
})();
