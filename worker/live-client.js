(()=>{
// Live mode uses the same animated arena and separates state from demo playback.
const url=new URL(location.href),isLive=url.pathname==="/live",join=url.searchParams.get("room")?.toUpperCase();
const mainScene=document.querySelector("#scene"),mainStage=document.querySelector("#stage");
if(!isLive){
 const update=()=>{const home=mainScene.querySelector(".heroActions");if(home&&!home.querySelector(".liveEntry")){const link=document.createElement("a");link.className="bigbtn red liveEntry";link.href="/live";link.textContent="Играть с друзьями";link.style.textDecoration="none";home.prepend(link);const player=document.createElement("a");player.className="bigbtn blue liveEntry";player.href="/live?player=1";player.textContent="Войти по коду";player.style.textDecoration="none";home.append(player)}};
 new MutationObserver(update).observe(mainScene,{childList:true,subtree:true});update();return;
}
const styling=document.createElement("style");styling.textContent=`
.liveEntry{display:inline-block;text-decoration:none}.live-stage{align-items:flex-start;padding-top:25px;padding-bottom:160px;min-height:590px}.live-stage .scene{margin:auto 0}.live-activity{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);width:min(920px,94%);z-index:5;display:grid;gap:5px;text-align:center}.live-roster{display:flex;justify-content:center;gap:6px;flex-wrap:wrap}.live-chip{display:inline-flex;align-items:center;gap:6px;background:#1d3347;border:2px solid #0a1525;border-radius:999px;color:#f9e5ae;padding:7px 10px;font-weight:850;font-size:14px;line-height:1.1;white-space:nowrap}.live-chip .dot{width:8px;height:8px;border-radius:99px;background:#93aeb3;border:1px solid #0a1525}.live-chip.ready{background:#376a64;color:#e5ffae}.live-chip.ready .dot{background:#b7df73}.live-chip.flash{animation:liveChip .7s ease both}@keyframes liveChip{0%{transform:scale(.88)}35%{transform:scale(1.2);background:#f9ca50;color:#142337}100%{transform:none}}.live-feed{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;min-height:30px}.live-event{font-weight:900;font-size:13px;color:#fff0c6;background:#1d3347;border:2px solid #0d1828;border-radius:7px;padding:4px 8px;animation:liveEvent .45s both}.live-event:last-child{background:#56c5b1;color:#142337}.live-toast.batch{max-height:240px;overflow:hidden;line-height:1.35;font-size:16px}.live-toast.batch div{animation:liveEvent .4s both}@keyframes liveEvent{from{opacity:0;transform:translateY(16px) rotate(-8deg) scale(.7)}to{opacity:1;transform:none}}.live-toast{position:absolute;top:75px;right:20px;max-width:80%;background:#f9e5ae;color:#15253b;border:3px solid #101929;border-radius:10px;box-shadow:4px 5px #101929;padding:10px 15px;font-weight:900;font-size:18px;z-index:9;animation:liveToast 2.2s both;pointer-events:none;overflow-wrap:anywhere}@keyframes liveToast{0%{opacity:0;transform:translateX(110%) rotate(12deg)}16%,78%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-20px)}}.live-activity .caption{font-size:14px;color:#ffe6b2;text-shadow:1px 2px #091625}.live-count{font-family:var(--font);font-size:clamp(28px,4.5vw,52px);font-weight:1000;color:#ffca50;text-shadow:2px 3px #101929}.live-join{display:grid;gap:9px;max-width:500px;margin:15px auto}.live-input{width:100%;border:3px solid #091625;border-radius:11px;background:#fff0c6;color:#142337;padding:14px 16px;font-size:20px;font-weight:750;resize:vertical;min-height:56px}.live-input::placeholder{color:#6b7380}.live-error{display:none;position:relative;z-index:20;color:#fff0c6;background:#8c302c;border:2px solid #091625;padding:9px 14px;font-size:14px;font-weight:800;text-align:center}.live-error.visible{display:block}.live-player .stage{min-height:calc(100svh - 70px);padding:24px 14px 34px;align-items:center}.live-player .stage:before{opacity:.35}.live-player .mascot{opacity:.28}.live-player .ringline{display:none}.live-player .bottom{display:none}.live-player .scene{max-width:600px}.live-player .title{font-size:clamp(32px,8vw,56px)}.live-player .question{font-size:clamp(24px,6vw,36px)}.live-player .option{min-height:64px;transform:none!important;align-items:flex-start;text-align:left;display:flex;justify-content:center;padding:15px;box-shadow:3px 4px #0b1524}.live-player .option strong{font-size:22px}.live-player .answerlist{grid-template-columns:1fr;width:100%;max-width:500px}.live-player .introcard{width:min(100%,500px)}.live-player .flag{font-size:12px}.live-player .top .label,.live-player #editor,.live-player #full,.live-player .legacy{display:none}.live-player .live-activity{display:none}.live-info{font-size:15px;font-weight:800;color:#f9e5ae;margin-top:6px;text-shadow:1px 2px #101929}.live-scorelist{max-width:700px;margin:12px auto;display:grid;gap:7px;max-height:280px;overflow:auto}.live-scorelist .player{padding:7px 13px;justify-content:space-between}.live-review{display:grid;gap:5px;max-width:760px;margin:10px auto;max-height:250px;overflow:auto}.live-review button{padding:8px 12px;background:#f9e5ae;border:2px solid #091625;border-radius:8px;color:#15253b;text-align:left;font-size:15px;font-weight:800}.live-review button.correct{background:#b7df73}.live-link{display:inline-flex;align-items:center;text-decoration:none}.live-qrlabel{font-size:14px;color:#ffe6b2;word-break:break-all;margin:10px auto}.live-connection{font-size:13px;font-weight:800;color:#b7df73}.live-connection.off{color:#f45643}.live-score{color:#ffca50;font-weight:900;font-size:14px}.live-player-ready{font-size:25px;color:#b7df73;font-weight:950;text-shadow:2px 3px #101929;margin:14px}.live-activity.hidden{display:none}.live-player .live-activity.hidden{display:none}.live-host .scene .answerlist .option{min-height:85px}.live-host .scene .answerlist{gap:8px}.live-host .stage .question{font-size:clamp(22px,3.2vw,43px)}.live-host .scene .title{font-size:clamp(28px,5vw,63px)}.live-host .stage .option strong{font-size:clamp(17px,2.1vw,29px)}.live-host .scene .versus{margin:10px auto}.live-host .quiztile{min-height:61px}.live-host .quizhead{min-height:43px}.live-host .stage .introcard{padding:16px 22px}.live-host .stage .introcard p{font-size:clamp(18px,2.3vw,29px)}.live-host .stage .quiz-answer{margin:6px auto;font-size:clamp(24px,4vw,48px)}.live-lobby .mascot{opacity:.85}.live-room-actions{display:flex;justify-content:center;gap:9px;flex-wrap:wrap}.live-mobile-name{font-size:14px;font-weight:900}.live-reveal-row{font-size:12px;font-weight:800;margin:8px;color:#526257}
@media(max-width:650px){.live-stage{padding:18px 10px 205px}.live-activity{bottom:10px;width:96%}.live-chip{font-size:12px;padding:5px 7px}.live-event{font-size:11px}.live-toast{top:53px;right:8px;font-size:15px}.live-host .quizboard{gap:5px}.live-host .quiztile{min-height:60px}.live-host .top .label{display:none}.live-host .mascot{opacity:.45}.live-host .versus .option{min-height:100px}.live-host .stage{min-height:650px}.live-host .live-review{max-height:170px}.live-host .scene .answerlist{margin:8px auto}.live-host .scene .title{font-size:36px}.live-host .roomcode{font-size:76px}.live-host .topbtn.legacy{display:none}}
.quiz-buzz-status,.quiz-speaker{font-family:var(--display);font-size:clamp(25px,5vw,50px);font-weight:900;color:#ffe08a;margin:18px auto;text-shadow:3px 4px #142337}.quiz-speaker{animation:buzzPop .45s ease-out}.quiz-judge,.quiz-attempts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:15px auto}.quiz-ok{background:#208d69!important;color:#fff!important}.quiz-no{background:#b83a41;color:white}.quiz-attempts span{border:2px solid #111d2e;border-radius:12px;padding:6px 12px;font-weight:800}.quiz-buzzer{display:grid;place-items:center;gap:6px;margin:25px auto;min-height:170px;width:min(90%,340px);border:6px solid #161b28;border-radius:32px;background:#ea4449;color:#fff3d2;box-shadow:0 10px 0 #922a31,0 16px 0 #101b2a;font-size:33px;touch-action:manipulation}.quiz-buzzer strong{font-size:clamp(24px,6vw,38px)}.quiz-buzzer small{font-size:16px}.quiz-buzzer:active{transform:translateY(7px);box-shadow:0 3px 0 #922a31}.quiz-buzzer:disabled{opacity:.65}@keyframes buzzPop{0%{transform:scale(.7)}70%{transform:scale(1.09)}100%{transform:scale(1)}}
.live-kick{border:1px solid #ffe6ce;background:#a72a35;color:white;border-radius:50%;width:27px;height:27px;font-size:21px;line-height:1;padding:0;flex-shrink:0}.live-kick:hover{background:#e84d51}#recoverFields{display:grid;gap:8px}#recoverFields[hidden]{display:none}
`;document.head.append(styling);
const hostMode=!join&&!url.searchParams.has("player");document.body.classList.add(hostMode?"live-host":"live-player");mainStage.classList.add("live-stage");
const activity=document.createElement("section");activity.className="live-activity hidden";activity.innerHTML='<div class="live-roster" id="liveroster"></div>';mainStage.append(activity);
const error=document.createElement("div");error.className="live-error";mainStage.before(error);
const header=document.querySelector(".top");const connection=document.createElement("span");connection.className="live-connection";header.append(connection);
document.querySelector("#home").onclick=()=>{location.href="/show"};
document.querySelector("#prev").style.display="none";document.querySelector("#auto").style.display="none";document.querySelector("#next").style.display="none";document.querySelector("#roundnav").innerHTML="";document.querySelector("#step").textContent="Живая игра";
document.querySelector("#home").onkeydown=e=>{if(e.key==="Enter")location.href="/show"};
document.addEventListener("keydown",e=>{if(["ArrowRight","ArrowLeft"].includes(e.key)){e.stopImmediatePropagation()}},true);
const localKey="vr-live-"+(hostMode?"host":join||"player");let sess=null,ls=null,seen=0,lastStep=null,lastRender="",lastScore="",timer=null,working=false,failures=0,toastQueue=[],toastActive=false,selectedPack=pack;
function readSession(key){for(const storage of [sessionStorage,localStorage])try{const v=JSON.parse(storage.getItem(key)||"null");if(v?.token&&v?.code)return v}catch{}return null}
function sessionKeys(value){return hostMode?["vr-live-host"]:["vr-live-player","vr-live-"+value.code]}
function saveSession(value){for(const key of sessionKeys(value))for(const storage of [localStorage,sessionStorage])try{storage.setItem(key,JSON.stringify(value))}catch{}}
function forgetSession(value){if(!value)return;for(const key of sessionKeys(value))for(const storage of [localStorage,sessionStorage])try{if(JSON.parse(storage.getItem(key)||"null")?.token===value.token)storage.removeItem(key)}catch{}}
sess=readSession(localKey);
if(!hostMode&&join&&(!sess||sess.code!==join)){const recent=readSession("vr-live-player");sess=recent?.code===join?recent:null}
if(sess)saveSession(sess);
let managing=false;
const el=i=>document.getElementById(i),message=m=>{error.textContent=m;error.classList.toggle("visible",!!m)};
const lname=i=>ls?.players.find(x=>x.id===i)?.name||"";
const current=()=>ls?.rounds[ls.round];
const liveButton=(label,act,cls="",disabled=false)=>'<button class="bigbtn '+cls+'" data-lact="'+act+'" '+(disabled?"disabled":"")+'>'+esc(label)+'</button>';
const hostActor=()=>ls?.host;
const statusText=e=>({join:"на ринге!",answer:"ответил(а)",bluff:"подготовил(а) блеф",vote:"проголосовал(а)",score:"очки изменены",buzz:"нажал(а) кнопку",quiz_correct:"ответил(а) верно",quiz_wrong:"ответил(а) неверно",leave:"вышел(а)"}[e.kind]);
// Only the shared host screen plays audio. Both beds are unlocked by one click.
let music=null,sound=false,ctx=null,fadeFrame=0,activeBed=null,lastCue=-Infinity;
const answerPhases=new Set(["collect","bluff","know_answer","quiz_answer"]);
function phaseBed(phase){return phase==="quiz_speaking"?"quiet":answerPhases.has(phase)?"answer":"show"}
function syncMusic(phase=ls?.phase){
 if(!sound||!music)return;
 const desired=phaseBed(phase);if(activeBed===desired)return;activeBed=desired;
 cancelAnimationFrame(fadeFrame);
 const from=Object.fromEntries(Object.entries(music).map(([key,track])=>[key,track.volume]));
 const start=performance.now(),duration=1000;
 function frame(now){const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t);
  for(const [key,track] of Object.entries(music))track.volume=from[key]+((key===desired?(desired==="answer"?.36:.32):0)-from[key])*ease;
  if(t<1&&sound)fadeFrame=requestAnimationFrame(frame);
 }
 fadeFrame=requestAnimationFrame(frame);
}
function sfx(kind){if(!sound||!ctx||ctx.state!=="running")return;try{
 const now=ctx.currentTime;if(now-lastCue<.22)return;lastCue=now;
 const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g).connect(ctx.destination);o.type="sine";
 const f=kind==="buzz"?880:kind==="stage"?620:kind==="vote"?440:kind==="score"?700:520;
 o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(kind==="stage"?460:kind==="vote"?330:f*.78,now+.1);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(kind==="stage"?.045:.035,now+.018);g.gain.exponentialRampToValueAtTime(.0001,now+.15);o.start(now);o.stop(now+.16);
 o.onended=()=>{o.disconnect();g.disconnect()};
 }catch{}}
