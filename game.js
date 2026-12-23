
(()=>{"use strict";
const W=384,H=448,OX=16,OY=16,TAU=2*Math.PI,DT=1/120,CAP=2750;
const screen=document.querySelector("#screen"),ctx=screen.getContext("2d",{alpha:false,willReadFrequently:true}),overlay=document.querySelector("#menu");
const $=id=>document.getElementById(id), menuIds=["boot","difficulty","shipSelect","settings","title","practice","config","help","pause","continueRun","ending","result","replays","spellRecords","bonusRoom","spellPractice"];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,n)=>a+(b-a)*n;
const PLAYER_HIT_BASE=2.12, GRAZE_MARGIN=13, DEATHBOMB_TICKS=16; // 8 frames at 60 Hz; simulation runs at 120 Hz.
const PLAYER_HIT_RADII=Object.freeze({standard:PLAYER_HIT_BASE,power:1.90,photo:1.65,slash:1.40});
const BASE_RATE=.05, FOX_RATE=.10, BELL_RATE=.49;
const FULL_DPS=2*1.8/BASE_RATE+2*2.1/FOX_RATE+2*8.8/BELL_RATE;
const MID_COUNT=PATTERNS.phases.findIndex(p=>p.key==="spin"),ROUTE_B=MID_COUNT+1,FIRST_CAT=ROUTE_B+1;
const phaseList=PATTERNS.phases.map((p,i)=>{
 const mid=i<MID_COUNT,oldIndex=mid?i:i-(MID_COUNT-4),fixed=["sheepLoom","zipper","catDecoys"].includes(p.key);
 const dps=mid?2*1.8/BASE_RATE+2.1/FOX_RATE+8.8/BELL_RATE:FULL_DPS;
 return {...p,bossKind:mid?"sheep":"cat",
  hp:p.survive?p.hp:p.hp?Math.round(dps*(p.name?(p.key==="sheepLoom"?22:17.5+oldIndex*.09):7.62+oldIndex*.025)/10)*10:0,
  time:p.survive||fixed?p.time:p.hp?(mid?51+i*2:57+(oldIndex-4)*2):60};
});
const MAIN_ORDER=[{route:0,label:"前半道中"},...phaseList.slice(0,MID_COUNT),{route:1,label:"後半道中"},...phaseList.slice(MID_COUNT)];
const MAIN_LAST=MAIN_ORDER.length-1, SHEEP_BONUS=MAIN_ORDER.length, CAT_BONUS=SHEEP_BONUS+5;
const ORDER=[...MAIN_ORDER,...BONUS.phases];
const bonusStart=kind=>kind==="sheep"?SHEEP_BONUS:CAT_BONUS;
const isRushFinal=i=>i===SHEEP_BONUS+4||i===CAT_BONUS+4;
const bossFinal=i=>i===MID_COUNT||i===MAIN_LAST||isRushFinal(i);
const BONUS_KEY="lantern-extra-bonus-unlocked-v1";
const localBonusPreview=(location.protocol==="file:"||["localhost","127.0.0.1","::1"].includes(location.hostname))&&new URLSearchParams(location.search).get("bonus-preview")==="1";
const localPhasePreview=(location.protocol==="file:"||["localhost","127.0.0.1","::1"].includes(location.hostname))&&new URLSearchParams(location.search).get("practice-preview")==="1";
const bonusPreviewQuery=new URLSearchParams(location.search),adminBonusPhase=localBonusPreview?ORDER.findIndex(p=>p.bonus&&p.key===bonusPreviewQuery.get("bonus-card")):-1;
const localSpellPreview=(location.protocol==="file:"||["localhost","127.0.0.1","::1","[::1]"].includes(location.hostname))&&bonusPreviewQuery.get("spell-preview")==="1";
const adminSpellPhase=localSpellPreview?MAIN_ORDER.findIndex(p=>p.name&&p.key===bonusPreviewQuery.get("spell-key")):-1;
let bonusUnlocked=false;try{bonusUnlocked=localStorage.getItem(BONUS_KEY)==="1";}catch{}
function syncBonus(){
 $("title").classList.add("bonus-open");for(const id of ["bonusEntry"]){const e=$(id);e.hidden=false;e.disabled=!bonusUnlocked;e.setAttribute("aria-disabled",String(!bonusUnlocked));e.classList.toggle("bonus-locked",!bonusUnlocked);for(const x of e.querySelectorAll(".bonus-lock-badge,.bonus-lock-rule"))x.hidden=bonusUnlocked;}
 $("bonusBookOption").hidden=!bonusUnlocked;$("bonusBookOption").disabled=!bonusUnlocked;
}
function unlockBonus(){if(bonusUnlocked)return false;bonusUnlocked=true;try{localStorage.setItem(BONUS_KEY,"1")}catch{}syncBonus();return true;}
function bonusAccess(practice){return bonusUnlocked||(practice&&localBonusPreview);}
const rushLabel=kind=>kind==="sheep"?"子羊の真剣勝負":"吾輩の真剣勝負";
const legacyAttackIndex=i=>i>=FIRST_CAT?i-(MID_COUNT-4):i;
const MAX_EXTENDS=3;const trackKey="lantern-extra-record-v1";
const scoreKey=(d,bonus=null)=>bonus?trackKey+"-bonus-"+bonus:d==="normal"?trackKey:trackKey+"-"+d;
function readBest(d,bonus=null){try{return Number(localStorage.getItem(scoreKey(d,bonus)))||0}catch{return 0}}
let best=readBest("normal");
let pendingPlay=null,menu="boot",configFrom="title",settingsFrom="title",run=null,dialog=null,settings={practice:false,god:false,at:0,difficulty:"normal"},prev={},acc=0,lastFrame=0,bombQueued=false;
let recordingTap=null,recorded=null,playback=null;let actx=null,master=null,seq=0,nextNote=0;const sound={};
function audio(){STORY.unlock();try{actx??=new (window.AudioContext||window.webkitAudioContext)();if(!master){master=actx.createGain();master.gain.value=.60*TITLE.volume("se");master.connect(actx.destination);if(actx.createMediaStreamDestination&&window.REPLAYS&&!REPLAYS.reason()){recordingTap=actx.createMediaStreamDestination();master.connect(recordingTap);STORY.recordAudio(actx,recordingTap)}}void SE.preload(actx);if(actx.state==="suspended")void actx.resume().catch(()=>{})}catch{}}
function bellWanted(input){
 if(!run||menu||dialog||run.done||run.donePhase||run.hitPending||document.hidden)return false;
 const player=input?.fire&&((run.ship==="standard"&&run.power>=40)||(run.ship==="power"&&run.power>=20));
 const enemy=run.total-(run.enemyBellAt??-Infinity)<.78;
 return !!(player||enemy);
}
function tone(...args){SE.synth(actx,master,...args);}
const enemyAudio=SE.create(tone,(id,opts)=>SE.sample(actx,master,id,opts));
const dialogueSound=key=>SE.dialogue(tone,key,(id,opts)=>SE.sample(actx,master,id,opts));
function sfx(id,opts={}){
 if(!run)return;const t=run.total;if((sound[id]??-1)>t)return;
 if(["spellEnemy","spellPlayer","extend","capture"].includes(id)){sound[id]=t+.14;SE.signature(actx,master,id);return;}
 if(id==="hit"){
  sound[id]=t+.47;if(SE.sample(actx,master,id))return;
  tone(2280,1770,.082,.18,"triangle");
  tone(3370,2540,.070,.075,"sine");
  tone(1620,285,.38,.27,"triangle",0,.045);
  tone(2420,570,.28,.09,"sine",0,.057);
  tone(695,270,.23,.060,"sine",0,.151);
  return;
 }
 const a={fox:[790,425,.11,.07,"sine",.18],mirror:[1168,590,.125,.092,"sine",.22],shot:[680,435,.052,.07,"triangle",.12],bell:[1000,640,.13,.12,"sine",.22],enemy:[420,215,.11,.085,"triangle",.16],item:[720,1350,.07,.13,"sine",.06],hitWindow:[610,220,.10,.16,"triangle",.09],deathbomb:[530,1450,.19,.18,"sine",.16],slashReady:[920,1780,.18,.13,"sine",.16],slashRelease:[499,102,.24,.23,"triangle",.15],bomb:[170,520,.62,.30,"triangle",.7],card:[470,940,.27,.26,"triangle",.7],break:[880,1540,.25,.18,"triangle",.22],extend:[520,1360,.45,.26,"triangle",.5],graze:[1450,1900,.048,.045,"sine",.06],burstBell:[365,120,.14,.045,"triangle",.22],blast:[165,49,.39,.20,"triangle",.14],whirl:[245,810,.31,.14,"sine",.25],laser:[840,437,.25,.12,"triangle",.3],impact:[740,585,.065,.060,"triangle",.045],weakImpact:[1175,855,.075,.095,"triangle",.055],line:[592,755,.052,.068,"triangle",.1],capture:[670,1560,.39,.23,"triangle",.2],camera:[1560,270,.09,.18,"triangle",.09],photoHit:[790,1490,.19,.18,"sine",.10],photoReady:[899,1830,.30,.17,"sine",.25],photoWide:[246,1820,.48,.24,"triangle",.38],autoSnap:[983,510,.084,.10,"triangle",.11],win:[340,1150,.95,.32,"triangle",1]}[id];
 if(!a)return;sound[id]=t+a[5];if(!SE.sample(actx,master,id,opts))tone(...a.slice(0,5));
}
function music(){
 if(!STORY.status().error||!actx||actx.state!=="running"||!run||run.total<nextNote)return;
 const p=run.step, minor=[0,3,7,10,12,10,7,3], snow=[0,7,12,15,19,15,12,7], notes=p?.key?(p.name?snow:minor):[0,7,12,7,3,10,12,15];
 const f=196*2**(notes[seq%8]/12),muted=p?.name&&run.intro>0;
 if(!muted){tone(f,f,.43,.026,"triangle");if(seq%4===0)tone(f/2,f/2,.66,.04,"sine")}
 seq++;nextNote=run.total+(p?.key?.length ? .256:.31);
}
function replayCount(a){return (a.bonus?(a.practice?"おまけ練習":"おまけ部屋")+" "+rushLabel(a.bonus):a.practice?"練習":"本編")+" / "+(a.ship==="power"?"火力型":a.ship==="photo"?"撮影型":a.ship==="slash"?"風妖術型":"標準型")+" / "+DIFFICULTY.labels[DIFFICULTY.mode(a.difficulty)]+" / "+(a.win?"CLEAR":a.abandoned?"途中終了":"GAME OVER");}
function replayName(a){return a.name?.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,"_")||"LanternExtra-"+new Date(a.created??Date.now()).toISOString().replace(/[:.]/g,"-");}
let replayRows=new Map(),replayBusy=false,deleteTarget=null;
function resetReplayDelete(){deleteTarget=null;$("replayDelete").textContent="削除";$("replayDeleteConfirm").hidden=true;$("replayDeleteCancel").hidden=true;}
function replaySelected(){
 resetReplayDelete();
 const row=replayRows.get($("replayPick").value);
 $("replayRenameText").value=row?.name??"";$("replayDownload").textContent=row?.schema===1?"動画を保存":"ファイルを書き出す";
 for(const id of ["replayPlay","replayDownload","replayRename","replayRenameText","replayDelete"])$(id).disabled=!row||replayBusy;
}
function displayReplayName(row){return row.name?.trim()||new Date(row.created).toLocaleString("ja-JP")}

$("replayPick").addEventListener("change",()=>{REPLAYS.close();replaySelected()});
$("replayImport").addEventListener("change",async ev=>{
 const file=ev.target.files?.[0];ev.target.value="";if(!file)return;
 const st=$("replayStatus");
 try{
  const blob=new Blob([file],{type:REPLAYS.inputType}),d=await REPLAYS.parseInput(blob);
  const x=d.result,c=d.config;if(c.at>=ORDER.length||(!c.practice&&c.at!==0&&c.at!==SHEEP_BONUS&&c.at!==CAT_BONUS)||!Number.isFinite(x.score))throw Error("開始条件が不正です。");
  const row=await REPLAYS.save(blob,{win:!!x.win,abandoned:!!x.abandoned,score:x.score,practice:c.practice,spellPractice:c.spellPractice,ship:c.ship,difficulty:c.difficulty,bonus:ORDER[c.at]?.bonus??null,phase:x.phase,seconds:x.seconds,spells:x.spells,attempts:x.attempts,name:file.name.replace(/\.lreplay\.json$|\.json$/i,"").slice(0,60),imported:true});
  if(menu==="replays"){await loadReplays(row.id);st.textContent="操作リプレイを読み込みました。";}
 }catch(e){st.textContent=e.message||"リプレイを読み込めませんでした。";}
});

async function editReplay(action){
 const s=$("replayStatus"),id=$("replayPick").value,row=replayRows.get(id);
 if(!row||replayBusy)return;
 if(action==="delete"){deleteTarget=id;$("replayDelete").textContent="削除確認";$("replayDeleteConfirm").hidden=false;$("replayDeleteCancel").hidden=false;s.textContent="「"+displayReplayName(row)+"」を削除しますか？";$("replayDeleteCancel").focus();return;}
 if(action==="cancel"){resetReplayDelete();s.textContent="削除を取り消しました。";$("replayDelete").focus();return;}
 if(action==="confirm"&&deleteTarget!==id)return;
 replayBusy=true;
 try{
  if(action==="rename"){
   await REPLAYS.rename(id,$("replayRenameText").value);
   replayBusy=false;await loadReplays(id);s.textContent="リプレイ名を変更しました。";$("replayRename").focus();
  }else{
   REPLAYS.close();await REPLAYS.remove(id);replayBusy=false;await loadReplays();s.textContent="リプレイを削除しました。";
   if(!$("replayPick").disabled)$("replayPick").focus();else $("replays").querySelector("[data-go=title]").focus();
  }
 }catch{if(menu==="replays")s.textContent="リプレイを更新できませんでした。";}
 finally{replayBusy=false;if(menu==="replays")replaySelected();}
}
async function loadReplays(preferred){
 const pick=$("replayPick"),s=$("replayStatus"),play=$("replayPlay"),down=$("replayDownload");
 const old=preferred??pick.value;pick.replaceChildren();replayRows.clear();replaySelected();pick.disabled=play.disabled=down.disabled=true;s.textContent="読み込み中…";
 try{
  const rows=(await REPLAYS.rows()).sort((a,b)=>b.created-a.created);
  if(menu!=="replays")return;
  for(const row of rows){replayRows.set(row.id,row);const o=document.createElement("option");o.value=row.id;o.textContent=displayReplayName(row)+" / "+replayCount(row)+" / "+row.score.toLocaleString();pick.append(o);}
  if(replayRows.has(old))pick.value=old;
  pick.disabled=play.disabled=down.disabled=!rows.length;replaySelected();
  s.textContent=rows.length?rows.length+"件。このブラウザに保存済み。":"保存済みのリプレイはまだありません。";
  if(rows.length&&document.activeElement===$("replays").querySelector("[data-go=title]"))pick.focus({preventScroll:true});
 }catch{if(menu==="replays")s.textContent="ブラウザの保存領域を開けませんでした。";}
}
async function useReplay(download){
 const s=$("replayStatus"),id=$("replayPick").value;if(!id)return;
 try{const row=await REPLAYS.load(id);if(menu!=="replays"||id!==$("replayPick").value)return;if(!row?.blob)throw Error("missing");
  if(download)REPLAYS.download(row.blob,replayName(row));
  else if(REPLAYS.isInput(row.blob)){const d=await REPLAYS.parseInput(row.blob);if(menu!=="replays"||id!==$("replayPick").value)return;const c=d.config;if(c.at>=ORDER.length||(!c.practice&&c.at!==0&&c.at!==SHEEP_BONUS&&c.at!==CAT_BONUS))throw Error("開始地点が不正です。");start(c.practice,c.at,c.god,c.story,c.ship,c.difficulty,c.spellPractice,d);}
  else {STORY.cue(null,.18);REPLAYS.play(row.blob);s.textContent=replayCount(row)+" ／ SCORE "+row.score.toLocaleString()+(typeof row.spells==="number"?" ／ スペル "+row.spells+" / "+row.attempts:"");}
 }catch(e){if(menu==="replays")s.textContent=e?.message&&e.message!=="missing"?e.message:"リプレイを読み込めませんでした。";}
}
function replaySnapshot(){return [run.idx,run.score,run.hits,run.lives,run.bombs,run.graze,run.power,run.seed|0,run.catSeed|0,run.player.x,run.player.y,run.total,run.time,run.spellWins??0,run.spellTries??0,run.win?1:0,run.abandoned?1:0,run.boss?.hp??-1,run.bullets.length,run.beams.length];}
function prepareRecording(){
 const button=$("saveRun"),dl=$("downloadRun"),status=$("recordStatus");$("runReplayName").value="";$("runReplayName").disabled=run.continues>0;
 if(settings.preview){recorded=null;button.disabled=true;dl.hidden=true;$("runReplayName").disabled=true;status.textContent="管理者確認：記録には反映されません。";REPLAYS.discardInput();void REPLAYS.stop(true);return;}
 if(run.continues>0){recorded=null;button.disabled=true;dl.hidden=true;status.textContent="コンテニューしたプレイはリプレイ保存対象外です。";return;}
 const details={win:run.win,abandoned:!!run.abandoned,score:run.score,practice:settings.practice,spellPractice:!!settings.spellPractice,ship:run.ship,difficulty:settings.difficulty,bonus:run.bonus??null,phase:run.idx,seconds:run.total,spells:run.spellWins??0,attempts:run.spellTries??0};
 const blob=REPLAYS.endInput(details,replaySnapshot(),run.ending?.waits);recorded={details,blob,saving:false};
 button.disabled=!blob;dl.hidden=!blob;$("runReplayName").disabled=!blob;
 status.textContent=blob?"操作リプレイを保存できます（"+(blob.size/1024).toFixed(1)+" KB）。":"リプレイを保存できません。";
}
async function saveRecording(){
 const entry=recorded;if(!entry?.blob||entry.saving||run?.continues>0)return;
 const b=$("saveRun"),s=$("recordStatus");entry.saving=b.disabled=true;
 try{entry.details.name=$("runReplayName").value.trim().slice(0,60);await REPLAYS.save(entry.blob,entry.details);if(entry===recorded)s.textContent="リプレイを保存しました。タイトル → リプレイから再生できます。";}
 catch{entry.saving=false;if(entry===recorded){b.disabled=false;s.textContent="ブラウザに保存できませんでした。「ファイルを書き出す」で手元に残せます。";}}
}
const phaseAt=(i,d=settings.difficulty)=>{
 const p=ORDER[i];if(!p||p.bonus)return p;
 if(i===MAIN_LAST&&d==="normal")return {...p,hp:10500,time:180};
 // The first two regular attacks of each boss trade their complete Normal/Hard
 // choreography (fire, motion and art), but retain each difficulty's HP/time.
 if((d==="normal"||d==="hard")&&["sheep1","sheep2","spin","bloom"].includes(p.key)){
  const alt=(p.bossKind==="sheep"?window.HARD_SHEEP:window.HARD_CAT)?.phase(p)??p;
  if(alt!==p){
   if(d==="normal")return {...alt,hp:p.hp,time:p.time,label:alt.label.replace("Hard","Normal").replace("ハード","ノーマル")};
   return {...p,hp:alt.hp,time:alt.time,label:p.label.replace("通常","Hard 通常")};
  }
 }
 if(d==="hard"&&p.route===undefined){
  const sheep=window.HARD_SHEEP?.phase(p)??p;if(sheep!==p&&sheep.hardSheep)return sheep;
  const cat=window.HARD_CAT?.phase(p)??p;if(cat!==p&&cat.hardCat)return cat;
 }
 return DIFFICULTY.phase(p,d);
};
function spRowsFor(book,d){return ORDER.map((p,i)=>({i,p:phaseAt(i,d)})).filter(({i,p})=>p.name&&(book==="bonus"?i>MAIN_LAST:i<=MAIN_LAST));}
function renderSpellPractice(){
 const book=$("spBook"),diff=$("spDifficulty"),ship=$("spShip").value;
 $("spBonusBook").disabled=!bonusUnlocked;if(!bonusUnlocked)book.value="main";
 const bonus=book.value==="bonus",d=bonus?"normal":diff.value;diff.disabled=bonus;
 const list=$("spRows");list.replaceChildren();let visible=0,captured=0;
 for(const [j,{i,p}] of spRowsFor(book.value,d).entries()){
  const can=CARDS.seen(p.key,d),st=CARDS.get(p.key,ship,false,d),pr=CARDS.get(p.key,ship,"spell",d);
  if(can)visible++;if(pr.wins)captured++;
  const btn=document.createElement("button");btn.type="button";btn.className="sp-row"+(pr.wins?" sp-captured":"")+(can?"":" sp-locked");btn.disabled=!can;btn.dataset.spIndex=String(i);
  const c=document.createElement("span");c.className="sp-card-name";const num=document.createElement("small");num.textContent=String(j+1).padStart(2,"0");const title=document.createElement("strong");title.textContent=can?p.name:"？？？？？？？？";c.append(num,title);
  btn.append(c,...[can?st.wins+"/"+st.tries:"—",can?pr.wins+"/"+pr.tries:"—",can&&pr.best?pr.best.toLocaleString("ja-JP"):"—"].map(txt=>{const x=document.createElement("span");x.textContent=txt;return x;}));
  btn.addEventListener("focus",()=>btn.scrollIntoView({block:"nearest",inline:"nearest"}));
  btn.onclick=()=>{if(!can)return;start(true,i,false,false,ship,d,true);};list.append(btn);
 }
 $("spSummary").textContent="解放 "+visible+" / "+list.children.length+"　 取得 "+captured;
}
for(const id of ["spBook","spDifficulty","spShip"])$(id).addEventListener("change",renderSpellPractice);
function returnSpells(){REPLAYS.discardInput();recorded=null;void REPLAYS.stop(true);run=null;dialog=null;STORY.cue("title");show("spellPractice");}
function renderSpellRecords(){
 const list=$("spellRows"),ship=$("spellShip").value,mode=$("spellMode").value,practice=mode==="spell"?"spell":mode==="practice";
 const book=$("spellBook"),bonus=bonusUnlocked&&book.value==="bonus";
 if(!bonusUnlocked)book.value="main";
 $("spellDifficulty").disabled=bonus;
 const d=bonus?"normal":$("spellDifficulty").value;
 const spellPhases=(bonus?BONUS.phases:MAIN_ORDER.map((p,i)=>phaseAt(i,d))).filter(p=>p.name);list.replaceChildren();
 let unique=0;
 for(const p of spellPhases){
  const stats=CARDS.get(p.key,ship,practice,d),tr=document.createElement("tr");
  const cols=[CARDS.seen(p.key,d)?p.name:"？？？？？？？？",stats.wins+" / "+stats.tries,stats.best?stats.best.toLocaleString("ja-JP"):"—"];
  for(let i=0;i<cols.length;i++){const td=document.createElement(i?"td":"th");if(!i)td.scope="row";td.textContent=cols[i];tr.append(td);}
  if(stats.wins){tr.className="captured";unique++;}list.append(tr);
 }
 $("spellSummary").textContent="取得済み "+unique+" / "+spellPhases.length+" 枚";
}
if(localPhasePreview||localBonusPreview){$("legacyPracticeRecord").hidden=false;$("legacyPracticeRecord").disabled=false;}
for(const id of ["spellShip","spellMode","spellDifficulty","spellBook"])$(id).addEventListener("change",renderSpellRecords);
function beginCapture(p){
 run.spell=null;if(!p.name)return;if(!playback&&!settings.practice)CARDS.noteSeen(p.key,settings.difficulty);
 run.spell={key:p.key,reason:(run.bomb>0||run.ward>0)?"前のボムが継続中":null,counted:!playback&&!settings.god&&!run.continues&&!settings.preview,result:null};
 run.spellTries=(run.spellTries??0)+1;
 if(run.spell.counted)run.spell.stats=CARDS.write(p.key,run.ship,settings.spellPractice?"spell":settings.practice,"attempt",0,settings.difficulty);
}
function failCapture(reason){
 const c=run.spell;
 if(c&&!c.result&&!c.reason)c.reason=reason;
}
function resolveCapture(cleared){
 const c=run.spell;
 if(!c||c.result)return;
 if(!cleared)failCapture("時間切れ");
 const captured=!c.reason,points=captured?CARDS.bonus(run.step.time,run.time,!run.step.hp):0;
 c.result={captured,points};
 if(captured){
  run.spellWins=(run.spellWins??0)+1;run.score+=points;
  if(c.counted)c.stats=CARDS.write(c.key,run.ship,settings.spellPractice?"spell":settings.practice,"capture",points,settings.difficulty);
  sfx("capture");
 }
}
for(const t of document.querySelectorAll("[data-tech]")){const [ship,move]=t.dataset.tech.split(".");t.textContent=SHIPS.TECH[ship][move];}
for(const e of document.querySelectorAll("[data-hit-size]"))e.textContent=(PLAYER_HIT_RADII[e.dataset.hitSize]??PLAYER_HIT_BASE).toFixed(2)+" px";
function activeMenu(){return menu?$(menu):null}
function show(id){if(playback&&id==="continueRun"){playback.awaitEnd=true;return;}if(id==="practice"&&!localPhasePreview&&!localBonusPreview)id="spellPractice";if(id==="bonusRoom"&&!bonusUnlocked)id="title";if(id==="title"||id==="spellRecords")syncBonus();if(id==="practice")renderPracticePhases();if(id)SE.bellLoop(actx,master,false);if(menu==="replays"&&id!=="replays")REPLAYS.close();menu=id;if(run&&!run.done)REPLAYS.paused(!!id);overlay.dataset.screen=id??"";TITLE.screen(id??"");overlay.hidden=!id;for(const k of menuIds)$(k).hidden=k!==id;if(id==="config")INPUT.render();if(id==="settings")TITLE.sync();if(id==="replays")void loadReplays();if(id==="spellRecords")renderSpellRecords();if(id==="spellPractice")renderSpellPractice();
 if(id){const first=id==="continueRun"?$(id).querySelector("[data-go=continue-run]"):(PRESENTATION.prepare(id,pendingPlay)??$(id).querySelector("button,select,input"));first?.focus({preventScroll:true})}}
