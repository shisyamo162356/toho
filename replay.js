(()=>{"use strict";
// Store the rendered run, not the inputs: replay never depends on later balance changes.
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
api.save=async(blob,details)=>{
 const id=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
 const row={schema:1,id,created:Date.now(),...details,blob};
 await tx("readwrite",s=>s.add(row));return row;
};
api.rows=()=>tx("readonly",s=>s.getAll());
// A previously saved normal/hard no-continue main CLEAR is valid evidence of the unlock.
api.qualifiedClear=async mainLast=>{
 const conn=await open();return new Promise((resolve,reject)=>{
  const t=conn.transaction("runs","readonly"),q=t.objectStore("runs").openCursor();let qualified=false;
  q.onsuccess=()=>{const c=q.result;if(!c)return;const v=c.value;
   if(v.win===true&&v.practice===false&&!v.bonus&&v.phase===mainLast&&["normal","hard"].includes(v.difficulty)){qualified=true;return;}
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
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name+(blob.type.includes("mp4")?".mp4":".webm");
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
api.close=()=>{
 const v=by("replayVideo");v.pause();v.removeAttribute("src");v.load();v.hidden=true;
 if(previewURL){URL.revokeObjectURL(previewURL);previewURL=""}
};
api.play=blob=>{api.close();const v=by("replayVideo");previewURL=URL.createObjectURL(blob);v.src=previewURL;v.hidden=false;void v.play().catch(()=>{});};
window.REPLAYS=api;
})();
