import { DatabaseSync } from "node:sqlite";
import { AsyncLocalStorage } from "node:async_hooks";
import { build } from "esbuild";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const root=fileURLToPath(new URL("../",import.meta.url)),work=path.join(root,"work","credit-tests");mkdirSync(work,{recursive:true});
const sql=new DatabaseSync(":memory:");for(const file of readdirSync(path.join(root,"drizzle")).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(path.join(root,"drizzle",file),"utf8"));
const context=new AsyncLocalStorage();
function statement(query,parameters=[]){return{bind:(...values)=>statement(query,values),async all(){return{results:sql.prepare(query).all(...parameters)};},async first(column){const row=sql.prepare(query).get(...parameters);return row?(column?row[column]:row):null;},async run(){return{meta:{changes:Number(sql.prepare(query).run(...parameters).changes)}};},async execute(){return sql.prepare(query).columns().length?this.all():this.run();}};}
const db={prepare:statement,async batch(queries){sql.exec("begin");try{const result=[];for(const q of queries)result.push(await q.execute());sql.exec("commit");return result;}catch(e){sql.exec("rollback");throw e;}}};
// Serialize fixture DB transactions just like D1. Model concurrent independent requests, not concurrent SQLite transactions on a single fixture connection.
let queue=Promise.resolve();const rawBatch=db.batch.bind(db);db.batch=queries=>{const result=queue.then(()=>rawBatch(queries));queue=result.catch(()=>{});return result;};
globalThis.__credits={context,files:new Map(),revision:1,env:{DB:db,STUDIO_CREDITS_ENABLED:"1",BUCKET:{async put(key,bytes){globalThis.__credits.files.set(key,bytes);return{};},async delete(key){globalThis.__credits.files.delete(key);}}},studio:{songs:[{id:"song",audioId:"recording",audioFormat:"mp3",creationSeconds:240,generation:{status:"complete",audioId:"recording"}}]}};
globalThis.__credits.env.BUCKET.get=async key=>{const value=globalThis.__credits.files.get(key);return value?{etag:"fixture",json:async()=>JSON.parse(value)}:null;};
const mocks={env:"export const env=globalThis.__credits.env;",access:"export async function studioAccess(){return globalThis.__credits.context.getStore()??{id:null,role:'guest'};}export async function privateWorkspace(){const who=await studioAccess();return who.role==='creator'||who.role==='owner'?who:null;}",store:"export const privateHeaders={'Cache-Control':'private,no-store'};export const maxStudioBytes=1500000;export const audioKey=(owner,id)=>'songs/'+encodeURIComponent(owner)+'/'+id;export async function readStudio(){return {data:globalThis.__credits.studio,revision:globalThis.__credits.revision};}export async function writeStudio(owner,revision,content){if(revision!==globalThis.__credits.revision)return;globalThis.__credits.studio=JSON.parse(content);return{revision:++globalThis.__credits.revision};}",provider:"export const stemFormats={standard:'mp3_44100_128',high:'mp3_44100_192'};export async function stemOutputFormat(){return 'mp3_44100_128';}export const musicModel='music_v2_5';export async function elevenLabsFailureMessage(){return 'Fixture provider unavailable';}export async function elevenLabsRequest(key,path,payload){globalThis.__credits.lastProviderKey=key;return globalThis.__credits.failGeneration?new Response('failed',{status:502}):new Response(new Uint8Array([73,68,51,4,0,0,0,0,0,0,255,251]),{headers:{'Content-Type':'audio/mpeg'}});}",vault:"export async function resolveElevenLabsKey(){return 'personal-fixture-key';}",creator:"export async function reserveCreatorGeneration(){return true;}"};
const plugin={name:"credit-runtime",setup(b){b.onResolve({filter:/cloudflare:workers|studio-access$|studio\/store$|\.\.\/store$|elevenlabs\/provider$|elevenlabs\/vault$|creator-accounts$/},a=>({path:a.path==="cloudflare:workers"?"env":a.path.endsWith("studio-access")?"access":a.path.endsWith("/provider")?"provider":a.path.endsWith("/vault")?"vault":a.path.endsWith("creator-accounts")?"creator":"store",namespace:"fixture"}));b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:mocks[a.path],loader:"js"}));}};
for(const [name,entry]of Object.entries({api:"app/api/studio/credits/route.ts",ledger:"app/credits/account-ledger.ts",production:"app/credits/production.ts",create:"app/api/studio/create/route.ts"}))await build({entryPoints:[path.join(root,entry)],bundle:true,platform:"node",format:"esm",outfile:path.join(work,name+".mjs"),plugins:[plugin]});
const api=await import(pathToFileURL(path.join(work,"api.mjs"))),ledger=await import(pathToFileURL(path.join(work,"ledger.mjs"))),production=await import(pathToFileURL(path.join(work,"production.mjs")));
const creation=await import(pathToFileURL(path.join(work,"create.mjs")));
const owner={id:"owner",role:"owner"},a={id:"creator-a",role:"creator"},b={id:"creator-b",role:"creator"};
for(const who of[a,b])sql.prepare("insert into creator_accounts(id,display_name,created_at)values(?,?,?)").run(who.id,who.id,new Date().toISOString());
const request=(path,body,headers={})=>new Request("https://studio.test"+path,{method:body===undefined?"GET":"POST",headers:{Origin:"https://studio.test","Content-Type":"application/json",...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
const get=(who,path="")=>context.run(who,()=>api.GET(request("/api/studio/credits"+path))),post=(who,input,headers)=>context.run(who,()=>api.POST(request("/api/studio/credits",input,headers)));
const wallet=id=>sql.prepare("select * from credit_accounts where owner=?").get(id);
let checks=0;const check=(value,message)=>{assert(value,message);checks++;};
try{
check((await get(null)).status===401,"anonymous balances blocked");
let data=await(await get(a)).json();check(data.account.balance===0&&data.account.funding==="own","existing creators start with their personal connection and no invented purchased credits");
check((await get(a,"?account="+b.id)).status===403,"another account's allowance is private");
check((await get(a,"?accounts=1")).status===403,"creator account list is owner-only");
check((await post(a,{action:"assign-beta",account:a.id,plan:"pro",confirmed:true,requestId:crypto.randomUUID()})).status===403,"creators cannot grant themselves credits");
check((await post(owner,{action:"assign-beta",account:a.id,plan:"pro",confirmed:true,requestId:crypto.randomUUID()},{Origin:"https://foreign.test"})).status===403,"cross-origin admin changes blocked");
const grant=crypto.randomUUID();check((await post(owner,{action:"assign-beta",account:a.id,plan:"pro",confirmed:true,requestId:grant})).ok,"owner can grant a clearly marked beta allowance");
await post(owner,{action:"assign-beta",account:a.id,plan:"pro",confirmed:true,requestId:grant});check(wallet(a.id).balance===220,"duplicate grant request cannot double-credit an account");
check((await post(a,{action:"funding",funding:"studio"})).status===403,"business processing cannot activate without configured approval");
const env=globalThis.__credits.env;env.STUDIO_MANAGED_PRODUCTION_APPROVED="1";env.STUDIO_MANAGED_ELEVENLABS_KEY="fixture-only-never-sent";
check((await post(a,{action:"funding",funding:"studio"})).ok,"eligible account can choose approved configured Studio-funded processing");
let quote=await(await post(a,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:240}})).json();check(quote.credits===60&&quote.available===220&&quote.enabled,"server computes the exact quote: the premium voice is 15 credits a started minute");
quote=await(await post(a,{action:"quote",route:"/api/studio/stems",input:{songId:"song",mode:"two_stems_v1",duration:1}})).json();check(quote.credits===48&&quote.seconds===240,"uploaded client duration cannot underprice trusted generated audio");
check((await post(a,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:601}})).status===400,"overlong music blocked");
check((await post(a,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:361}})).status===400,"requests over six minutes are blocked before reserving credits");
const longQuote=await(await post(a,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:360}})).json();check(longQuote.credits===90&&longQuote.seconds===360,"six-minute requests keep the same server-owned per-second credit rate");
const autoQuote=await(await post(a,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:"auto",prompt:"An uplifting song"}})).json();check(autoQuote.credits===60&&autoQuote.seconds===210,"description-only Auto quotes the same style-based length as generation, at the same per-second rate");
globalThis.__credits.studio.songs[0].generation.status="incomplete";check((await post(a,{action:"quote",route:"/api/studio/stems",input:{songId:"song",mode:"two_stems_v1"}})).status===422,"unknown duration uploads cannot spend Studio credits");globalThis.__credits.studio.songs[0].generation.status="complete";
let calls=0,release;
const wrapped=production.withProductionUsage(async request=>{calls++;check(production.managedProviderKey(request)==="fixture-only-never-sent","only trusted server wrapper can select business key");return Response.json({ok:true});});
const run=(who,id,accepted,handler=wrapped,extra={})=>context.run(who,()=>handler(request("/api/studio/create",{action:"song",duration:240},{"X-Production-Id":id,...(accepted===null?{}:{"X-Studio-Credits-Accepted":String(accepted)}),...extra})));
check((await run(a,crypto.randomUUID(),null)).status===402&&calls===0,"missing user credit confirmation blocks processing");
const successful=crypto.randomUUID();check((await run(a,successful,60)).ok&&wallet(a.id).balance===160,"successful production charges exactly once");
check((await run(a,successful,60)).status===409&&calls===1&&wallet(a.id).balance===160,"repeated request id cannot regenerate or charge twice");
const failed=production.withProductionUsage(async()=>Response.json({error:"provider unavailable"},{status:502}));check((await run(a,crypto.randomUUID(),60,failed)).status===502&&wallet(a.id).balance===160,"failed jobs refund reserved credits");
const holdId=crypto.randomUUID();await ledger.reserveJob(a.id,"music",240,holdId,60);await ledger.settleJob(b.id,holdId,true);check(wallet(a.id).balance===100,"another account cannot refund or settle a job");await ledger.settleJob(a.id,holdId,true);await ledger.settleJob(a.id,holdId,true);check(wallet(a.id).balance===160,"refund retries never mint credits");
const long=production.withProductionUsage(async()=>{await new Promise(resolve=>{release=resolve;});return Response.json({ok:true});});
sql.prepare("update credit_accounts set balance=1000 where owner=?").run(a.id); // enough credits, so only the running-job limit can stop the third
const pending=run(a,crypto.randomUUID(),60,long);while(!release)await new Promise(resolve=>setTimeout(resolve,1));
await ledger.reserveJob(a.id,"music",240,crypto.randomUUID(),60);
const countBefore=sql.prepare("select count(*) n from production_jobs where owner=?").get(a.id).n;
check((await run(a,crypto.randomUUID(),60)).status===429,"simultaneous job allowance enforced");check(sql.prepare("select count(*) n from production_jobs where owner=?").get(a.id).n===countBefore,"rejected jobs do not reserve credits");
check((await post(owner,{action:"assign-beta",account:a.id,plan:"creator",confirmed:true,requestId:crypto.randomUUID()})).status===409,"active reservations prevent allowance replacement");release();await pending;
for(const row of sql.prepare("select id from production_jobs where owner=? and status='held'").all(a.id))await ledger.settleJob(a.id,row.id,true);
// Concurrent spend attempts against a balance sufficient for only one production.
sql.prepare("update credit_accounts set balance=60 where owner=?").run(a.id);
const results=await Promise.allSettled([ledger.reserveJob(a.id,"music",240,crypto.randomUUID(),60),ledger.reserveJob(a.id,"music",240,crypto.randomUUID(),60)]);
check(results.filter(r=>r.status==="fulfilled").length===1&&wallet(a.id).balance===0,"concurrent requests cannot overspend a wallet");for(const row of sql.prepare("select id from production_jobs where owner=? and status='held'").all(a.id))await ledger.settleJob(a.id,row.id,true);
sql.prepare("update credit_accounts set period_end=? where owner=?").run(Date.now()-1,a.id);check((await run(a,crypto.randomUUID(),60)).status===402,"expired allowance cannot spend");
await ledger.assignBeta(a.id,"creator",owner.id,crypto.randomUUID());
env.STUDIO_MANAGED_MONTHLY_CREDIT_CAP="0";check((await run(a,crypto.randomUUID(),60)).status===429,"owner's global cost cap stops new business processing");delete env.STUDIO_MANAGED_MONTHLY_CREDIT_CAP;
const recovery=crypto.randomUUID();await ledger.reserveJob(a.id,"music",240,recovery,60);check((await post(owner,{action:"resolve-job",account:a.id,jobId:recovery,confirmed:true})).status===409,"running jobs cannot be casually refunded");sql.prepare("update production_jobs set created_at=? where id=?").run(Date.now()-16*60000,recovery);check((await post(owner,{action:"resolve-job",account:a.id,jobId:recovery,confirmed:true})).ok,"owner can recover old interrupted reservations");
await post(b,{action:"funding",funding:"own"});const personal=production.withProductionUsage(async req=>{check(production.managedProviderKey(req)===null,"forged internal header cannot select the business key");return Response.json({ok:true});});
check((await run(b,crypto.randomUUID(),null,personal,{"X-Samadhi-Production-Funding":"studio"})).ok&&wallet(b.id).balance===10,"personal provider usage never deducts Studio credits (only the 10 free trial credits are there)");
data=await(await get(b)).json();check(data.jobs.length===1&&data.jobs.every(j=>j.funding==="own")&&!JSON.stringify(data).includes(a.id),"usage history is isolated by creator");
// Actual daily cap and ledger reconciliation, including allowance replacement.
await ledger.assignBeta(a.id,"creator",owner.id,crypto.randomUUID());
const currentCount=sql.prepare("select count(*) n from production_jobs where owner=? and created_at>=?").get(a.id,Math.floor(Date.now()/86400000)*86400000).n;
for(let i=currentCount;i<20;i++)sql.prepare("insert into production_jobs values(?,?,?,?,?,?,?,?,?,?)").run(crypto.randomUUID(),a.id,"lyrics","studio",0,3,"complete",Date.now(),Date.now(),wallet(a.id).period_end);
check((await run(a,crypto.randomUUID(),60)).status===429,"daily plan limit blocks additional processing even with credits remaining");
check((await post(a,{action:"quote",route:"/api/studio/lyric-sync",input:{songId:"song",audioId:"recording",mode:"align",analysisAsset:"unmeasured"}})).status===422,"unmeasured analysis replacements cannot underprice processing");
const beforeRefresh=wallet(b.id).balance;await ledger.assignBeta(b.id,"creator",owner.id,crypto.randomUUID());
check(wallet(b.id).balance===100&&beforeRefresh===10,"allowance assignment starts a bounded new period");
await ledger.assignBeta(b.id,"pro",owner.id,crypto.randomUUID());
const totalDelta=sql.prepare("select sum(amount) value from credit_ledger where owner=?").get(b.id).value;
check(totalDelta===wallet(b.id).balance,"ledger deltas reconcile after replacing an allowance");
check(data.billingActive===false,"draft subscriptions are never represented as purchased or active");
check((await get(null)).status===401,"privacy remains enforced after all account changes");
await ledger.assignBeta(owner.id,"pro",owner.id,crypto.randomUUID());await ledger.setFunding(owner.id,"studio");
const generationRequest=()=>request("/api/studio/create",{action:"song",title:"Original credit test",prompt:"Uplifting original instrumental",instrumental:true,duration:240},{"X-Production-Id":crypto.randomUUID(),"X-Studio-Credits-Accepted":"60"});
let rendered=await context.run(owner,()=>creation.POST(generationRequest()));
check(rendered.ok&&wallet(owner.id).balance===160,"actual creation route saves output then finalizes the credit reservation");
check(globalThis.__credits.lastProviderKey==="fixture-only-never-sent"&&[...globalThis.__credits.files.keys()].filter(k=>k.startsWith("songs/")).length===1&&[...globalThis.__credits.files.keys()].some(k=>k.startsWith("private/recovery/audio/")),"actual creation route uses only the configured business key and saves one owned recording with a recovery receipt");
globalThis.__credits.failGeneration=true;rendered=await context.run(owner,()=>creation.POST(generationRequest()));
check(rendered.status===502&&wallet(owner.id).balance===160,"actual provider rejection in creation restores credits");
check(globalThis.__credits.studio.songs.some(song=>song.generation?.status==="incomplete"),"failed generation preserves approved writing drafts alongside refunded usage");
env.STUDIO_MANAGED_CONCURRENCY_CAP="0";check((await context.run(owner,()=>creation.POST(generationRequest()))).status===429,"global provider concurrency pause blocks all business jobs");delete env.STUDIO_MANAGED_CONCURRENCY_CAP;
// Music video items (Dec 2026): their own limits, so pictures and clips never block making songs.
{const who="visual-member";sql.prepare("insert or replace into credit_accounts(owner,plan,funding,status,balance,period_start,period_end,last_change) values(?,'creator','studio','active',500,0,?,'')").run(who,Date.now()+86400000);
 for(let i=0;i<3;i++){const held=await ledger.reserveJob(who,"picture",0,crypto.randomUUID(),3);check(held.credits===3,"a scene picture holds 3 credits");}
 let blocked=false;try{await ledger.reserveJob(who,"clip",0,crypto.randomUUID(),20);}catch(e){blocked=e.status===429;}check(blocked,"a fourth running picture or clip waits: three at a time");
 const song=await ledger.reserveJob(who,"music",60,crypto.randomUUID(),15);check(song.credits===15,"running pictures do not block making a song");
 check(sql.prepare("select balance from credit_accounts where owner=?").get(who).balance===500-9-15,"each item took exactly its price");
 let wrong=false;try{await ledger.reserveJob(who,"singing",15,crypto.randomUUID(),60);}catch(e){wrong=e.status===402;}check(wrong,"singing is priced at 6 credits a second");}
