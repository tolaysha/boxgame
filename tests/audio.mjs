import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
const source=readFileSync(new URL('../worker/live-client.js',import.meta.url),'utf8');
const audio=source.slice(source.indexOf('let music=null'),source.indexOf('const newRoomButton='));
let clock=0,next=0,frames=new Map();
const timeline=new Function('performance','requestAnimationFrame','cancelAnimationFrame',audio+`
return {phaseBed, syncMusic, enable(){music={show:{volume:0},answer:{volume:0}};sound=true}, volumes(){return [music.show.volume,music.answer.volume]}};`)({now:()=>clock},fn=>{frames.set(++next,fn);return next},id=>frames.delete(id));
const advance=ms=>{clock+=ms;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(clock))};
timeline.enable();
timeline.syncMusic('lobby');advance(1000);assert.deepEqual(timeline.volumes(),[.32,0]);
for(const phase of ['collect','know_answer','quiz_answer','bluff']){
 timeline.syncMusic(phase);advance(500);assert(timeline.volumes().every(v=>v>0&&v<.4));
 advance(500);assert.deepEqual(timeline.volumes(),[0,.36]);
 timeline.syncMusic('vote');advance(1000);assert.deepEqual(timeline.volumes(),[.32,0]);
}
timeline.syncMusic('quiz_answer');advance(1000);timeline.syncMusic('quiz_speaking');advance(1000);assert.deepEqual(timeline.volumes(),[0,0]);
timeline.syncMusic('collect');advance(500);timeline.syncMusic('reveal');advance(1000);assert.deepEqual(timeline.volumes(),[.32,0]);
for(const track of ['show-music.mp3','answer-music.mp3']){
 const response=await worker.fetch(new Request('https://test.example/'+track+'?v=9'),{});
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'audio/mpeg');
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(new URL('../worker/assets/'+track,import.meta.url)));
}
console.log('PASS: answer phase crossfades, reveal/vote return, interrupted fade, both exact audio assets served');
