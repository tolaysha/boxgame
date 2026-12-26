import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import mod from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(query){return {bind(...params){let stmt=sql.prepare(query);return {first:async()=>stmt.get(...params),run:async()=>({meta:{changes:stmt.run(...params).changes}})}}}}};
async function call(action,body={},wantOk=true){let r=await mod.fetch(new Request('https://example.test/api/live',{method:'POST',body:JSON.stringify({action,...body})}),{DB});const x=await r.json();if(wantOk)assert.equal(r.status,200,JSON.stringify(x));else assert.equal(r.status,400);return x}
const localPack=JSON.parse(readFileSync(new URL('../worker/question-pack.json',import.meta.url),'utf8'));
assert.equal(localPack.rounds.filter(r=>r.type==='duel').flatMap(r=>r.questions).length,20);
assert.equal(localPack.rounds.find(r=>r.type==='know').questions.length,23);
assert.deepEqual(localPack.categories.map(c=>[c.title,c.cards.length]),[['Бокс',6],['Вьетнам',6],['Школа',6]]);
let host=await call('create'),code=host.state.code;let h={code,token:host.token};
let joined=await Promise.all(['Антон','Ксюша','Макс','Рома'].map(async name=>{let x=await call('join',{code,name});return {code,token:x.token,id:x.state.me,name}}));
let state=(await call('state',h)).state;assert.equal(state.players.length,4);assert.equal(state.events.filter(e=>e.kind==='join').length,4);
let adv=async()=>{state=(await call('advance',h)).state;return state};
let status=async()=>{state=(await call('state',h)).state;return state};
const gamePrompts=new Set();
await adv();assert.equal(state.phase,'intro');
for(let round=0;round<4;round++){
 assert.equal(state.round,round);await adv();
 if(round===1){
  const seen=new Set();assert.equal(state.phase,'know_answer');
  while(state.phase==='know_answer'){
   const target=state.target,real='Настоящий ответ '+target;
   assert(!seen.has(target));seen.add(target);
   assert(state.prompt.includes(joined.find(p=>p.id===target).name));assert(!state.prompt.includes('{name}'));
   assert.equal(state.eligible,4);assert.equal(state.truthReady,false);
   await call('advance',h,false);
   const guessers=joined.filter(p=>p.id!==target),correct=guessers[0],funny=guessers[1];
   for(const p of joined){
    const v=(await call('state',p)).state;
    assert.equal(v.prompt,state.prompt);assert.equal(v.target,target);
    assert.equal(v.reveal,null);assert.equal(v.options,null);
   }
   await Promise.all(joined.map(p=>call('know_answer',{...p,step:state.step,text:p.id===target||p.id===correct.id?real:p.id===funny.id?'Смешная догадка':'Другая догадка'})));
   await status();assert.equal(state.completed,4);assert(state.truthReady);
   assert(!JSON.stringify(state).includes(real));assert(!JSON.stringify(state).includes('Смешная догадка'));
   const before=state.players.find(p=>p.id===correct.id).score;
   await adv();assert.equal(state.phase,'know_reveal');assert.equal(state.reveal.answer,real);
   assert.deepEqual(state.reveal.accepted,[correct.id]);assert.equal(state.reveal.answers[funny.id],'Смешная догадка');assert.equal(state.reveal.answers[target],undefined);
   assert.equal(state.players.find(p=>p.id===correct.id).score,before+100);
   await call('award',{...h,player:target},false);
   state=(await call('award',{...h,player:funny.id})).state;assert(state.reveal.accepted.includes(funny.id));
   state=(await call('award',{...h,player:funny.id})).state;assert(!state.reveal.accepted.includes(funny.id));
   await adv();
  }
  assert.equal(seen.size,4);assert.equal(state.phase,'summary');await adv();continue;
 }
 assert.equal(state.phase,'collect');
 const prompts=new Map();
 await Promise.all(joined.map(async(p,i)=>{
  const v=(await call('state',p)).state;
  if(v.mode==='duel'){assert(v.prompt);assert.equal(state.prompt,'');prompts.set(p.id,v.prompt);}
  await call('answer',{...p,step:state.step,duelTask:v.duelTask,text:'Правда '+round+' '+i})
 }));
 if(state.mode==='duel'){assert.equal(new Set(prompts.values()).size,2);for(const q of new Set(prompts.values()))assert.equal([...prompts.values()].filter(x=>x===q).length,2)}
 await status();assert.equal(state.completed,4);assert.equal(state.completedIds.length,4);
 assert(!JSON.stringify(state).includes('Правда '+round+' 0'));
 assert.equal(state.events.filter(x=>x.step===state.step&&x.kind==='answer').length,4);
 const oldStep=state.step;await adv();
 {
  let heats=0;
  while(state.phase==='vote'){
   assert.equal(state.options.length,2);assert(!gamePrompts.has(state.prompt));gamePrompts.add(state.prompt);
   const actual=JSON.parse(sql.prepare('select data from rooms where code=?').get(code).data);
   for(const o of actual.options)assert.equal(prompts.get(o.owner),state.prompt);
   for(const p of joined){let v=(await call('state',p)).state;if(v.canAct){let o=v.options.find(o=>!o.mine);await call('vote',{...p,step:v.step,choice:o.id});await call('vote',{...p,step:v.step,choice:o.id})}}
   await status();assert.equal(state.completed,2);assert.equal(state.events.filter(x=>x.kind==='vote'&&x.step===state.step).length,2);
   await adv();assert.equal(state.phase,'reveal');assert(state.reveal.winners.length>=1);await adv();heats++;
  }
  assert.equal(heats,2);
 }
 assert.equal(state.phase,'summary');await adv();
}
assert.equal(state.round,4);await adv();assert.equal(state.phase,'quiz_board');
assert.equal(state.quiz.categories.length,3);assert(state.quiz.categories.every(c=>c.cards.length===6));
for(let i=0;i<3;i++)for(let j=0;j<6;j++){
 state=(await call('choose',{...h,category:i,card:j})).state;assert.equal(state.phase,'quiz_answer');
 const real=JSON.parse(sql.prepare('select data from rooms where code=?').get(code).data).pack.categories[i].cards[j].answer;
 const openStep=state.step,value=state.quiz.value;
 assert(!state.reveal);assert.equal(state.quiz.answer,undefined);
 if(i===2&&j===4){await adv();assert.equal(state.phase,'quiz_reveal');assert.equal(state.reveal.answer,real);assert.equal(state.quiz.attempts.length,0);await adv();continue}
 if(i===2&&j===5){
  for(const person of joined){
   assert.equal(state.phase,'quiz_answer');const score=state.players.find(p=>p.id===person.id).score;
   await call('quiz_buzz',{...person,step:state.step});await status();assert.equal(state.quiz.active,person.id);
   state=(await call('quiz_judge',{...h,step:state.step,player:person.id,correct:false})).state;
   assert.equal(state.players.find(p=>p.id===person.id).score,score-value);
  }
  assert.equal(state.phase,'quiz_reveal');assert.equal(state.reveal.accepted.length,0);assert.equal(state.quiz.attempts.length,joined.length);await adv();continue;
 }
 // Concurrent button presses are resolved atomically, and exactly one player is selected.
 await Promise.all(joined.map(p=>call('quiz_buzz',{...p,step:openStep})));
 await status();assert.equal(state.phase,'quiz_speaking');
 const first=joined.find(p=>p.id===state.quiz.active);assert(first);
 const firstScore=state.players.find(x=>x.id===first.id).score,firstStep=state.step;
 assert.equal(state.events.filter(e=>e.kind==='buzz'&&e.step===firstStep).length,1);
 await call('quiz_judge',{...first,step:firstStep,player:first.id,correct:true},false);
 await call('advance',h,false);
 state=(await call('quiz_judge',{...h,step:firstStep,player:first.id,correct:false})).state;
 assert.equal(state.phase,'quiz_answer');assert.equal(state.players.find(x=>x.id===first.id).score,firstScore-value);
 assert.equal(state.quiz.attempts.length,1);
 await call('quiz_judge',{...h,step:firstStep,player:first.id,correct:false},false);
 await call('quiz_buzz',{...first,step:state.step});await status();assert.equal(state.phase,'quiz_answer');
 const next=joined.find(p=>p.id!==first.id),nextScore=state.players.find(p=>p.id===next.id).score;
 await call('quiz_buzz',{...next,step:openStep});await status();assert.equal(state.phase,'quiz_answer'); // stale press
 await call('quiz_buzz',{...next,step:state.step});await status();assert.equal(state.quiz.active,next.id);
 state=(await call('quiz_judge',{...h,step:state.step,player:next.id,correct:true})).state;
 assert.equal(state.phase,'quiz_reveal');assert.equal(state.reveal.answer,real);
 assert.equal(state.players.find(p=>p.id===next.id).score,nextScore+value);
 assert.deepEqual(state.reveal.accepted,[next.id]);
 await adv();
}
assert.equal(state.phase,'end');assert.equal(state.quiz.used.length,18);console.log('PASS: five rounds, personalized questions for every player, hidden truth and guesses, points and corrections, 4 concurrent players, all eighteen quiz cards with atomic buzzer, incorrect penalty and correct award, stale and duplicate protection.');