function menuBack(){if(menu==="result"&&settings.spellPractice){returnSpells();return}if(menu==="continueRun"){finish(false);return}if(menu==="ending"){if(playback)stopPlayback("リプレイを終了しました。");return;}if(menu==="difficulty"){show("title");return}if(menu==="shipSelect"){show(pendingPlay?.practice?"practice":pendingPlay?.bonus?"bonusRoom":"difficulty");return}if(menu==="config"){INPUT.cancel();show(configFrom)}else if(menu==="settings")show(settingsFrom);else if(menu==="pause")show(null);else if(menu==="title"||menu==="boot")return;else {if(menu==="replays"){STORY.cue("title");}show("title")}}
function applySE(){if(master)master.gain.value=.60*TITLE.volume("se");}
$("seVolume")?.addEventListener("input",()=>{audio();applySE();tone(685,780,.075,.28,"triangle")});
for(const b of document.querySelectorAll("[data-go]"))b.onclick=()=>{
 audio();if(!["boot","ending-next"].includes(b.dataset.go))tone(540,680,.07,.16,"triangle");switch(b.dataset.go){
 case "boot":if(adminSpellPhase>=0){const ship=bonusPreviewQuery.get("spell-ship");start(true,adminSpellPhase,bonusPreviewQuery.get("spell-god")!=="0",false,["standard","power","photo","slash"].includes(ship)?ship:"standard",DIFFICULTY.mode(bonusPreviewQuery.get("spell-difficulty")));break;}if(localPhasePreview&&adminBonusPhase<0){STORY.cue("title",.76);show("practice");break;}if(adminBonusPhase>=0){const ship=bonusPreviewQuery.get("bonus-ship");start(true,adminBonusPhase,bonusPreviewQuery.get("bonus-god")!=="0",bonusPreviewQuery.get("bonus-rush")==="1",["standard","power","photo","slash"].includes(ship)?ship:"standard","normal");break;}STORY.cue("title",.76);audio();show("title");break;
 case "settings":settingsFrom=menu;show("settings");break;
 case "audio-default":TITLE.reset();applySE();tone(670,820,.095,.23,"triangle");break;
 case "start":pendingPlay=null;show("difficulty");break;
 case "bonusRoom":if(bonusUnlocked)show("bonusRoom");break;
 case "bonus-sheep":case "bonus-cat":if(bonusUnlocked){const bonus=b.dataset.go.slice(6);pendingPlay={practice:false,at:bonusStart(bonus),god:false,story:true,difficulty:"normal",bonus};show("shipSelect");}break;
 case "diff-normal":case "diff-easy":case "diff-hard":pendingPlay={practice:false,at:0,god:false,story:true,difficulty:b.dataset.go.slice(5)};show("shipSelect");break;
 case "test":pendingPlay={practice:true,at:Number($("phase").value),god:$("god").checked,story:$("practiceStory").checked,difficulty:$("practiceDifficulty").value,bonus:ORDER[Number($("phase").value)]?.bonus??null};show("shipSelect");break;
 case "ship-standard":case "ship-power":case "ship-photo":case "ship-slash":{const v=pendingPlay??{practice:false,at:0,god:false,story:true};start(v.practice,v.at,v.god,v.story,b.dataset.go.slice(5),v.difficulty);break}
 case "resume":show(null);break;
 case "continue-run":resumeContinue();break;
 case "decline-continue":if(menu==="continueRun")finish(false);break;
 case "ending-next":if(menu==="ending")nextEnding();break;
 case "save-run":void saveRecording();break;
 case "download-run":if(recorded?.blob&&!run?.continues)REPLAYS.download(recorded.blob,replayName({...recorded.details,name:$("runReplayName").value}));break;
 case "replay-play":void useReplay(false);break;
 case "replay-download":void useReplay(true);break;
 case "replay-rename":void editReplay("rename");break;
 case "replay-delete":void editReplay("delete");break;
 case "replay-delete-confirm":void editReplay("confirm");break;
 case "replay-delete-cancel":void editReplay("cancel");break;
 case "finish-run":if(menu==="pause"&&run&&!run.done)finish(false,true);break;
 case "sp-list":returnSpells();break;
 case "restart":start(settings.practice,settings.at,settings.god,settings.story,settings.ship,settings.difficulty,settings.spellPractice);break;
 case "config":configFrom=menu;show("config");break;
 case "back":menuBack();break;
 case "defaults":INPUT.reset();break;
 case "title":REPLAYS.discardInput();recorded=null;void REPLAYS.stop(true);run=null;dialog=null;STORY.cue("title");show("title");break;
 default:show(b.dataset.go);
 }};