const manageButton=hostMode?document.createElement("button"):null;
if(manageButton){manageButton.className="topbtn";manageButton.textContent="Игроки";manageButton.hidden=true;manageButton.onclick=()=>{managing=!managing;manageButton.textContent=managing?"Закрыть управление":"Игроки";activityRefresh()};header.append(manageButton)}
const recoveryButton=!hostMode?document.createElement("button"):null;
if(recoveryButton){recoveryButton.className="topbtn";recoveryButton.textContent="Код восстановления";recoveryButton.hidden=true;recoveryButton.onclick=async()=>{if(!sess)return;const code=sess.token;try{await navigator.clipboard.writeText(code);message("Код восстановления скопирован. Сохрани его на случай смены телефона.")}catch{prompt("Личный код восстановления. Не передавай другим игрокам.",code)}};header.append(recoveryButton)}
const newRoomButton=hostMode?document.createElement("button"):null;if(newRoomButton){newRoomButton.className="topbtn";newRoomButton.textContent="Новая комната";newRoomButton.hidden=true;newRoomButton.onclick=leave;header.append(newRoomButton)}
if(hostMode){const audioButton=document.createElement("button");audioButton.className="topbtn";audioButton.textContent="🔇 Звук";header.append(audioButton);
 audioButton.onclick=async()=>{audioButton.disabled=true;try{
  if(!sound){
   music??={show:new Audio("/show-music.mp3?v=9"),answer:new Audio("/answer-music.mp3?v=9")};
   for(const track of Object.values(music)){track.loop=true;track.volume=0}
   ctx??=new (window.AudioContext||window.webkitAudioContext)();
   await Promise.all([ctx.resume(),...Object.values(music).map(track=>track.play())]);
   sound=true;activeBed=null;audioButton.textContent="🔊 Звук";syncMusic();
  }else{sound=false;cancelAnimationFrame(fadeFrame);for(const track of Object.values(music)){track.volume=0;track.pause()}activeBed=null;audioButton.textContent="🔇 Звук"}
 }catch{sound=false;for(const track of Object.values(music||{}))track.pause();audioButton.textContent="🔇 Звук";message("Не удалось включить звук. Повтори нажатие.")}
 finally{audioButton.disabled=false}};
}

