// Live Boxing Party engine; each room is one CAS-updated database row.
// A room uses a fixed snapshot of the editable question pack.
const liveErr=m=>{throw new Error(m)};
function livePack(p){
 if(p?.rounds?.length===6){const old=p.rounds[1]?.questions||[];const custom=old.filter(q=>!["Самый неожиданный факт обо мне.","Самая странная работа, на которой я когда-либо работал.","Самая нелепая вещь, на которую я потратил деньги.","Кем я мечтал стать в детстве?","Самый безумный поступок в моей жизни.","Какой факт из моей биографии удивил бы всех?"].includes(q));p={...p,rounds:[p.rounds[0],{...QUESTION_PACK.rounds[1],questions:[...custom,...QUESTION_PACK.rounds[1].questions]},p.rounds[3],p.rounds[4],{...p.rounds[5],title:QUESTION_PACK.rounds[4].title}]};}
 if(!p||!Array.isArray(p.rounds)||p.rounds.length!==5||!Array.isArray(p.categories)||p.categories.length!==3)liveErr("Нужны 5 раундов и 3 категории.");
 return {rounds:p.rounds.map((r,i)=>{
  const questions=Array.isArray(r.questions)?r.questions.slice(0,100).map(x=>clean(x,300)).filter(Boolean):[];
  const unique=questions.filter((q,k)=>questions.findIndex(x=>liveNorm(x)===liveNorm(q))===k);
  if(i<4&&!questions.length)liveErr("Добавь вопросы в каждый раунд.");
  return {title:clean(r.title,70)||QUESTION_PACK.rounds[i].title,type:QUESTION_PACK.rounds[i].type,tag:QUESTION_PACK.rounds[i].tag,questions:QUESTION_PACK.rounds[i].type==="duel"?unique:questions};
 }),categories:p.categories.map(c=>{
  if(!Array.isArray(c.cards)||![3,6].includes(c.cards.length)||c.cards.length!==p.categories[0]?.cards?.length)liveErr("В каждой категории должно быть одинаковое количество карточек: 3 или 6.");
  return {title:clean(c.title,70)||"Категория",cards:c.cards.map((v,j)=>{let question=clean(v.question,350),answer=clean(v.answer,250);if(!question||!answer)liveErr("Заполни вопросы и ответы финала.");return {value:(j+1)*100,question,answer}})};
 })};
}
const liveEvt=(s,p,kind,detail=null)=>{s.seq=(s.seq||0)+1;s.events.push({seq:s.seq,player:p?.id||null,name:p?.name||"Ведущий",kind,detail,step:s.step,at:Date.now()});s.events=s.events.slice(-100)};
const liveStep=(s,phase)=>{s.phase=phase;s.step++;s.votes={};s.reveal=null;};
const liveRound=(s,n)=>{
 s.round=n;s.questionIndex=0;s.duelRoundUsed=[];s.knowPrompt=null;s.duelCursor=0;s.duelAssignments=null;s.answers={};s.bluffs={};s.heats=[];s.heat=0;s.targetIndex=0;s.targets=[];s.options=[];s.quizCard=null;s.quizTurn=null;s.reveal=null;
 if(n>=s.pack.rounds.length){liveStep(s,"end");return}
 liveStep(s,"intro");
};
const livePrompt=s=>s.pack.rounds[s.round]?.type==="know"?(s.knowPrompt||""):s.pack.rounds[s.round]?.questions[s.questionIndex%s.pack.rounds[s.round].questions.length]||"";
const liveTarget=s=>s.targets?.[s.targetIndex]||null;
const livePlayer=(s,i)=>s.players.find(p=>p.id===i);
const liveDuelNeed=s=>Math.ceil(s.players.length/2);
const liveDuelDone=h=>h.pair.every(p=>!!h.answers[p]);
// Preferred theme first, followed by the rest of the approved pool.
function liveDuelPool(s){
 const rounds=s.pack.rounds.filter(x=>x.type==="duel");
 const all=[...(s.pack.rounds[s.round]?.type==="duel"?s.pack.rounds[s.round].questions:[]),...rounds.flatMap(r=>r.questions)];
 const unique=new Map();for(const q of all){const k=liveNorm(q);if(!unique.has(k))unique.set(k,q)}
 return [...unique.values()];
}
function liveDuelRemaining(s){
 const roundUsed=new Set(s.duelRoundUsed||[]),used=new Set(s.duelUsed||[]);
 const all=liveDuelPool(s).filter(q=>!roundUsed.has(liveNorm(q)));
 return {fresh:all.filter(q=>!used.has(liveNorm(q))),old:all.filter(q=>used.has(liveNorm(q)))};
}
function liveDuelCanMore(s){
 if(s.players.length<2)return false;
 const upcoming=s.pack.rounds.slice(s.round+1).filter(r=>r.type==="duel").length;
 return liveDuelRemaining(s).fresh.length>=liveDuelNeed(s)*(upcoming+1);
}
function liveDuelCollect(s){
 if(s.players.length<2){liveStep(s,"summary");return}
 const count=liveDuelNeed(s),cursor=s.duelCursor||0;
 const {fresh,old}=liveDuelRemaining(s);
 const questions=[...fresh,...old].slice(0,count);
 if(questions.length<count)liveErr("В наборе нужно "+count+" разных вопросов — по одному на каждую пару.");
 s.duelRoundUsed=[...(s.duelRoundUsed||[]),...questions.map(liveNorm)];
 s.duelUsed=[...new Set([...(s.duelUsed||[]),...questions.map(liveNorm)])];
 let players=shuffle(s.players.map(p=>p.id)),pairs=[];
 for(let i=0;i<players.length-1;i+=2)pairs.push([players[i],players[i+1]]);
 if(players.length%2){
  const extra=players.slice(0,-1).sort((a,b)=>(livePlayer(s,a).extraDuels||0)-(livePlayer(s,b).extraDuels||0))[0];
  livePlayer(s,extra).extraDuels=(livePlayer(s,extra).extraDuels||0)+1;
  pairs.push([players.at(-1),extra]);
 }
 s.duelAssignments=pairs.map((pair,i)=>({id:cursor+i,pair,prompt:questions[i],answers:{}}));
 s.duelCursor=cursor+count;s.answers={};s.heats=[];s.heat=0;liveStep(s,"collect");
}
function liveMakeHeats(s){
 if(s.duelAssignments){
  s.heats=s.duelAssignments.filter(liveDuelDone);
  if(!s.heats.length)liveErr("Дождись двух ответов на один и тот же вопрос.");
 }else{
  // Existing rooms created before paired prompts keep their in-progress state.
  const a=shuffle(s.players.filter(p=>s.answers[p.id]).map(p=>p.id));
  if(a.length<2){liveStep(s,"summary");return}
  s.heats=[];for(let i=0;i<a.length-1;i+=2)s.heats.push([a[i],a[i+1]]);
  if(a.length%2)s.heats.push([a[a.length-1],a[0]]);
 }
 s.heat=0;liveDuelVote(s);
}
function liveDuelVote(s){
 const heat=s.heats[s.heat];if(!heat){liveStep(s,"summary");return}
 const pair=heat.pair||heat,answers=heat.answers||s.answers;
 s.options=shuffle(pair.map(p=>({id:id(),owner:p,text:answers[p]})));liveStep(s,"vote");
}
function liveKnowStart(s){
 const target=liveTarget(s);
 if(!target){liveStep(s,"summary");return}
 const qs=s.pack.rounds[s.round].questions, raw=qs[(s.questionIndex+s.targetIndex)%qs.length];
 const name=livePlayer(s,target).name;
 s.knowPrompt=raw.includes("{name}")?raw.split("{name}").join(name):name+" — "+raw;
 s.answers={};s.options=[];liveStep(s,"know_answer");
}
function liveKnowReveal(s){
 const target=liveTarget(s),answer=s.answers[target];
 if(!answer)liveErr("Дождись настоящего ответа участника.");
 const accepted=[],answers={};
 for(const p of s.players){if(p.id===target||!s.answers[p.id])continue;answers[p.id]=s.answers[p.id];if(liveNorm(s.answers[p.id])===liveNorm(answer)){p.score+=100;accepted.push(p.id)}}
 s.reveal={answer,accepted,value:100,answers,target};s.phase="know_reveal";s.step++;liveEvt(s,null,"reveal");
}
function liveBluffStart(s){
 s.bluffs={};s.options=[];
 if(!liveTarget(s)){liveStep(s,"summary");return}
 liveStep(s,"bluff");
}
function liveBluffVote(s){
 let target=liveTarget(s);s.options=shuffle([{id:id(),owner:target,text:s.answers[target],truth:true},...Object.entries(s.bluffs).map(([owner,text])=>({id:id(),owner,text,truth:false}))]);
 if(s.options.length<2)liveErr("Нужен хотя бы один выдуманный вариант.");
 liveStep(s,"vote");
}
const liveVoter=(s,p)=>!!p&&s.phase==="vote"&&(s.pack.rounds[s.round].type==="duel"?!s.options.some(o=>o.owner===p.id):liveTarget(s)!==p.id);
function liveReveal(s){
 const counts={};for(const v of Object.values(s.votes))counts[v]=(counts[v]||0)+1;
 const type=s.pack.rounds[s.round].type;
 let gains={},winners=[];
 const gain=(pid,score)=>{gains[pid]=(gains[pid]||0)+score;const p=livePlayer(s,pid);if(p)p.score+=score};
 if(type==="duel"){
  const best=Math.max(0,...s.options.map(o=>counts[o.id]||0));winners=best?s.options.filter(o=>counts[o.id]===best).map(o=>o.id):[];
  for(const o of s.options)gain(o.owner,(counts[o.id]||0)*100+(winners.includes(o.id)?100:0));
 }else{
  const truth=s.options.find(o=>o.truth);winners=truth?[truth.id]:[];
  for(const [pid,v] of Object.entries(s.votes)){const o=s.options.find(x=>x.id===v);if(!o)continue;if(o.truth){gain(pid,100);gain(o.owner,25)}else gain(o.owner,75)}
 }
 s.phase="reveal";s.step++;s.reveal={counts,winners,gains};liveEvt(s,null,"reveal");
}
const liveNorm=v=>String(v).toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();
function liveQuizTurn(s){return s.quizTurn??={active:null,attempts:[]}}
function liveQuizReveal(s){
 const c=s.pack.categories[s.quizCard[0]].cards[s.quizCard[1]],turn=liveQuizTurn(s);
 s.reveal={answer:c.answer,value:c.value,accepted:turn.attempts.filter(a=>a.correct).map(a=>a.player),attempts:[...turn.attempts]};
 turn.active=null;s.phase="quiz_reveal";s.step++;liveEvt(s,null,"reveal");
}
function liveView(s,token){
 const host=token===s.host,p=s.players.find(x=>x.token===token);if(!host&&!p)liveErr("Нет доступа к комнате.");
 const mode=s.pack.rounds[s.round]?.type;const playerId=p?.id;
 const collecting=s.phase==="collect"?s.answers:s.phase==="bluff"?s.bluffs:s.phase==="know_answer"?s.answers:{};
 let eligible=s.phase==="vote"?s.players.filter(x=>liveVoter(s,x)).map(x=>x.id):s.phase==="bluff"?s.players.filter(x=>x.id!==liveTarget(s)).map(x=>x.id):["collect","know_answer"].includes(s.phase)?s.players.map(x=>x.id):s.phase==="quiz_answer"?s.players.filter(x=>!(s.quizTurn?.attempts||[]).some(a=>a.player===x.id)).map(x=>x.id):[];
 let completed=s.phase==="vote"?Object.keys(s.votes):Object.keys(collecting);
 let prompt=livePrompt(s),duelTask=null,duelPersonalTotal=0,duelPersonalDone=0,duelReady=null,duelTotal=null,eligibleCount=eligible.length,completedCount=completed.length;
 if(mode==="duel"&&s.duelAssignments){
  if(s.phase==="collect"){
   const assignments=s.duelAssignments;
   eligible=eligible.filter(pid=>assignments.some(x=>x.pair.includes(pid)));
   const mine=assignments.filter(x=>x.pair.includes(playerId));
   const task=mine.find(x=>!x.answers[playerId]);
   duelTask=task?.id??null;duelPersonalTotal=mine.length;duelPersonalDone=mine.filter(x=>x.answers[playerId]).length;
   prompt=host?"":task?.prompt||"";
   completed=eligible.filter(pid=>assignments.filter(x=>x.pair.includes(pid)).every(x=>x.answers[pid]));
   eligibleCount=assignments.length*2;completedCount=assignments.reduce((n,x)=>n+Object.keys(x.answers).length,0);
   duelReady=assignments.filter(liveDuelDone).length;duelTotal=assignments.length;
  }else if(["vote","reveal"].includes(s.phase)){prompt=s.heats[s.heat]?.prompt||prompt;}
 }
 const canMore=s.round<s.pack.rounds.length-1&&s.round>=0&&mode!=="know"&&(mode==="duel"?liveDuelCanMore(s):s.questionIndex+1<s.pack.rounds[s.round].questions.length);
 const card=s.quizCard?s.pack.categories[s.quizCard[0]].cards[s.quizCard[1]]:null;
 const options=["vote","reveal"].includes(s.phase)?s.options.map(o=>({id:o.id,text:o.text,mine:playerId===o.owner,owner:s.phase==="reveal"?o.owner:undefined,truth:s.phase==="reveal"?!!o.truth:undefined})):null;
 return {code:s.code,host,me:playerId||null,players:s.players.map(({id,name,score})=>({id,name,score})),round:s.round,rounds:s.pack.rounds.map(({title,type,tag})=>({title,type,tag})),mode,phase:s.phase,step:s.step,prompt,duelTask,duelPersonalTotal,duelPersonalDone,duelReady,duelTotal,target:liveTarget(s),heat:s.heat,heatCount:s.heats.length,targetIndex:s.targetIndex,targetCount:s.targets?.length||0,eligible:eligibleCount,completed:completedCount,eligibleIds:host?eligible:undefined,completedIds:host?completed:undefined,canAct:eligible.includes(playerId),submitted:completed.includes(playerId),myVote:s.votes[playerId]||null,options,reveal:s.reveal,events:host?s.events:[],seq:s.seq,quiz:{categories:s.pack.categories.map(c=>({title:c.title,cards:c.cards.map(v=>({value:v.value}))})),used:s.used,card:s.quizCard,question:card?.question||null,value:card?.value||0,active:s.quizTurn?.active||null,attempts:s.quizTurn?.attempts||[]},canMore,truthReady:s.phase==="know_answer"?!!s.answers[liveTarget(s)]:null};
}
function liveChange(s,action,token,b){
 let host=token===s.host,p=s.players.find(x=>x.token===token);
 if(action==="reconnect"){
  const recovery=clean(b.recovery,80).toLowerCase();
  const player=s.players.find(x=>x.token===recovery);
  if(!player)liveErr("Код восстановления неверен или игрок удалён.");
  return player.token;
 }
 if(action==="join"){
  if(s.phase!=="lobby")liveErr("Игра уже началась.");
  if(s.players.length>=20)liveErr("Комната заполнена.");
  let name=clean(b.name,24);if(!name)liveErr("Введи имя.");
  if(s.players.some(x=>x.name.toLowerCase()===name.toLowerCase()))liveErr("Это имя уже занято.");
  p={id:id(),token:id(),name,score:0};s.players.push(p);liveEvt(s,p,"join");return p.token;
 }
 if(!host&&!p)liveErr("Нет доступа.");
 if(action==="quiz_buzz"){
  if(!p)liveErr("Только игроки могут нажимать кнопку.");
  // A competing or stale press only returns the latest state; never claims a later question.
  if(s.phase!=="quiz_answer"||Number(b.step)!==s.step)return token;
  const turn=liveQuizTurn(s);
  if(turn.active||turn.attempts.some(a=>a.player===p.id))return token;
  turn.active=p.id;liveStep(s,"quiz_speaking");liveEvt(s,p,"buzz");return token;
 }
 if(["answer","bluff","vote","know_answer"].includes(action)){
  if(!p)liveErr("Ведущий не отвечает.");
  if(Number(b.step)!==s.step)liveErr("Этот этап уже завершён.");
  if(action==="vote"){
   if(!liveVoter(s,p))liveErr("Сейчас нельзя голосовать.");
   const o=s.options.find(o=>o.id===b.choice);if(!o||o.owner===p.id)liveErr("Нельзя голосовать за собственный вариант.");
   if(s.votes[p.id])return token;
   s.votes[p.id]=o.id;liveEvt(s,p,"vote");return token;
  }
  if(action==="answer"&&s.phase!=="collect"||action==="bluff"&&(s.phase!=="bluff"||p.id===liveTarget(s))||action==="know_answer"&&s.phase!=="know_answer")liveErr("Приём ответов закрыт.");
  const content=clean(b.text,300);if(!content)liveErr("Напиши ответ.");
  if(action==="answer"&&s.duelAssignments&&s.pack.rounds[s.round].type==="duel"){
   const task=s.duelAssignments.find(t=>t.id===Number(b.duelTask)&&t.pair.includes(p.id));
   if(!task)liveErr("Это не твой вопрос.");
   if(task.answers[p.id])return token;
   task.answers[p.id]=content;liveEvt(s,p,"answer");return token;
  }
  const target=action==="bluff"?s.bluffs:s.answers;
  if(target[p.id])return token;
  target[p.id]=content;liveEvt(s,p,action==="bluff"?"bluff":"answer");return token;
 }
 if(!host)liveErr("Только ведущий управляет игрой.");
 if(action==="kick"){
  const removed=livePlayer(s,b.player);if(!removed)return token;
  const pid=removed.id,phase=s.phase,mode=s.pack.rounds[s.round]?.type;
  s.players=s.players.filter(x=>x.id!==pid);
  delete s.answers[pid];delete s.bluffs[pid];delete s.votes[pid];
  if(s.quizTurn)s.quizTurn.attempts=s.quizTurn.attempts.filter(a=>a.player!==pid);
  if(phase==="quiz_reveal"&&s.reveal){s.reveal.accepted=s.reveal.accepted.filter(x=>x!==pid);if(s.reveal.attempts)s.reveal.attempts=s.reveal.attempts.filter(a=>a.player!==pid)}
  liveEvt(s,removed,"leave");
  if(phase==="lobby"||phase==="end")return token;
  if(!s.players.length){liveRound(s,s.pack.rounds.length);return token}
  if(mode==="duel"){
   if(s.duelAssignments)s.duelAssignments=s.duelAssignments.filter(a=>!a.pair.includes(pid));
   if(phase==="collect"&&s.duelAssignments&&!s.duelAssignments.length){liveStep(s,"summary");return token}
   if(["vote","reveal"].includes(phase)){
    const oldHeat=s.heat,contains=h=>(h.pair||h).includes(pid);
    const currentRemoved=!s.heats[oldHeat]||contains(s.heats[oldHeat]);
    s.heat=s.heats.slice(0,oldHeat).filter(h=>!contains(h)).length;
    s.heats=s.heats.filter(h=>!contains(h));
    if(currentRemoved)liveDuelVote(s);
   }
  }
  if(mode==="know"||mode==="bluff"){
   const oldTarget=liveTarget(s),oldIndex=s.targetIndex;
   s.targetIndex=s.targets.slice(0,oldIndex).filter(x=>x!==pid).length;
   s.targets=s.targets.filter(x=>x!==pid);
   if(oldTarget===pid&&["know_answer","know_reveal","bluff","vote","reveal"].includes(phase)){
    if(mode==="know")liveKnowStart(s);else liveBluffStart(s);
   }
   else if(phase==="know_reveal"&&s.reveal){delete s.reveal.answers[pid];s.reveal.accepted=s.reveal.accepted.filter(x=>x!==pid)}
   else if(mode==="bluff"&&phase==="vote"){
    const removedOptions=s.options.filter(o=>o.owner===pid).map(o=>o.id);
    s.options=s.options.filter(o=>o.owner!==pid);
    for(const [v,o] of Object.entries(s.votes))if(removedOptions.includes(o))delete s.votes[v];
    if(s.options.length<2){s.targetIndex++;liveBluffStart(s)}else if(removedOptions.length)s.step++;
   }
  }
  if(mode==="quiz"&&["quiz_answer","quiz_speaking"].includes(phase)){
   const turn=liveQuizTurn(s);
   if(turn.active===pid){turn.active=null;if(turn.attempts.length>=s.players.length)liveQuizReveal(s);else liveStep(s,"quiz_answer")}
   else if(phase==="quiz_answer"&&turn.attempts.length>=s.players.length)liveQuizReveal(s);
  }
  return token;
 }
 if(action==="choose"){
  if(s.phase!=="quiz_board")liveErr("Сначала открой табло.");
  let i=Number(b.category),j=Number(b.card);if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||i>2||j<0||j>=s.pack.categories[i].cards.length||s.used.includes(i+":"+j))liveErr("Карточка недоступна.");
  s.quizCard=[i,j];s.quizTurn={active:null,attempts:[]};s.answers={};liveStep(s,"quiz_answer");liveEvt(s,null,"question");return token;
 }
 if(action==="quiz_judge"){
  if(s.phase!=="quiz_speaking"||Number(b.step)!==s.step)liveErr("Этот ответ уже оценён.");
  const turn=liveQuizTurn(s),player=livePlayer(s,turn.active);
  if(!player||b.player!==player.id||typeof b.correct!=="boolean")liveErr("Выбери оценку текущему игроку.");
  const card=s.pack.categories[s.quizCard[0]].cards[s.quizCard[1]],delta=b.correct?card.value:-card.value;
  player.score+=delta;turn.attempts.push({player:player.id,correct:b.correct,delta});turn.active=null;
  liveEvt(s,player,b.correct?"quiz_correct":"quiz_wrong",delta);
  if(b.correct||turn.attempts.length>=s.players.length)liveQuizReveal(s);
  else liveStep(s,"quiz_answer");
  return token;
 }
 if(action==="award"){
  if(s.phase!=="know_reveal")liveErr("Сейчас нельзя изменять очки.");
  let p=livePlayer(s,b.player);if(!p||!s.reveal.answers[p.id])liveErr("Нет ответа.");
  let idx=s.reveal.accepted.indexOf(p.id);
  if(idx>=0){s.reveal.accepted.splice(idx,1);p.score-=s.reveal.value}else{s.reveal.accepted.push(p.id);p.score+=s.reveal.value}
  liveEvt(s,p,"score");return token;
 }
 if(action==="more"){
  if(s.phase!=="summary"||s.round>=s.pack.rounds.length-1||s.pack.rounds[s.round].type==="know")liveErr("Нет следующего вопроса.");
  if(s.pack.rounds[s.round].type==="duel"){if(!liveDuelCanMore(s))liveErr("Оставшиеся вопросы нужны для следующих раундов.");liveDuelCollect(s);liveEvt(s,null,"question");return token}
  if(s.questionIndex+1>=s.pack.rounds[s.round].questions.length)liveErr("Нет следующего вопроса.");
  s.questionIndex++;s.answers={};s.bluffs={};s.targets=[];s.heats=[];s.heat=0;liveStep(s,"collect");liveEvt(s,null,"question");return token;
 }
 if(action==="advance"){
  if(s.phase==="lobby"){if(s.players.length<3)liveErr("Для дуэлей нужно минимум три игрока.");
   if(liveDuelPool(s).length<liveDuelNeed(s))liveErr("Для всех пар нужно минимум "+liveDuelNeed(s)+" разных вопросов в общем наборе смехлыста.");
   liveRound(s,0)}
  else if(s.phase==="intro"){if(s.pack.rounds[s.round].type==="quiz")liveStep(s,"quiz_board");else if(s.pack.rounds[s.round].type==="duel")liveDuelCollect(s);else if(s.pack.rounds[s.round].type==="know"){s.targets=shuffle(s.players.map(p=>p.id));s.targetIndex=0;liveKnowStart(s)}else{s.answers={};liveStep(s,"collect")}}
  else if(s.phase==="collect"){
   if(s.pack.rounds[s.round].type==="duel")liveMakeHeats(s);else{let ids=Object.keys(s.answers);if(ids.length<2)liveErr("Нужно минимум два ответа.");s.targets=shuffle(ids);s.targetIndex=0;liveBluffStart(s)}
  }
  else if(s.phase==="bluff")liveBluffVote(s);
  else if(s.phase==="vote")liveReveal(s);
  else if(s.phase==="reveal"){if(s.pack.rounds[s.round].type==="duel"){s.heat++;liveDuelVote(s)}else{s.targetIndex++;liveBluffStart(s)}}
  else if(s.phase==="summary")liveRound(s,s.round+1);
  else if(s.phase==="know_answer")liveKnowReveal(s);
  else if(s.phase==="know_reveal"){s.targetIndex++;liveKnowStart(s)}
  else if(s.phase==="quiz_answer")liveQuizReveal(s);
  else if(s.phase==="quiz_speaking")liveErr("Сначала оцени устный ответ.");
  else if(s.phase==="quiz_reveal"){s.used.push(s.quizCard.join(":"));s.quizCard=null;s.quizTurn=null;s.answers={};if(s.used.length===s.pack.categories.reduce((n,c)=>n+c.cards.length,0))liveRound(s,s.pack.rounds.length);else liveStep(s,"quiz_board")}
  else liveErr("Выбери вопрос на табло.");
  liveEvt(s,null,"stage");return token;
 }
 liveErr("Неизвестное действие.");
}
async function liveApi(req,env){
 const db=env.DB;if(!db)liveErr("Хранилище недоступно.");
 const b=await req.json();const action=b.action,token=clean(b.token,80);
 if(action==="create"){
  const pack=livePack(b.pack||QUESTION_PACK),host=id();
  for(let i=0;i<7;i++){
   const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n%32]).join("");
   const s={v:2,code,host,pack,players:[],phase:"lobby",round:-1,step:0,seq:0,events:[],answers:{},bluffs:{},votes:{},heats:[],heat:0,targets:[],targetIndex:0,options:[],used:[],quizCard:null,reveal:null};
   const result=await db.prepare("INSERT OR IGNORE INTO rooms (code,data,rev,updated) VALUES (?,?,0,?)").bind(code,JSON.stringify(s),Date.now()).run();
   if(result.meta.changes)return json({token:host,state:liveView(s,host)});
  }liveErr("Не удалось создать комнату.");
 }
 const code=clean(b.code,5).toUpperCase();if(!/^[A-Z2-9]{5}$/.test(code))liveErr("Проверь код комнаты.");
 for(let i=0;i<12;i++){
  const row=await db.prepare("SELECT data,rev FROM rooms WHERE code=?").bind(code).first();if(!row)liveErr("Комната не найдена.");
  const s=JSON.parse(row.data);if(s.v!==2)liveErr("Это комната старой игры.");
  if(action==="state")return json({state:liveView(s,token)});
  const newToken=liveChange(s,action,token,b);
  const result=await db.prepare("UPDATE rooms SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?").bind(JSON.stringify(s),Date.now(),code,row.rev).run();
  if(result.meta.changes)return json({token:newToken,state:liveView(s,newToken)});
 }
 liveErr("Много действий одновременно. Попробуй снова.");
}
