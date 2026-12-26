import http from 'node:http';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
execFileSync('bash',['scripts/build.sh'],{stdio:'inherit'});
const worker=(await import('../dist/server/index.js')).default;
const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(query){return {bind(...params){const stmt=sqlite.prepare(query);return {first:async()=>stmt.get(...params),run:async()=>({meta:{changes:stmt.run(...params).changes}})}}}}};
const arg=process.argv.indexOf('--port');
const port=Number(process.env.PORT||process.env.SITES_PREVIEW_PORT||(arg>=0?process.argv[arg+1]:3000));
http.createServer(async(req,res)=>{
 try{let body;if(req.method==="POST"){let chunks=[];for await(const chunk of req)chunks.push(chunk);body=Buffer.concat(chunks)}let r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,body,headers:req.headers}),{DB});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){res.statusCode=500;res.end(String(e.message))}
}).listen(port,'0.0.0.0',()=>console.log('Live preview running on '+port));