function renderPracticePhases(){
 const select=$("phase"),prev=select.value,d=$("practiceDifficulty").value;select.replaceChildren();
 for(const [i,base] of ORDER.entries()){if(base.bonus&&(!bonusAccess(true)||d==="easy"))continue;const p=phaseAt(i,d),o=document.createElement("option");o.value=String(i);
  o.textContent=(p.bonus?"おまけ "+(i-bonusStart(p.bonus)+1)+" / "+rushLabel(p.bonus)+" / ":String(i+1).padStart(2,"0")+" / ")+(p.label??p.name??p.key);select.append(o);
 }
 select.value=[...select.options].some(o=>o.value===prev)?prev:"0";
}
$("practiceDifficulty").addEventListener("change",renderPracticePhases);renderPracticePhases();
window.addEventListener("blur",()=>{SE.bellLoop(actx,master,false);if(run&&!menu&&!run.done&&!playback)show("pause")});
document.addEventListener("visibilitychange",()=>{if(document.hidden)SE.bellLoop(actx,master,false)});
function catRand(){let v=run.catSeed|0;v^=v<<13;v^=v>>>17;v^=v<<5;run.catSeed=v;return (v>>>0)/4294967296;}
function rand(){
 let v=run.seed|0;v^=v<<13;v^=v>>>17;v^=v<<5;run.seed=v;return (v>>>0)/4294967296;
}
function start(practice,at,god,includeStory=true,ship="standard",difficulty="normal",spellPractice=false,replayData=null){
 playback=replayData?{data:replayData,pos:0,left:0,budget:0,ticks:0,check:0,awaitEnd:false}:null;REPLAYS.discardInput();
 SE.bellLoop(actx,master,false);
 at=clamp(at|0,0,ORDER.length-1);const bonus=ORDER[at]?.bonus??null;
 if(bonus&&!playback&&!bonusAccess(practice)){show("title");return;}
 if(bonus&&!practice)at=bonusStart(bonus);
 difficulty=bonus?"normal":DIFFICULTY.mode(difficulty);if(spellPractice&&!playback&&(!practice||!phaseAt(at,difficulty)?.name||!CARDS.seen(phaseAt(at,difficulty).key,difficulty))){show("spellPractice");return;}
 settings={practice,at,god:!!(practice&&god),story:!practice||includeStory,ship,difficulty,bonus,preview:practice&&(!!bonus&&adminBonusPhase>=0||at===adminSpellPhase&&adminSpellPhase>=0),spellPractice:!!spellPractice,single:!!spellPractice||practice&&(at===adminSpellPhase&&adminSpellPhase>=0||!!bonus&&adminBonusPhase>=0&&bonusPreviewQuery.get("bonus-rush")!=="1")};if(playback){settings.preview=false;settings.single=replayData.config.single;}best=playback?replayData.config.best:readBest(difficulty,bonus);
 for(const k of Object.keys(sound))delete sound[k];nextNote=0;seq=0;acc=0;bombQueued=false;enemyAudio.reset();
 const initialPower=ship!=="photo"&&(practice||bonus)?(spellPractice||at>=ROUTE_B?4:at>=1?2:0):0;
 run={ship,bonus,photo:ship==="photo"?PHOTO.setup():null,slash:ship==="slash"?SLASH.setup():null,shipState:SHIPS.setup(),ward:0,bursts:[],total:0,sceneryTravel:settings.at===0?0:settings.at<=ROUTE_B?18:35,seed:193571,catSeed:playback?replayData.config.catSeed:((Math.random()*4294967295)|0)||1,idx:settings.at,score:0,graze:0,hits:0,continues:0,bombs:ship==="photo"||spellPractice?0:3,lives:spellPractice?1:2,extends:0,awards:new Set(),power:initialPower*20,player:{x:W/2,y:392,hitR:PLAYER_HIT_RADII[ship]??PLAYER_HIT_BASE,dx:0,dy:0,focus:0,inv:1.7,fire:0,fox:0,bell:0}, bullets:[], beams:[], shots:[], units:[], items:[], cancelItems:[], enemyBreaks:[], sparks:[], tags:[], boss:null,done:false,bomb:0,bombShow:null};
 dialog=null;recorded=null;prev={};void REPLAYS.stop(true);if(!settings.preview&&!playback)REPLAYS.beginInput({...settings,catSeed:run.catSeed,best});enter(run.idx);STORY.unlock();show(null);screen.focus?.();
}
function msg(text,color="#ffe3a0"){run.tags.push({text,color,t:2.4})}
// Resource notifications are confined to their existing HUD rows.
function pulseHud(row,color){(run.hudPulses??={})[row]={at:run.total,color};}
function clearField(points=false){
 if(points){let n=0;for(const b of run.bullets)if(!b.dead&&b.x>=0&&b.x<W&&b.y>=0&&b.y<H&&n++%9===0&&n<540)fx(b.x,b.y,"#ffddae",1);run.score+=Math.min(5500,n*14)}
 run.bullets.length=0;run.beams.length=0;
}
// Every live, visible enemy bullet becomes one non-colliding score chip.
function settleField(white=false){
 for(const b of run.bullets)if(!b.dead&&!b.harmless&&b.active!==false&&b.x>=0&&b.x<=W&&b.y>=0&&b.y<=H)run.cancelItems.push({x:b.x,y:b.y,age:0,white:!!white});
 run.bullets.length=0;run.beams.length=0;
}
function burstRouteUnits(){
 let n=0;
 for(const e of run.units)if(e.hp>0&&e.x>=-16&&e.x<=W+16&&e.y>=-16&&e.y<=H+16){
  run.enemyBreaks.push({x:e.x,y:e.y,r:e.big?36:22,age:0,mode:e.mode,big:e.big,artKind:ART.routeKind(e)});fx(e.x,e.y,e.big?"#ffdc8d":"#dac7ff",12);n++;
 }
 if(n)sfx("break",{variant:run.units.some(e=>e.big&&e.hp>0&&e.x>=-16&&e.x<=W+16&&e.y>=-16&&e.y<=H+16)?"heavy":"small"});
 run.units.length=0;
}
function tickSettlement(dt){
 const p=run.player;let got=0;
 for(const o of run.cancelItems){
  o.age+=dt;const dx=p.x-o.x,dy=p.y-o.y,dist=Math.hypot(dx,dy);
  const speed=460+Math.min(960,o.age*2200);
  if(dist<=speed*dt+8){o.dead=true;got++;continue}
  o.x+=dx/dist*speed*dt;o.y+=dy/dist*speed*dt;
 }
 run.cancelItems=run.cancelItems.filter(o=>!o.dead);
 if(got){run.score+=got*20;sfx("item")}
 for(const e of run.enemyBreaks)e.age+=dt;
 run.enemyBreaks=run.enemyBreaks.filter(e=>e.age<.55);
}
function drawSettlement(){
 ctx.save();
 for(const o of run.cancelItems){ctx.fillStyle=o.white?"#ffffff":"#bfc2cc";ctx.fillRect(o.x-2.6,o.y-2.6,5.2,5.2);ctx.fillStyle=o.white?"#ffffff":"#eff1f5";ctx.fillRect(o.x-2.6,o.y-2.6,4,1);}
 for(const e of run.enemyBreaks){
  if(e.mode&&ART.routeBreak(ctx,e))continue;
  const q=e.age/.55;ctx.globalAlpha=1-q;ctx.strokeStyle="#ffddab";ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(e.x,e.y,4+e.r*q,0,TAU);ctx.stroke();
  ctx.fillStyle="#fff5db";ctx.globalAlpha=(1-q)**3;ctx.beginPath();ctx.arc(e.x,e.y,5+e.r*.62*q,0,TAU);ctx.fill();
 }
 ctx.restore();
}
function track(i){return ORDER[i]?.bonus??(i===0?"routeA":i<=MID_COUNT?"sheep":i===ROUTE_B?"routeB":"cat")}
function speak(id,next){
 const lines=STORY.chapters[id]??BONUS.chapters[id];if(!lines?.length){next();return}
 clearField();run.shots=[];run.units=[];SLASH.reset(run);dialog={id,lines,index:0,age:0,lineAge:0,chars:0,lastTick:-1,next};
 dialogueSound("open");
}
function advanceTalk(dt,input){
 tickSettlement(dt);dialog.age+=dt;dialog.lineAge+=dt;
 const [who,line]=dialog.lines[dialog.index],chars=Math.floor(dialog.lineAge*46),old=dialog.chars;
 dialog.chars=Math.max(dialog.chars,Math.min(chars,line.length));
 if((input.fire&&!prev.fire)||(input.confirm&&!prev.confirm)){
  audio();
  if(dialog.chars<line.length){dialogueSound("reveal");dialog.chars=line.length;return}
  dialog.index++;dialog.lineAge=0;dialog.chars=0;dialog.lastTick=-1;
  if(dialog.index>=dialog.lines.length){dialogueSound("close");const next=dialog.next;dialog=null;next();}
  else dialogueSound("step");
 }else if(dialog.chars>old&&dialog.age-dialog.lastTick>=.060&&/[\p{L}\p{N}]/u.test(line.slice(old,dialog.chars))){
  dialogueSound(who);dialog.lastTick=dialog.age;
 }
}
const BOSS_HOME_Y=95, PHASE_BREAK=1.05, DEFEAT_BREAK=1.65;
const ROUTE_EXIT_MARGIN=38, ROUTE_EXIT_TIME=.90;
function nextPhase(i){if(settings.single){finish(settings.spellPractice?!!run.spell?.result?.captured:true);return;}
 if(run.bonus&&isRushFinal(i)){if(settings.story)speak(run.bonus+"BonusOut",()=>finish(true));else finish(true);return;}
 if(i===MAIN_LAST){if(settings.story){STORY.cue(null,1.65);speak(run.continues?"catOutContinued":"catOut",()=>finish(true));}else finish(true);return;}
 if(i===MID_COUNT&&settings.story){speak("sheepOut",()=>enter(ROUTE_B));}
 else if(ORDER[i+1]?.key==="dignity"&&settings.story)speak("catLast",()=>enter(i+1,true));
 else enter(i+1,true);
}
function enter(i,carryBoss=false){
 if(i>=ORDER.length){finish(true);return}
 const p=phaseAt(i), prior=carryBoss&&p.route===undefined&&run.boss?.kind===p.bossKind?run.boss:null;
 STORY.cue(track(i));run.idx=i;run.step=p;run.time=0;beginCapture(p);run.mem={};if(p.key==="dignity")run.mem.dignity=DIGNITY.create(W,H);if(p.key==="relicHard"){run.mem.relic=DIFFICULTY.create();SLASH.reset(run); }if(run.photo)run.photo.aim=null;run.arrival=null;run.phaseGlide=null;run.units=[];run.boss=null;run.intro=p.name?2.05:p.route!==undefined?0:1.15;run.donePhase=0;run.defeat=null;run.enemyBellAt=-Infinity;run.shots=[];run.beams=[];
 if(p.route===undefined){const moving=p.bossKind;
 run.boss=Object.assign(prior??{}, {x:prior?.x??W/2,y:prior?.y??BOSS_HOME_Y,kind:moving,dx:0,dy:0,bank:0,dash:0,hp:p.hp||0,max:p.hp||0,damageable:!!p.hp,moveAge:0,freeze:0,flash:0,barrierUntil:0,photoHits:0});
 if(p.key==="catDecoys"){
  // Choose anew even when retrying the same practice checkpoint.
  const real=Math.floor(catRand()*4),fakeHp=240;
  run.mem.cats=Array.from({length:4},(_,slot)=>slot===real?run.boss:{...run.boss,decoy:true,hp:fakeHp,max:fakeHp});
  const slots=run.mem.cats.map((cat,slot)=>({cat,x:W/2+(slot%2?106:-106),y:H/2-34+(slot<2?-106:106)}));
  if(prior)run.mem.catFormation={age:0,x:prior.x,y:prior.y,slots};
  else for(const {cat,x,y} of slots){cat.x=x;cat.y=y;}
  run.mem.catReprisals=[];run.mem.catShufflePending=0;
 }
 if(i===1||i===FIRST_CAT||p.bonus&&i===bonusStart(p.bonus)){
  run.arrival={age:0,duration:moving==="sheep"?1.51:1.73,fromX:moving==="sheep"?-30:W+32,fromY:moving==="sheep"?53:-35};
  run.boss.x=run.arrival.fromX;run.boss.y=run.arrival.fromY;
 }else if(p.name)sfx("spellEnemy");}
}
function animateArrival(dt){
 const a=run.arrival,b=run.boss;a.age+=dt;
 const u=clamp(a.age/a.duration,0,1),move=1-(1-clamp(u/.71,0,1))**3;
 const x=b.x,y=b.y,arc=Math.sin(Math.PI*move);
 b.x=lerp(a.fromX,W/2,move);b.y=lerp(a.fromY,BOSS_HOME_Y,move)+(b.kind==="cat"?67:-28)*arc;
 b.dx=(b.x-x)/dt;b.dy=(b.y-y)/dt;b.bank=clamp(b.dx/170,-1,1);b.dash=(1-u)*.88;
 if(u>=1){
  run.arrival=null;b.dash=0;b.bank=0;b.dx=b.dy=0;
  if(settings.story)speak(run.bonus?run.bonus+"BonusIn":b.kind==="sheep"?"sheepIn":"catIn",()=>{run.intro=run.bonus?2.05:1.15;if(run.bonus)sfx("spellEnemy");});else if(run.bonus)sfx("spellEnemy");
 }
}
function flyTo(b,fromX,fromY,toX,toY,progress,arc,dt){
 const u=clamp(progress,0,1),move=u*u*(3-2*u),ox=b.x,oy=b.y;
 b.x=lerp(fromX,toX,move);b.y=lerp(fromY,toY,move)-arc*Math.sin(Math.PI*move);
 b.dx=u<1?(b.x-ox)/dt:0;b.dy=u<1?(b.y-oy)/dt:0;
 b.bank=clamp(b.dx/170,-1,1);b.dash=Math.sin(Math.PI*u)*.54;
}
function animatePhaseGlide(dt){
 const glide=run.phaseGlide;
 if(glide)flyTo(run.boss,glide.x,glide.y,W/2,BOSS_HOME_Y,(PHASE_BREAK-run.donePhase-.10)/.82,glide.arc,dt);
}
function animateCatFormation(dt){
 const f=run.mem.catFormation;if(!f)return;f.age+=dt;
 for(const {cat,x,y} of f.slots)flyTo(cat,f.x,f.y,x,y,f.age/.72,0,dt);
 if(f.age>=.72)run.mem.catFormation=null;
}
function resumeContinue(){
 if(!run||run.done||menu!=="continueRun"||settings.practice||run.bonus)return;
 run.continues++;REPLAYS.discardInput();run.hitPending=0;SLASH.reset(run,true);if(run.slash)run.slash.bomb=null;recorded=null;void REPLAYS.stop(true);
 run.lives=2;run.bombs=run.photo?0:3;run.bomb=run.ward=0;run.bombShow=null;run.bombFx=null;run.playerCut=0;
 clearField();run.shots=[];const p=run.player;p.x=W/2;p.y=393;p.inv=2.45;
 if(run.photo){run.photo.film=100;run.photo.charge=0;run.photo.autoCharge=0;run.photo.auto=null;run.photo.aim=null;run.photo.flash=null;run.photo.down=false;}
 msg("CONTINUE  /  "+run.continues,"#edc7a5");show(null);screen.focus?.();
}
function renderEnding(){
 const e=run.ending,el=$("ending"),page=e.pages[e.index],bad=run.continues>0;
 e.shownAt=performance.now();
 EPILOGUE.paint({panel:el,kicker:$("endingKicker"),heading:$("endingHeading"),copy:$("endingText")},page,bad);
 STORY.cue(EPILOGUE.track(page,bad),page.credit?1.1:.64);
 $("endingNext").textContent=e.index===e.pages.length-1?"リザルトへ":"次へ";
}
function nextEnding(fromReplay=false){
 if(!run?.ending||menu!=="ending"||(playback&&!fromReplay))return;
 const e=run.ending;
 if(!playback)e.waits.push(Math.max(0,Math.round(performance.now()-e.shownAt)));
 if(e.index+1>=e.pages.length){dialogueSound("close");STORY.cue(null,.65);if(playback){completePlayback();return;}show("result");prepareRecording();return;}
 dialogueSound(!e.pages[e.index].credit&&e.pages[e.index+1].credit?"credit":"step");e.index++;renderEnding();
}
function finish(win,abandoned=false){
 if(run.done)return;REPLAYS.paused(false);run.abandoned=abandoned;if(!win&&run.spell&&!run.spell.result){failCapture(abandoned?"途中終了":"ゲームオーバー");resolveCapture(false);}run.done=true;clearField();STORY.cue(null);run.win=win;if(win)sfx("win");if(playback){if(!startReplayEnding())completePlayback();return;}if(!settings.practice&&!run.continues&&run.score>best){best=run.score;try{localStorage.setItem(scoreKey(settings.difficulty,run.bonus),String(best))}catch{}}
 const newlyUnlocked=win&&!settings.practice&&!run.bonus&&!run.continues&&run.idx===MAIN_LAST&&settings.difficulty!=="easy"&&unlockBonus();
 $("resultTitle").textContent=win?(run.bonus?"SPELL DUEL CLEAR":run.continues?"EXTRA CLEAR / CONTINUE":"EXTRA CLEAR"):abandoned?"途中終了":"GAME OVER";
 $("resultDetail").textContent=(settings.practice?"練習記録 · ":"")+DIFFICULTY.labels[settings.difficulty]+" ／ SCORE "+run.score.toLocaleString()+" ／ GRAZE "+run.graze+" ／ 被弾 "+run.hits+" ／ スペル取得 "+(run.spellWins??0)+" / "+(run.spellTries??0)+(settings.god?"（記録対象外）":"");
 if(settings.preview)$("resultTitle").textContent="PREVIEW END";if(settings.spellPractice)$("resultTitle").textContent=win?"SPELL CARD GET!":"SPELL CARD FAILED";$("spResultBack").hidden=!settings.spellPractice;
if(run.bonus)$("resultDetail").textContent="おまけ部屋 / "+rushLabel(run.bonus)+" ／ "+$("resultDetail").textContent;
 if(newlyUnlocked)$("resultDetail").textContent+=" ／ おまけ部屋 解放！";
 if(run.continues)$("resultDetail").textContent+=" ／ コンテニュー "+run.continues+" 回";
 if(run.photo)$("resultDetail").textContent+=" ／ 有効写真 "+run.photo.valid+" / "+run.photo.shots;
 if(win&&!settings.practice&&!run.bonus){run.ending={index:0,pages:EPILOGUE.pages(run.ship,run.continues>0),waits:[]};renderEnding();show("ending");}
 else {show("result");prepareRecording();}
}
function extend(id){if(settings.spellPractice)return;
 if(run.extends>=MAX_EXTENDS||run.awards.has(id))return;
 run.awards.add(id);run.extends++;run.lives++;sfx("extend");pulseHud("残機","#ffb9ce");pulseHud("EXTEND","#d9b6ff");
}
function awardGraze(hazard){
 hazard.grazed=true;run.graze++;run.score+=85;sfx("graze");
}
function grazeDisplay(r){return String(r?.graze??0);}
// Each defeated guardian supplies one physical life item, not a score/graze award.
function dropLife(x,y,id){
 if(settings.spellPractice||run.bonus||run.extends>=MAX_EXTENDS||run.awards.has(id)||run.items.some(o=>o.lifeId===id&&!o.dead))return;
 // The rare life resource is exempt from the ordinary item cap, and glides
 // to the player after a brief visible pop. It cannot fall off the screen.
 run.items.push({x:clamp(x,10,W-10),y:clamp(y,10,H-10),kind:"life",lifeId:id,age:0,vx:0,vy:-57});
}
function endPhase(killed){
 if(run.donePhase)return;settleField();const final=!!run.boss&&bossFinal(run.idx);run.donePhase=final?DEFEAT_BREAK:PHASE_BREAK;run.boss&&(run.boss.damageable=false);
 if(run.step.route!==undefined)burstRouteUnits();
 const next=ORDER[run.idx+1],b=run.boss;
 if(b&&!final)run.enemyBreaks.push({x:b.x,y:b.y,r:42,age:0});
 for(const c of run.mem.cats??[])if(c!==b&&c.hp>0){run.enemyBreaks.push({x:c.x,y:c.y,r:26,age:0});fx(c.x,c.y,"#dec4ff",12);}
 if(b&&!final&&next&&next.route===undefined&&b.kind===next.bossKind){
  run.phaseGlide={x:b.x,y:b.y,arc:Math.min(14,Math.hypot(W/2-b.x,BOSS_HOME_Y-b.y)*.17)};
  b.dx=b.dy=b.bank=b.dash=0;
 }
 const p=run.step;if(p.route===undefined){
 if(final){
   run.boss.defeating=true;run.defeat={phase:run.idx};run.playerCut=0;run.bombShow=null;run.bombFx=null;run.ward=0;
   if(run.slash){SLASH.reset(run);run.slash.bomb=null;}
   if(run.photo){run.photo.aim=null;run.photo.flash=null;}
   run.bursts=[];
   // A soft low impact precedes the existing break/capture chime.
   tone(130,45,.62,.18,"sine");
  }
 resolveCapture(killed||!p.hp);
 run.score+=p.name?(killed||!p.hp?21000:4500):(killed?9500:1800);
 sfx("break");
 if(run.idx===MID_COUNT&&!settings.spellPractice){if(killed)dropLife(run.boss.x,run.boss.y,"midboss");drop(run.boss.x,run.boss.y,"bomb");}
 if(!run.bonus&&!settings.spellPractice&&run.idx<MAIN_LAST){for(let i=0;i<7;i++)drop(run.boss.x+(i-3)*10,run.boss.y+i%2*9,i%3===0?"point":"power");}
 
 if((p.baseKey??p.key)==="frost")run.seasonExit={at:run.total};
 }
}
function fx(x,y,color,count=5){
 if(run.sparks.length>450)return;
 for(let i=0;i<count;i++){const a=rand()*TAU,v=12+rand()*75;run.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,age:0,life:.2+rand()*.38})}
}
function shot(x,y,a,v,color,r,opts={}){
 if(run.bullets.length>=CAP)return null;
 const kind=opts.kind??"round";
 const authoredFrost=kind==="frostPetal"||kind==="frostStem"||kind==="frostSnow";
 const floor=authoredFrost?0:run.step.route!==undefined?5.5:["paper","ofuda","leaf","seed","branch","petal","needle","reed","paw","wool","mirror"].includes(kind)?4.55:3.75;
 const skin=run.step.route!==undefined?(run.step.easy?"easy_"+(EASY.segments(run.step.route)[run.mem.seg]?.mode??"route"):run.routeVoice??routeSegmentsFor(run.step,settings.difficulty)?.[run.mem.seg]?.mode):run.step.key;
 const b={x,y,skin,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,r:authoredFrost?r*2:Math.max(r,floor),hitR:opts.hitR??r,age:0,kind:"round",life:9,dead:false,ax:0,ay:0,curve:0,...opts};
 run.bullets.push(b);
 if(!b.harmless){
  const v=SE.voice(kind,run.step.baseKey??run.step.key,run.routeVoice);
  if(v==="bell"||BULLET_ART.shape(b)==="bell")run.enemyBellAt=run.total;
  else enemyAudio.mark(v,x,W,run.total);
 }
 return b;
}
const st=(x,y,a,v,kind,damage)=>run.shots.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,a,v,kind,damage,age:0,dead:false});
const reflectPhoto=(x,y,foes,special)=>{
 const e=nearest(x,y,foes);const a=e?Math.atan2(e.y-y,e.x-x):-Math.PI/2;
 st(x,y,a,special?352:312,special?"photoSpecial":"photoReturn",SHIPS.MAX_BELL_DAMAGE);
};
function drop(x,y,kind,hitReward=false){
 if(run.items.length>=145&&!hitReward)return;run.items.push({x,y,kind,age:0,vx:(rand()-.5)*90,vy:-48-rand()*40,mag:hitReward,hitReward});
}
function targets(){if(run.mem.cats)return run.mem.cats.filter(e=>e.hp>0&&e.damageable);return run.boss&&run.boss.hp>0&&run.boss.damageable?[run.boss]:run.mem.chapter?[]:run.units.filter(x=>x.hp>0)}
function nearest(x,y,arr){let pick=null,score=Infinity;for(const e of arr){const d=(x-e.x)**2+(y-e.y)**2;if(d<score){score=d;pick=e}}return pick}
function damage(e,n,source){
 if(!e||e.hp<=0||(e.extendId&&e.y<0))return;
 if(settings.difficulty!=="easy"&&source==="bomb"&&run.step.name&&run.idx!==MAIN_LAST&&(e===run.boss||e.decoy)){
  if((e.barrierUntil??0)<run.total+.10){e.barrierUntil=run.total+.34;}
  if((run.mem.barrierNote??0)<=run.total){run.mem.barrierNote=run.total+1.45;tone(1570,702,.13,.11,"sine");}
  return;
 }
 if((e===run.boss||e.decoy)&&(run.intro>0||run.donePhase||!e.damageable||run.step.hp==null))return;
 // Final cards: bombs remain effective, but a full bomb earns only one
 // of the four health quarters. Deflection/camera bombs retain their
 // per-projectile damage and have the same upper limit per activation.
 if(e===run.boss&&run.idx===MAIN_LAST&&settings.difficulty!=="easy"&&source==="bomb"){
  const total=e.max*.25,token=run.photo?"photo:"+run.photo.specials:"bomb:"+(run.bombFx?.at??0);
  let ledger=run.mem.finalBombLimit;
  if(!ledger||ledger.token!==token)ledger=run.mem.finalBombLimit={token,spent:0};
  if(run.ship==="standard")n*=.25/.80;
  else if(run.ship==="slash")n*=.25/.66;
  n=Math.min(n,Math.max(0,total-ledger.spent));
  if(n<=1e-9)return;
  ledger.spent+=n;
 }
 if(e.decoy){
  e.hp=Math.max(0,e.hp-n);e.flash=.07;sfx("impact");
  if(e.hp===0){e.damageable=false;e.returnAt=run.time+5;fx(e.x,e.y,"#a9e68c",16);sfx("break",{variant:"small"});run.mem.catReprisals.push({x:e.x,y:e.y,at:run.time,n:0});run.mem.catShufflePending=(run.mem.catShufflePending??0)+1;}
  return;
 }
 e.hp-=n;e.flash=.07;sfx(e.hp<=e.max*.20?"weakImpact":"impact");
 if(e.hp<=0){fx(e.x,e.y,e===run.boss?"#ffd197":"#b0b8ff",e===run.boss?22:9);
 if(e===run.boss)endPhase(true);
 else {run.score+=e.big?2700:1350;sfx("break",{variant:e.big?"heavy":"small"});run.enemyBreaks.push({x:e.x,y:e.y,r:e.big?36:22,age:0,mode:e.mode,big:e.big,artKind:ART.routeKind(e)});
  if(e.extendId)dropLife(e.x,e.y,e.extendId);drop(e.x,e.y,"point",source==="hit");
  if(e.big){drop(e.x-10,e.y,"power");drop(e.x+10,e.y,"power");}
  else if((e.i+e.seq)%2===0||e.stage||e.powerGuaranteed)drop(e.x,e.y,"power");
 }
 }
}
function tickCats(){
 const mem=run.mem,cats=mem.cats,b=run.boss;
 if(!cats||run.donePhase||b.hp<=0)return;
 for(const c of cats){
  if(c.hp>0||run.time+1e-7<(c.returnAt??Infinity))continue;
  c.hp=c.max;c.damageable=true;c.photoHits=0;c.flash=0;
  delete c.returnAt;
  fx(c.x,c.y,"#d7baff",8);
 }
 if(!mem.catShufflePending)return;
 // Only defeating a decoy triggers an identity draw; elapsed time and respawns never do.
 mem.catShufflePending=0;
 // The current boss and every living decoy are equally eligible.
 const alive=cats.filter(c=>c.hp>0),swap=alive[Math.floor(catRand()*alive.length)];
 if(swap!==b){
  const old=cats.indexOf(b),next=cats.indexOf(swap);
  [b.x,swap.x]=[swap.x,b.x];[b.y,swap.y]=[swap.y,b.y];
  [cats[old],cats[next]]=[swap,b];
 }
 for(const c of alive)fx(c.x,c.y,"#d7baff",8);
 delete mem.catWave;
 if(mem.catShapes)mem.catShapes.at=Math.max(mem.catShapes.at,run.time+.36);
 sfx("whirl");
}
function optionPosition(i){
 const p=run.player,n=Math.min(4,Math.floor(run.power/20));
 const slot=[[],[0],[-1,1],[-1,0,1],[-1,-2,1,2]][n][i]??0,spread=Math.abs(slot);
 // Keep the odd central lantern clear of the player sprite. Its firing origin follows the lantern.
 const bob=Math.sin(run.total*4)*2.1;
 if(slot===0)return [p.x,p.y+(p.y<48?31:-31)+bob];
 return [p.x+Math.sign(slot)*lerp(spread===2?51:29,spread===2?38:21,p.focus),
  p.y+lerp(9+spread*4,7+spread*3,p.focus)+bob];
}
function shoot(dt,held,focus){
 const p=run.player,n=Math.min(4,Math.floor(run.power/20));
 p.fire=Math.max(0,p.fire-dt);p.fox=Math.max(0,p.fox-dt);p.bell=Math.max(0,p.bell-dt);
 if(run.slash){SLASH.shot(run,dt,{fire:held,focus},{st,sfx});return;}
 if(run.ship==="power"){SHIPS.tick(run,dt);if(held)SHIPS.shoot(run,st,sfx,BASE_RATE);return;}
 if(!held)return;
 if(p.fire<=1e-8){
  p.fire=BASE_RATE;for(const sign of [-1,1])st(p.x+sign*4,p.y-12,-Math.PI/2,545,"flame",1.8);sfx("shot");
 }
 if(n>=1&&p.fox<=1e-8){p.fox=FOX_RATE;sfx("fox");
  for(let i=0;i<n;i+=2){const [x,y]=optionPosition(i);st(x,y,-Math.PI/2+Math.sign(x-p.x)*lerp(.32,.08,p.focus),280,"fox",2.1);}
 }
 if(n>=2&&p.bell<=1e-8){p.bell=BELL_RATE;for(let i=1;i<n;i+=2){const [x,y]=optionPosition(i);st(x,y,-Math.PI/2+Math.sign(x-p.x)*lerp(.29,.025,p.focus),397,"bell",8.8);}}
}
const BOMB_LIFE=4.5,BOMB_SHARE_PER_LAMP=.10,LAMP_UNIT_DAMAGE=180,BOMB_AREA_RADIUS=Math.sqrt(W*H*.20/Math.PI);
const LAMP_COLORS=["#ffcf78","#fff1b0","#fca5a9","#ffd0d0","#9af3d5","#b1eeff","#e3b4ff","#f3d8ff"];
const BOMB_SWEEP=[[.11,.23],[.83,.12],[.84,.79],[.16,.72],[.56,.34],[.88,.43],[.39,.84],[.43,.13]];
function bomb(){
 if(run.defeat||settings.spellPractice)return;
 const p=run.player;if(run.ship==="photo"||run.bombs<=0||run.bomb>0)return;
 failCapture("ボム使用");sfx("spellPlayer");
 run.bombFx={at:run.total,hit:-Infinity};
 if(run.ship==="power"){
  run.bombs--;run.bomb=run.ward=SHIPS.WARD;p.inv=Math.max(p.inv,SHIPS.WARD);run.playerCut=1.64;
  sfx("bomb");return;
 }
 if(run.slash){run.bombs--;SLASH.fireBomb(run,{clear:clearField,sfx});return;}
 run.bombs--;run.bomb=BOMB_LIFE;p.inv=Math.max(p.inv,BOMB_LIFE);sfx("bomb");clearField(true);run.playerCut=1.64;
 run.bombShow={age:0,phase:run.idx,lamps:LAMP_COLORS.map((color,i)=>({x:p.x,y:p.y,vx:0,vy:0,color,i,burst:0,trail:[]}))};
}
function tickBomb(dt){
 const show=run.bombShow;if(!show)return;
 if(run.bomb<=1e-8){run.bomb=0;if(run.player.inv<=1e-8)run.player.inv=0;run.bombShow=null;return;}
 show.age=BOMB_LIFE-run.bomb;const p=run.player;
 for(const lamp of show.lamps){
  const {i,color}=lamp, release=.62+i*.155, elapsed=show.age-release;
  if(lamp.burst>0){lamp.burst+=dt;continue}
  if(elapsed<0){
   const qi=clamp(show.age/release,0,1),split=clamp((show.age-.18)/.26,0,1);
   const a=(i-(i%2)*(1-split))*TAU/8+show.age*(13+show.age*10),r=lerp(9,44,qi)+(i%2)*split*7;lamp.x=p.x+Math.cos(a)*r;lamp.y=p.y+Math.sin(a)*r;
   if(qi>.50)sfx("whirl");
  }else{
   const e=show.phase===run.idx&&run.intro<=0&&!run.donePhase?nearest(lamp.x,lamp.y,targets()):null;
   if(!lamp.flight){lamp.flight=true;const a=i*TAU/8+show.age*20;lamp.vx=Math.cos(a)*350;lamp.vy=Math.sin(a)*350;}
   const sweeping=elapsed<.72,zone=BOMB_SWEEP[i],a=i*TAU/8;
   const spread=e===run.boss?57:35;
   const sx=sweeping||!e?zone[0]*W:clamp(e.x+Math.cos(a)*spread,15,W-15);
   const sy=sweeping||!e?zone[1]*H:clamp(e.y+Math.sin(a)*spread,15,H-15);
   const off=sweeping?23*Math.sin(elapsed*9+i):0;
   const ax=sx+off-lamp.x,ay=sy-lamp.y,d=Math.hypot(ax,ay)||1;
   const v=sweeping?445:680,f=1-Math.exp(-dt*(sweeping?4.8:12.5));
   lamp.vx=lerp(lamp.vx,ax/d*v,f);lamp.vy=lerp(lamp.vy,ay/d*v,f);
   lamp.x=clamp(lamp.x+lamp.vx*dt,14,W-14);lamp.y=clamp(lamp.y+lamp.vy*dt,14,H-14);
   if(!sweeping&&(Math.hypot(sx-lamp.x,sy-lamp.y)<19||elapsed>2.23)){
    lamp.burst=.001;run.bombFx.hit=run.total;sfx("blast");fx(lamp.x,lamp.y,color,25);
    if(show.phase===run.idx&&run.intro<=0&&!run.donePhase){
     for(const u of targets())if(Math.hypot(u.x-lamp.x,u.y-lamp.y)<=BOMB_AREA_RADIUS)
      damage(u,u===run.boss?u.max*BOMB_SHARE_PER_LAMP:LAMP_UNIT_DAMAGE,"bomb");
    }
   }
  }
  lamp.trail.push([lamp.x,lamp.y]);if(lamp.trail.length>27)lamp.trail.shift();
 }
}
function addLaser(x1,y1,x2,y2,{color="#c2e8ff",width=7,warn=.45,live=.8,fade=.2,grow=0}={}){
 if((run.bomb>0&&run.ship!=="power")||run.donePhase||!Number.isFinite(x1+y1+x2+y2))return;
 const b={x1,y1,x2,y2,color,width,warn,live,fade,grow,age:0,grazed:false};
 run.beams.push(b);
 if(warn>.14)enemyAudio.mark("zenith",x1,W,run.total);
 return b;
}
function getHit(){
 const p=run.player;if(p.inv>0||run.bomb>0||run.hitPending)return;
 if(run.ship!=="photo"&&run.bombs>0){
  run.hitPending=DEATHBOMB_TICKS;sfx("hitWindow");return;
 }
 commitHit();
}
// An actual miss deals a discrete screen-wide hit; normal destruction/drop rules
// decide which enemies die. Boss phases remain in play even at one remaining HP.
const MISS_DAMAGE=60;
function hitCleanup(){
 settleField(true);
 if(run.donePhase||run.intro>0)return;
 for(const e of targets().slice()){
  if(e.hp<=0||e.x<0||e.x>W||e.y<0||e.y>H)continue;
  const n=e===run.boss?Math.max(0,Math.min(MISS_DAMAGE,e.hp-1)):MISS_DAMAGE;
  if(n>0)damage(e,n,"hit");
 }
}
// A last life may end before the magnet animation can finish. Credit the
// freshly earned point rewards once, without granting extra life/power.
function collectFinalHitPoints(){
 let score=0;
 run.cancelItems=run.cancelItems.filter(o=>{if(o.white&&!o.dead){score+=20;return false}return true});
 run.items=run.items.filter(o=>{if(o.hitReward&&o.kind==="point"&&!o.dead){score+=1850;return false}return true});
 run.score+=score;if(score)sfx("item");
}
function commitHit(){
 const p=run.player;
 failCapture("被弾");SLASH.reset(run,true);run.hits++;if(run.photo){run.photo.aim=null;run.photo.film=Math.max(35,run.photo.film);}p.inv=2.45;sfx("hit");fx(p.x,p.y,"#ff7d9b",30);hitCleanup();
 if(settings.god){return}
 if(settings.spellPractice){run.lives=0;collectFinalHitPoints();finish(false);return;}
 run.lives--;pulseHud("残機","#ff8199");if(run.ship==="power"){run.shipState.charge=0;run.shipState.hold=0;}if(run.lives<=0){collectFinalHitPoints();if(settings.practice||run.bonus)finish(false);else {paint(performance.now());show("continueRun");}return}
 const lost=Math.min(run.power,20);run.power-=lost;for(let i=0;i<Math.round(lost/5);i++)drop(p.x+(i-1.5)*10,p.y-75,"recoveryPower");
 run.bombs=run.photo?0:3;p.x=W/2;p.y=393;if(!run.photo)pulseHud("ボム","#a8f7d6");
}
const ROUTE_SEGMENTS=[
 [{end:17,title:"狐火の列",hint:"自機狙いを横へ引きつける",mode:"bait",gap:3.15},
  {end:35,title:"提灯門",hint:"門の順番：左 → 中 → 右 → 中",mode:"gate",gap:3.35},
  {end:48,title:"火の粉",hint:"空いた方へ切り返す",mode:"burst",gap:2.65},
  {end:61,title:"横渡りの鈴",hint:"左右の列を見て一歩ずつ横切る",mode:"cross",gap:2.6},
  {end:70,title:"狐火の交差",hint:"斜めの束を先に通す",mode:"fold",gap:2.65},
  {end:78,title:"灯籠の残り火",hint:"大灯籠の輪の間を抜ける",mode:"burst",gap:2.55}],
 [{end:16,title:"残月を泳ぐ鱗",hint:"水脈の間を渡る",mode:"carp",gap:3.35},
   {end:32,title:"風の折り返し",hint:"風が下に曲がる地点を読む",mode:"fan",gap:3.90},
   {end:48,title:"夢の種",hint:"止まった大玉の開花前に距離を取る",mode:"pillow",gap:4.05},
   {end:65,title:"逆巻く時の渡り道",hint:"行きと帰りの時計の輪を読む",mode:"hour",gap:4.15}]
];
function routeUnitOutside(e,includeTop=false){
 const m=ROUTE_EXIT_MARGIN;
 if(e.mode==="cross"&&e.dir&&!includeTop)return e.dir>0?e.x>=W+m:e.x<=-m;
 return e.y>=H+m||((e.mode==="cross"&&!e.big||includeTop)&&(e.x<=-m||e.x>=W+m))||(includeTop&&e.y<=-m);
}
function evacuateRouteUnits(dt){
 retreatRouteUnits(clamp((PHASE_BREAK-run.donePhase)/ROUTE_EXIT_TIME,0,1),dt);
}
function retreatRouteUnits(t,dt){
 const progress=.62*t+.38*t*t;
 for(const e of run.units){
  if(!e.exitFrom||e.hp<=0)continue;
  const x=e.x,y=e.y,from=e.exitFrom;
  if(e.mode==="cross"&&!e.big)e.x=lerp(from.x,e.i%2?-ROUTE_EXIT_MARGIN-1:W+ROUTE_EXIT_MARGIN+1,progress);
  else e.y=lerp(from.y,H+ROUTE_EXIT_MARGIN+1,progress);
  e.dx=(e.x-x)/dt;e.dy=(e.y-y)/dt;
 }
 run.units=run.units.filter(e=>e.hp>0&&e.exitFrom&&!routeUnitOutside(e));
}
// The route clock stops during the chapter card so the next encounter keeps its original attack spacing.
function routeSegmentsFor(p,d){
 if(p.easy)return EASY.segments(p.route);
 if(d==="hard"||d==="normal"&&p.route===0)return window.ROUTE_REBUILD?.segments(p.route,d)??ROUTE_SEGMENTS[p.route];
 return ROUTE_SEGMENTS[p.route];
}
function routeChapterTick(p,dt){
 if(p.route===undefined)return false;
 const segments=routeSegmentsFor(p,settings.difficulty);
 let c=run.mem.chapter;
 if(!c){
  const idx=segments.findIndex(a=>run.time+dt<a.end);
  if(idx<0||idx===run.mem.chapterDone)return false;
  const location=p.route===0?(idx===0?{number:0,place:"霧の森",title:"灯影、森に迷う",subtitle:"灯火の先に、まだ知らぬ夜がある。"}:idx===3?{number:1,place:"鈴渡りの谷",title:"鈴の音が渡る谷",subtitle:"響きだけが、向こう岸を教えてくれる。"}:null):idx===0?{number:2,place:"森の奥",title:"宵の果て、眠らぬ家",subtitle:"夜明けを拒む猫のもとへ。"}:null;
  if(idx!==0){settleField();burstRouteUnits();delete run.mem.gate;}
  if(!location){run.mem.chapterDone=idx;return false}
  c=run.mem.chapter={idx,route:p.route,...location,age:0,lead:0,duration:5};
 }
 c.age+=dt;
 if(c.age+1e-8>=c.duration){run.mem.chapterDone=c.idx;run.mem.chapter=null;}
 return true;
}
// Guardians are independent of the ordinary formation scripts: the existing
// route clock, spawns, and chapter boundaries remain intact on every difficulty.
function routeTick(p,dt){
 const guardians=run.units.filter(e=>e.extendId&&e.hp>0);
 run.units=run.units.filter(e=>!e.extendId);
 routeTickBase(p,dt);
 if(run.donePhase)return;
 run.units.push(...guardians);
 lifeKeeperTick(p,dt);
}
function lifeKeeperTick(p,dt){
 if(settings.spellPractice||run.bonus)return;
 const rear=p.route===1,start=rear?18:19,mode=settings.difficulty;
 const lifeId=rear?"guardianB":"guardianA";
 if(run.time>=start&&!run.mem.lifeKeeperSpawned){
  run.mem.lifeKeeperSpawned=true;
  const hp=(rear?{easy:340,normal:440,hard:560}:{easy:220,normal:300,hard:380})[mode];
  run.units.push({x:W/2,y:-22,base:W/2,y0:-22,dx:0,dy:0,age:0,moveAge:0,hp,max:hp,big:true,side:1,i:0,seq:0,stage:rear,kind:"minion",mode:"lifeKeeper",artKind:rear?"hour":"lamp",fire:1.4,shotsDone:0,extendId:lifeId});
  run.spawned=(run.spawned??0)+1;
 }
 for(const e of run.units){
  if(!e.extendId||e.hp<=0)continue;
  const ox=e.x,oy=e.y;e.age+=dt;e.freeze=Math.max(0,(e.freeze??0)-dt);e.moveAge+=(e.freeze>0?0:dt);
  const a=e.moveAge,u=clamp(a/.9,0,1),leave=clamp((e.age-9.8)/1.2,0,1),ease=q=>q*q*(3-2*q);
  e.x=W/2+13*Math.sin(a*.8)*u;
  e.y=lerp(-22,94,ease(u))-122*ease(leave);e.dx=(e.x-ox)/dt;e.dy=(e.y-oy)/dt;
  if(e.age<9.8&&e.age>=e.fire&&e.y>25){
   const n=e.shotsDone++,count=mode==="hard"?20:mode==="normal"?16:12;
   e.fire=e.age+(mode==="hard"?1.17:mode==="normal"?1.38:1.68);e.lastFire=e.age;
   const gap=Math.PI/2+Math.sin(n*.8)*.37,spin=n*.31;
   for(let j=0;j<count;j++){
    const ang=j*TAU/count+spin;
    if(Math.abs(Math.atan2(Math.sin(ang-gap),Math.cos(ang-gap)))<.31)continue;
    shot(e.x,e.y,ang,(rear?108:91)+(j%2)*13,j%2?"#ffda9c":"#c7c1ff",5.6,{kind:rear?"routeGem":"routeBell",hitR:4.6,life:6});
   }
   if(n%2===1&&mode!=="easy"){
    const aim=Math.atan2(run.player.y-e.y,run.player.x-e.x);
    for(let j=-1;j<=1;j++)shot(e.x,e.y,aim+j*.19,mode==="hard"?147:124,"#ffb4ac",5.7,{kind:"routeGem",hitR:4.7});
   }
  }
 }
 // An escaped guardian is simply gone, not defeated; never award a life here.
 run.units=run.units.filter(e=>!e.extendId||e.hp>0&&e.age<11.0);
}
function routeTickBase(p,dt){
 if(p.easy){EASY.route(run,dt,{W,H,shot,finish:endPhase,outside:routeUnitOutside});return;}
 if(window.ROUTE_REBUILD&&(settings.difficulty==="hard"||settings.difficulty==="normal"&&p.route===0)){
  ROUTE_REBUILD.route(run,dt,{W,H,shot,laser:addLaser,fx,rand,finish:endPhase,outside:routeUnitOutside,difficulty:settings.difficulty});return;
 }
 if(p.route===1){lateRouteTick(dt);return;}
 const t=run.time,late=p.route===1,dur=late?65:78,ramp=clamp(t/dur,0,1);
 const stages=ROUTE_SEGMENTS[p.route],idx=stages.findIndex(a=>t<a.end),stage=stages[idx];
 if(!stage){endPhase(false);return}
 if(run.mem.seg!==idx){
  run.mem.seg=idx;run.mem.wave=0;run.mem.nextWave=t+.55;
  if(settings.practice)msg(stage.hint,"#b2f2e0")
 }
 const n=run.mem.wave;
 if(t>=(run.mem.nextWave??0)&&t<stage.end-1.5){
  run.mem.wave=n+1;run.mem.nextWave=t+stage.gap;
  const mode=stage.mode,side=n%2===0?-1:1;
  if(mode==="gate"||mode==="weave"){
   const center=mode==="gate"?[87,192,297,192][n%4]:[107,169,244,284,217,142][n%6];
   const y=-10,vx=mode==="gate"?0:(n%2?-22:22),dy=mode==="gate"?151:133,a=Math.atan2(dy,vx);
   for(let z=0;z<(mode==="gate"?2:3);z++)
    for(let x=8+(z%2)*6;x<W;x+=12){if(Math.abs(x-center)>37)shot(x,y-z*25,a,Math.hypot(vx,dy),mode==="gate"?"#81dcf6":"#a9efbf",2.8,{kind:"routeGem"});}
   run.mem.gate={x:center,vx,vy:dy,born:t,color:mode==="gate"?"#9ae3ff":"#a8f9c8"};
  }
  const big=(mode==="burst"&&n%3===1)||(mode==="trail"&&n%4===2);
  const crowd=big?2:mode==="burst"?(late?8:8):mode==="gate"||mode==="weave"?6:mode==="cross"?9:mode==="fold"?8:7;
  for(let i=0;i<crowd;i++){
   const origin=big?(i===0?110:274):mode==="cross"?(i%2?W+16:-16):(mode==="bait"||mode==="trail")?(side<0?34+i*25:W-34-i*25):32+i*(W-64)/Math.max(1,crowd-1);
   const oldRamp=late?ramp:clamp(t/48,0,1);const hp=big?Math.round(44+oldRamp*34+(late?24:0)):Math.round(9+oldRamp*19+(late?11:0))+(mode==="burst"?3:0);
   run.spawned=(run.spawned??0)+1;run.units.push({x:origin,y:-20-i*16,base:origin,y0:-20-i*16,dx:0,dy:0,age:0,hp,max:hp,big,side,i,stage:late,
    fire:(big?.95:1.02)+i*.17,mode,seq:n,kind:"minion",strength:ramp});
  }
 }
 for(const e of run.units){
  if(e.hp<=0)continue;e.age+=dt;const ox=e.x,oy=e.y,k=e.strength,m=e.mode;
 e.freeze=Math.max(0,(e.freeze??0)-dt);e.moveAge=(e.moveAge??0)+(e.freeze>0?0:dt);const mAge=e.moveAge;
  if(e.big){e.x=e.base+Math.sin(mAge*1.24+e.seq)*75;e.y=Math.min(111,e.y0+mAge*100)+Math.max(0,mAge-3.7)*43;}
  else if(m==="cross"){e.x=e.base+(e.i%2?-1:1)*mAge*92;e.y=92+e.i*13+Math.sin(mAge*1.7+e.i)*19;}
  else if(m==="fold"){e.x=clamp(e.base+Math.sin(mAge*1.8+e.seq)*45*(e.i%2?-1:1),9,W-9);e.y=e.y0+mAge*66;}
  else if(m==="bait"||m==="trail"){e.x=clamp(e.base-e.side*Math.min(127,mAge*24)+Math.sin(mAge*2+e.i)*14,15,W-15);e.y=e.y0+mAge*(late?59:63);}
  else {e.x=clamp(e.base+Math.sin(mAge*1.05+e.i*1.33)*33,16,W-16);e.y=e.y0+mAge*(late?65:59);}
  e.dx=(e.x-ox)/dt;e.dy=(e.y-oy)/dt;
  if(e.age<= (e.big?6.7:6.0)&&e.age>=e.fire&&e.y>5&&e.y<278){
   run.routeVoice=e.big?"big":m;
   const aim=Math.atan2(run.player.y-e.y,run.player.x-e.x);
   if(m==="bait"||m==="trail"){
    e.fire+=m==="bait"?.84:1.20;
    const count=m==="bait"?3:5,spread=m==="bait"?.033:.051;
    for(let j=0;j<count;j++)shot(e.x,e.y,aim+(j-(count-1)/2)*spread,(m==="bait"?136:161)+j*7,m==="bait"?"#f6b6d2":"#ff9b91",2.75,{kind:m==="bait"?"routeGem":"round"});
   }else if(m==="cross"){
    e.fire+=1.03;const a=Math.atan2(138,e.i%2?-49:49);
    for(let j=0;j<3;j++)shot(e.x,e.y,a+(j-1)*.077,126+11*j,"#e8be79",3.4,{kind:"routeGem"});
   }else if(m==="fold"){
    e.fire+=1.12;const a=Math.PI/2+(e.i%2?-.36:.36);
    for(let j=0;j<5;j++)shot(e.x,e.y,a+(j-2)*.14,110+11*j,"#8cedd8",3.1,{kind:"pinwheel",curve:e.i%2?.22:-.22});
   }else if(m==="burst"){
    e.fire+=e.big?1.13:1.62;
    const count=e.big?21:10,spin=rand()*TAU;
    for(let j=0;j<count;j++)shot(e.x,e.y,spin+j/count*TAU,91+rand()*(late?74:52),e.big?"#fbc470":"#c3a8f5",e.big?3.6:3.08,{kind:"round"});
   }else{
    e.fire+=1.92;shot(e.x,e.y,Math.PI/2+e.side*.55,111+k*37,m==="gate"?"#ffd091":"#d3b1ff",3.6,{kind:"routeGem"});
   }
   if(settings.difficulty==="hard")DIFFICULTY.route(e,getState(dt));
   run.routeVoice=null;
  }
 }
 run.units=run.units.filter(e=>e.hp>0&&!routeUnitOutside(e));
}
// Latter route: four distinct trajectory rules, not reskinned front-route attacks.
// Enemies fire from real positions; destroying them early cancels future emissions.
function lateRouteTick(dt){
 const t=run.time,hard=settings.difficulty==="hard",ramp=clamp(t/65,0,1),stages=ROUTE_SEGMENTS[1],down=Math.PI/2;
 const idx=stages.findIndex(a=>t<a.end),stage=stages[idx];
 if(!stage){endPhase(false);return}
 const m=run.mem;
 if(m.seg!==idx){m.seg=idx;m.wave=0;m.nextWave=t+.40}
 if(t>=m.nextWave&&t<stage.end-2.1){
  const n=m.wave++,mode=stage.mode,side=n%2?-1:1;
  m.nextWave=t+stage.gap*(hard?.86:1);
  const spawn=(artKind,i,x,y,extra={})=>{
   const big=!!extra.big,hp=big?Math.round(76+32*ramp):(!hard&&mode==="carp"?Math.round(58+18*clamp(t/16,0,1)):Math.round(22+19*ramp));
   run.spawned=(run.spawned??0)+1;
   run.units.push({x,y,base:x,y0:y,dx:0,dy:0,age:0,hp,max:hp,big,side,i,stage:true,mode,artKind,seq:n,kind:"minion",strength:ramp,fire:.70,shotsDone:0,...extra});
  };
  if(mode==="carp"){
   // A shoal descends along three/four sinusoidal currents. Each scale continues
   // on the actual same current after the fish passes, creating flowing ribbons.
   const lanes=hard?[50,142,242,334]:[68,192,316],amp=hard?36:46;
   lanes.forEach((base,j)=>{
    const phase=n*Math.PI+(hard&&j%2?Math.PI:0);
    for(let k=0;k<2;k++){const y=-22-k*58-j*9;spawn("carp",j*2+k,base+amp*Math.sin(y*.019+phase),y,{base,amp,phase,fire:.38});}
   });
  }else if(mode==="fan"){
   // A moving processional lane. Leaves travel sideways first, then bend downward
   // at individually assigned columns, so the attack forms waterfalls at right angles.
   const safe=[192,106,278,192][n%4],turns=[52,102,149,194,239,286,332];
   const chosen=turns.filter(x=>Math.abs(x-safe)>(hard?37:60));
   chosen.forEach((turn,j)=>{
    const dir=hard?(j%2?side:-side):side,edge=dir>0?-20:W+20;
    spawn(j%3===1?"kite":"fan",j,edge,-18-j*23,{dir,turn,homeY:56+j*19,fire:.95+j*.12});
   });
  }else if(mode==="pillow"){
   // Falling dream cores halt, shine, and crack into a geometric ring. Each core
   // is a real projectile, so bombing or photography removes it before it bursts.
   const homes=n%2?[67,192,317]:[108,276,192];
   homes.forEach((x,j)=>spawn("pillow",j,x,-26-j*40,{fire:1.1+j*.24,homeY:77+j%2*37}));
   for(let j=0;j<(hard?3:2);j++)spawn("moth",j+3,side>0?36+j*49:W-36-j*49,-70-j*30,{fire:1.45+j*.23,homeY:88});
  }else{
   // Escorted clocks arrive from alternating positions. The rings expand, turn
   // in place, then rewind to their original source before disappearing.
   const base=[192,112,272,192][n%4];
   spawn("hour",0,base,-26,{big:true,homeY:92,fire:1.30});
   if(hard)spawn("hour",1,W-base,-115,{big:true,homeY:145,fire:2.20});
   for(let j=0;j<4;j++)spawn(j%2?"lamp":"wheel",j+2,40+j*101,-35-j*37,{fire:1.05+j*.28,homeY:68+j%2*45});
  }
 }
 for(const e of run.units){
  if(e.hp<=0)continue;
  e.age+=dt;const ox=e.x,oy=e.y;
  e.freeze=Math.max(0,(e.freeze??0)-dt);e.moveAge=(e.moveAge??0)+(e.freeze>0?0:dt);const a=e.moveAge;
  if(e.mode==="carp"){
   e.y=e.y0+a*76;e.x=e.base+e.amp*Math.sin(e.y*.019+e.phase);
  }else if(e.mode==="fan"){
   const edge=e.dir>0?18:W-18,enter=clamp(a/.82,0,1);
   e.x=lerp(e.base,edge,1-(1-enter)**3);e.y=lerp(e.y0,e.homeY,enter)+Math.max(0,a-3.9)*95;
  }else if(e.artKind==="hour"){
   e.x=e.base+Math.sin(a*1.48+e.seq)*25;
   e.y=Math.min(e.homeY,e.y0+a*100)+Math.max(0,a-4.9)*84;
  }else if(e.artKind==="pillow"){
   e.x=e.base+Math.sin(a*1.08+e.i)*18;
   e.y=Math.min(e.homeY,e.y0+a*89)+Math.max(0,a-4.35)*82;
  }else{
   e.y=e.y0+a*75;e.x=clamp(e.base+Math.sin(a*1.3+e.seq+e.i)*25,13,W-13);
  }
  e.dx=(e.x-ox)/dt;e.dy=(e.y-oy)/dt;
  if(e.age>=e.fire&&e.x>=7&&e.x<W-7&&e.y>9&&e.y<245&&e.age<7.3){
   const k=e.shotsDone++;e.lastFire=e.age;
   if(e.mode==="carp"){
    e.fire=e.age+(hard?.115:.155);run.routeVoice="weave";
    const speed=hard?141:125,amp=e.amp,phase=e.phase,base=e.base;
    shot(e.x,e.y,down,speed,e.i%4<2?"#76c9fc":"#b9f5ee",3.9,{kind:"routeGem",life:5.4,lateRule:"current",
     update(b,S){const y=b.y+speed*S.dt,target=base+amp*Math.sin(y*.019+phase);b.vx=(target-b.x)/S.dt;b.vy=speed;}});
    // Hard alternates the phase of adjacent streams: crossings replace the broad channels.
    if(hard&&k%3===0){
     const phase2=phase+Math.PI,base2=e.base+e.side*12;
     shot(e.x,e.y,down,108,"#d4acfa",4.3,{kind:"paper",life:5.8,lateRule:"counterCurrent",
      update(b,S){const y=b.y+108*S.dt,target=base2+amp*Math.sin(y*.019+phase2);
       b.vx=clamp((target-b.x)*3,-160,160);b.vy=108;}});
    }
   }else if(e.mode==="fan"){
    e.fire=e.age+(hard?.19:.245);run.routeVoice="fold";
    const dir=e.dir,v=hard?179:157,turn=e.turn-dir*15;
    for(let j=0;j<2;j++){
     const target=turn+dir*j*9,vel=v+j*12;
     shot(e.x,e.y+j*9,dir>0?0:Math.PI,vel,j%2?"#a1f2d7":"#63d8a3",3.8,{kind:"leaf",lateRule:"windBend",life:5.2,
      update(b){if(b.bendAt===undefined&&dir*(b.x-target)>=0){b.bendAt=b.age;b.color="#c1f4a0";}
       const u=b.bendAt===undefined?0:clamp((b.age-b.bendAt)/.25,0,1);
       const theta=dir>0?u*down:Math.PI-u*down;
       b.vx=Math.cos(theta)*vel;b.vy=Math.sin(theta)*vel;}});
    }
   }else if(e.artKind==="pillow"){
    e.fire=e.age+(hard?1.47:1.61);run.routeVoice="big";
    const count=2;
    for(let j=0;j<count;j++){
     const dir=(j-(count-1)/2)*.42,theta=down+dir,dx=Math.cos(theta),dy=Math.sin(theta),hold=.55+j*.12,burst=hold+.72;
     shot(e.x,e.y,theta,118,"#c8a8f0",9.5,{kind:"routeDream",hitR:7.0,life:3.5,lateRule:"dreamCore",
      update(b,S){
       if(b.age>=burst){b.dead=true;
        const n=hard?18:12,rot=down+(k%2?.22:-.22)+e.i*.19;
        for(let i=0;i<n;i++){
         const a=rot+i*TAU/n,v=(hard?138:108)+(i%2)*17;
         S.shot(b.x,b.y,a,v,i%2?"#eeb9fa":"#accdff",4.2,{kind:i%2?"wool":"routeMoon",life:4.5,lateRule:"dreamBurst",easyPresampled:true});
        }
        if(hard&&j===0&&k%2===0)for(let i=0;i<6;i++)S.shot(b.x,b.y,rot+(i+.5)*TAU/6,80,"#ffe2a8",4.4,{kind:"star",curve:e.side*.24,life:5.0,lateRule:"dreamEcho",easyPresampled:true});
        return;
       }
       const v=b.age<hold?118*(1-.6*clamp((b.age-(hold-.18))/.18,0,1)):0;
       b.vx=dx*v;b.vy=dy*v;
       b.dreamHold=b.age>=hold?clamp((b.age-hold)/(burst-hold),0,1):0;
      }});
    }
   }else if(e.mode==="pillow"){
    e.fire=e.age+(hard?.78:1.14);run.routeVoice="bait";
    // Moths leave a chain that curls away from the old position, not homing.
    const aim=Math.atan2(run.player.y-e.y,run.player.x-e.x);
    for(let j=0;j<3;j++)shot(e.x,e.y,aim+(j-1)*.15,139+j*15,"#f9b8de",3.8,{kind:"routeGem",curve:e.side*.33});
   }else if(e.artKind==="hour"){
    e.fire=e.age+(hard?2.24:2.68);run.routeVoice="big";
    const num=hard?32:24,originX=e.x,originY=e.y,dir=(k+e.i)%2?-1:1,turn=hard?1.82:1.96,speed=hard?143:134;
    for(let j=0;j<num;j++){
     // two open clock marks in every ring; gaps rotate with the rest of the formation.
     if(j===0||j===1||j===num/2||j===num/2+1)continue;
     const theta=down+dir*.30+j*TAU/num,initial=13;
     shot(originX+Math.cos(theta)*initial,originY+Math.sin(theta)*initial,theta,speed,j%2?"#ffc77c":"#d6b4ff",4.3,{kind:j%2?"routeBell":"star",keep:true,life:5.9,lateRule:"rewind",
      update(b,S){const a=b.age,back=a>turn+.27;
       const radius=initial+speed*(a<turn?a:back?Math.max(0,turn-(a-turn-.27)*1.16):turn);
       if(back&&radius<=initial+1){b.dead=true;return;}
       const ang=theta+dir*(a<turn?a*.42:back?(turn-(a-turn-.27)*1.16)*.42:turn*.42);
       const tx=originX+Math.cos(ang)*radius,ty=originY+Math.sin(ang)*radius;
       b.vx=(tx-b.x)/S.dt;b.vy=(ty-b.y)/S.dt;
       if(back)b.color=j%2?"#9be9ff":"#a6b9ff";
       b.rewindHold=a>=turn&&a<=turn+.27;
      }});
    }
   }else{
    e.fire=e.age+(hard?.68:.90);run.routeVoice="trail";
    // Escorted lamps lay down a rotating clock hand, successive shots follow it.
    const ang=down+Math.sin(k*.56+e.seq*.7)*.88,dir=e.i%2?-1:1;
    for(let j=0;j<(hard?4:3);j++)shot(e.x,e.y,ang+dir*j*.17,123+j*24,"#ffdb9b",4.2,{kind:"routeBell",curve:dir*.19,lateRule:"clockHand"});
   }
   run.routeVoice=null;
  }
 }
 run.units=run.units.filter(e=>e.hp>0&&!routeUnitOutside(e));
}