// Verify unique pair-only prompts with odd and maximum player counts.
for(const total of [3,5,12,20]){
 const created=await call('create'),code=created.state.code,host={code,token:created.token},people=[];
 for(let i=0;i<total;i++){const j=await call('join',{code,name:'Игрок '+i});people.push({code,token:j.token,id:j.state.me})}
 await call('advance',host);let v=(await call('advance',host)).state;
 assert.equal(v.prompt,'');assert.equal(v.duelTotal,Math.ceil(total/2));assert.equal(v.eligible,2*Math.ceil(total/2));
 const prompts=new Map(),answerByTask=new Map();
 for(const player of people){
  let pv=(await call('state',player)).state;assert(pv.prompt);
  while(!pv.submitted){
   const q=pv.prompt,t=pv.duelTask;assert.notEqual(t,null);
   if(!prompts.has(q))prompts.set(q,new Set());prompts.get(q).add(player.id);
   const text='Ответ '+player.id+' на '+q;
   answerByTask.set(t+':'+player.id,text);
   await call('answer',{...player,step:pv.step,duelTask:9999,text:'wrong'},false);
   const before=pv;
   pv=(await call('answer',{...player,step:pv.step,duelTask:t,text})).state;
   const duplicate=(await call('answer',{...player,step:before.step,duelTask:t,text:'duplicate'})).state;
   assert.equal(duplicate.duelTask,pv.duelTask);
  }
 }
 assert.equal(prompts.size,Math.ceil(total/2));for(const members of prompts.values())assert.equal(members.size,2);
 v=(await call('state',host)).state;assert.equal(v.completed,v.eligible);assert.equal(v.duelReady,v.duelTotal);
 assert(!JSON.stringify(v).includes('Ответ '));
 assert.equal(v.events.filter(e=>e.kind==='answer').length,2*Math.ceil(total/2));
 v=(await call('advance',host)).state;
 const revealed=new Set();
 while(v.phase==='vote'){
  assert(!revealed.has(v.prompt));revealed.add(v.prompt);
  const actual=JSON.parse(sql.prepare('select data from rooms where code=?').get(code).data);
  for(const o of actual.options){assert(prompts.get(v.prompt).has(o.owner));assert.equal(o.text,answerByTask.get(actual.heats[actual.heat].id+':'+o.owner))}
  v=(await call('advance',host)).state;
  v=(await call('advance',host)).state;
 }
 assert.equal(revealed.size,Math.ceil(total/2));assert.equal(v.phase,'summary');
 if(total===5){assert(v.canMore);v=(await call('more',host)).state;for(const player of people){const pv=(await call('state',player)).state;assert(!revealed.has(pv.prompt))}}
}
console.log('PASS: different prompt per pair, only two authors per prompt, private assignment, duplicate protection, odd and 20 players; optional next batch does not repeat prompts.');

