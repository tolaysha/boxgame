import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(query){return {bind(...args){const stmt=sql.prepare(query);return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:stmt.run(...args).changes}})}}}}};
async function call(action,body={},ok=true){const r=await worker.fetch(new Request('https://test.example/api/live',{method:'POST',body:JSON.stringify({action,...body})}),{DB});const result=await r.json();assert.equal(r.status,ok?200:400,JSON.stringify(result));return result}
async function room(n=4){const h=await call('create'),host={code:h.state.code,token:h.token},players=[];for(let i=0;i<n;i++){const j=await call('join',{code:host.code,name:'Игрок '+i});players.push({code:host.code,token:j.token,id:j.state.me})}return {host,players}}
function state(host){return call('state',host).then(r=>r.state)}
function seed(host,fn){const row=sql.prepare('select data from rooms where code=?').get(host.code),s=JSON.parse(row.data);fn(s);sql.prepare('update rooms set data=?,rev=rev+1 where code=?').run(JSON.stringify(s),host.code)}
async function kick(host,p){return (await call('kick',{...host,player:p.id})).state}
{
 const {host,players}=await room(5),p=players[0];
 await call('kick',{...players[1],player:p.id},false);
 const l=await kick(host,players[4]);assert.equal(l.players.length,4);
 await call('state',players[4],false);await call('reconnect',{code:host.code,recovery:players[4].token},false);
 await call('reconnect',{code:host.code,recovery:host.token},false);
 await call('reconnect',{code:host.code,recovery:'wrong'},false);
 await call('advance',host);await call('advance',host);
 let mine=(await call('state',p)).state;await call('answer',{...p,step:mine.step,duelTask:mine.duelTask,text:'Смешной ответ'});
 seed(host,s=>s.players.find(x=>x.id===p.id).score=450);
 const recovered=await call('reconnect',{code:host.code,recovery:p.token});
 assert.equal(recovered.token,p.token);assert.equal(recovered.state.me,p.id);assert.equal(recovered.state.submitted,true);assert.equal(recovered.state.players.find(x=>x.id===p.id).score,450);
 assert.equal(recovered.state.players.length,4);
 const pair=JSON.parse(sql.prepare('select data from rooms where code=?').get(host.code).data).duelAssignments.find(a=>a.pair.includes(p.id));
 const removed=players.find(x=>x.id!==p.id&&pair.pair.includes(x.id));
 let v=await kick(host,removed);assert.equal(v.phase,'collect');assert.equal(v.duelTotal,1);assert.equal(v.eligible,2);
 await call('state',removed,false);
 const orphan=(await call('state',p)).state;assert.equal(orphan.canAct,false);assert.equal(orphan.duelPersonalTotal,0);
 for(const x of players.filter(x=>v.eligibleIds.includes(x.id))){const t=(await call('state',x)).state;await call('answer',{...x,step:t.step,duelTask:t.duelTask,text:'Ответ '+x.id})}
 v=(await call('advance',host)).state;assert.equal(v.phase,'vote');
 const author=players.find(x=>v.options.some(o=>o.id)&&JSON.parse(sql.prepare('select data from rooms where code=?').get(host.code).data).options.some(o=>o.owner===x.id));
 v=await kick(host,author);assert.equal(v.phase,'summary');assert.equal(v.players.length,2);
}
{
 const {host,players}=await room();seed(host,s=>{s.round=1;s.questionIndex=0;s.phase='know_answer';s.targets=players.map(x=>x.id);s.targetIndex=1;s.knowPrompt='Вопрос про Игрок 1';s.answers={};});
 let v=await kick(host,players[0]);assert.equal(v.target,players[1].id);assert.equal(v.targetIndex,0);
 v=await kick(host,players[1]);assert.equal(v.phase,'know_answer');assert.equal(v.target,players[2].id);assert(v.prompt.includes('Игрок 2'));
 v=await kick(host,players[2]);assert.equal(v.target,players[3].id);
 v=await kick(host,players[3]);assert.equal(v.phase,'end');
}
{
 const {host,players}=await room();seed(host,s=>{s.round=4;s.phase='quiz_board'});
 let v=(await call('choose',{...host,category:0,card:0})).state;
 await call('quiz_buzz',{...players[0],step:v.step});
 v=await kick(host,players[0]);assert.equal(v.phase,'quiz_answer');assert.equal(v.quiz.active,null);
 await call('quiz_buzz',{...players[1],step:v.step});
 v=await state(host);v=(await call('quiz_judge',{...host,step:v.step,player:players[1].id,correct:false})).state;
 v=await kick(host,players[1]);assert.equal(v.quiz.attempts.length,0);assert.equal(v.phase,'quiz_answer');
 await call('quiz_buzz',{...players[2],step:v.step});v=await state(host);
 v=(await call('quiz_judge',{...host,step:v.step,player:players[2].id,correct:false})).state;
 v=await kick(host,players[3]);assert.equal(v.phase,'quiz_reveal');
}
console.log('PASS: reconnect preserves identity, score, answer; invalid/removed/host credentials rejected; kick lobby, collecting, current duel, personal question, active quiz buzzer and last player.');