// Top-band pressure rotates fixed patterns rather than homing on the player.
// The preview never follows the player, and y>=145 is outside these attacks.
function upperPressure(dt){
 const m=run.mem,p=run.player,t=run.time;
 m.topStay=p.y<126?(m.topStay??0)+dt:Math.max(0,(m.topStay??0)-dt*3.2);
 if(m.topWatch&&t>=m.topWatch.fire){
  const w=m.topWatch;m.topWatch=null;
  if(w.kind==="sweep"){
   for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    shot(w.side===1?-14-i*21:W+14+i*21,22+24*j+i%2*6,w.side===1?0:Math.PI,174,"#e9b4fa",5.4,{kind:"round",topStyle:w.kind,life:3.35});
   }
  }
  if(w.kind==="rain"){
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=w.lanes[i]-w.side*j*9,y=-10-j*12,a=Math.atan2(143,w.side*68);
    shot(x,y,a,160,i%2?"#94f3ca":"#a7d8ff",5.35,{kind:"routeGem",topStyle:w.kind,life:1.6,update(b){if(b.y>=133)b.dead=true;}});
   }
  }
 }
 if(m.topStay>.90&&!m.topWatch&&t>=(m.topNext??0)){
  const n=m.topCount??0,kind=["gates","sweep","rain"][(legacyAttackIndex(run.idx)+n)%3];
  const side=(legacyAttackIndex(run.idx)+n)%2?1:-1,w={kind,side,at:t,fire:t+.85,lanes:[]};
  m.topCount=n+1;m.topNext=t+3.35;
  if(kind==="gates"){
   const xs=side>0?[26,73,121,217,269,321,369]:[15,63,115,167,263,311,358];
   for(const x of xs)addLaser(x,0,x,124,{color:"#ffb684",width:13,warn:.85,live:.50,fade:.18});
   return;
  }
  if(kind==="rain")w.lanes=side>0?[25,101,207,306]:[78,177,283,359];
  m.topWatch=w;
 }
}
function getState(dt){return {t:run.time,dt,W,H,boss:run.boss,player:run.player,shot,laser:addLaser,fx,rand,hp:run.boss?.hp,maxHp:run.boss?.max,mem:run.mem,bullets:run.bullets,difficulty:settings.difficulty,bombActive:run.bomb>0&&run.ship!=="power",emit:(kind,x)=>enemyAudio.mark(SE.voice(kind,run.step.key,run.routeVoice),x,W,run.total)}}
function segment(px,py,x0,y0,x1,y1){
 const dx=x1-x0,dy=y1-y0,q=clamp(((px-x0)*dx+(py-y0)*dy)/(dx*dx+dy*dy||1),0,1);
 return (px-x0-dx*q)**2+(py-y0-dy*q)**2;
}
function tickProjectiles(dt,S){
 const moveDt=dt*PHOTO.worldScale(run);S.dt=moveDt;
 const p=run.player,arr=targets();
 const photoTarget=run.photo&&run.boss?.hp>0&&run.boss.damageable?run.boss:null;
 const ward=run.ward>0?SHIPS.fieldRadius(run):0;
 for(const beam of run.beams){
  beam.age+=moveDt;if(beam.age<beam.warn||beam.age>=beam.warn+beam.live||run.donePhase)continue;
  if(!beam.lit){beam.lit=true;enemyAudio.mark("beam",(beam.x1+beam.x2)/2,W,run.total);}
  const n=beam.grow>0?clamp(beam.age/beam.grow,0,1):1;
  const d=segment(p.x,p.y,beam.x1,beam.y1,lerp(beam.x1,beam.x2,n),lerp(beam.y1,beam.y2,n));
  const edge=beam.width*.38,r=edge+p.hitR;
  if(d<r*r&&p.inv<=0&&run.bomb<=0){getHit();if(run.hitPending||run.done||menu==="continueRun")return;break;}
  if(!beam.grazed&&p.inv<=0&&d<(edge+PLAYER_HIT_BASE+GRAZE_MARGIN)**2)awardGraze(beam);
 }
 run.beams=run.beams.filter(b=>b.age<b.warn+b.live+b.fade);
 const initial=run.bullets.slice();
 for(const b of initial){if(b.dead)continue;
  b.age+=moveDt;const ox=b.x,oy=b.y;
  const wasMirrored=b.mirrored;if(b.update)b.update(b,S);if(b.mirrored&&!wasMirrored)sfx("mirror");if(b.dead)continue;
  if(b.curve){const a=b.curve*moveDt,c=Math.cos(a),s=Math.sin(a),vx=b.vx;b.vx=vx*c-b.vy*s;b.vy=vx*s+b.vy*c;}
  b.vx+=b.ax*moveDt;b.vy+=b.ay*moveDt;b.x+=b.vx*moveDt;b.y+=b.vy*moveDt;
  if(run.slash)SLASH.attract(run,b,moveDt);
  const jumped=(run.mem.dignity&&DIGNITY.afterMove(b,ox,oy,S,run.mem.dignity))||DIFFICULTY.afterMove(b,ox,oy,S,run.mem.relic);if(jumped)sfx("mirror");if(b.dead)continue;
  if(!Number.isFinite(b.x+b.y)||b.age>b.life||(!b.keep&&(b.x<-90||b.x>W+90||b.y<-90||b.y>H+90))){b.dead=true;continue}
  if(b.harmless||b.active===false||b.age<(b.arm??.05)||run.donePhase)continue;
  if(ward>0&&segment(p.x,p.y,ox,oy,b.x,b.y)<(ward+(b.hitR??b.r))**2){
   b.dead=true;const e=nearest(b.x,b.y,arr);const aim=e?Math.atan2(e.y-b.y,e.x-b.x):-Math.PI/2;
   if(run.shots.length<390)st(b.x,b.y,aim,287,"returnSeal",2.15);
   run.shipState.converted++;if(run.shipState.converted%5===0){fx(b.x,b.y,"#d2bcff",2);sfx("graze");}continue;
  }
  const swept=!jumped&&(Math.abs(b.x-ox)+Math.abs(b.y-oy))<42;
  const d=swept?segment(p.x,p.y,ox,oy,b.x,b.y):(p.x-b.x)**2+(p.y-b.y)**2;
  const edge=b.hitR??b.r,radius=edge+p.hitR;
  if(d<radius*radius&&p.inv<=0&&run.bomb<=0){getHit();if(run.hitPending||run.done||menu==="continueRun")return;break}
  if(!b.grazed&&p.inv<=0&&d<(edge+PLAYER_HIT_BASE+GRAZE_MARGIN)**2){awardGraze(b);if(run.graze%7===0)fx(p.x,p.y,"#c9fff5",2)}
 }
 if(run.bomb>0&&run.ship!=="power"){let i=0;for(const b of run.bullets)if(!b.dead&&i++%17===0&&i<360)fx(b.x,b.y,"#ffd792",1);run.bullets=[];}
 else run.bullets=run.bullets.filter(b=>!b.dead);
 for(const s of run.shots){
  if(s.dead)continue;s.age+=dt;const ox=s.x,oy=s.y;
  const isPhoto=s.kind==="photoReturn"||s.kind==="photoSpecial";
  if(s.kind==="fox"||s.kind==="heavySeal"||s.kind==="returnSeal"||isPhoto){
   const e=isPhoto&&photoTarget?.hp>0?photoTarget:nearest(s.x,s.y,isPhoto?arr.filter(e=>e.hp>0):arr);
   if(e){const a=Math.atan2(e.y-s.y,e.x-s.x),dif=Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a));
    const turn=(s.kind==="heavySeal"?1.66:isPhoto?9.6:s.kind==="returnSeal"?6.1:5.1)*dt;s.a+=clamp(dif,-turn,turn);}
   const a=s.a+(s.kind==="heavySeal"?Math.sin(s.age*10)*.22:0);s.vx=Math.cos(a)*s.v;s.vy=Math.sin(a)*s.v;
  }
  if(run.slash)SLASH.trailFlight(s);
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.age>(s.kind==="heavySeal"?5.7:2.8)||s.y<-46||s.y>H+40||s.x<-55||s.x>W+55){s.dead=true;if(s.kind==="powerBell")SHIPS.bellMiss(run);continue}
  if(run.intro>0||run.donePhase)continue;
  const hit=arr.find(e=>e.hp>0&&segment(e.x,e.y,ox,oy,s.x,s.y)<(e===run.boss||e.decoy?19:e.big?21:13)**2);
  if(hit){s.dead=true;
   if(s.kind==="bell"||s.kind==="powerBell"||s.kind==="heavySeal"){
    const rr=s.kind==="heavySeal"?82:75,amt=s.damage*(s.kind==="powerBell"?SHIPS.bellHit(run):1);
    if(s.kind==="heavySeal")hit.freeze=1;
    if(run.bursts.length<40)run.bursts.push({x:s.x,y:s.y,r:rr,age:0,life:.40,a:rand()*TAU});
    fx(s.x,s.y,s.kind==="heavySeal"?"#ffb88c":"#ffe08c",s.kind==="powerBell"?4:13);sfx(s.kind==="heavySeal"?"blast":"burstBell");
    for(const e of arr)if(e===hit||Math.hypot(s.x-e.x,s.y-e.y)<rr)damage(e,amt*(e===hit?1:.74));
   }
   else {damage(hit,s.damage,s.kind==="returnSeal"||s.kind==="photoSpecial"?"bomb":undefined);if(rand()<.18)fx(s.x,s.y,s.kind==="fox"?"#b4ffe2":"#ffd29f",1)}
  }
 }
 run.shots=run.shots.filter(s=>!s.dead);
}
function pickup(dt){
 const p=run.player;for(const o of run.items){o.age+=dt;const d=Math.hypot(p.x-o.x,p.y-o.y);
 if(o.kind==="life"?o.age>=.36:p.y<113||d<(p.focus>.5?53:40))o.mag=true;
 if(o.mag&&d>1){const speed=o.kind==="life"?330+Math.min(180,o.age*180):145+Math.min(220,o.age*95);o.vx=(p.x-o.x)/d*speed;o.vy=(p.y-o.y)/d*speed;}
 else if(!o.mag){o.vy=Math.min(o.vy+dt*145,67);o.vx*=Math.pow(.29,dt);}
 if(d<11){o.dead=true;if(o.kind==="life"){extend(o.lifeId);continue;}sfx("item");if(run.photo&&["power","recoveryPower","bomb"].includes(o.kind)){PHOTO.lower(run,o.kind==="bomb"?45:8);run.score+=325;}
 else if(o.kind==="power"||o.kind==="recoveryPower"){const gain=o.kind==="recoveryPower"?5:run.idx===0?(run.power<30?2:1):3;run.power=Math.min(80,run.power+gain);run.score+=325}
 else if(o.kind==="bomb"){const prevBombs=run.bombs;run.bombs=Math.min(8,run.bombs+1);if(run.bombs>prevBombs)pulseHud("ボム","#a8f7d6")}
 else run.score+=1850;
 }
 o.x+=o.vx*dt;o.y+=o.vy*dt;
 }run.items=run.items.filter(o=>!o.dead&&o.y<H+25);
}
// Final boss settlement has no live collisions or new attacks.
// The fixed simulation clock is slowed by advance(), including items/particles.
function defeatScale(r){
 if(!r?.defeat)return 1;
 const a=DEFEAT_BREAK-r.donePhase;
 if(a<.065)return .18;
 if(a<.98)return .31;
 return lerp(.31,.85,clamp((a-.98)/(DEFEAT_BREAK-.98),0,1));
}
function tickDefeat(dt,input){
 const p=run.player;
 p.inv=Math.max(0,p.inv-dt);run.bomb=Math.max(0,run.bomb-dt);run.ward=Math.max(0,run.ward-dt);
 p.focus=lerp(p.focus,input.focus?1:0,1-Math.exp(-dt*18));
 const x=(input.right?1:0)-(input.left?1:0),y=(input.down?1:0)-(input.up?1:0),n=Math.hypot(x,y)||1,v=input.focus?106:286.8;
 p.dx=x/n;p.dy=y/n;p.x=clamp(p.x+p.dx*v*dt,9,W-9);p.y=clamp(p.y+p.dy*v*dt,12,H-14);
 // Existing shots carry their momentum for the first instant; no collision or new shot.
 for(const s of run.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.age+=dt}
 run.shots=run.shots.filter(s=>s.x>=-30&&s.x<=W+30&&s.y>=-30&&s.y<=H+30&&run.donePhase>DEFEAT_BREAK-.32);
 for(const a of run.sparks){a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;}run.sparks=run.sparks.filter(a=>a.age<a.life);
 pickup(dt);tickSettlement(dt);
 for(const a of run.tags)a.t-=dt;run.tags=run.tags.filter(a=>a.t>0);
 run.donePhase=Math.max(0,run.donePhase-dt);
 if(run.donePhase<=1e-8){
  run.donePhase=0;run.defeat=null;nextPhase(run.idx);
 }
}