function showEvents(events){if(!events.length)return;
 const toast=document.createElement("div");toast.className="live-toast batch";
 for(const e of [...new Map(events.map(e=>[e.player,e])).values()].slice(-4)){const item=document.createElement("div");item.textContent=e.name+" — "+statusText(e)+"!";toast.append(item)}
 mainStage.querySelectorAll(".live-toast").forEach(x=>x.remove());mainStage.append(toast);
 sfx(events[events.length-1].kind);
 for(const e of events){const m=e.seq%2?a:b;m.classList.add("dance");setTimeout(()=>m.classList.remove("dance"),720)}
 setTimeout(()=>toast.remove(),2200);
}
function activityRefresh(newEvents=[]){
 if(!ls?.host)return;
 activity.classList.remove("hidden");
 const done=new Set(ls.completedIds||[]),eligible=new Set(ls.eligibleIds||[]);
 const livePhase=["collect","bluff","vote","know_answer"].includes(ls.phase);
 el("liveroster").innerHTML=ls.players.map(p=>'<span class="live-chip '+(livePhase&&done.has(p.id)?"ready":"")+'" data-player="'+p.id+'"><span class="dot"></span>'+esc(p.name)+(livePhase?(done.has(p.id)?" ✓":eligible.has(p.id)?" · ждём":""):" · "+p.score)+(managing?'<button type="button" class="live-kick" data-lkick="'+p.id+'" aria-label="Удалить '+esc(p.name)+'">×</button>':'')+'</span>').join("");
 const incoming=newEvents.filter(e=>statusText(e)&&e.step>=ls.step-1);
 for(const e of incoming){const chip=el("liveroster").querySelector('[data-player="'+e.player+'"]');if(chip)chip.classList.add("flash")}
 showEvents(incoming);
 if(el("liveCount"))el("liveCount").textContent=ls.completed+" / "+ls.eligible;
 if(el("liveBar"))el("liveBar").style.width=(ls.eligible?ls.completed/ls.eligible*100:0)+"%";
 if(el("liveLobbyCount"))el("liveLobbyCount").textContent=ls.players.length+" / 20 игроков";
 if(el("liveStart"))el("liveStart").disabled=ls.players.length<3;
 if(el("liveAdvance")&&["collect","bluff"].includes(ls.phase)){
  const paired=ls.phase==="collect"&&ls.duelTotal!==null&&ls.duelTotal!==undefined;
  el("liveAdvance").disabled=paired?ls.duelReady<1:ls.completed<(ls.phase==="collect"?2:1);
  if(paired)el("liveAdvance").textContent=ls.duelReady===ls.duelTotal?"К дуэлям":"К готовым дуэлям";
 }
 if(el("liveAdvance")&&ls.phase==="know_answer")el("liveAdvance").disabled=!ls.truthReady;
 if(el("livePairCount"))el("livePairCount").textContent=ls.duelReady+" / "+ls.duelTotal+" пар готовы";
}
const countMarkup=()=>'<div class="live-count" id="liveCount">'+ls.completed+' / '+ls.eligible+'</div><div class="progress"><i id="liveBar" style="width:'+(ls.eligible?ls.completed/ls.eligible*100:0)+'%"></i></div>';
function renderRoomStart(){syncMusic("lobby");if(newRoomButton)newRoomButton.hidden=true;if(manageButton){manageButton.hidden=true;managing=false;manageButton.textContent="Игроки"}if(recoveryButton)recoveryButton.hidden=true;activity.classList.add("hidden");connection.textContent="";mainScene.innerHTML=hostMode?
 flag("ЖИВОЕ ШОУ")+'<h1 class="huge">ВНЕ<span>РИНГА!</span></h1><div class="heroSub">Создай комнату — друзья зайдут с телефонов</div><div class="heroActions">'+liveButton("Создать комнату","create","red")+' <a class="bigbtn blue live-link" href="/show">Демоверсия</a></div><p class="tagline">Используется текущий набор вопросов из редактора</p>':
 flag("ПОДКЛЮЧЕНИЕ К РИНГУ","turq")+'<h1 class="title">Твой выход!</h1><form id="liveJoin" class="live-join"><label class="caption">Код комнаты</label><input class="live-input" id="joinCode" maxlength="5" placeholder="ABCDE" value="'+esc(join||"")+'" required autocomplete="off"><label class="caption">Имя игрока</label><input class="live-input" id="joinName" maxlength="24" placeholder="Твоё имя" required autocomplete="nickname"><button class="bigbtn red" type="submit">Войти в игру</button><button class="topbtn" type="button" data-lact="recover-toggle">Восстановить подключение</button><div id="recoverFields" hidden><label class="caption" for="recoverCode">Личный код восстановления</label><input class="live-input" id="recoverCode" autocomplete="off" autocapitalize="none" placeholder="Код с прошлого устройства"><button type="button" class="bigbtn blue" data-lact="reconnect">Переподключиться</button></div></form>';
}
function rosterScores(){return '<div class="live-scorelist">'+[...ls.players].sort((a,b)=>b.score-a.score).map((p,i)=>'<div class="player"><span><b>'+String(i+1)+'. </b>'+esc(p.name)+'</span><strong>'+p.score+' оч.</strong></div>').join("")+'</div>'}
function hostOptions(reveal){
 const duel=ls.mode==="duel";
 let opts=ls.options||[];
 let h=opts.map((o,i)=>{
 const winner=reveal&&ls.reveal.winners.includes(o.id),count=reveal?(ls.reveal.counts[o.id]||0):null;
 const label=reveal?(ls.mode==="bluff"?(o.truth?"ПРАВДА · ":"БЛЕФ · ")+lname(o.owner):lname(o.owner)):duel?(i===0?"Красный угол":"Синий угол"):"Вариант "+(i+1);
 return '<div class="option '+(i%2?"b":"a")+" "+(reveal?winner?"win":"lose":"")+'"><span class="corner">'+esc(label)+'</span><strong>'+esc(o.text)+'</strong>'+(reveal?'<b>'+count+' гол.</b>':'')+'</div>';
 });
 return '<div class="'+(duel?"versus":"answerlist")+'">'+h.join(duel?'<div class="vs"><span>VS</span></div>':"")+'</div>';
}
function board(){const categories=ls.quiz.categories,n=categories[0].cards.length;return '<div class="quizboard-scroll"><div class="quizboard" style="--quiz-columns:'+n+'">'+categories.map((c,i)=>'<div class="quizhead">'+esc(c.title)+'</div>'+c.cards.map((card,j)=>'<button class="quiztile '+(ls.quiz.used.includes(i+":"+j)?"used":"")+'" '+(ls.quiz.used.includes(i+":"+j)?"disabled":"")+' data-lquiz="'+i+','+j+'" aria-label="'+esc(c.title)+" "+card.value+'">'+(ls.quiz.used.includes(i+":"+j)?"✓":card.value)+'</button>').join("")).join("")+'</div></div>'}
function control(label,disabled=false){return '<div style="margin-top:14px"><button class="bigbtn" id="liveAdvance" data-lact="advance" '+(disabled?"disabled":"")+'>'+esc(label)+'</button></div>'}
function quizAttempts(){return (ls.quiz.attempts||[]).length?'<div class="quiz-attempts">'+ls.quiz.attempts.map(a=>'<span class="'+(a.correct?"quiz-ok":"quiz-no")+'">'+esc(lname(a.player))+' · '+(a.delta>0?"+":"")+a.delta+'</span>').join("")+'</div>':""}
function hostRender(effect){
 let h="",r=current();
 if(ls.phase==="lobby"){
 const link=location.origin+"/live?room="+ls.code;
 h=flag("ОТКРЫТАЯ КОМНАТА","turq")+'<h1 class="title">Все на ринг!</h1><div class="caption">Игроки открывают ссылку на телефонах</div><div class="roomcode">'+esc(ls.code)+'</div><div class="live-qrlabel">'+esc(link)+'</div><div class="live-info" id="liveLobbyCount">'+ls.players.length+' / 20 игроков</div><div class="live-room-actions">'+liveButton("Копировать ссылку","copy","blue")+'<button class="bigbtn red" id="liveStart" data-lact="advance" '+(ls.players.length<3?"disabled":"")+'>Начать игру</button></div><p class="caption">Минимум три участника</p>';
 }
 else if(ls.phase==="intro"){h=flag("РАУНД "+(ls.round+1)+" / "+ls.rounds.length)+'<span class="bell">🔔</span><h1 class="title">'+esc(r.title)+'</h1><div class="introcard"><p>'+esc(r.type==="duel"?"У каждой пары свой вопрос. Сочиняйте ответы на телефонах — потом остальные выберут победителя.":r.type==="know"?"Вопрос про игрока. Он отвечает честно, остальные угадывают или шутят. Потом раскрываем его ответ.":r.type==="bluff"?"Одна правда. Остальное — убедительный блеф.":"Три темы. "+ls.quiz.categories.reduce((n,c)=>n+c.cards.length,0)+" вопросов. Нажми кнопку первым, ответь вслух. Верно — плюс стоимость, неверно — минус.")+'</p></div>'+control("Начать раунд")}
 else if(ls.phase==="collect"){const paired=ls.mode==="duel"&&ls.duelTotal!=null;h=flag("СОЧИНЯЕМ ОТВЕТЫ","turq")+'<div class="question">'+(paired?"У каждой пары — свой вопрос!":esc(ls.prompt))+'</div>'+countMarkup()+(paired?'<p class="caption" id="livePairCount">'+ls.duelReady+' / '+ls.duelTotal+' пар готовы</p><p class="caption">Вопросы и ответы скрыты до дуэли.</p>':'<p class="caption">Ответы скрыты. Ждём участников.</p>')+control(paired?(ls.duelReady===ls.duelTotal?"К дуэлям":"К готовым дуэлям"):"К следующему этапу",paired?ls.duelReady<1:ls.completed<2)}
 else if(ls.phase==="know_answer"){h=flag("Я ТЕБЯ ЗНАЮ · "+(ls.targetIndex+1)+" / "+ls.targetCount,"turq")+'<div class="question">'+esc(ls.prompt)+'</div>'+countMarkup()+'<p class="caption">'+esc(lname(ls.target))+' отвечает честно. Остальные угадывают или шутят.</p>'+control("Раскрыть ответ",!ls.truthReady)}
 else if(ls.phase==="know_reveal"){h=flag("ОТВЕТ · "+lname(ls.target),"turq")+'<div class="question">'+esc(ls.prompt)+'</div><div class="quiz-answer">'+esc(ls.reveal.answer)+'</div><p class="caption">Догадки друзей · нажми на ответ, чтобы засчитать совпадение (+100).</p><div class="live-review">'+ls.players.filter(p=>ls.reveal.answers[p.id]).map(p=>'<button class="'+(ls.reveal.accepted.includes(p.id)?"correct":"")+'" data-laward="'+p.id+'">'+(ls.reveal.accepted.includes(p.id)?"✓ ":"○ ")+esc(p.name)+": "+esc(ls.reveal.answers[p.id])+'</button>').join("")+'</div>'+control(ls.targetIndex+1===ls.targetCount?"Подвести итоги":"Следующий игрок")}
 else if(ls.phase==="bluff"){h=flag("БЛЕФ · "+(ls.targetIndex+1)+" / "+ls.targetCount,"turq")+'<div class="question">Вопрос про '+esc(lname(ls.target))+': '+esc(ls.prompt)+'</div>'+countMarkup()+'<p class="caption">Все, кроме '+esc(lname(ls.target))+', придумывают ложный вариант.</p>'+control("К голосованию",ls.completed<1)}
 else if(ls.phase==="vote"){h=flag(ls.mode==="duel"?"ДУЭЛЬ "+(ls.heat+1)+" / "+ls.heatCount:"ВРЕМЯ ГОЛОСОВАНИЯ")+'<div class="question">'+(ls.mode==="bluff"?"Про "+esc(lname(ls.target))+": ":"")+esc(ls.prompt)+'</div>'+hostOptions(false)+countMarkup()+control("Раскрыть результат")}
 else if(ls.phase==="reveal"){h=flag(ls.mode==="duel"?"ПОБЕДИТЕЛЬ ДУЭЛИ":"ПРАВДА РАСКРЫТА","turq")+'<div class="question">'+esc(ls.prompt)+'</div>'+hostOptions(true)+'<div class="result">'+(ls.mode==="duel"?"НОКАУТ!":"БЛЕФ РАЗОБЛАЧЁН!")+'</div>'+control("Дальше")}
 else if(ls.phase==="summary"){h=flag("ИТОГИ РАУНДА","turq")+'<h1 class="title">Счёт на ринге</h1>'+rosterScores()+'<div class="live-room-actions">'+(ls.canMore?liveButton(ls.mode==="duel"?"Ещё серия дуэлей":"Ещё вопрос","more","blue"):"")+liveButton("Следующий раунд","advance","red")+'</div>'}
 else if(ls.phase==="quiz_board"){h=flag("ФИНАЛ · ВЫБЕРИ ВОПРОС","turq")+board()}
 else if(ls.phase==="quiz_answer"){h=flag("ВОПРОС · "+ls.quiz.value+" ОЧКОВ")+'<div class="question">'+esc(ls.quiz.question)+'</div><div class="quiz-buzz-status">🔔 Кто знает ответ?</div><p class="caption">Нажмите кнопку на телефоне. Первый отвечает вслух.</p>'+quizAttempts()+control("Показать ответ / пропустить")}
 else if(ls.phase==="quiz_speaking"){h=flag("ОТВЕЧАЕТ ИГРОК · "+ls.quiz.value+" ОЧКОВ","turq")+'<div class="question">'+esc(ls.quiz.question)+'</div><div class="quiz-speaker"><span>🥊</span> '+esc(lname(ls.quiz.active))+'</div><p class="caption">Ответ вслух · ведущий выбирает результат</p><div class="quiz-judge"><button class="bigbtn quiz-ok" data-judge="correct">✓ Верно · +'+ls.quiz.value+'</button><button class="bigbtn red" data-judge="wrong">✕ Неверно · −'+ls.quiz.value+'</button></div>'+quizAttempts()}
 else if(ls.phase==="quiz_reveal"){h=flag("ПРАВИЛЬНЫЙ ОТВЕТ","turq")+'<div class="question">'+esc(ls.quiz.question)+'</div><div class="quiz-answer">'+esc(ls.reveal.answer)+'</div>'+quizAttempts()+control("К табло")}
 else if(ls.phase==="end"){h=flag("ФИНАЛЬНЫЙ ГОНГ")+'<h1 class="title">Чемпион вечера!</h1>'+rosterScores()+liveButton("Новая комната","leave","blue")}
 showScene(h,effect);
 document.querySelector("#roundnav").innerHTML=ls.rounds.map((r,i)=>'<div class="roundbtn '+(i===ls.round?"sel":i<ls.round?"done":"")+'"><span>РАУНД '+(i+1)+'</span>'+esc(r.title)+'</div>').join("");
 document.querySelector("#step").textContent=ls.round<0?"Лобби":ls.round>=ls.rounds.length?"Финал":"Раунд "+(ls.round+1)+" — "+r?.title;
}
function submitForm(kind,label,hint=""){return '<form id="liveAnswer" class="live-join" data-kind="'+kind+'"><label class="caption">'+esc(label)+'</label><textarea class="live-input" rows="3" id="liveText" maxlength="300" placeholder="'+esc(hint||"Напиши ответ…")+'" required></textarea><button class="bigbtn red" type="submit">Отправить</button></form>'}
function playerRender(){
 let h="",my=ls.players.find(p=>p.id===ls.me),r=current();
 const top=flag(ls.round<0?"ТЫ В ИГРЕ":ls.round>=ls.rounds.length?"ФИНАЛ":"РАУНД "+(ls.round+1)+" · "+r.title,"turq")+'<div class="live-info">'+esc(my?.name||"")+" · "+(my?.score||0)+' оч.</div>';
 const wait='<div class="live-player-ready">✓ Принято!</div><p class="caption">Твоё действие уже видно на общем экране. Жди ведущего.</p>';
 if(ls.phase==="lobby")h=top+'<h1 class="title">Ты на ринге!</h1><div class="roomcode">'+esc(ls.code)+'</div><div class="caption">Ждём начала игры.</div>';
 else if(ls.phase==="intro")h=top+'<h1 class="title">'+esc(r.title)+'</h1><p class="caption">Смотри на общий экран.</p>';
 else if(ls.phase==="collect"){
  const paired=ls.mode==="duel"&&ls.duelPersonalTotal>0;
  if(ls.mode==="duel"&&!ls.canAct&&!ls.duelPersonalTotal){h=top+'<div class="live-player-ready">Твоя пара снята</div><p class="caption">Жди следующего этапа.</p>'}else h=top+(paired?'<p class="caption">Вопрос '+Math.min(ls.duelPersonalDone+1,ls.duelPersonalTotal)+' / '+ls.duelPersonalTotal+'</p>':'')+(ls.submitted?wait:'<div class="question">'+esc(ls.prompt)+'</div>'+submitForm("answer",ls.mode==="bluff"?"Напиши настоящий ответ о себе":"Придумай смешной вариант"));
 }
 else if(ls.phase==="know_answer")h=top+'<div class="question">'+esc(ls.prompt)+'</div>'+(ls.submitted?wait:submitForm("know_answer",ls.me===ls.target?"Вопрос про тебя! Напиши настоящий ответ":"Угадай ответ или придумай смешную догадку"));
 else if(ls.phase==="know_reveal")h=top+'<div class="question">'+esc(ls.prompt)+'</div><div class="quiz-answer">'+esc(ls.reveal.answer)+'</div><p class="live-player-ready">'+(ls.reveal.accepted.includes(ls.me)?"✓ +100 оч.":ls.me===ls.target?"Это твой ответ!":"Смотри догадки на общем экране.")+'</p>';
 else if(ls.phase==="bluff")h=top+'<div class="question">Про '+esc(lname(ls.target))+': '+esc(ls.prompt)+'</div>'+(ls.me===ls.target?'<div class="live-player-ready">Это твой вопрос!</div><p class="caption">Остальные придумывают блеф.</p>':ls.submitted?wait:submitForm("bluff","Придумай правдоподобный ложный ответ"));
 else if(ls.phase==="vote"){h=top+'<div class="question">'+(ls.mode==="bluff"?"Про "+esc(lname(ls.target))+": ":"")+esc(ls.prompt)+'</div>';if(!ls.canAct)h+='<p class="live-player-ready">Это твой раунд!</p><p class="caption">Пусть остальные голосуют.</p>';else if(ls.submitted)h+=wait;else h+='<div class="answerlist">'+ls.options.map((o,i)=>'<button class="option '+(i%2?"b":"a")+'" data-lvote="'+o.id+'" '+(o.mine?"disabled":"")+'><span class="corner">'+(o.mine?"Твой вариант":"Вариант "+(i+1))+'</span><strong>'+esc(o.text)+'</strong></button>').join("")+'</div><p class="caption">Голосуй только за чужой вариант.</p>'}
 else if(ls.phase==="reveal")h=top+'<h1 class="title">'+(ls.mode==="duel"?"Нокаут!":"Правда раскрыта!")+'</h1><div class="points">+'+(ls.reveal.gains[ls.me]||0)+'</div><p class="caption">Результаты на общем экране.</p>';
 else if(ls.phase==="summary")h=top+'<h1 class="title">Итоги раунда</h1>'+rosterScores();
 else if(ls.phase==="quiz_board")h=top+'<h1 class="title">Выбор вопроса</h1><p class="caption">Ведущий выбирает категорию.</p>';
 else if(ls.phase==="quiz_answer"){const tried=ls.quiz.attempts?.some(a=>a.player===ls.me);h=top+'<div class="question">'+esc(ls.quiz.question)+'</div>'+(tried?'<div class="live-player-ready">Ты уже ответил(а)</div><p class="caption">Теперь шанс у остальных.</p>':'<button class="quiz-buzzer" data-lact="buzz">🔔<strong>ЗНАЮ ОТВЕТ!</strong><small>Нажми первым</small></button>')}
 else if(ls.phase==="quiz_speaking")h=top+'<div class="question">'+esc(ls.quiz.question)+'</div><div class="quiz-speaker">'+(ls.quiz.active===ls.me?"ТВОЙ ХОД!":esc(lname(ls.quiz.active))+" отвечает")+'</div><p class="caption">'+(ls.quiz.active===ls.me?"Ответь вслух.":"Жди решения ведущего.")+'</p>';
 else if(ls.phase==="quiz_reveal"){const attempt=ls.quiz.attempts?.find(a=>a.player===ls.me);h=top+'<div class="question">'+esc(ls.quiz.question)+'</div><div class="quiz-answer">'+esc(ls.reveal.answer)+'</div>'+(attempt?'<div class="points">'+(attempt.delta>0?"+":"")+attempt.delta+'</div>':'<p class="caption">Следующий вопрос на общем экране.</p>')}
 else if(ls.phase==="end")h=top+'<h1 class="title">Чемпион вечера!</h1>'+rosterScores()+liveButton("Выйти","leave","blue");
 showScene(h,"");
}
function renderState(){
 if(!ls){renderRoomStart();return}if(newRoomButton)newRoomButton.hidden=false;if(manageButton)manageButton.hidden=false;if(recoveryButton)recoveryButton.hidden=false;connection.textContent="● "+ls.code;connection.className="live-connection";
 const different=lastStep!==ls.step;const newEvents=ls.host&&lastStep!==null?ls.events.filter(e=>e.seq>seen):[];
 if(ls.host){syncMusic(ls.phase);const sig=JSON.stringify([ls.step,ls.phase,ls.players.map(p=>p.id),["quiz_reveal","know_reveal"].includes(ls.phase)?ls.reveal?.accepted:[],ls.phase==="lobby"?0:ls.phase==="summary"||ls.phase==="end"?ls.players.map(x=>x.score):[]]);
  if(sig!==lastRender){if(different&&ls.phase!=="lobby")sfx(ls.phase==="quiz_speaking"?"buzz":"stage");hostRender(different&&["reveal","quiz_reveal","know_reveal"].includes(ls.phase)?"hit":different&&["intro","quiz_speaking"].includes(ls.phase)?"bell":different&&ls.phase==="end"?"win":"");lastRender=sig}
  activityRefresh(newEvents);seen=ls.seq;
 }else{const sig=JSON.stringify([ls.step,ls.submitted,ls.canAct,ls.duelTask,ls.myVote,["quiz_reveal","know_reveal"].includes(ls.phase)?ls.reveal.accepted:[],ls.phase==="end"||ls.phase==="summary"?ls.players:[]]);
  if(sig!==lastRender){playerRender();lastRender=sig}
 }
 lastStep=ls.step;
}
async function request(action,extra={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);try{const r=await fetch("/api/live",{signal:controller.signal,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,token:sess?.token,code:sess?.code,step:ls?.step,...extra})});const d=await r.json();if(!r.ok)throw Error(d.error||"Ошибка связи");return d;}finally{clearTimeout(timeout)}
}
async function action(act,extra={}){
 if(working){if(act==="quiz_buzz"||act==="quiz_judge"){const step=ls?.step;setTimeout(()=>{if(ls?.step===step)action(act,extra)},50)}else setTimeout(()=>action(act,extra),80);return}working=true;message("");
 try{const d=await request(act,extra);ls=d.state;if(d.token){sess={token:d.token,code:ls.code};saveSession(sess)}renderState();if(!timer)timer=setInterval(poll,hostMode?650:1050)}
 catch(e){message(e.message);mainScene.querySelectorAll("[data-judge],[data-lact=buzz]").forEach(t=>t.disabled=false)}finally{working=false}
}
async function poll(){
 if(working||!sess)return;working=true;
 try{const d=await request("state");ls=d.state;if(failures)message("");failures=0;renderState()}
 catch(e){
  if(["Нет доступа к комнате.","Комната не найдена.","Это комната старой игры."].includes(e.message)){
   const reason=e.message==="Нет доступа к комнате."?"Ты удалён из комнаты или твой сеанс больше недействителен.":e.message;
   resetSession();message(reason);
  }else{failures++;connection.textContent="● Переподключение…";connection.className="live-connection off";if(!ls)message("Нет связи. Восстановим подключение автоматически.");}
 }finally{working=false}
}
function resetSession(){clearInterval(timer);timer=null;forgetSession(sess);sess=null;ls=null;lastStep=null;lastRender="";seen=0;failures=0;renderRoomStart()}
function leave(){if(ls?.host&&ls.phase!=="end"&&!confirm("Покинуть комнату?"))return;resetSession()}
window.addEventListener("online",poll);window.addEventListener("focus",poll);
mainStage.addEventListener("click",async e=>{
 const t=e.target.closest("button");if(!t||t.disabled)return;
 if(t.dataset.lkick){const player=ls.players.find(p=>p.id===t.dataset.lkick);if(player&&confirm("Удалить игрока "+player.name+" из комнаты?"))action("kick",{player:player.id});return}
 if(t.dataset.lact==="recover-toggle"){const fields=el("recoverFields");fields.hidden=!fields.hidden;el("joinName").required=fields.hidden;return}
 if(t.dataset.lact==="reconnect"){const code=el("joinCode").value.trim().toUpperCase(),recovery=el("recoverCode").value.trim();if(!code||!recovery){message("Введи код комнаты и личный код.");return}action("reconnect",{code,recovery});return}
 if(t.dataset.lvote){action("vote",{choice:t.dataset.lvote});return}
 if(t.dataset.judge){t.disabled=true;action("quiz_judge",{player:ls.quiz.active,correct:t.dataset.judge==="correct"});return}
 if(t.dataset.lact==="buzz"){t.disabled=true;action("quiz_buzz");return}
 if(t.dataset.lquiz){const [category,card]=t.dataset.lquiz.split(",").map(Number);action("choose",{category,card});return}
 if(t.dataset.laward){action("award",{player:t.dataset.laward});return}
 if(t.dataset.lact==="create"){action("create",{pack});return} // use current local editor pack
 if(t.dataset.lact==="copy"){const link=location.origin+"/live?room="+ls.code;try{await navigator.clipboard.writeText(link);message("Ссылка скопирована");setTimeout(()=>message(""),1800)}catch{prompt("Скопируй ссылку",link)}return}
 if(t.dataset.lact==="leave"){leave();return}
 if(t.dataset.lact==="advance"||t.dataset.lact==="more"){if(t.dataset.lact==="advance"&&ls.phase==="know_answer"&&ls.completed<ls.eligible&&!confirm("Не все ответили. Раскрыть настоящий ответ?"))return;if(t.dataset.lact==="advance"&&ls.phase==="collect"&&ls.duelTotal!=null&&ls.duelReady<ls.duelTotal&&!confirm("Не все пары готовы. Пропустить незавершённые дуэли?"))return;action(t.dataset.lact);return}
});
mainStage.addEventListener("submit",e=>{
 if(e.target.id==="liveJoin"){e.preventDefault();if(!el("recoverFields").hidden){el("recoverFields").querySelector("[data-lact=reconnect]").click();return}action("join",{code:el("joinCode").value.trim().toUpperCase(),name:el("joinName").value})}
 else if(e.target.id==="liveAnswer"){e.preventDefault();action(e.target.dataset.kind,{text:el("liveText").value,duelTask:ls.duelTask})}
});
document.querySelector("#editor").addEventListener("click",e=>{if(ls){e.stopImmediatePropagation();message("Набор фиксируется при создании комнаты. Измени вопросы перед новой игрой.")}},true);
if(sess){mainScene.innerHTML='<div class="title">Подключаемся…</div>';poll();timer=setInterval(poll,hostMode?650:1050)}else renderRoomStart();
})();