// Plans of 2 Dec 2026: a free trial on Studio credits, and members' songs on the Studio voice at 10 credits.
{const fresh={id:"brand-new",role:"creator"};sql.prepare("insert into creator_accounts(id,display_name,created_at)values(?,?,?)").run(fresh.id,fresh.id,new Date().toISOString());
 const first=await(await get(fresh)).json();check(first.account.balance===10&&first.account.funding==="studio"&&first.account.status==="free","a new account gets 10 free trial credits on the Studio's connections");
 await get(fresh);check(sql.prepare("select count(*) n from credit_ledger where owner=? and kind='welcome'").get(fresh.id).n===1&&wallet(fresh.id).balance===10,"the free trial is given once");
 env.FAL_KEY="fixture-fal";
 let studioVoice=await(await post(fresh,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:180}})).json();
 check(studioVoice.operation==="song"&&studioVoice.credits===10&&studioVoice.enabled,"a member's song uses the Studio voice at 10 credits, two takes");
 studioVoice=await(await post(fresh,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:240}})).json();
 check(studioVoice.credits===15&&!studioVoice.enabled,"a longer Studio-voice song is 15 credits, and 10 trial credits are not enough");
 globalThis.__credits.files.set("private/music-engine/"+fresh.id+".json",JSON.stringify({engine:"elevenlabs"}));
 const premium=await(await post(fresh,{action:"quote",route:"/api/studio/create",input:{action:"song",duration:180}})).json();
 check(premium.operation==="music"&&premium.credits===45,"choosing the premium voice prices the song at 15 credits a minute");
 const lyrics=await(await post(fresh,{action:"quote",route:"/api/studio/create",input:{action:"lyric-plan",prompt:"A hopeful song"}})).json();
 check(lyrics.credits===0,"writing lyrics is free");
 delete env.FAL_KEY;}
console.log(JSON.stringify({creditChecks:checks,status:"passed",scope:"real tracked migrations; isolated SQLite, accounts and provider fixtures; no live billing or generation"}));
}finally{sql.close();delete globalThis.__credits;}