function simulate(dt,input,bombEdge){
 if(!run||run.done)return;
 run.total+=dt;
 run.sceneryTravel=(run.sceneryTravel??0)+dt*(run.step.route!==undefined?.68:.095);
 if(run.defeat){tickDefeat(dt,input);return;}
 if(run.hitPending){
  if(bombEdge&&run.bombs>0){
   run.hitPending=0;bomb();
   sfx("deathbomb");pulseHud("ボム","#ffe5a3");
  }else if(--run.hitPending===0)commitHit();
  return;
 }
 const p=run.player;music();run.playerCut=Math.max(0,(run.playerCut??0)-dt);
 p.inv=Math.max(0,p.inv-dt);run.bomb=Math.max(0,run.bomb-dt);run.ward=Math.max(0,run.ward-dt);p.focus=lerp(p.focus,input.focus?1:0,1-Math.exp(-dt*18));
 let dx=(input.right?1:0)-(input.left?1:0),dy=(input.down?1:0)-(input.up?1:0);
 const oldX=p.x,oldY=p.y,norm=Math.hypot(dx,dy)||1;
 const photoInput=input;
 const photoScale=run.photo?PHOTO.tick(run,dt,photoInput,bombEdge,{W,H,damage,nearest,msg,sfx,reflect:reflectPhoto}):1;
 const vel=(input.focus?106:286.8)*photoScale;p.dx=dx/norm;p.dy=dy/norm;
 p.x=clamp(p.x+p.dx*vel*dt,9,W-9);p.y=clamp(p.y+p.dy*vel*dt,12,H-14);
 if(run.arrival){animateArrival(dt);pickup(dt);tickSettlement(dt);return}
 if(!run.photo){if(bombEdge)bomb();tickBomb(dt);shoot(dt,input.fire,input.focus);}
 if(run.defeat)return;
 if(run.donePhase>0){run.donePhase-=dt;if(run.step.route!==undefined)evacuateRouteUnits(dt);else animatePhaseGlide(dt);if(run.donePhase<=0){nextPhase(run.idx);if(run.done||dialog||run.arrival)return}}
 if(run.intro>0){animateCatFormation(dt);run.intro=Math.max(0,run.intro-dt);}
 else if(!run.donePhase&&!routeChapterTick(run.step,dt)){
  run.time+=dt;const phase=run.step;
  if(phase.route!==undefined)routeTick(phase,dt);
  else if(run.mem.relic){DIFFICULTY.relic(getState(dt),run.mem.relic,{clear:settleField,se:sfx,msg});if(run.time>=phase.time-1e-6)endPhase(true);}
  else {
   const b=run.boss,k=legacyAttackIndex(run.idx);b.freeze=Math.max(0,(b.freeze??0)-dt);b.moveAge=(b.moveAge??0)+(b.freeze>0?0:dt);const q=b.moveAge;
   let tx,ty,grip=2.1;
   if(phase.bonus){const pos=BONUS.move(phase.key,q,W);tx=pos.x;ty=pos.y;grip=pos.grip;b.dash=0;}
   else if(phase.easy){const pos=EASY.move(phase.baseKey,q,W);tx=pos.x;ty=pos.y;grip=pos.grip;b.dash=0;}
   else if(phase.hardCat||phase.hardSheep){const mod=phase.hardCat?HARD_CAT:HARD_SHEEP,pos=mod.move(phase.baseKey,q,W,H);tx=pos.x;ty=pos.y;grip=pos.grip??3;b.dash=pos.dash??0;}
    else if(phase.key==="quantumCat"){tx=W/2+Math.sin(q*.62)*34;ty=87+Math.sin(q*1.34)*9;grip=3;b.dash=0;}
   else if(phase.key==="canopy"){tx=W/2;ty=88;grip=4;b.dash=0;}
   else if(phase.key==="frost"){tx=W/2;ty=75+4*Math.sin(q*2.0);b.dash=0;}
   else if(phase.key==="dignity"){const pos=run.mem.dignity.core.boss();tx=pos.x;ty=pos.y;grip=7;b.dash=.25;}
   else if(phase.key==="sheepLoom"||phase.key==="sheepHard"){tx=W/2+Math.sin(q*.93)*76;ty=91+Math.sin(q*1.45)*11;grip=4.5;b.dash=0;}
   else if(DIFFICULTY.isSheep(phase.key)){
    const calm=phase.key==="sheepKnotsHard"||phase.key==="sheepCountHard";
    tx=W/2+Math.sin(q*(calm?.80:1.54))*(calm?29:64);ty=88+Math.sin(q*(calm?1.41:2.15))*(calm?7:16);grip=3.4;b.dash=0;
   }
   else if(phase.key==="catDecoys"){tx=b.x;ty=b.y;grip=4;b.dash=0;}
   else if(phase.key==="orbitCat"){tx=W/2;ty=132;grip=4;b.dash=0;}
   else if(phase.key==="square"||phase.key==="scales"){tx=W/2;ty=89+3*Math.sin(q*1.8);b.dash=0;}
   else if(phase.key==="mirror"||phase.key==="tails"){
    tx=W/2+Math.sin(q*.79)*(phase.key==="tails"?32:17);ty=91+5*Math.sin(q*1.75);b.dash=0;
   }else if(phase.key==="bloom"||phase.key==="pasture"||phase.key==="wool"){
    const n=q%4.5;tx=W/2+(n<1.45?-1:n<2.95?0:1)*(phase.key==="bloom"?58:35);
    ty=94+7*Math.sin(q*1.7);grip=1.9;b.dash=0;
   }else if(b.kind==="cat"){
    const cycle=4.55-(k-6)*.085,v=q%cycle,n=Math.floor(q/cycle),sg=(n+k)%2===0?-1:1;
    const pass=clamp((v-.57)/.98,0,1),settle=clamp((v-1.58)/1.3,0,1),ease=a=>a*a*(3-2*a);
    const range=phase.key==="paws"?67:101;
    tx=W/2+sg*range*(1-2*ease(pass))*(1-.27*settle);
    ty=80+42*Math.sin(pass*Math.PI)+11*settle+5*Math.sin(q*4);
    grip=pass>0&&pass<1?7.5:3.5;b.dash=lerp(b.dash,Math.sin(Math.PI*pass),dt*10);
   }else {tx=W/2+Math.sin(q*.77+k*1.2)*46;ty=90+12*Math.sin(q*.89+k);}
   const ox=b.x,oy=b.y;if(b.freeze<=0){b.x=lerp(b.x,tx,dt*grip);b.y=lerp(b.y,ty,dt*grip);}else b.dash=0;
   b.dx=(b.x-ox)/dt;b.dy=(b.y-oy)/dt;b.bank=lerp(b.bank,clamp(b.dx/155,-1,1),dt*8);b.flash=Math.max(0,(b.flash??0)-dt);
   if(phase.key==="catDecoys")tickCats();
   if(phase.bonus)BONUS.fire(phase.key,getState(dt));else if(phase.easy)EASY.fire(phase.baseKey,getState(dt));else if(phase.hardCat)HARD_CAT.fire(phase.baseKey,getState(dt));else if(phase.hardSheep)HARD_SHEEP.fire(phase.baseKey,getState(dt));else {if(run.mem.dignity)DIGNITY.fire(getState(dt),run.mem.dignity);else if(phase.key==="quantumCat")DIFFICULTY.quantum(getState(dt),sfx);else if(DIFFICULTY.isSheep(phase.key))DIFFICULTY.sheepPhase(phase.key,getState(dt));else PATTERNS.fire(phase.key,getState(dt));if(!run.mem.dignity&&!DIFFICULTY.isSheep(phase.key)&&!["catDecoys","sheepLoom","sheepFold"].includes(phase.key))upperPressure(dt);}
   if(run.time>=(phase.time??45)-1e-6)endPhase(!phase.hp||phase.survive);
  }
 }
 if(!run.mem.cats&&!run.mem.relic&&!run.mem.chapter&&!run.donePhase&&run.intro<=0&&p.inv<=0&&run.bomb<=0){
  const body=run.boss?[run.boss]:run.units;
  if(body.some(e=>e.y>=8&&(e===run.boss||e.hp>0)&&segment(e.x,e.y,oldX,oldY,p.x,p.y)<((e===run.boss?20:e.big?15:11)-PLAYER_HIT_BASE+p.hitR)**2))getHit();
 }
 if(run.hitPending||run.done||menu==="continueRun")return;
 if(run.slash)SLASH.resolve(run,dt,{targets,damage,fx,sfx});
 tickProjectiles(dt,getState(dt));if(run.hitPending||run.done||menu==="continueRun")return;
 for(const b of run.bursts)b.age+=dt;run.bursts=run.bursts.filter(b=>b.age<b.life);
 pickup(dt);tickSettlement(dt);for(const a of run.sparks){a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;}run.sparks=run.sparks.filter(a=>a.age<a.life);
 for(const a of run.tags)a.t-=dt;run.tags=run.tags.filter(a=>a.t>0);
}
const stars=Array.from({length:56},(_,i)=>({x:(i*191.45)%W,y:(i*89.5)%H,z:1+i%4,r:1+(i%7===0)}));
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
function text(s,x,y,size,color="#f0e7d5",font="system-ui",align="left"){ctx.fillStyle=color;ctx.font="600 "+size+"px "+font;ctx.textAlign=align;ctx.fillText(s,x,y)}
const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#201b36");grad.addColorStop(.58,"#132435");grad.addColorStop(1,"#142a33");
function back(t){
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 const moon=ctx.createRadialGradient(250,104,2,250,104,128);moon.addColorStop(0,"#ce8e9b48");moon.addColorStop(1,"#9b689c00");ctx.fillStyle=moon;ctx.fillRect(122,0,262,234);
 circle(250,104,32,"#d0b9af26");circle(250,104,26,"#d8e0dc14");
 for(const o of stars){const y=(o.y+t*(6+o.z*5))%H;ctx.globalAlpha=.20+o.z*.09;circle(o.x,y,o.r*.62,"#ffdfad")}
 ctx.globalAlpha=1;
 for(let layer=0;layer<2;layer++){
  ctx.fillStyle=layer===0?"#17283a":"#101d2c";
  for(let i=0;i<7;i++){const x=i*64+layer*17-16, y=95+((i*71+t*(8+layer*8))%(H+95));
   ctx.beginPath();ctx.moveTo(x-37,H);ctx.lineTo(x+2,y);ctx.lineTo(x+42,H);ctx.fill();}
 }
 ctx.strokeStyle="#9dd4d516";ctx.setLineDash([3,6]);ctx.beginPath();ctx.moveTo(0,113);ctx.lineTo(W,113);ctx.stroke();ctx.setLineDash([]);
}
function drawBullet(b){
 const {x,y,r,color}=b;if(x<-15||x>W+15||y<-15||y>H+15)return;
 const kind=b.kind||"round";ctx.save();ctx.translate(x,y);ctx.globalAlpha=b.harmless||b.active===false?.47:1;
 if(b.dreamHold>0){ctx.save();ctx.globalAlpha=.50+.35*b.dreamHold;ctx.strokeStyle="#fff0cd";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,15+12*b.dreamHold,0,TAU);ctx.stroke();ctx.restore();}
 if(BULLET_ART.draw(ctx,b)){ctx.restore();return;}
 if(kind==="frostPetal"||kind==="frostStem"||kind==="frostSnow"){
  if(kind==="frostPetal"){
   const a=b.age*.72;circle(0,0,r*1.16,"#2c243f");
   for(let i=0;i<5;i++){const q=a+i*TAU/5;circle(Math.cos(q)*r*.53,Math.sin(q)*r*.53,r*.49,b.color);}
   circle(0,0,r*.33,"#fff1ae");
  }else if(kind==="frostSnow"){
   ctx.rotate(b.age*.5);ctx.strokeStyle="#202940";ctx.lineWidth=1.15;ctx.fillStyle=b.color;ctx.beginPath();
   for(let i=0;i<12;i++){const th=i*TAU/12,rr=r*(i%2?.48:1.08);ctx.lineTo(Math.cos(th)*rr,Math.sin(th)*rr);}
   ctx.closePath();ctx.stroke();ctx.fill();circle(0,0,r*.27,"#fbf5ff");
  }else{
   circle(0,0,r+.52,"#172f31");circle(0,0,r,b.color);circle(-r*.17,-r*.12,r*.27,"#e8ffbf");
  }
  ctx.restore();return;
 }

 // Round plain grains instead of keeping the skinny elongated default.
 if(kind==="rice"||kind==="needle"){
  ctx.rotate(Math.atan2(b.vy,b.vx));ctx.fillStyle="#14162d";ctx.beginPath();ctx.ellipse(0,0,r*1.13,r*.90,0,0,TAU);ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,0,r*.96,r*.81,0,0,TAU);ctx.fill();
  circle(r*.15,-r*.16,r*.30,"#fff3ec");ctx.restore();return;
 }
 if(DIFFICULTY.hazard(ctx,b)||SHIPS.theme(ctx,kind,r,b.color,b.age)){ctx.restore();return;}
 if(kind==="routeGem"){
  circle(0,0,r+1,"#131a2d");circle(0,0,r,color);
  ctx.fillStyle="#f5fff0";ctx.globalAlpha*=.88;ctx.beginPath();
  ctx.moveTo(-r*.22,-r*.57);ctx.lineTo(r*.20,-r*.23);ctx.lineTo(-r*.22,r*.17);ctx.lineTo(-r*.62,-r*.23);ctx.closePath();ctx.fill();
  ctx.restore();return;
 }
 if(kind==="pastureLight"){
  // The soft halo is a visual cue; collision uses the strongly lit inner core.
  const light=ctx.createRadialGradient(0,0,r*.23,0,0,r);
  light.addColorStop(0,"#fff7da");light.addColorStop(.53,"#ffe39d");light.addColorStop(.68,"#f9c560c9");light.addColorStop(1,"#ffc65a00");
  circle(0,0,r,light);circle(0,0,b.hitR,"#ffdd93");circle(-r*.08,-r*.12,r*.32,"#fff8e7");
  ctx.restore();return;
 }
 if(kind==="orbitLight"){
  ctx.rotate(Math.atan2(b.vy,b.vx));
  ctx.fillStyle="#251e40";ctx.beginPath();ctx.ellipse(0,0,r*1.31,r*.9,0,0,TAU);ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,0,r*1.13,r*.72,0,0,TAU);ctx.fill();
  circle(r*.25,0,r*.38,"#fff7e8");ctx.restore();return;
 }
 if(kind==="sun"){
  const tint=b.color;ctx.fillStyle="#ffcf6747";ctx.beginPath();ctx.arc(0,0,r*1.43,0,TAU);ctx.fill();
  ctx.rotate(b.age*.88);ctx.fillStyle=tint;ctx.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,pr=(i%2===0?1.12:.32)*r;
   if(i===0)ctx.moveTo(Math.cos(a)*pr,Math.sin(a)*pr);else ctx.lineTo(Math.cos(a)*pr,Math.sin(a)*pr);}
  ctx.closePath();ctx.fill();circle(0,0,r*.32,"#fffceb");ctx.restore();return;
 }
 if(["paper","ofuda","rice","leaf","seed","branch","petal","needle"].includes(kind)){
  ctx.rotate(b.leafAngle??Math.atan2(b.vy,b.vx));
  const leaf=kind==="leaf"||kind==="petal"||kind==="seed",paper=kind==="paper"||kind==="ofuda";
  if(paper){ctx.fillStyle=color;ctx.fillRect(-r*1.45,-r*.67,r*2.9,r*1.34);ctx.strokeStyle="#fff6de";ctx.lineWidth=.8;ctx.strokeRect(-r*1.45,-r*.67,r*2.9,r*1.34);ctx.strokeStyle="#593548";ctx.lineWidth=Math.max(.65,r*.14);ctx.beginPath();ctx.moveTo(-r*.74,-r*.29);ctx.lineTo(-r*.28,r*.28);ctx.lineTo(r*.22,-r*.26);ctx.lineTo(r*.69,r*.27);ctx.moveTo(-r*.42,.02);ctx.lineTo(r*.43,.02);ctx.stroke();}
  else if(leaf){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-r*1.52,0);ctx.bezierCurveTo(-r*.57,-r*1.02,r*.54,-r*.95,r*1.52,0);ctx.bezierCurveTo(r*.45,r*.95,-r*.63,r*1.02,-r*1.52,0);ctx.fill();ctx.strokeStyle="#fff1b6";ctx.lineWidth=Math.max(.65,r*.13);ctx.beginPath();ctx.moveTo(-r*.96,0);ctx.lineTo(r*1.02,0);for(const d of [-1,1]){ctx.moveTo(-r*.3,0);ctx.lineTo(r*.18,d*r*.44);}ctx.stroke();}
  else {ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,0,r*1.43,r*.76,0,0,TAU);ctx.fill();ctx.fillStyle="#fff3fc";ctx.beginPath();ctx.ellipse(.8,0,r*.57,r*.28,0,0,TAU);ctx.fill()}
 }else{
  circle(0,0,r+1,"#0b1229");circle(0,0,r,color);circle(-r*.15,-r*.18,r*.40,"#fff5ee");
 }
 ctx.restore();
}
function drawBomb(){
 const show=run.bombShow;if(!show)return;
 const p=run.player,flash=Math.max(0,.75-show.age),tail=clamp(run.bomb/.48,0,1);
 ctx.save();ctx.fillStyle="rgba(255,171,80,"+(flash*.085)+")";ctx.fillRect(0,0,W,H);
 if(flash>0){ctx.globalAlpha=flash;ctx.strokeStyle="#ffd797";ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,16+show.age*80,0,TAU);ctx.stroke();}
 ctx.globalCompositeOperation="lighter";
 for(const l of show.lamps){
  const glow=Math.min(1,show.age*1.6+l.i*.055);ctx.lineCap="round";
  if(l.burst>0){
   const prog=clamp(l.burst/.37,0,1),fade=tail*(.7*Math.exp(-3.7*l.burst)+.07),rad=BOMB_AREA_RADIUS*(1-(1-prog)**3);
   ctx.globalAlpha=fade*.52;if(!BULLET_ART.effect?.(ctx,"burst",l.x,l.y,rad*2,Math.min(7,Math.floor(prog*7)),1))circle(l.x,l.y,rad,l.color);
   for(let i=0;i<2;i++){ctx.globalAlpha=fade*(i?.65:1);ctx.strokeStyle=i?"#fff4c0":l.color;ctx.lineWidth=i?1.2:2.6;ctx.beginPath();ctx.arc(l.x,l.y,rad*(i?.88:1),0,TAU);ctx.stroke();}
   if(prog<1){ctx.globalAlpha=(1-prog)*.75*tail;circle(l.x,l.y,9+(1-prog)*27,"#fffbe9");}
   continue;
  }
  ctx.strokeStyle=l.color;
  for(let i=1;i<l.trail.length;i+=2){
   const a=l.trail[i-1],b=l.trail[i],w=i/l.trail.length;ctx.lineWidth=1+w*11*glow;ctx.globalAlpha=(w**1.8)*.34*glow;
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  }
  ctx.globalAlpha=.22*glow;circle(l.x,l.y,13+glow*12,l.color);ctx.globalAlpha=.37*glow;circle(l.x,l.y,9+glow*8,l.color);
  ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.save();ctx.translate(l.x,l.y);ctx.scale(1.45+glow*.65,1.45+glow*.65);
  ART.draw(ctx,"lantern",0,0,run.total,clamp(l.vx/260,-1,1),0);ctx.restore();ctx.globalCompositeOperation="lighter";
 }
 ctx.restore();
}
function drawBeam(b){
 const t=b.age-b.warn,live=t>=0&&t<b.live;
 const a=b.grow>0?clamp(b.age/b.grow,0,1):1,ex=lerp(b.x1,b.x2,a),ey=lerp(b.y1,b.y2,a);
 ctx.save();ctx.strokeStyle=b.color;ctx.lineCap="round";
 const line=(size,alpha,col=b.color)=>{ctx.strokeStyle=col;ctx.lineWidth=size;ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(b.x1,b.y1);ctx.lineTo(ex,ey);ctx.stroke()};
 if(t<0){ctx.setLineDash([5,7]);line(1.25,.25+.6*Math.min(1,b.age/Math.max(.01,b.warn)));ctx.setLineDash([]);circle(ex,ey,2.3,b.color);}
 else {const f=live?1:Math.max(0,1-(t-b.live)/Math.max(.01,b.fade));
 if(!BULLET_ART.beam?.(ctx,b,ex,ey,f)){line(b.width*2.4,.11*f);line(b.width*1.5,.33*f);line(b.width,.77*f);line(Math.max(1.2,b.width*.35),f,"#fffbe6");}}
 ctx.restore();
}
function drawArrival(b,a){
 const n=clamp(a.age/a.duration,0,1),x=lerp(b.x,W/2,clamp(n*1.6,0,1)),y=lerp(b.y,96,clamp(n*1.6,0,1));
 ctx.save();ctx.translate(x,y);ctx.rotate(a.age*1.55);
 ctx.strokeStyle=b.kind==="cat"?"#ffc5a5":"#e7d4ff";
 for(let j=0;j<3;j++){
  const u=clamp((n-j*.08)*1.25,0,1),r=22+u*(76+j*18);
  ctx.lineWidth=1+2*(1-u);ctx.globalAlpha=(1-u)*(.66-j*.15);
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  for(let k=0;k<14;k++){ctx.rotate(TAU/14);ctx.strokeRect(r,-2.2,3.8,4.4);}
 }
 ctx.restore();
}
function drawCanopy(lights,t){
 ctx.save();
 for(const a of lights){
  const g=ctx.createLinearGradient(a.x,a.y,a.bottomX,H);
  g.addColorStop(0,"#fff7b3");g.addColorStop(.44,"#f2df83");g.addColorStop(1,"#7cbe7c00");
  ctx.fillStyle=g;ctx.globalAlpha=.115*a.strength;ctx.beginPath();
  ctx.moveTo(a.x-5,a.y);ctx.lineTo(a.x+5,a.y);ctx.lineTo(a.bottomX+a.width*.66,H);ctx.lineTo(a.bottomX-a.width*.66,H);ctx.closePath();ctx.fill();
  ctx.globalAlpha=.42*a.strength;circle(a.x,a.y,2.7,"#ffeeb0");
 }
 ctx.globalAlpha=1;

 ctx.restore();
}
const bombLessMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
function bombEffects(r){
 const f=r?.bombFx;
 if(!f||r.done||dialog)return {x:0,y:0,alpha:0};
 const age=r.total-f.at,impact=r.total-f.hit;
 const strength=5.2*clamp(1-age/.46,0,1)**2+3.1*clamp(1-impact/.23,0,1)**2;
 return {x:bombLessMotion.matches?0:Math.sin(r.total*96)*strength,
  y:bombLessMotion.matches?0:Math.cos(r.total*81)*strength*.62,
  alpha:(bombLessMotion.matches?.13:.34)*clamp(1-age/.30,0,1)**2};
}
function viewport(t){
 ctx.save();ctx.translate(OX,OY);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();const bombFX=bombEffects(run);const [sx,sy]=run?.boss?.defeating?[0,0]:DIFFICULTY.shake(run?.mem.relic,run?.time);ctx.translate(bombFX.x+sx,bombFX.y+sy);const thaw=run?.seasonExit?run.total-run.seasonExit.at:Infinity;let flightCollapse=false;if(run){flightCollapse=FLIGHT_BG.draw(ctx,run,ROUTE_B,thaw,(c,id)=>{if(id===6)SEASONS.draw(c,W,H,run.time,run.step.time);else if(id==="dignity")DIGNITY.draw(c,run.mem.dignity,clamp(run.boss.hp/run.boss.max,0,1));else if(id===7)ORBIT_BG.draw(c,W,H,run.time);else {const location=id===0?0:id===1||id===2?1:2;SCENERY.draw(c,W,H,run.sceneryTravel??0,location,t);}});}else back(t);
 if(run?.mem.relic&&!flightCollapse)DIFFICULTY.bg(ctx,run.mem.relic,run.time,W,H);
 if(thaw<1.03)SEASONS.flash(ctx,W,H,thaw,bombLessMotion.matches);
 if(run){
 if(run.step.route!==undefined&&run.mem.gate){
  const c=run.mem.gate,t=run.time-c.born;
  if(t<.85){const x=c.x+c.vx*Math.max(0,t),y=14+Math.max(0,t)*c.vy;
   ctx.save();ctx.strokeStyle=c.color;ctx.globalAlpha=(.85-t)*.63;ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(x-24,y);ctx.lineTo(x+24,y);ctx.stroke();ctx.restore();}
 }
 if(run.step.bonus)BONUS.layer(ctx,run,W,H);
 if(run.step.easy)EASY.layer(ctx,run,W,H);
 if(run.step.hardCat)HARD_CAT.layer(ctx,run,W,H);
 if(run.step.hardSheep)HARD_SHEEP.layer(ctx,run,W,H);
 if(run.step.route!==undefined&&(settings.difficulty==="hard"||settings.difficulty==="normal"&&run.step.route===0))window.ROUTE_REBUILD?.layer?.(ctx,run,W,H);
 if(run.step.key==="mirror"&&run.intro<=0){
  const y=H*.48;const fade=ctx.createLinearGradient(0,y-12,0,y+12);fade.addColorStop(0,"#60f4c000");fade.addColorStop(.51,"#60f4c038");fade.addColorStop(1,"#60f4c000");ctx.fillStyle=fade;ctx.fillRect(0,y-12,W,24);
  ctx.strokeStyle="#b3ffdeaa";ctx.setLineDash([7,4]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();ctx.setLineDash([]);
 }
 if(run.mem.sheepFence&&!run.donePhase&&run.time<run.mem.sheepFence.until){
  const v=run.mem.sheepFence;ctx.save();ctx.globalAlpha=.67;ctx.strokeStyle="#ffe4ad";ctx.setLineDash([3,3]);
  ctx.beginPath();ctx.moveTo(v.x-22,37);ctx.lineTo(v.x+22,37);ctx.stroke();ctx.restore();
 }
 if(run.mem.loom&&!run.donePhase){
  const l=run.mem.loom;ctx.save();
  ctx.fillStyle=l.hard?"#edd8ff10":"#c8bdff0c";
  ctx.beginPath();for(let i=0;i<l.center.length;i++){const pt=l.center[i];if(!i)ctx.moveTo(pt.x-l.half,pt.y);else ctx.lineTo(pt.x-l.half,pt.y);}
  for(let i=l.center.length-1;i>=0;i--){const pt=l.center[i];ctx.lineTo(pt.x+l.half,pt.y);}ctx.closePath();ctx.fill();
  for(const edge of [-1,1]){ctx.beginPath();ctx.setLineDash([4,6]);ctx.lineWidth=1;ctx.strokeStyle=l.hard?"#f1b9e74b":"#c4c0ff4b";
   for(let i=0;i<l.center.length;i++){const pt=l.center[i];if(!i)ctx.moveTo(pt.x+edge*l.half,pt.y);else ctx.lineTo(pt.x+edge*l.half,pt.y);}ctx.stroke();}
  ctx.restore();
 }
 if(run.step.key==="canopy"&&!dialog)drawCanopy(run.mem.canopyLight??[],t);
 if(run.step.key==="orbitCat"&&run.mem.orbitHubs&&!run.donePhase){
  ctx.save();ctx.lineWidth=1;
  for(const h of run.mem.orbitHubs){
   ctx.globalAlpha=.27;ctx.strokeStyle=h.tint;ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,TAU);ctx.stroke();
   ctx.globalAlpha=.65;
   for(let i=0;i<h.arms;i++){const a=h.angle+i*TAU/h.arms;circle(h.x+Math.cos(a)*h.r,h.y+Math.sin(a)*h.r,2.65,h.tint);}
  }
  ctx.restore();
 }
 if(run.step.key==="square"&&run.mem.squareReset){
  const reset=run.mem.squareReset,a=run.time-reset.t;
  if(a>=0&&a<.88){
   ctx.save();ctx.globalAlpha=(1-a/.88)*.70;ctx.strokeStyle="#dbd5ff";ctx.lineWidth=1.2;
   ctx.translate(reset.x,reset.y);ctx.rotate(a*1.8);const rr=12+a*46;ctx.strokeRect(-rr,-rr,rr*2,rr*2);ctx.restore();
  }
 }
 if(!run.donePhase)DIFFICULTY.sheepArt(ctx,run.step.key,run.mem,run.time,W,H);
 for(const beam of run.beams)drawBeam(beam);
 if(run.items.length){for(const o of run.items){if(o.kind==="life"){
  ctx.save();ctx.strokeStyle="#fff1bc";ctx.lineWidth=1;ctx.fillStyle="#862957";ctx.beginPath();ctx.arc(o.x,o.y,11,0,TAU);ctx.fill();ctx.stroke();
  if(!uiArt("life",o.x-7,o.y-8,14,14))text("♥",o.x,o.y+3,12,"#ffb9ce","system-ui","center");
  text("1UP",o.x,o.y+18,8,"#ffcae2","monospace","center");ctx.restore();continue;
 }const c=o.kind==="power"||o.kind==="recoveryPower"?"#ff8c86":o.kind==="bomb"?"#85efc3":"#8dcaff";ctx.fillStyle=c;ctx.fillRect(o.x-4,o.y-4,8,8);ctx.fillStyle="#192039";ctx.fillRect(o.x-3,o.y-3,6,6);text(run.photo&&o.kind!=="point"?"F":o.kind==="power"||o.kind==="recoveryPower"?"P":o.kind==="bomb"?"B":"•",o.x,o.y+2.2,6,c,"monospace","center");}}
 for(const e of run.units){
  if(e.extendId){
   ctx.save();ctx.strokeStyle="#ffd7a1";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(e.x,e.y,24,21,0,0,TAU);ctx.stroke();
   ctx.strokeStyle="#f4b5dfaa";ctx.setLineDash([4,3]);ctx.beginPath();ctx.arc(e.x,e.y,28,t*.9,t*.9+TAU);ctx.stroke();ctx.setLineDash([]);
   uiGauge(e.x-24,e.y-33,48,7,e.hp/e.max,"#ffc26d");
   if(!uiArt("life",e.x-6,e.y-47,12,12))text("♥",e.x,e.y-37,11,"#ffb4d6","system-ui","center");ctx.restore();
  }else if(e.big){ctx.strokeStyle="#f5b07d86";ctx.beginPath();ctx.ellipse(e.x,e.y,17,10,t*.65,0,TAU);ctx.stroke();ctx.fillStyle="#302a43";ctx.fillRect(e.x-14,e.y-15,28,2);ctx.fillStyle="#ffd092";ctx.fillRect(e.x-14,e.y-15,28*clamp(e.hp/e.max,0,1),2);}
  ART.route(ctx,e,t);
 }
 const b=run.boss;
 if(run.mem.cats&&!run.donePhase){
  for(const c of run.mem.cats){
   const left=(c.returnAt??Infinity)-run.time;
   if(c.hp<=0&&left<=.65){ctx.strokeStyle="#d7baff";ctx.lineWidth=1;ctx.globalAlpha=.35+.25*Math.sin(left*22)**2;ctx.beginPath();ctx.arc(c.x,c.y,19+left*20,0,TAU);ctx.stroke();}
  }
  ctx.globalAlpha=1;
  for(const p of run.mem.catReprisals){const age=run.time-p.at;if(age<3){ctx.strokeStyle="#a9e68988";ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,13+9*((age*2)%1),0,TAU);ctx.stroke();}}
 }
 const visibleBosses=run.mem.cats&&!run.phaseGlide?run.mem.cats.filter(e=>e.hp>0&&(!e.decoy||(run.mem.catFormation?.age??1)>.10)):b?[b]:[];
 for(const b of visibleBosses){
  if(b.defeating){if(run.defeat&&run.donePhase>0)DIFFICULTY.defeat(ctx,b,DEFEAT_BREAK-run.donePhase,DEFEAT_BREAK,(c,x,y)=>ART.draw(c,b.kind,x,y,t,0,1,{bank:.5}),bombLessMotion.matches);continue;}
  if(run.mem.dignity)DIGNITY.aura(ctx,run.mem.dignity,b);if(run.arrival)drawArrival(b,run.arrival);SCENERY.ring(ctx,b.x,b.y,bombLessMotion.matches?0:t,1,"boss",!!run.step.name);
 if(b.kind==="cat"&&b.dash>.16){for(let i=3;i>0;i--){ctx.globalAlpha=b.dash*(4-i)*.09;ART.draw(ctx,"cat",b.x-b.dx*.033*i,b.y-b.dy*.033*i,t-.04*i,b.bank,clamp(b.dy/110,-1,1),{bank:b.bank,dash:b.dash});}ctx.globalAlpha=1;}
 ART.draw(ctx,b.kind,b.x,b.y,t,clamp(b.dx/75,-1,1),clamp(b.dy/100,-1,1),{bank:b.bank,dash:b.dash});
 if(b.barrierUntil>run.total){const a=clamp((b.barrierUntil-run.total)/.34,0,1);ctx.save();ctx.globalAlpha=a;ctx.strokeStyle="#c5ecff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,24+(1-a)*9,0,TAU);ctx.stroke();ctx.restore();}
 }
 for(const s of run.shots){if(BULLET_ART.playerShot(ctx,s,t)||SHIPS.bullet(ctx,s,t)||SLASH.bullet(ctx,s))continue;if((s.kind==="fox"||s.kind==="flame")&&ART.flame){ART.flame(ctx,s.x,s.y,t+s.age*.37,s.kind,s.a);continue}ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a+Math.PI/2);ctx.globalAlpha=.72;
 if(s.kind==="photoReturn"||s.kind==="photoSpecial"){ctx.globalAlpha=.80;ctx.fillStyle=s.kind==="photoSpecial"?"#ffe4a7":"#8df5fa";ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3,-1);ctx.lineTo(0,5);ctx.lineTo(-3,-1);ctx.closePath();ctx.fill();ctx.fillStyle="#f2ffff";ctx.fillRect(-.6,-4,1.2,4);}
 else if(s.kind==="bell"){ctx.fillStyle="#ffd372";ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,4);ctx.lineTo(-5,4);ctx.fill();circle(0,5,1.8,"#fff1ba");}
 else{const c=s.kind==="fox"?"#81f5cd":"#ffc483";ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,s.kind==="fox"?3.5:2.5,9,0,0,TAU);ctx.fill();ctx.fillStyle="#fff0d6";ctx.fillRect(-.65,-5,1.3,7)}ctx.restore();}
 for(const b of run.bursts)SHIPS.drawBurst(ctx,b);
 if(run.slash)SLASH.paint(ctx,run,W,H);
 if(run.mem.relic&&!run.donePhase)DIFFICULTY.layer(ctx,run.mem.relic,run.time,W,H,ART.flame);
 if(run.step.key==="sheepHard"&&!run.donePhase){
  const echo=run.mem.sheepEcho,side=run.mem.sheepWeft;ctx.save();ctx.globalAlpha=.68;ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
  if(echo){ctx.strokeStyle="#ff9eb4";ctx.beginPath();ctx.moveTo(8,48);ctx.lineTo(echo.x-echo.gap,48);ctx.moveTo(echo.x+echo.gap,48);ctx.lineTo(W-8,48);ctx.stroke();}
  if(side&&run.time-side.at<.6){const x=side.side>0?7:W-7;ctx.strokeStyle="#ffc887";ctx.beginPath();ctx.moveTo(x,80);ctx.lineTo(x,side.gap-36);ctx.moveTo(x,side.gap+36);ctx.lineTo(x,360);ctx.stroke();}
  ctx.restore();
 }
 if(run.mem.hardSeam&&run.time-run.mem.hardSeam.at<.55&&!run.donePhase){const m=run.mem.hardSeam,x=m.x+m.dx*(run.time-m.at);ctx.save();ctx.globalAlpha=.61;ctx.strokeStyle="#ffe4b5";ctx.setLineDash([4,4]);ctx.strokeRect(x-24,38,48,6);ctx.restore();}
 if(run.step.key==="quantumCat"&&!run.donePhase)DIFFICULTY.quantumLayer(ctx,run.mem,run.time,W);
 if(!dialog&&!run.done)SCENERY.ring(ctx,run.player.x,run.player.y,bombLessMotion.matches?0:t,run.player.focus,"player");
 for(const b of run.bullets)drawBullet(b);

 drawSettlement();
 for(const f of run.sparks){ctx.globalAlpha=1-f.age/f.life;circle(f.x,f.y,1.5,f.color)}ctx.globalAlpha=1;
 if(run.bombShow)drawBomb();
 const p=run.player,n=Math.min(4,Math.floor(run.power/20));
 if(run.ward>0)SHIPS.drawWard(ctx,run);
 if(run.ship==="power")SHIPS.decorate(ctx,run);
 if(run.ship==="standard"&&!run.bombShow){ctx.save();try{ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";for(let i=0;i<n;i++){const [x,y]=optionPosition(i);ART.draw(ctx,"lantern",x,y,t,i%2===0?-1:1,0);}}finally{ctx.restore();}}
 // Player and options must never share alpha/compositing state.
 ctx.save();try{ctx.globalCompositeOperation="source-over";ctx.globalAlpha=p.inv>0?.6+(Math.sin(t*32)*.35):1;ART.draw(ctx,run.ship==="power"?"powerPlayer":"player",p.x,p.y,t,p.dx,p.dy);}finally{ctx.restore();}ctx.globalAlpha=1;
 if(run.photo){PHOTO.gear(ctx,p);if(!dialog)PHOTO.draw(ctx,run);}
 if(p.focus>.36||run.hitPending){
  // Keep the white center at the real collision radius; the outlines are visual only.
  circle(p.x,p.y,p.hitR+3.78,"#180b19");
  circle(p.x,p.y,p.hitR+2.58,"#ff354f");
  circle(p.x,p.y,p.hitR,"#fff8f2");
  if(run.hitPending){
   const q=run.hitPending/DEATHBOMB_TICKS;
   ctx.strokeStyle="#ffe3a0";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,8.5+5*q,-Math.PI/2,-Math.PI/2+TAU*q);ctx.stroke();
  }
 }
 if(run.mem.topWatch&&!run.donePhase){
  const w=run.mem.topWatch,a=clamp((run.time-w.at)/.85,0,1);
  ctx.save();ctx.lineWidth=1.5;ctx.globalAlpha=.38+a*.56;ctx.setLineDash([5,5]);
  if(w.kind==="sweep"){
   const x=w.side>0?5:W-5;
   ctx.strokeStyle="#e9b4fa";
   for(let i=0;i<5;i++){
    const y=22+i*24;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w.side*82,y);ctx.stroke();
   }
  }else{
   ctx.strokeStyle="#94f3ca";ctx.fillStyle="#94f3ca";
   for(const x of w.lanes){ctx.beginPath();ctx.moveTo(x,1);ctx.lineTo(x+w.side*63,133);ctx.stroke();circle(x,10,4+a*2,"#94f3ca");}
  }
  ctx.restore();
 }
 if(run.player.y<54)text("AUTO COLLECT",W-11,68,8,"#c7e8e5","monospace","right");
 const r=run.step;
 if(b&&!run.donePhase&&!run.arrival&&!dialog){
  const left=Math.max(0,(r.time??45)-run.time),frac=b.max?clamp(b.hp/b.max,0,1):left/(r.time??60);
  ctx.fillStyle="#151629cd";ctx.fillRect(0,0,W,28);uiGauge(8,4,W-16,8,frac,r.name?"#ffd490":"#99ebdc","hp");
  const remain=remainingBossBars(run.idx);
  for(let i=0;i<remain;i++)barStar(13+i*12,19,r.name?"#ffda9b":"#fbe9c9");
  if(r.survive&&!run.photo)text("撃破 / 耐久",W-58,22,9,"#e9bce9","Yu Gothic","right");
  if(run.photo&&r.hp){const got=b.photoHits??0; text("PHOTO "+got+" / "+PHOTO.quota(run,b),W-58,22,9,"#b9f3ff","monospace","right");}
  text(r.survive?Math.floor(Math.ceil(left)/60)+":"+String(Math.ceil(left)%60).padStart(2,"0"):left.toFixed(1),W-9,22,11,left<8?"#ff959a":"#f5e3c9","monospace","right");
  if(r.name&&run.intro<=0){
   ctx.font="600 11px Yu Mincho";const ww=Math.min(W-16,ctx.measureText(r.name).width+31);
   spellBanner(W-ww-5,29,ww,19);
   text(r.name,W-11,42,11,"#ffe2ba","Yu Mincho","right");
   const sc=run.spell;
   if(sc){const count=sc.stats;
    const summary=sc.reason?"取得不可 / "+sc.reason:"BONUS "+CARDS.bonus(r.time,run.time,!r.hp).toLocaleString("ja-JP");
    const detail=count?"   "+count.wins+"/"+count.tries:"   TEST";
    ctx.fillStyle="#171626d9";ctx.fillRect(W-210,49,205,16);
    text(summary+detail,W-11,60,9,sc.reason?"#e2b4ba":"#ffdd9e","Yu Gothic","right");}
  }
 }
 if(run.intro>0){
  if(r.name&&!dialog){
   const a=clamp((2.05-run.intro)/.62,0,1),b=clamp(run.intro/.28,0,1);uiFx("spell",run.boss.x,run.boss.y,94+a*54,Math.min(.30,Math.max(0,2.05-run.intro)),.36*a*b);
   ctx.save();ctx.globalAlpha=a*b*.36;ctx.fillStyle="#512245";ctx.fillRect(0,27,W,H-27);
   ctx.translate(run.boss.x,run.boss.y);ctx.rotate((2.05-run.intro)*1.45);
   ctx.strokeStyle="#ffa5c6";ctx.lineWidth=1.3;
   for(const r of [28+a*24,36+a*28,45+a*33]){ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()}
   for(let i=0;i<8;i++){ctx.rotate(TAU/8);ctx.strokeRect(25+a*44,-4,7,8);}
   ctx.restore();
  }
 }
 if(!run.donePhase&&!dialog)PRESENTATION.drawChapter(ctx,W,run.mem.chapter,bombLessMotion.matches);
 if(thaw<2.10&&!dialog)SEASONS.title(ctx,W,H,thaw);
 if(run.donePhase>0&&run.spell?.result&&(!run.defeat||run.donePhase<DEFEAT_BREAK*.62)){
  const sc=run.spell,got=sc.result.captured;
  ctx.save();ctx.globalAlpha=clamp(run.donePhase/.22,0,1);ctx.fillStyle="#171626e8";ctx.fillRect(66,149,W-132,47);
  if(!uiArt(got?"spell":"dialogue",66,149,W-132,47)){ctx.strokeStyle=got?"#eec790":"#9a717d";ctx.strokeRect(66.5,149.5,W-133,46);}
  text(got?(sc.counted?"スペルカード取得！":"スペルカード取得（参考）"):"スペルカード取得失敗",W/2,168,16,got?"#ffe4a5":"#dec3d1","Yu Mincho","center");
  text(got?"BONUS +"+sc.result.points.toLocaleString("ja-JP"):sc.reason,W/2,186,11,"#ffe5dc","Yu Gothic","center");ctx.restore();
 }
 for(let i=0;i<run.tags.length;i++){const a=run.tags[i];ctx.globalAlpha=Math.min(a.t*2,1);text(a.text,W/2,120+i*16,12,a.color,"monospace","center")}ctx.globalAlpha=1;
 }
 ctx.restore();
}
const CHARACTER={player:["灯籠の少女","#ffc6ac"],sheep:["迷える子羊？","#d9c2fe"],cat:["吾輩ちゃん","#ff9d9f"]};
function linesOf(s,w){
 const rows=[];for(const para of s.split("\n")){let row="";for(const ch of para){if(row&&ctx.measureText(row+ch).width>w){rows.push(row);row=""}row+=ch}rows.push(row);}return rows;
}
const TALK_FRAME={
 player:{source:[139,18,875,820],width:193,center:104,baseline:360,flip:true},
 sheep:{source:[0,47,1536,1750],width:156,center:285,baseline:355,flip:false},
 cat:{source:[0,111,1065,1235],width:178,center:286,baseline:361,flip:true}
};
for(const [who,d] of Object.entries(TALK_FRAME)){d.art=new Image();const path="art/dialogue-"+who+".png";d.art.src=window.LOCAL_ART?.[path]||path;}
function drawTalkPortrait(who,speaker,ease,bob,lineAge){
 const d=TALK_FRAME[who],on=who===speaker;
 const focus=on?1-Math.exp(-lineAge*14):0;
 const w=d.width*(on?1+.062*focus:.925),[sx,sy,sw,sh]=d.source,h=w*sh/sw;
 const center=d.center+(who==="player"?-1:1)*(1-ease)*48;
 const bottom=d.baseline+bob*(on?1:.44),x=center-w/2,y=bottom-h;
 ctx.save();ctx.beginPath();ctx.rect(7,30,W-14,H-117);ctx.clip();
 if(d.flip){ctx.translate(center*2,0);ctx.scale(-1,1);}
 // Avoid the handwritten temporary label along the cat image without cropping the ear or sleeve.
 if(who==="cat"){const edge=x+(970-sx)/sw*w, top=y+(600-sy)/sh*h,low=y+(1080-sy)/sh*h;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,top);ctx.lineTo(edge,top);ctx.lineTo(edge,low);ctx.lineTo(W,low);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(d.art.complete&&d.art.naturalWidth){ctx.drawImage(d.art,sx,sy,sw,sh,x,y,w,h);}
 else ART.portrait?.(ctx,who,center,H-100+bob,dialog.age,{scale:1.43,pose:"dialogue"});
 ctx.restore();
}
function drawTalk(){
 ctx.save();ctx.translate(OX,OY);
 ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 ctx.fillStyle="#0c102273";ctx.fillRect(0,0,W,H);
 const [speaker,line]=dialog.lines[dialog.index],other=dialog.id.startsWith("sheep")?"sheep":"cat";
 const ease=1-Math.pow(1-clamp(dialog.age/.48,0,1),3);
 const bob=2.5*Math.sin(dialog.age*3);
 for(const who of (speaker==="player"?[other,"player"]:["player",other])){
  ctx.globalAlpha=who===speaker?1:.42;
  drawTalkPortrait(who,speaker,ease,bob,dialog.lineAge);
 }
 ctx.globalAlpha=1;
 ctx.font="600 13px system-ui";const rows=linesOf(line,W-48);
 const y=H-106-Math.max(0,rows.length-3)*18;ctx.fillStyle="#121527f5";ctx.fillRect(10,y,W-20,H-14-y);
 if(!uiArt("dialogue",10,y,W-20,H-14-y)){ctx.strokeStyle=CHARACTER[speaker][1];ctx.strokeRect(10.5,y+.5,W-21,H-15-y);}
 text(CHARACTER[speaker][0],23,y+19,13,CHARACTER[speaker][1],"Yu Mincho");
 let pos=dialog.chars;
 for(let i=0;i<rows.length;i++){text(rows[i].slice(0,Math.max(0,pos)),23,y+39+i*18,13,"#fff0e6");pos-=rows[i].length;if(line.charAt(line.length-pos)==="\n")pos--;}
 text("SHOT / ENTER",W-24,H-24,9,"#aeb3c8","monospace","right");
 ctx.restore();
}
const SPELL_FRAME={
 player:{rect:[81,8,1032,1180],width:162},
 sheep:{rect:[0,51,1536,1788],width:132},
 cat:{rect:[2,117,964,1280],width:164}
};
function drawSpellIllustration(kind,x,y,age){
 const art=TALK_FRAME[kind]?.art,d=SPELL_FRAME[kind];
 if(!d||!art?.complete||!art.naturalWidth)return;
 const [sx,sy,sw,sh]=d.rect,w=d.width,h=w*sh/sw;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.shadowColor="#0b101dc0";ctx.shadowBlur=5;
 ctx.drawImage(art,sx,sy,sw,sh,x-w/2,y-h,w,h);
 ctx.restore();
}
function drawSpell(){
 if(!run||dialog)return;
 const own=run.playerCut>0,enemy=run.step.name&&run.intro>0;if(!own&&!enemy)return;
 const left=own?run.playerCut:run.intro,total=own?1.64:2.05,age=total-left;if(!own&&age<.16)return;
 const ease=1-Math.pow(1-clamp((age-(own?0:.16))/.49,0,1),3),kind=own?"player":run.boss?.kind;
 if(!kind)return;
 ctx.save();ctx.translate(OX,OY);
 ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 ctx.globalAlpha=clamp(left*4,0,1)*ease;
 const fall=clamp((age-.66)/.8,0,1);const x=W-68+(1-ease)*140+fall*22,y=H-32+(1-ease)*19+fall*26;
 ctx.fillStyle=kind==="cat"?"#ac455f30":kind==="sheep"?"#9b7bdb30":"#de9c473d";
 ctx.beginPath();ctx.moveTo(W-168,H);ctx.lineTo(W,H-170);ctx.lineTo(W,H);ctx.fill();
 drawSpellIllustration(kind,x,y,age);
 const ytag=own?H-30:lerp(H-32,42,fall*fall*(3-2*fall));const name=own?SHIPS.TECH[run.ship].bomb:run.step.name;
 ctx.font="600 13px Yu Mincho";const w=Math.min(W-14,ctx.measureText(name).width+34);
 spellBanner(W-w-9,ytag-15,w,22);
 text(name,W-17,ytag,13,"#fff0d4","Yu Mincho","right");
 ctx.restore();
}
function remainingBossBars(i){if(settings.single)return 0;
 if(ORDER[i]?.route!==undefined||!ORDER[i])return 0;
 let n=0;const p=ORDER[i];for(let j=i+1;j<ORDER.length&&ORDER[j].route===undefined&&(ORDER[j].bonus??null)===(p.bonus??null);j++)n++;
 return n;
}
function barStar(x,y,c){
 ctx.fillStyle=c;ctx.beginPath();
 for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,r=j%2?2.15:4.7,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;
  if(j)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);}
 ctx.closePath();ctx.fill();
}
const UI_ART=Object.fromEntries(["rail","hud","logo0","life","bomb","film","power","graze","extend","gauge","hp","phase","spell","dialogue"].map(k=>{const im=new Image(),p="art/lantern/ui/"+k+".png";im.src=window.LOCAL_ART?.[p]||p;return [k,im]}));
const UI_FX=Object.fromEntries(["spell","capture"].map(k=>{const im=new Image(),p="art/lantern/fx/"+k+".png";im.src=window.LOCAL_ART?.[p]||p;return [k,im]}));
function uiFx(k,x,y,size,age,alpha=1){const im=UI_FX[k];if(!im?.complete||!im.naturalWidth)return false;const n=clamp(Math.floor(age*24),0,7),w=im.naturalWidth/4,h=im.naturalHeight/2;ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;ctx.drawImage(im,n%4*w,Math.floor(n/4)*h,w,h,x-size/2,y-size/2,size,size);ctx.restore();return true;}
function uiArt(k,x,y,w,h,a=1){const im=UI_ART[k];if(!im?.complete||!im.naturalWidth)return false;ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.globalAlpha*=a;ctx.drawImage(im,x,y,w,h);ctx.restore();return true;}
function outerFrame(){if(!uiArt("rail",OX-2,OY-2,W+4,H+4)){ctx.strokeStyle="#d7b17b";ctx.strokeRect(OX-.5,OY-.5,W+1,H+1);}}
function spellBanner(x,y,w,h){ctx.fillStyle="#171827ee";ctx.fillRect(x,y,w,h);if(!uiArt("spell",x,y,w,h,.98)){ctx.fillStyle="#e29d8d";ctx.fillRect(x,y+h-1,w,1);}}
function uiGauge(x,y,w,h,q,col,k="gauge"){ctx.fillStyle="#161827";ctx.fillRect(x,y,w,h);uiArt(k,x,y,w,h);ctx.fillStyle=col;ctx.fillRect(x+3,y+2,Math.max(0,w-6)*clamp(q,0,1),Math.max(1,h-4));}
function uiIcons(k,num,right,y){const n=Math.max(0,Math.floor(num)),size=Math.min(15,120/Math.max(1,n)),gap=size+3;for(let i=0;i<n;i++){const x=right-size-(n-1-i)*gap;if(!uiArt(k,x,y-size+3,size,size)){text(k==="life"?"◆":"✿",x+size,y,14,k==="life"?"#ff9cac":"#9affcf","system-ui","right");}}}
function drawHudPulse(row,x,y,right){
 const e=run?.hudPulses?.[row];if(!e)return;
 const age=Math.max(0,run.total-e.at),q=1-clamp(age/1.25,0,1);if(q<=0)return;
 ctx.save();
 const tint=ctx.createLinearGradient(x-7,y,right+7,y);
 tint.addColorStop(0,e.color+"00");tint.addColorStop(.35,e.color+"25");tint.addColorStop(1,e.color+"55");
 ctx.globalAlpha=q*q;ctx.fillStyle=tint;ctx.fillRect(x-7,y-17,right-x+14,26);
 ctx.strokeStyle=e.color;ctx.lineWidth=1;ctx.globalAlpha=q*.85;
 ctx.beginPath();ctx.moveTo(right-22,y+8);ctx.lineTo(right+6,y+8);ctx.stroke();
 ctx.restore();
}
function hud(){
 const x=431,right=611;
 ctx.fillStyle="#101428";ctx.fillRect(409,0,231,480);
 if(!uiArt("hud",416,16,210,448,.97)){ctx.fillStyle="#18182d";ctx.fillRect(416,16,210,448);ctx.strokeStyle="#9a83ad";ctx.strokeRect(416,16,210,448);}
 if(!uiArt("logo0",433,28,174,61.2)){text("灯影異聞",x,66,29,"#fff0d1","Yu Mincho");}
 text(run?.bonus?"S P E L L   D U E L":"E X T R A   S T A G E",x,101,9,"#dcb78e","monospace");
 let y=124;
 for(const [name,val,col,icons,iconCount] of [["最高得点",best.toString().padStart(8,"0"),"#dce1ee"],["得点",(run?.score??0).toString().padStart(8,"0"),"#fff0cf"],["残機",null,"#ff9cac","life",run?.lives??2],run?.photo?["FILM",Math.floor(run.photo.film+.001)+" %","#9affcf"]:["ボム",null,"#9affcf","bomb",run?.bombs??3],run?.photo?["PHOTOS",String(run.photo.valid)+" / "+run.photo.shots,"#ffd697"]:["POWER",(Math.min(4,(run?.power??0)/20)).toFixed(2)+" / 4.00","#ffd697"],["GRAZE",grazeDisplay(run),"#9ce4e9"],["EXTEND",(run?.extends??0)+" / "+MAX_EXTENDS,"#dac7ff"]]){
  ctx.strokeStyle="#88759445";ctx.beginPath();ctx.moveTo(x,y+8);ctx.lineTo(right,y+8);ctx.stroke();drawHudPulse(name,x,y,right);
  text(name,x,y,11,"#f0c889","Yu Gothic");
  if(icons)uiIcons(icons,iconCount,right,y);else text(val,right,y,14,col,"monospace","right");y+=30;
 }
 text(run?.bonus?"真剣勝負  "+(run.idx-bonusStart(run.bonus)+1)+"/5":DIFFICULTY.labels[settings.difficulty],x,335,10,"#ffda9f");
 const stage=run?.step, label=stage?.route!==undefined?"道中 "+(stage.route+1):run?.boss?.kind==="sheep"?"迷える子羊？":run?.boss?.kind==="cat"?"吾輩ちゃん":"待機中";
 text(label,x,355,17,"#f7d3be","Yu Mincho");text(playback?"REPLAY / ESC: 終了":settings.practice&&run?(settings.spellPractice?"SPELL PRACTICE":settings.god?"PRACTICE / NO DEATH":"PRACTICE"):"NORMAL RUN",x,379,9,"#8eb5bd","monospace");
 if(settings.practice&&run)text("HIT × "+run.hits,608,379,10,"#ffa0b9","monospace","right");
 if(run?.slash){
  const deployed=run.slash.waves.length>0,lens=run.slash.lensHeld,q=run.slash.charge/SLASH.CHARGE;
  uiGauge(x,403,180,9,q,q>=1?"#f0ffca":"#8feacf");
  text("旋風の溜め",x,400,10,"#d0ffe2");text(lens?"集束中":deployed?"展開中":q>=1?"READY":Math.floor(q*100)+" %",608,400,10,lens||deployed?"#edc78b":"#d0ffe2",lens||deployed?"system-ui":"monospace","right");
 }
 if(run?.ship==="power"){const q=run.shipState.charge/10;uiGauge(x,403,180,9,q,"#e7a6ff");text("鈴の共鳴 ×"+(1+2*q).toFixed(2),x,400,10,"#e9bfff");}
 if(run?.photo){
  const c=run.photo,q=c.charge/PHOTO.SPECIAL_COST,ready=q>=1,auto=c.auto;
  const bar=(y,value,tint)=>uiGauge(x,y-1,180,8,value,tint);
  bar(402,q,ready?"#ffe39b":"#8ee2f3");text("全画面撮影",x,396,10,"#b9e7ef");text(ready?"READY":c.charge+" / "+PHOTO.SPECIAL_COST,608,396,10,ready?"#ffe8ac":"#b9e7ef","monospace","right");
  bar(424,c.autoCharge/PHOTO.AUTO_COST,"#c9a2ff");text("オートフィルム",x,418,10,"#e2c7ff");text(auto?(PHOTO.AUTO_TIME-auto.age).toFixed(1)+" s":c.autoCharge+" / "+PHOTO.AUTO_COST,608,418,10,"#e2c7ff","monospace","right");
 }
 text(run?.photo?(run.photo.charge>=PHOTO.SPECIAL_COST?"Z  撮影    X  全画面":"Z  撮影    X  枠回転"):"Z  SHOT    X  BOMB",x,run?.photo?446:432,9,"#bfc6d5",run?.photo?"system-ui":"monospace");text(run?.photo?"SHIFT+Z 巻上げ  SHIFT+X 枠回転":run?.slash?"SHIFT+Z 溜め → 離して旋風":"SHIFT  FOCUS",x,run?.photo?460:448,9,"#bfc6d5",run?.photo?"system-ui":"monospace");
}
function paint(now){
 TITLE.draw(now);
 const box=screen.getBoundingClientRect(), density=Math.min(2.5,window.devicePixelRatio||1);
 const pw=Math.max(640,Math.round(box.width*density)),ph=Math.max(480,Math.round(box.height*density));
 if(screen.width!==pw||screen.height!==ph){screen.width=pw;screen.height=ph;}
 // Clear Canvas state every frame, including any transform/clip left by another renderer.
 if(typeof ctx.reset==="function")ctx.reset();
 ctx.setTransform(pw/640,0,0,ph/480,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.filter="none";ctx.shadowBlur=0;ctx.imageSmoothingEnabled=false;
 ctx.fillStyle="#101727";ctx.fillRect(0,0,640,480);viewport(run?.total??now*.0005);
 const bombFX=bombEffects(run);if(bombFX.alpha>0){ctx.save();ctx.globalAlpha=bombFX.alpha;ctx.fillStyle=run.ship==="power"?"#e5cdff":"#fff1cd";ctx.fillRect(OX,OY,W,H);ctx.restore();}
 outerFrame();hud();if(dialog)drawTalk();else drawSpell();
}

function stopPlayback(message){
 playback=null;run=null;dialog=null;acc=0;bombQueued=false;SE.bellLoop(actx,master,false);STORY.cue("title");show("replays");
 // loadReplays() is asynchronous. Preserve the final status once the selection has loaded.
 const st=$("replayStatus");setTimeout(()=>{if(menu==="replays")st.textContent=message;},180);
}
function playbackMatches(p){return !!p&&JSON.stringify(replaySnapshot())===JSON.stringify(p.data.final)&&p.data.events[p.pos]?.[0]===2&&p.ticks===p.data.ticks;}
function startReplayEnding(){
 const p=playback;if(!p?.data.ending)return false;
 const pages=EPILOGUE.pages(run.ship,false);
 if(!playbackMatches(p)||!run.win||settings.practice||run.bonus||run.continues||pages.length!==p.data.ending.length){stopPlayback("再生のずれを検出しました（エンディング）。");return true;}
 p.endingElapsed=0;p.inEnding=true;p.budget=0;run.ending={index:0,pages,waits:[]};renderEnding();show("ending");return true;
}
function completePlayback(){
 const p=playback,same=playbackMatches(p);
 stopPlayback(same?(p.inEnding?"再生完了：記録と最終結果が一致しました。エンディングまで再生済み。":"再生完了：記録と最終結果が一致しました。"):"再生のずれを検出しました（記録と結果が一致しません）。");
}
function replayAdvance(dt,live){
 const p=playback;if(!p)return;
 if(live.pause&&!prev.pause){stopPlayback("リプレイを終了しました。");return;}
 if(document.hidden)return;
 if(p.inEnding){
  p.endingElapsed+=dt*1000;
  const wait=p.data.ending[run.ending.index];
  if(p.endingElapsed>=wait){p.endingElapsed-=wait;nextEnding(true);}return;
 }
 p.budget=Math.min(.25,p.budget+dt);
 for(let i=0;i<64&&playback===p;i++){
  const e=p.data.events[p.pos];if(!e){stopPlayback("操作データが途中で終了しました。");break;}
  if(e[0]===2){if(p.ticks!==p.data.ticks){stopPlayback("再生のずれを検出しました。");break;}finish(!!p.data.result.win,!!p.data.result.abandoned);break;}
  if(p.awaitEnd){stopPlayback("再生のずれを検出しました（途中でゲームオーバー）。");break;}
  if(e[0]===1){
   if(!dialog){stopPlayback("再生のずれを検出しました（会話開始位置）。");break;}
   if(p.budget+1e-9<e[3])break;
   p.budget-=e[3];p.pos++;prev=REPLAYS.unpack(e[2]);advanceTalk(e[3],REPLAYS.unpack(e[1]));continue;
  }
  if(dialog){stopPlayback("再生のずれを検出しました（会話終了位置）。");break;}
  const cost=DT/defeatScale(run);if(p.budget+1e-9<cost)break;
  p.budget-=cost;if(!p.left)p.left=e[2];p.ticks++;if(!--p.left)p.pos++;
  const input=REPLAYS.unpack(e[1]);p.lastInput=input;simulate(DT,input,!!(e[1]&512));
  if(playback!==p||p.inEnding)break;
  if(p.ticks%600===0){const exp=p.data.checks[p.check++];if(!exp||JSON.stringify([p.ticks,...replaySnapshot()])!==JSON.stringify(exp)){stopPlayback("再生のずれを検出しました（照合点 "+p.ticks+"）。");break;}}
 }
}

function advance(now){
 const dt=clamp((now-lastFrame)/1000,0,.065);lastFrame=now;
 const wasMenu=!!menu;const input=INPUT.poll();STORY.tick(dt,(menu&&run&&!run.done?.37:1)*TITLE.volume("bgm"));
 if(playback){replayAdvance(dt,input);if(playback&&run&&!dialog)enemyAudio.flush(run.total);if(playback)SE.bellLoop(actx,master,bellWanted(playback.lastInput));prev=input;paint(now);requestAnimationFrame(advance);return;}
 if(input.pause&&!prev.pause&&run&&!run.done&&!menu)show("pause");
 if(!menu&&!wasMenu&&dialog){REPLAYS.recordTalk(dt,input,prev);advanceTalk(dt,input);acc=0;bombQueued=false;}
 else if(!menu&&!wasMenu&&run&&!run.done){acc+=dt*defeatScale(run);bombQueued ||= input.bomb&&!prev.bomb;
  while(acc+1e-9>=DT){const wasDefeat=!!run.defeat;REPLAYS.recordTick(input,bombQueued);simulate(DT,input,bombQueued);if(run&&!run.done)REPLAYS.checkInput(replaySnapshot());bombQueued=false;acc-=DT;if(run.done||dialog||menu||wasDefeat!==!!run.defeat){acc=0;break}}
 }else {acc=0;bombQueued=false;}
 if(run&&!menu&&!dialog)enemyAudio.flush(run.total);
 SE.bellLoop(actx,master,bellWanted(input));
 prev=input;paint(now);requestAnimationFrame(advance);
}
window.GAME={activeMenu,hasMenu:()=>!!menu,menuBack,inspect:()=>run?{ship:run.ship,difficulty:settings.difficulty,relicStage:run.mem.relic?.stage??null,relicSwaps:run.mem.relic?.swaps??0,charge:run.shipState.charge,photoCharge:run.photo?.charge??null,photoSpecials:run.photo?.specials??0,photoAutoCharge:run.photo?.autoCharge??null,photoAutoTime:run.photo?.auto?.age??null,conversions:run.shipState.converted,landed:run.shipState.landed,missed:run.shipState.lost,ward:run.ward,bossFreeze:run.boss?.freeze??0,burstRadius:run.bursts[0]?.r??0,shotKinds:run.shots.reduce((a,s)=>(a[s.kind]=(a[s.kind]??0)+1,a),{}),topWarning:!!run.mem.topWatch,at:run.idx,step:run.step.label??run.step.key??run.step.route,time:run.time,intro:run.intro,score:run.score,lives:run.lives,bombs:run.bombs,power:run.power,graze:run.graze,hits:run.hits,bullets:run.bullets.length,beams:run.beams.length,beamLive:run.beams.filter(b=>b.age>=b.warn&&b.age<b.warn+b.live).length,bombAge:run.bombShow?.age??0,bombBlasts:run.bombShow?.lamps.filter(l=>l.burst>0).length??0,arrival:run.arrival?.age??null,storyOn:settings.story,dialog:dialog?.id??null,dialogLine:dialog?.index??null,bgm:STORY.status(),spawned:run.spawned??0,bossHp:run.boss?.hp??null,bossMax:run.boss?.max??null,bossX:run.boss?.x??null,bossY:run.boss?.y??null,unitHp:run.units.map(u=>u.max),extends:run.extends,guardians:run.units.filter(e=>e.extendId).map(e=>({id:e.extendId,hp:e.hp,max:e.max,x:e.x,y:e.y,age:e.age})),lifeItems:run.items.filter(e=>e.kind==="life").map(e=>({id:e.lifeId,x:e.x,y:e.y})),options:Math.floor(run.power/20),lanterns:Array.from({length:Math.floor(run.power/20)},(_,i)=>optionPosition(i)),fireCount:run.shots.filter(s=>s.kind==="flame").length,routeMode:run.step.route===undefined?null:routeSegmentsFor(run.step,settings.difficulty)[run.mem.seg]?.mode,bombLeft:run.bomb,inv:run.player.inv,x:run.player.x,y:run.player.y,focus:run.player.focus,god:settings.god,done:run.done,win:run.win,menu}:null};
window.addEventListener("keydown",e=>{
 if(menu!=="boot"||e.repeat||!["Enter","Space","KeyZ"].includes(e.code))return;
 e.preventDefault();e.stopImmediatePropagation();
 $("boot").querySelector("[data-go=boot]").click();
},true);
syncBonus();if(!bonusUnlocked)void REPLAYS.qualifiedClear(MAIN_LAST).then(ok=>{if(ok)unlockBonus();}).catch(()=>{});
show("boot");requestAnimationFrame(advance);
})();
