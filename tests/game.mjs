import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(query){return {bind(...params){let stmt=sql.prepare(query);return {first:async()=>stmt.get(...params),run:async()=>({meta:{changes:stmt.run(...params).changes}})}}}}};
async function call(action,body={}){let r=await worker.fetch(new Request('https://example.test/api',{method:'POST',body:JSON.stringify({action,...body})}),{DB});const x=await r.json();assert.equal(r.status,200,JSON.stringify(x));return x}
let host=await call('create'),code=host.state.code;let h={code,token:host.token};
let joined=[];for(const name of ['Анатолий','Юля','Тренер']){let x=await call('join',{code,name});joined.push({code,token:x.token,id:x.state.me})}
await call('prompts',{...h,prompts:['Мой факт','','Мой вопрос','','Цель']});
let s=(await call('advance',h)).state;assert.equal(s.phase,'collect');
for(let round=0;round<5;round++){
 if(round!==3){
 for(let i=0;i<joined.length;i++)await call('answer',{...joined[i],a:'Правда '+i,b:'Ложь '+i});
 s=(await call('advance',h)).state;
 }
 assert.equal(s.phase,'vote');let count=0;
 while(s.phase==='vote'){
  const row=JSON.parse(sql.prepare('select data from rooms where code=?').get(code).data), c=row.cards[row.cardIndex];
  for(const p of joined){
   let view=(await call('state',p)).state;
   assert(!('correct' in view.card));
   if(view.canVote){
    const choice=round===3?view.card.options.find(o=>o.id!==p.id).id:c.correct;
    await call('vote',{...p,choice});
   }
  }
  s=(await call('advance',h)).state;assert.equal(s.phase,'reveal');
  s=(await call('advance',h)).state;count++;
 }
 assert.equal(count,3);assert.equal(s.phase,'summary');s=(await call('advance',h)).state;
}
assert.equal(s.phase,'end');assert.equal(s.players[0].score,800);
console.log('PASS: 3 players, all 5 rounds, custom prompts, voting, reveals, score, finish');
let page=await (await worker.fetch(new Request('https://example.test/'),{DB})).text();
let script=page.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(script);console.log('PASS: generated client JS parses');