// A 12-player game needs 18 distinct prompts; all mandatory rounds draw from the shared pool.
const f=await call('create'),fc=f.state.code,fh={code:fc,token:f.token},fp=[];
for(let i=0;i<12;i++){const j=await call('join',{code:fc,name:'Боксёр '+i});fp.push({code:fc,token:j.token,id:j.state.me})}
let v=(await call('advance',fh)).state;
let allPrompts=new Set();
for(let r=0;r<4;r++){
 assert.equal(v.phase,'intro');v=(await call('advance',fh)).state;
 if(r===1){
  while(v.phase==='know_answer'){
   const who=fp.find(p=>p.id===v.target);
   await call('know_answer',{...who,step:v.step,text:'правда'});
   v=(await call('advance',fh)).state;v=(await call('advance',fh)).state;
  }
 }else{
  for(const p of fp){let pv=(await call('state',p)).state;await call('answer',{...p,step:pv.step,duelTask:pv.duelTask,text:'Анонимный ответ'})}
  v=(await call('advance',fh)).state;
  while(v.phase==='vote'){assert(!allPrompts.has(v.prompt));allPrompts.add(v.prompt);v=(await call('advance',fh)).state;v=(await call('advance',fh)).state}
 }
 assert.equal(v.phase,'summary');v=(await call('advance',fh)).state;
}
assert.equal(allPrompts.size,18);
console.log('PASS: 12-player full game uses 18 distinct approved humour prompts, no repeats.');

const livePage=await (await mod.fetch(new Request('https://example.test/live'),{DB})).text();
for(const [,script] of livePage.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
assert(livePage.includes('ЗНАЮ ОТВЕТ!'));assert(!livePage.includes('id="livefeed"'));
console.log('PASS: live UI scripts parse, buzzer present, repeated event feed removed.');
