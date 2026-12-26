const rounds=[
 {name:"Кто это?",prompt:"Расскажи неожиданный, но реальный факт о себе.",hint:"То, о чём ребята из зала скорее всего не знают.",mode:"author"},
 {name:"Правда или нокаут",prompt:"Напиши один настоящий факт и один выдуманный.",hint:"Оба должны звучать правдоподобно. Не повторяй прошлый факт.",mode:"truth"},
 {name:"Вне ринга",prompt:"Чем бы ты занимался, если бы деньги вообще не имели значения?",hint:"Честно, без необходимости кого-то впечатлять.",mode:"author"},
 {name:"Премия года",prompt:"Кто лучше всех поднимает настроение в зале?",hint:"Голосуй за другого участника.",mode:"award"},
 {name:"Следующий год",prompt:"Какой личной цели ты хочешь достичь в 2027 году?",hint:"Можно не про спорт. Главное, чтобы цель была твоей.",mode:"author"}
];
const nominations=["Кто лучше всех поднимает настроение в зале?","Кто больше всего вдохновляет своим упорством?","С кем ты бы отправился в спонтанное путешествие?"];
const id=()=>crypto.randomUUID().replaceAll("-","");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clean=(x,n=240)=>typeof x==="string"?x.trim().slice(0,n):"";
const fail=m=>{throw new Error(m)};
const startRound=(s,n)=>{s.round=n;s.answers={};s.votes={};s.cards=[];s.cardIndex=0;s.reveal=null;if(n>=rounds.length){s.phase="end";return}if(rounds[n].mode==="award"){s.cards=nominations.map(text=>({text,options:s.players.map(p=>({id:p.id,text:p.name}))}));s.phase="vote"}else s.phase="collect"};
const cardFor=(s)=>s.cards[s.cardIndex];
const nextCard=s=>{s.cardIndex++;s.votes={};s.reveal=null;if(s.cardIndex>=s.cards.length){s.phase="summary";return}s.phase="vote"};
const makeCards=s=>{
 const mode=rounds[s.round].mode;
 s.cards=shuffle(s.players.filter(p=>s.answers[p.id]).map(p=>{
   const a=s.answers[p.id];
   if(mode==="truth"){const correct=id();const choices=shuffle([{id:correct,text:a.a},{id:id(),text:a.b}]);return {owner:p.id,text:"Какой факт про "+p.name+" — правда?",options:choices,correct}}
   return {owner:p.id,text:a.a,options:shuffle(s.players.map(k=>({id:k.id,text:k.name}))),correct:p.id};
 }));
 s.cardIndex=0;s.votes={};s.phase=s.cards.length?"vote":"summary";
};
const canVote=(s,p)=>!!p&&s.phase==="vote"&&(rounds[s.round].mode==="award"||cardFor(s)?.owner!==p.id);
const reveal=s=>{
 const c=cardFor(s); const counts={};for(const val of Object.values(s.votes))counts[val]=(counts[val]||0)+1;
 if(rounds[s.round].mode==="award"){
 const best=Math.max(0,...Object.values(counts));const winners=best?c.options.filter(o=>counts[o.id]===best).map(o=>o.id):[];
 s.reveal={counts,winners,correct:null}; 
 }else{
 const winners=[];for(const p of s.players)if(s.votes[p.id]===c.correct){p.score+=100;winners.push(p.id)}
 s.reveal={counts,correct:c.correct,winners};
 }
 s.phase="reveal";
};
function publicState(s,token){
 const host=token===s.host;const me=s.players.find(p=>p.token===token);if(!host&&!me)fail("Сначала войди в комнату.");
 const c=cardFor(s),mode=rounds[s.round]?.mode;
 return {code:s.code,host,me:me?.id||null,players:s.players.map(({id,name,score})=>({id,name,score})),round:s.round,rounds:rounds.map((r,i)=>({name:r.name,prompt:s.prompts[i]||r.prompt,hint:r.hint,mode:r.mode})),phase:s.phase,answered:Object.keys(s.answers).length,voted:Object.keys(s.votes).length,eligible:s.players.filter(p=>canVote(s,p)).length,submitted:!!(me&&s.answers[me.id]),myVote:me?s.votes[me.id]||null:null,canVote:canVote(s,me),card:c&&(s.phase==="vote"||s.phase==="reveal")?{text:c.text,options:c.options,own:me?.id===c.owner}:null,cardIndex:s.cardIndex,cardTotal:s.cards.length,reveal:s.phase==="reveal"?s.reveal:null,mode};
}
function change(s,action,token,b){
 const host=token===s.host; const p=s.players.find(p=>p.token===token);
 if(action==="join"){
  if(s.phase!=="lobby")fail("Игра уже началась. Попроси ведущего создать новую комнату.");
  if(s.players.length>=20)fail("Комната заполнена.");
  const name=clean(b.name,24);if(!name)fail("Введи имя.");
  if(s.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail("Это имя уже занято.");
  const newP={id:id(),token:id(),name,score:0};s.players.push(newP);return newP.token;
 }
 if(!host&&!p)fail("Нет доступа.");
 if(action==="answer"){
  if(!p||s.phase!=="collect")fail("Приём ответов завершён.");
  const a=clean(b.a),bb=clean(b.b);
  if(!a||rounds[s.round].mode==="truth"&&(!bb||a.toLowerCase()===bb.toLowerCase()))fail("Заполни все поля разными ответами.");
  s.answers[p.id]={a,b:bb};return token;
 }
 if(action==="vote"){
  if(!canVote(s,p))fail("Сейчас голосовать нельзя.");
  const choice=clean(b.choice,40);
  if(!cardFor(s).options.some(o=>o.id===choice)||(rounds[s.round].mode==="award"&&p.id===choice))fail("Выбери допустимый вариант.");
  s.votes[p.id]=choice;return token;
 }
 if(!host)fail("Только ведущий управляет раундами.");
 if(action==="prompts"){if(s.phase!=="lobby")fail("Игра уже началась.");s.prompts=rounds.map((r,i)=>[0,2,4].includes(i)?clean(b.prompts?.[i],250):"");return token;}
 if(action==="kick"){if(s.phase!=="lobby")fail("Игра уже началась.");s.players=s.players.filter(p=>p.id!==b.player);return token;}
 if(action==="advance"){
  if(s.phase==="lobby"){if(s.players.length<2)fail("Нужно минимум два игрока.");startRound(s,0)}
  else if(s.phase==="collect"){if(!Object.keys(s.answers).length)fail("Нужно хотя бы одно сообщение.");makeCards(s)}
  else if(s.phase==="vote")reveal(s);
  else if(s.phase==="reveal")nextCard(s);
  else if(s.phase==="summary")startRound(s,s.round+1);
  else fail("Игра завершена.");
  return token;
 }
 fail("Неизвестное действие.");
}
const json=(obj,status=200)=>Response.json(obj,{status,headers:{"Cache-Control":"no-store"}});
async function api(req,env){
 const db=env.DB;if(!db)fail("Хранилище недоступно.");
 const b=await req.json();const action=b.action;const token=clean(b.token,80);
 if(action==="create"){
  const host=id();for(let i=0;i<6;i++){
    const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n%32]).join("");
    const s={code,host,players:[],round:-1,phase:"lobby",answers:{},votes:{},cards:[],cardIndex:0,reveal:null,prompts:[]};
    const result=await db.prepare("INSERT OR IGNORE INTO rooms (code,data,rev,updated) VALUES (?,?,0,?)").bind(code,JSON.stringify(s),Date.now()).run();
    if(result.meta.changes)return json({token:host,state:publicState(s,host)});
  }fail("Не удалось создать комнату. Попробуй снова.");
 }
 const code=clean(b.code,5).toUpperCase();
 if(!/^[A-Z2-9]{5}$/.test(code))fail("Проверь код комнаты.");
 for(let attempt=0;attempt<8;attempt++){
  const row=await db.prepare("SELECT data,rev FROM rooms WHERE code=?").bind(code).first();if(!row)fail("Комната не найдена.");
  const s=JSON.parse(row.data);
  if(action==="state")return json({state:publicState(s,token)});
  const newToken=change(s,action,token,b);
  const result=await db.prepare("UPDATE rooms SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?").bind(JSON.stringify(s),Date.now(),code,row.rev).run();
  if(result.meta.changes)return json({token:newToken,state:publicState(s,newToken)});
 }
 fail("Много действий одновременно. Попробуй ещё раз.");
}
const html = `<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101212"><title>ВНЕ РИНГА — Boxing Party</title><style>
:root{color-scheme:dark;--bg:#111414;--panel:#1b1e1e;--line:#363c39;--ink:#f7f5ed;--muted:#a7aeaa;--lime:#d6f65c;--red:#ff6b50;--display:Impact,"Arial Black",system-ui,sans-serif;--body:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 75% -15%,#37442b 0%,transparent 46%),var(--bg);color:var(--ink);font-family:var(--body);min-height:100vh}button,input,textarea{font:inherit}button{cursor:pointer}button:disabled{opacity:.45;cursor:not-allowed}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--lime);outline-offset:2px}.shell{max-width:1100px;margin:auto;padding:26px 28px 48px}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-bottom:22px;border-bottom:1px solid var(--line)}.brand{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:900;letter-spacing:.06em}.logo{color:var(--bg);background:var(--lime);width:38px;height:38px;display:grid;place-items:center;font-family:var(--display);font-size:26px;font-weight:900;transform:skew(-5deg)}.topmeta{font-size:12px;color:var(--muted);font-weight:750;letter-spacing:.08em;text-transform:uppercase}.tag{font-size:12px;text-transform:uppercase;font-weight:850;letter-spacing:.14em;color:var(--lime)}.hero{display:grid;grid-template-columns:1.12fr .88fr;gap:52px;align-items:center;padding:65px 0 36px}.hero h1{margin:12px 0 12px;font-family:var(--display);font-size:clamp(72px,11vw,142px);font-weight:950;line-height:.78;letter-spacing:-.055em;text-transform:uppercase}.hero h1 span{color:var(--lime);display:block}.hero p{font-size:18px;color:var(--muted);line-height:1.55;max-width:470px}.tape{height:9px;background:repeating-linear-gradient(-45deg,var(--lime) 0,var(--lime) 13px,transparent 13px,transparent 24px);margin:24px 0 10px;opacity:.8}.panel{background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:26px;box-shadow:0 14px 36px #0003}.panel h2{font-size:25px;margin:0 0 10px;letter-spacing:-.04em}.sub{color:var(--muted);line-height:1.5;font-size:15px;margin:8px 0 16px}.btn{border:none;min-height:52px;padding:14px 22px;border-radius:10px;background:var(--lime);color:#15190d;font-weight:850;font-size:16px;display:inline-flex;align-items:center;justify-content:center;text-align:center;gap:8px;transition:filter .15s,transform .15s}.btn:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px)}.btn.secondary{background:#292e2c;color:var(--ink);border:1px solid var(--line)}.btn.ghost{background:transparent;color:var(--muted);border:1px solid var(--line);min-height:34px;padding:7px 12px;font-size:13px}.btn.full{width:100%}.label{display:block;color:#c5c9c7;font-size:13px;font-weight:750;margin:15px 0 7px}.field{width:100%;padding:14px 15px;background:#101313;border:1px solid #414843;border-radius:10px;color:var(--ink);font-size:17px}.field::placeholder{color:#777f79}.codefield{text-transform:uppercase;letter-spacing:.16em;font-weight:800}.sep{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:12px;margin:22px 0}.sep:before,.sep:after{content:"";height:1px;background:var(--line);flex:1}.roundline{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:20px}.roundtile{border:1px solid var(--line);border-radius:12px;padding:14px 12px;color:var(--muted);font-size:13px;font-weight:700;min-height:64px}.roundtile b{display:block;color:var(--ink);font-size:20px;margin-bottom:6px}.roundtile.active{background:var(--lime);color:#171b11;border-color:var(--lime)}.roundtile.active b{color:#171b11}.roundtile.done{border-color:#71813b;color:#d9e9b8}.grid2{display:grid;grid-template-columns:1.15fr .85fr;gap:18px;margin-top:26px}.heading{font-family:var(--display);font-size:clamp(36px,6vw,72px);letter-spacing:-.045em;line-height:1.0;margin:12px 0 16px;text-transform:uppercase}.bigcode{font-family:var(--display);color:var(--lime);font-size:clamp(65px,10vw,116px);font-weight:900;letter-spacing:.10em;line-height:1.1;margin:6px 0 18px}.roomurl{font-size:13px;word-break:break-all;color:var(--muted);margin-bottom:15px}.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.between{justify-content:space-between}.players{display:grid;gap:9px;margin:17px 0}.person{display:flex;align-items:center;gap:12px;background:#242927;padding:11px;border-radius:10px;font-size:16px;min-width:0}.avatar{width:35px;height:35px;border-radius:50%;background:#3b4630;color:var(--lime);font-weight:900;display:grid;place-items:center;flex:none}.person span:nth-child(2){flex:1;overflow-wrap:anywhere}.person strong{font-variant-numeric:tabular-nums}.footer{margin-top:22px;display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--muted);font-size:13px}.stage{margin-top:28px;text-align:center;padding:38px 28px;min-height:330px;display:flex;flex-direction:column;justify-content:center;align-items:center}.stage .question{font-weight:850;letter-spacing:-.04em;font-size:clamp(26px,5vw,58px);line-height:1.15;max-width:870px;overflow-wrap:anywhere;margin:18px 0 26px}.stage small{font-size:15px;color:var(--muted)}.counter{font-size:clamp(38px,7vw,85px);font-weight:950;color:var(--lime);font-family:var(--display);line-height:1}.progress{height:8px;width:min(100%,420px);background:#303532;border-radius:99px;overflow:hidden;margin:16px 0}.progress i{display:block;background:var(--lime);height:100%;border-radius:99px;transition:width .25s}.controls{display:flex;gap:10px;justify-content:center;margin:18px 0 0;flex-wrap:wrap}.options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;text-align:left;width:100%;max-width:850px;margin:8px auto}.option{border:1px solid var(--line);border-radius:12px;padding:16px;background:#282d2b;color:var(--ink);font-size:18px;font-weight:700;overflow-wrap:anywhere;min-height:62px;display:flex;align-items:center;gap:12px;text-align:left}.option b{color:var(--muted);font-size:12px;margin-left:auto;white-space:nowrap}.option.selected,.option.correct{background:#344223;border-color:var(--lime);color:var(--lime)}.option.correct b{color:var(--lime)}.option.winner{background:#3c3823;border-color:#e5bb55;color:#f7d780}.phone{max-width:560px;margin:24px auto 0}.phone h1{font-size:clamp(28px,6vw,44px);line-height:1.13;letter-spacing:-.04em;overflow-wrap:anywhere}.phone .options{grid-template-columns:1fr}.phone textarea{min-height:105px;resize:vertical}.phone .panel{padding:23px}.muted{color:var(--muted)}.success{color:var(--lime);font-size:21px;font-weight:800;margin:10px 0}.scorelist{max-width:640px;margin:18px auto;width:100%;display:grid;gap:8px;text-align:left}.scorelist .person{padding:14px}.rank{color:var(--muted);font-size:15px;width:24px}.scorelist .person:first-child{border:1px solid var(--lime)}.red{color:var(--red)}.error{color:#ffd0c7;background:#682f29;border:1px solid #a9574b;padding:10px 13px;border-radius:10px;margin:16px 0;font-size:14px;display:none}.error.show{display:block}.settings{margin-top:18px}.settings summary{cursor:pointer;color:var(--muted);font-weight:700;font-size:14px}.settings[open]{padding-bottom:4px}.settings .field{font-size:15px}.caption{font-size:14px;color:var(--muted);margin:6px 0}.sync{display:inline-flex;align-items:center;gap:7px}.sync:before{content:"";width:7px;height:7px;background:var(--lime);border-radius:50%}.sync.off:before{background:var(--red)}.year{font-size:14px;font-weight:850;letter-spacing:.1em;color:var(--lime)}
@media(max-width:700px){.shell{padding:16px 15px 32px}.top{padding-bottom:15px}.hero{display:block;padding:28px 0 18px}.hero h1{font-size:clamp(65px,18vw,122px)}.hero p{font-size:16px;margin-bottom:22px}.panel{padding:19px}.roundline{grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.roundtile{font-size:10px;padding:9px 5px;min-height:55px;line-height:1.2}.roundtile b{font-size:15px}.grid2{grid-template-columns:1fr;gap:12px}.stage{margin-top:16px;padding:26px 15px;min-height:280px}.options{grid-template-columns:1fr}.topmeta{display:none}.stage .question{font-size:30px}.bigcode{font-size:65px}.phone{margin-top:16px}.footer{align-items:flex-start}.footer .btn{white-space:nowrap}}
</style></head><body><main class="shell"><header class="top"><div class="brand"><div class="logo">ВР</div><span>ВНЕ РИНГА</span></div><span class="topmeta">BOXING CLUB  /  NEW YEAR 2027</span><div id="status" class="topmeta"></div></header><div id="error" class="error" role="alert"></div><div id="app"></div><footer class="footer"><span>Хороший бокс начинается с хорошей компании.</span><span class="year">2026 / 27</span></footer></main><script>__CLIENT__</script></body></html>`;
function client(){
const app=document.querySelector("#app"),error=document.querySelector("#error"),status=document.querySelector("#status");
const roundNames=["Кто это?","Правда или нокаут","Вне ринга","Премия года","Следующий год"];
const params=new URLSearchParams(location.search),joinCode=(params.get("join")||"").toUpperCase();
let session=null,state=null,last="",busy=false,timer=null,failCount=0;
const key=joinCode?"vr-player-"+joinCode:"vr-current";
try{session=JSON.parse(sessionStorage.getItem(key)||"null")}catch{}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const err=m=>{error.textContent=m;error.classList.toggle("show",!!m)};
const byId=i=>state.players.find(p=>p.id===i)?.name||"";
const roundsHTML=()=>'<div class="roundline">'+roundNames.map((n,i)=>'<div class="roundtile '+(state?.round===i?'active':state?.round>i?'done':'')+'"><b>'+String(i+1).padStart(2,"0")+'</b>'+n+'</div>').join("")+'</div>';
const person=(p,more="")=>'<div class="person"><span class="avatar">'+esc(p.name.slice(0,1).toUpperCase())+'</span><span>'+esc(p.name)+'</span>'+more+'</div>';
const scoreHTML=()=>'<div class="scorelist">'+[...state.players].sort((a,b)=>b.score-a.score).map((p,i)=>'<div class="person"><span class="rank">'+(i+1)+'</span><span class="avatar">'+esc(p.name.slice(0,1).toUpperCase())+'</span><span style="flex:1;overflow-wrap:anywhere">'+esc(p.name)+'</span><strong>'+p.score+' оч.</strong></div>').join("")+'</div>';
const btn=(text,act,extra="",disabled=false)=>'<button class="btn '+extra+'" data-act="'+act+'" '+(disabled?"disabled":"")+'>'+esc(text)+'</button>';
const progress=(a,b)=>'<div class="counter">'+a+'<span class="muted"> / '+b+'</span></div><div class="progress"><i style="width:'+Math.min(100,b?a/b*100:0)+'%"></i></div>';
function home(){
 status.innerHTML="";
 app.innerHTML='<section class="hero"><div><div class="tag">Новогодний вечер боксёрской команды</div><h1>ВНЕ<span>РИНГА.</span></h1><div class="tape"></div><p>Пять раундов, чтобы узнать друг друга с новой стороны. Здесь побеждают не только сильные, но и внимательные.</p></div><div class="panel"><h2>Начнём?</h2><p class="sub">Создайте комнату на ноутбуке или телевизоре. Остальные подключатся с телефонов.</p>'+btn("Создать комнату","create","full")+'<div class="sep">ИЛИ ВОЙДИ В ИГРУ</div><form id="joinform"><label class="label" for="roomcode">Код комнаты</label><input class="field codefield" id="roomcode" value="'+esc(joinCode)+'" placeholder="ABCDE" maxlength="5" required autocomplete="off"><label class="label" for="name">Твоё имя</label><input class="field" id="name" placeholder="Как тебя зовут?" maxlength="24" required autocomplete="nickname"><div style="height:14px"></div><button class="btn secondary full" type="submit">Присоединиться</button></form></div></section>'+roundsHTML();
}
function header(){status.innerHTML='<span class="sync">Комната '+esc(state.code)+'</span>'; }
function lobby(){
 if(!state.host){
 app.innerHTML='<div class="phone"><div class="panel"><div class="tag">Комната '+esc(state.code)+'</div><h1>Ты в команде!</h1><p class="success">'+esc(byId(state.me))+'</p><p class="sub">Ожидаем начала игры. Можно поговорить с ребятами, пока все подключаются.</p><div class="players">'+state.players.map(p=>person(p,p.id===state.me?'<span class="tag">ты</span>':'')).join("")+'</div><div class="caption">'+state.players.length+' игроков подключились</div></div><div class="controls">'+btn("Выйти","leave","ghost")+'</div></div>';return;
 }
 const url=location.origin+"/?join="+state.code;
 app.innerHTML='<div class="grid2"><div class="panel"><div class="tag">Открытая комната · 2–20 игроков</div><h1 class="heading">Все в сборе?</h1><div class="sub">Откройте игру на телефоне и введите код:</div><div class="bigcode">'+state.code+'</div><div class="roomurl">'+esc(url)+'</div><div class="row">'+btn("Копировать ссылку","copy","secondary")+btn("Полный экран","fullscreen","ghost")+'</div><div class="caption" id="copyinfo"></div></div><div class="panel"><div class="row between"><h2>Участники</h2><span class="tag">'+state.players.length+' / 20</span></div><div class="players">'+(state.players.length?state.players.map(p=>person(p,'<button class="btn ghost" data-kick="'+esc(p.id)+'" aria-label="Убрать участника">×</button>')).join(""):'<p class="sub">Ждём первого игрока…</p>')+'</div>'+btn("Начать игру","advance","full",state.players.length<2)+'<p class="caption">Ведущий управляет игрой. Чтобы самому играть, открой ссылку на другом устройстве.</p><details class="settings" id="settings"><summary>Настроить вопросы</summary><form id="prompts">'+[0,2,4].map(i=>'<label class="label">'+esc(roundNames[i])+'</label><textarea class="field" rows="2" data-prompt="'+i+'">'+esc(state.rounds[i].prompt)+'</textarea>').join("")+'<div style="height:10px"></div><button class="btn secondary full" type="submit">Сохранить вопросы</button></form></details></div></div>'+roundsHTML()+'<div class="controls">'+btn("Покинуть комнату","leave","ghost")+'</div>';
}
function options(votable){
 const c=state.card;if(!c)return "";
 return '<div class="options">'+c.options.map((o,i)=>{
 const isResult=state.phase==="reveal",correct=isResult&&state.reveal.correct===o.id,win=isResult&&state.mode==="award"&&state.reveal.winners.includes(o.id),own=state.me===o.id&&state.mode==="award";
 const cls="option "+(correct?"correct ":win?"winner ":"")+(state.myVote===o.id?"selected ":"");
 const suffix=isResult?'<b>'+ (correct?"ПРАВДА · ":"")+(state.reveal.counts[o.id]||0)+' гол.</b>':state.myVote===o.id?'<b>✓</b>':"";
 return votable&&!isResult?'<button class="'+cls+'" data-vote="'+esc(o.id)+'" '+(own?"disabled":"")+'>'+esc(o.text)+suffix+'</button>':'<div class="'+cls+'">'+esc(o.text)+suffix+'</div>';
 }).join("")+'</div>';
}
function resultNote(){
 if(state.mode==="award"){
  const names=state.reveal.winners.map(byId).join(", ");
  return names?'<div class="success">🏆 '+esc(names)+'</div>':'<p class="sub">Никто не проголосовал.</p>';
 }
 const correct=state.card.options.find(o=>o.id===state.reveal.correct)?.text;
 return '<div class="success">Ответ: '+esc(correct)+'</div><p class="sub">'+(state.host?state.reveal.winners.length+' угадали. +100 очков каждому.':state.myVote===state.reveal.correct?'Угадано! +100 очков.':state.card.own?'Это был твой ответ.':'Не угадано. Ничего страшного!')+'</p>';
}
function hostGame(){
 const r=state.rounds[state.round];let inner="",action="";
 if(state.phase==="end"){inner='<div class="tag">Финальный гонг</div><h1 class="heading">Чемпионы вечера</h1>'+scoreHTML()+'<p class="sub">Поблагодарите друг друга за этот год. С Новым годом!</p>';action=btn("Вернуться на главную","leave");}
 else if(state.phase==="collect"){inner='<div class="tag">Раунд '+(state.round+1)+' · Ответы</div><div class="question">'+esc(r.prompt)+'</div>'+progress(state.answered,state.players.length)+'<small>Участники пишут ответы на телефонах.</small>';action=btn(state.answered===state.players.length?"Все готовы — к голосованию":"Закончить сбор ответов","advance","",!state.answered);}
 else if(state.phase==="vote"){inner='<div class="tag">Раунд '+(state.round+1)+' · '+(state.cardIndex+1)+' из '+state.cardTotal+'</div><div class="question">'+esc(state.card.text)+'</div>'+options(false)+progress(state.voted,state.eligible)+'<small>'+ (state.mode==="author"?"Кто это написал?":state.mode==="truth"?"Где правда?":"Выберите участника.")+'</small>';action=btn("Открыть результаты","advance");}
 else if(state.phase==="reveal"){inner='<div class="tag">Результаты</div><div class="question">'+esc(state.card.text)+'</div>'+options(false)+resultNote();action=btn(state.cardIndex+1===state.cardTotal?"Итоги раунда":"Следующий вопрос","advance");}
 else if(state.phase==="summary"){inner='<div class="tag">Раунд '+(state.round+1)+' завершён</div><h1 class="heading">Итоги раунда</h1>'+scoreHTML();action=btn(state.round===4?"Финальный счёт":"Следующий раунд","advance");}
 app.innerHTML=roundsHTML()+'<section class="panel stage">'+inner+'</section><div class="controls">'+action+btn("Полный экран","fullscreen","ghost")+'</div>';
}
function mobileGame(){
 const r=state.rounds[state.round];let inner="";
 if(state.phase==="end"){inner='<div class="tag">Финал</div><h1>Чемпионы вечера</h1>'+scoreHTML()+'<p class="sub">Спасибо за игру! С Новым годом!</p>'+btn("На главную","leave","secondary full");}
 else if(state.phase==="collect"){
 inner='<div class="tag">Раунд '+(state.round+1)+' · '+esc(r.name)+'</div><h1>'+esc(r.prompt)+'</h1><p class="sub">'+esc(r.hint)+'</p>';
 if(state.submitted)inner+='<div class="success">✓ Ответ принят</div><p class="sub">Ждём, пока ведущий начнёт голосование.</p>';
 else inner+='<form id="answerform"><label class="label" for="a">'+(r.mode==="truth"?"Настоящий факт":"Твой ответ")+'</label><textarea id="a" class="field" maxlength="240" required placeholder="Напиши здесь…"></textarea>'+(r.mode==="truth"?'<label class="label" for="b">Выдуманный факт</label><textarea id="b" class="field" maxlength="240" required placeholder="Напиши правдоподобную выдумку…"></textarea>':'')+'<div style="height:12px"></div><button class="btn full" type="submit">Отправить анонимно</button></form>';
 }
 else if(state.phase==="vote"){inner='<div class="tag">Голосование '+(state.cardIndex+1)+' / '+state.cardTotal+'</div><h1>'+esc(state.card.text)+'</h1>';
 if(!state.canVote)inner+='<div class="success">Это твой вопрос!</div><p class="sub">Пусть остальные попробуют угадать.</p>';
 else inner+='<p class="sub">'+(state.myVote?"Голос принят. Можно изменить до раскрытия.":"Выбери один вариант.")+'</p>'+options(true);}
 else if(state.phase==="reveal"){inner='<div class="tag">Результаты</div><h1>'+esc(state.card.text)+'</h1>'+options(false)+resultNote();}
 else if(state.phase==="summary"){inner='<div class="tag">Раунд завершён</div><h1>Промежуточный счёт</h1>'+scoreHTML()+'<p class="sub">Ждём следующего раунда.</p>';}
 app.innerHTML='<div class="phone"><div class="row between"><span class="caption">'+esc(byId(state.me))+'</span><span class="tag">'+(state.players.find(p=>p.id===state.me)?.score||0)+' очков</span></div><div class="panel">'+inner+'</div>'+roundsHTML()+'</div>';
}
function render(force=false){
 if(!state){home();return}header();
 const sig=state.host?JSON.stringify(state):JSON.stringify([state.phase,state.round,state.cardIndex,state.myVote,state.submitted,state.reveal,state.players,state.rounds]);
 if(!force&&sig===last)return;last=sig;
 const preserve={};for(const el of app.querySelectorAll("textarea,input"))if(el.id||el.dataset.prompt)preserve[el.id||"p"+el.dataset.prompt]=el.value;
 const settingsOpen=app.querySelector("#settings")?.open;
 const active=document.activeElement?.id;
 if(state.phase==="lobby")lobby();else if(state.host)hostGame();else mobileGame();
 if(settingsOpen&&app.querySelector("#settings"))app.querySelector("#settings").open=true;
 for(const el of app.querySelectorAll("textarea,input")){let k=el.id||"p"+el.dataset.prompt;if(k in preserve&&(!force||settingsOpen))el.value=preserve[k]}
 if(active&&document.getElementById(active))document.getElementById(active).focus();
}
async function call(action,extra={}){
 const res=await fetch("/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,code:session?.code,token:session?.token,...extra})});
 const data=await res.json();if(!res.ok)throw Error(data.error||"Ошибка связи");return data;
}
async function execute(action,extra={}){
 if(busy){setTimeout(()=>execute(action,extra),120);return}busy=true;err("");
 try{
 const data=await call(action,extra);state=data.state;
 if(data.token){session={code:state.code,token:data.token};sessionStorage.setItem(key,JSON.stringify(session))}
 render(true);if(!timer)timer=setInterval(poll,1100);
 }catch(e){err(e.message||"Ошибка сети. Попробуй ещё раз.")}finally{busy=false}
}
async function poll(){
 if(busy||!session)return;busy=true;
 try{const data=await call("state");state=data.state;failCount=0;render();header();}
 catch(e){failCount++;if(failCount>=2)status.innerHTML='<span class="sync off">Нет связи</span>';if(!state){session=null;sessionStorage.removeItem(key);home();err(e.message)}}
 finally{busy=false}
}
app.addEventListener("submit",e=>{
 e.preventDefault();if(e.target.id==="joinform"){
 const code=document.querySelector("#roomcode").value.trim().toUpperCase();execute("join",{code,name:document.querySelector("#name").value});
 }else if(e.target.id==="answerform"){execute("answer",{a:document.querySelector("#a").value,b:document.querySelector("#b")?.value||""});}
 else if(e.target.id==="prompts"){const prompts=[];for(const el of app.querySelectorAll("[data-prompt]"))prompts[Number(el.dataset.prompt)]=el.value;execute("prompts",{prompts});}
});
app.addEventListener("click",async e=>{
 const target=e.target.closest("button");if(!target)return;
 if(target.dataset.vote){execute("vote",{choice:target.dataset.vote});return}
 if(target.dataset.kick){execute("kick",{player:target.dataset.kick});return}
 const act=target.dataset.act;
 if(act==="copy"){const url=location.origin+"/?join="+state.code;try{await navigator.clipboard.writeText(url);document.querySelector("#copyinfo").textContent="Ссылка скопирована!"}catch{prompt("Скопируйте ссылку",url)}}
 else if(act==="fullscreen"){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{err("Полноэкранный режим недоступен на этом устройстве.")}}
 else if(act==="leave"){if(state?.host&&state.phase!=="end"&&!confirm("Покинуть управление комнатой?"))return;clearInterval(timer);timer=null;session=null;state=null;last="";sessionStorage.removeItem(key);err("");home();}
 else if(act==="create"||act==="advance")execute(act);
});
if(session){app.innerHTML='<div class="panel stage"><p class="sub">Подключаемся к комнате…</p></div>';poll();timer=setInterval(poll,1100)}else home();
}
const SHOW_HTML = null;
const QUESTION_PACK = null;
const LIVE_MUSIC = null;
const ANSWER_MUSIC = null;
const page=html.replace("__CLIENT__","("+client.toString()+")();");
export default {async fetch(request,env){
 const url=new URL(request.url);
 const path=url.pathname;
 const audioData=path==="/show-music.mp3"?LIVE_MUSIC:path==="/answer-music.mp3"?ANSWER_MUSIC:null;
 if(audioData){return new Response(Uint8Array.from(atob(audioData),c=>c.charCodeAt(0)),{headers:{"Content-Type":"audio/mpeg","Cache-Control":"public, max-age=86400"}})}
 if(path==="/api/live"&&request.method==="POST"){try{return await liveApi(request,env)}catch(e){return json({error:String(e.message||"Ошибка сервера.")},400)}}
 if(path==="/pack.json"&&QUESTION_PACK)return json(QUESTION_PACK);
 if(SHOW_HTML&&(path==="/live"||path==="/show"||(path==="/"&&!url.searchParams.has("join"))))return new Response(SHOW_HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"}});
 if(path==="/api"&&request.method==="POST"){try{return await api(request,env)}catch(e){return json({error:String(e.message||"Ошибка сервера.")},400)}}
 if(path==="/"||path==="/play")return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
 return new Response("Not found",{status:404});
}};
