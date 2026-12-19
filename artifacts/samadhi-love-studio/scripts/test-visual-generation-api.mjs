process.env.STUDIO_RATE_LIMITS="off"; // many offline API calls in one second; speed limits have their own test
import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdirSync,readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {pathToFileURL} from "node:url";
mkdirSync("work/visual-generation-tests",{recursive:true});
const objects=new Map();let serial=0;
const bytes=async value=>typeof value==="string"?new TextEncoder().encode(value):value instanceof ReadableStream?new Uint8Array(await new Response(value).arrayBuffer()):new Uint8Array(value);
const bucket={
  async put(key,value,options={}){
    const data=await bytes(value);
    const old=objects.get(key);
    if(options.onlyIf?.etagDoesNotMatch==="*"&&old||options.onlyIf?.etagMatches&&options.onlyIf.etagMatches!==old?.etag)return null;
    const item={data,etag:String(++serial),httpMetadata:options.httpMetadata??{},customMetadata:options.customMetadata??{},uploaded:new Date()};
    objects.set(key,item);return {...item,key,size:item.data.length};
  },
  async get(key){const item=objects.get(key);return item?{...item,size:item.data.length,body:new Response(item.data).body,text:async()=>new TextDecoder().decode(item.data),arrayBuffer:async()=>item.data.slice().buffer}:null;},
  async head(key){const item=objects.get(key);return item?{...item,key,size:item.data.length}:null;},
  async delete(key){objects.delete(key);},
  async list({prefix,limit=1000}){const all=[...objects].filter(([key])=>key.startsWith(prefix));return{objects:all.slice(0,limit).map(([key,item])=>({...item,key,size:item.data.length})),truncated:all.length>limit};},
};
const state=globalThis.__visual={id:"owner",env:{BUCKET:bucket},key:"fixture-private-key",studio:{songs:[{id:"song",title:"Celestial",audioId:"recording",audioHistory:[]}]}};
globalThis.FixedLengthStream=class {constructor(length){let size=0;const stream=new TransformStream({transform(chunk,c){size+=chunk.length;if(size>length)throw new Error("long stream");c.enqueue(chunk);},flush(){if(size!==length)throw new Error("short stream");}});this.readable=stream.readable;this.writable=stream.writable;}};
const mocks={env:"export const env=globalThis.__visual.env;",access:'export async function privateWorkspace(){return globalThis.__visual.id?{id:globalThis.__visual.id,role:globalThis.__visual.role}:null;}',store:'export const privateHeaders={"Cache-Control":"private,no-store"};export async function readStudio(owner){return {data:owner==="owner"?globalThis.__visual.studio:null};}',vault:'export async function resolveElevenLabsKey(){return globalThis.__visual.key;}'};
await build({entryPoints:["app/api/studio/visual-generation/route.ts"],bundle:true,platform:"node",format:"esm",packages:"external",outfile:"work/visual-generation-tests/api.mjs",plugins:[{name:"visual-runtime",setup(b){b.onResolve({filter:/cloudflare:workers|studio-access$|\/store$|elevenlabs\/vault$/},a=>({path:a.path==="cloudflare:workers"?"env":a.path.endsWith("studio-access")?"access":a.path.endsWith("vault")?"vault":"store",namespace:"fixture"}));b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:mocks[a.path],loader:"js"}));}}]});
const route=await import(pathToFileURL(process.cwd()+"/work/visual-generation-tests/api.mjs"));
const image=new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64"));
let providerPosts=0,providerStatus="pending",postFailure=0,networkFailure=false,downloadFailure=false,tier="pro",mime="image/png",output=image,downloadUrl="https://storage.googleapis.com/generations/provider-id?signature=private";
const requests=[];let lastKey="";
let falPosts=[],falStatus="IN_QUEUE",falPostFailure=0,falNetwork=false,falResultFailure=0;
let claudeAnswers=[],claudeCalls=[];
globalThis.fetch=async(input,options={})=>{
  const url=String(input);requests.push({url,...options});
  if(url==="https://api.anthropic.com/v1/messages"){
    claudeCalls.push({headers:new Headers(options.headers),body:JSON.parse(options.body)});
    const answer=claudeAnswers.shift()??"keep";
    if(answer==="down")return new Response("busy",{status:529});
    return Response.json({content:[{type:"text",text:answer==="redo"?'{"verdict":"redo","problem":"Garbled letters on the wall","fix":"no text or letters anywhere"}':'{"verdict":"keep","problem":"","fix":""}'}]});
  }
  if(url.startsWith("https://queue.fal.run/")){
    assert.equal(new Headers(options.headers).get("Authorization"),"Key fixture-fal-key","only the Studio's fal key is sent to fal");assert.equal(options.redirect,"manual");
    const path=new URL(url).pathname;
    if(options.method==="POST"){falPosts.push({path,body:JSON.parse(options.body)});if(falNetwork)throw new Error("connection lost");if(falPostFailure)return Response.json({detail:"private"},{status:falPostFailure});return Response.json({request_id:"fal-req-"+falPosts.length});}
    if(path.endsWith("/status"))return Response.json({status:falStatus});
    if(falResultFailure)return Response.json({detail:"private"},{status:falResultFailure});
    return Response.json(path.startsWith("/fal-ai/nano-banana/")?{images:[{url:downloadUrl,content_type:mime}],description:""}:{video:{url:downloadUrl,content_type:mime}});
  }
  if(url.includes("user/subscription"))return Response.json({tier});
  if(url.includes("/v1/flows/")){
    lastKey=new Headers(options.headers).get("xi-api-key");assert.ok(["fixture-private-key","fixture-studio-key"].includes(lastKey),"only a known key is ever sent");assert.equal(options.redirect,"manual");
    if(options.method==="POST"){providerPosts++;if(networkFailure)throw new Error("connection lost");if(postFailure)return Response.json({detail:"Never expose this provider payload"},{status:postFailure});return Response.json({id:"provider-id",status:"pending"});}
    const id=new URL(url).pathname.split("/").pop();
    return Response.json(providerStatus==="completed"?{id,status:providerStatus,content_url:downloadUrl,content_mime_type:mime}:providerStatus==="failed"?{id,status:"failed",failure_reason:"moderated",error_message:"private provider detail"}:{id,status:providerStatus});
  }
  assert.equal(url,downloadUrl);assert.equal(options.headers,undefined,"never forward key to signed media URL");assert.equal(options.redirect,"manual");
  if(downloadFailure)return new Response(null,{status:302,headers:{Location:"http://127.0.0.1/private"}});
  return new Response(output,{headers:{"Content-Type":mime,"Content-Length":String(output.length)}});
};
const id=()=>crypto.randomUUID();
const request=(payload,origin="https://studio.test")=>new Request("https://studio.test/api/studio/visual-generation",{method:"POST",headers:{"Content-Type":"application/json",Origin:origin},body:JSON.stringify(payload)});
const create=(requestId=id(),extra={})=>({action:"create",song:"song",source:"recording",id:requestId,mode:"image",format:"vertical",prompt:"A celestial lake under soft gold stars",billingConsent:true,rightsConsent:true,...extra});
const post=payload=>route.POST(request(payload));
const result=async payload=>{const r=await post(payload);assert.equal(r.status,200,JSON.stringify(await r.clone().json()));return r.json();};
const refresh=requestId=>result({action:"refresh",song:"song",id:requestId});
const reset=()=>{objects.clear();requests.length=0;providerPosts=0;providerStatus="pending";postFailure=0;networkFailure=false;downloadFailure=false;tier="pro";mime="image/png";output=image;downloadUrl="https://storage.googleapis.com/generations/provider-id?signature=private";state.id="owner";state.key="fixture-private-key";state.studio.songs[0].audioId="recording";state.studio.songs[0].audioHistory=[];delete state.studio.songs[0].deletedAt;};
let checks=0;const checked=(value,label)=>{assert(value,label);checks++;};

reset();state.id=null;checked((await post(create())).status===401,"anonymous generation denied");state.id="other";checked((await post(create())).status===404,"another account cannot generate on the song");checked((await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).status===404,"another account cannot list jobs");state.id="owner";
checked((await route.POST(request(create(),"https://outside.test"))).status===403,"cross-origin spending denied");
checked((await post(create(id(),{billingConsent:false}))).status===400,"billing approval required");checked((await post(create(id(),{rightsConsent:false}))).status===400,"rights approval required");checked((await post(create("wrong"))).status===400,"malformed request ID rejected");checked((await post(create(id(),{source:"different"}))).status===409,"unavailable recording rejected");checked((await post(create(id(),{prompt:"x".repeat(1501)}))).status===400,"prompt bounded");checked(providerPosts===0,"validation never spends credits");
state.key=null;checked((await post(create())).status===409,"missing connection is actionable");state.key="fixture-private-key";tier="creator";checked((await post(create())).status===402&&providerPosts===0,"known lower plan blocked without paid POST");

reset();const receipt=create();let body=await result(receipt);checked(body.job.status==="pending","real provider receipt saved");const paid=JSON.parse(requests.find(r=>r.method==="POST").body);checked(paid.model_id==="gemini-2.5-flash-image"&&paid.aspect_ratio==="9:16","documented model/ratio contract used");
await result(receipt);checked(providerPosts===1,"retry uses immutable receipt instead of another paid POST");checked((await post({...receipt,prompt:"Another prompt"})).status===409,"same ID cannot change request");
let library=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();checked(library.jobs.length===1&&library.jobs[0].id===receipt.id,"close/reopen can recover job from durable storage");checked(!JSON.stringify(library).includes("fixture-private-key")&&!JSON.stringify(library).includes("provider-id"),"list omits key and provider receipt");
providerStatus="generating";checked((await refresh(receipt.id)).job.status==="generating","running job updates without fake percentage");providerStatus="completed";body=await refresh(receipt.id);checked(body.job.status==="ready"&&body.job.asset===receipt.id,"completed result copied privately");const saved=objects.get("lyric-assets/owner/song/"+receipt.id);checked(saved.customMetadata.kind==="background"&&saved.customMetadata.source==="recording","private asset keeps ownership, kind and source");assert.deepEqual(saved.data,image);checked(!JSON.stringify(body).includes("signature=private"),"signed download URL stays server-only");await refresh(receipt.id);checked(providerPosts===1,"reopening finished media does not regenerate");
library=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();checked(library.images.some(i=>i.id===receipt.id),"generated image available as an animation reference");

reset();const duplicate=create();const simultaneous=await Promise.all([post(duplicate),post(duplicate)]);checked(simultaneous.some(r=>r.status===200)&&simultaneous.every(r=>[200,409].includes(r.status))&&providerPosts===1,"simultaneous duplicate clicks win only one conditional paid-request claim");providerStatus="completed";const copying=await Promise.all([post({action:"refresh",song:"song",id:duplicate.id}),post({action:"refresh",song:"song",id:duplicate.id})]);checked(copying.every(r=>[200,409].includes(r.status))&&objects.has("lyric-assets/owner/song/"+duplicate.id),"simultaneous imports use a conditional lease");

reset();networkFailure=true;const uncertain=create();body=await result(uncertain);checked(body.job.status==="unknown","lost network result marked uncertain");networkFailure=false;await result(uncertain);checked(providerPosts===1,"uncertain billable POST is never retried");body=await result({action:"recover",song:"song",id:uncertain.id,providerId:"provider-id"});checked(body.job.status==="pending"&&providerPosts===1,"manual receipt recovery checks provider without new generation");
reset();postFailure=503;const ambiguous=create();checked((await result(ambiguous)).job.status==="unknown","provider 5xx has conservative charge uncertainty");await result(ambiguous);checked(providerPosts===1,"5xx replay cannot spend again");
reset();postFailure=403;body=await result(create());checked(body.job.status==="failed"&&/permission/i.test(body.job.error),"permission failure gives actionable safe error");checked(!JSON.stringify(body).includes("Never expose"),"raw provider error withheld");

reset();const stale=create();await result(stale);const key="lyric-assets/owner/song/visual-jobs/"+stale.id+".json";await bucket.put(key,JSON.stringify({...JSON.parse(await (await bucket.get(key)).text()),status:"submitting",providerId:undefined,touchedAt:0}));checked((await refresh(stale.id)).job.status==="unknown"&&providerPosts===1,"crashed submit becomes recoverable, not resubmitted");
reset();const importing=create();await result(importing);providerStatus="completed";downloadFailure=true;body=await refresh(importing.id);checked(body.job.status==="pending"&&!body.job.asset,"media redirect never followed; result remains recoverable");checked(!requests.some(r=>r.url.startsWith("http://127")),"no internal network fetch");downloadFailure=false;body=await refresh(importing.id);checked(body.job.status==="ready"&&providerPosts===1,"retry imports without second charge");

reset();const hostile=create();await result(hostile);providerStatus="completed";downloadUrl="http://127.0.0.1/secret";checked((await post({action:"refresh",song:"song",id:hostile.id})).status===502,"non-allowlisted provider URL blocked");checked(requests.every(r=>!r.url.startsWith("http://127")),"blocked URL never fetched");
reset();const invalid=create();await result(invalid);providerStatus="completed";output=new TextEncoder().encode("<html>not an image</html>");body=await refresh(invalid.id);checked(body.job.status==="pending"&&objects.has("lyric-assets/owner/song/"+invalid.id),"unconfirmed paid media bytes are preserved without marking the result ready");

reset();await bucket.put("lyric-assets/other/song/reference",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});checked((await post(create(id(),{mode:"animate",reference:"reference"}))).status===400,"another owner’s image cannot become a reference");await bucket.put("lyric-assets/owner/song/reference",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});const animation=create(id(),{mode:"animate",reference:"reference",format:"square"});await result(animation);const videoPayload=JSON.parse(requests.find(r=>r.method==="POST").body);checked(videoPayload.model_id==="veo-3.1-fast-generate-001"&&videoPayload.duration_secs===4&&videoPayload.generate_audio===false&&videoPayload.aspect_ratio==="16:9","motion contract is short, silent and accurately framed");checked(videoPayload.start_frame.type==="inline_base64"&&videoPayload.start_frame.content_base64===Buffer.from(image).toString("base64"),"owned image passed through documented inline reference");

// Test a genuine authorized synthetic H.264 clip through the private streaming import, not a renamed file.
const ffmpeg=spawnSync("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","lavfi","-i","color=c=navy:s=320x180:r=24:d=4","-an","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart","work/visual-generation-tests/source.mp4"]);
assert.equal(ffmpeg.status,0,ffmpeg.stderr?.toString());output=new Uint8Array(readFileSync("work/visual-generation-tests/source.mp4"));mime="video/mp4";providerStatus="completed";body=await refresh(animation.id);checked(body.job.status==="ready","actual MP4 copied from simulated provider");const clip=objects.get("lyric-assets/owner/song/"+animation.id);assert.deepEqual(clip.data,output);checked(clip.customMetadata.kind==="sourceVideo","clip uses existing video asset kind");
const probe=spawnSync("ffprobe",["-v","error","-show_entries","stream=codec_name,width,height","-show_entries","format=duration","-of","json","work/visual-generation-tests/source.mp4"]);const info=JSON.parse(probe.stdout);checked(info.streams[0].codec_name==="h264"&&Math.abs(Number(info.format.duration)-4)<.1,"fixture is verified H.264, four seconds");
reset();const changed=create();await result(changed);state.studio.songs[0].audioId="new-recording";state.studio.songs[0].audioHistory=[{audioId:"recording"}];providerStatus="completed";body=await refresh(changed.id);checked(body.job.source==="recording","old source remains pinned after replacement");state.studio.songs[0].deletedAt=new Date().toISOString();checked((await post({action:"refresh",song:"song",id:changed.id})).status===404,"deleted song jobs cannot be opened");
// Reference photos of the artist (Dec 2026): sent as the picture model's reference images, owner-only, at most five.
reset();await bucket.put("lyric-assets/owner/song/me-1",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});await bucket.put("lyric-assets/owner/song/me-2",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});
{const withMe=create(id(),{references:["me-1","me-2"],faceConsent:"me"});const r=await result(withMe);checked(r.job.status==="pending"&&!("references" in r.job),"reference photos accepted and kept private");const sent=JSON.parse(requests.filter(x=>x.method==="POST").at(-1).body);checked(Array.isArray(sent.images)&&sent.images.length===2&&sent.images[0].type==="inline_base64"&&sent.images[0].mime_type==="image/png","reference photos sent as the picture model's reference images");
 await result(withMe);checked(providerPosts===1,"retry with the same reference photos is not charged twice");checked((await post({...withMe,references:["me-1"]})).status===409,"same request ID cannot change its reference photos");}
checked((await post(create(id(),{references:["a","b","c","d","e","f"]}))).status===400,"more than five reference photos rejected");
checked((await post(create(id(),{references:["me-1"]}))).status===400&&providerPosts===1,"a photo of a person needs confirmation of whose face it is");
checked((await post(create(id(),{references:["me-1"],faceConsent:"me",prompt:"Two kids play on the beach at sunset"}))).status===400&&providerPosts===1,"photos of real people are refused for scenes about children");
{const quoted=await post(create(id(),{references:["me-1"],faceConsent:"me",prompt:'Candles. The words sung here: "I am a child of light".'}));checked(quoted.status===200,"lyrics in quotes are not mistaken for a story about children");
 const stored=[...objects.entries()].filter(([k])=>k.includes("/visual-jobs/")).map(([,v])=>JSON.parse(new TextDecoder().decode(v.data))).find(j=>j.prompt.includes("child of light"));
 checked(stored.faceConsent==="me"&&!Number.isNaN(Date.parse(stored.consentAt)),"whose face it is, and when, is recorded privately");
 checked(!("faceConsent" in (await quoted.json()).job),"the consent record is not sent back to the page");}checked((await post(create(id(),{references:["me-1","me-1"],faceConsent:"me"}))).status===400,"repeated reference photo rejected");
await bucket.put("lyric-assets/other/song/stranger",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});checked((await post(create(id(),{references:["stranger"],faceConsent:"me"}))).status===400,"another owner's photo cannot be a reference");
{const before=providerPosts;await result(create(id(),{mode:"animate",reference:"me-1",references:["me-2"]}));const sent=JSON.parse(requests.filter(x=>x.method==="POST").at(-1).body);checked(providerPosts===before+1&&!("images" in sent)&&!!sent.start_frame,"moving clips ignore reference photos and use their starting picture");}

// Singing shots (Dec 2026): a photo plus a prepared WAV piece of the song, sent to the lip-sync model only.
reset();await bucket.put("lyric-assets/owner/song/singer",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});
const wav=new Uint8Array(44+22050*2*2);wav.set(new TextEncoder().encode("RIFF"),0);wav.set(new TextEncoder().encode("WAVE"),8);{const v=new DataView(wav.buffer);v.setUint16(22,1,true);v.setUint32(24,22050,true);v.setUint16(34,16,true);v.setUint32(40,22050*2*2,true);}
await bucket.put("lyric-assets/owner/song/chorus-voice",wav,{httpMetadata:{contentType:"audio/wav"},customMetadata:{kind:"lipsync"}});
await bucket.put("lyric-assets/owner/song/wrong-kind",wav,{httpMetadata:{contentType:"audio/wav"},customMetadata:{kind:"reference"}});
const singPrompt="Music video singing (live-stage): Chorus. The singer sings the chorus of this song.";
checked((await post(create(id(),{mode:"sing",faceConsent:"permission",prompt:singPrompt,reference:"singer"}))).status===400,"a singing shot needs its sung audio");
checked((await post(create(id(),{mode:"sing",faceConsent:"permission",prompt:singPrompt,audio:"chorus-voice"}))).status===400,"a singing shot needs a photo");
checked((await post(create(id(),{mode:"sing",faceConsent:"permission",prompt:singPrompt,reference:"singer",audio:"wrong-kind"}))).status===400,"only prepared singing audio is accepted");
{const singing=create(id(),{mode:"sing",faceConsent:"permission",prompt:singPrompt,reference:"singer",audio:"chorus-voice"});const r=await result(singing);checked(r.job.status==="pending"&&r.job.mode==="sing"&&!("audio" in r.job),"singing shot accepted; its audio stays private");
 const sent=JSON.parse(requests.filter(x=>x.method==="POST").at(-1).body);const url=requests.filter(x=>x.method==="POST").at(-1).url;
 checked(sent.model_id==="creatify-aurora-2"&&sent.image?.type==="inline_base64"&&sent.audio?.mime_type==="audio/wav"&&!("prompt" in sent)&&/flows\/video/.test(url),"lip-sync model gets only the photo and the sung audio, on the video endpoint");
 await result(singing);checked(providerPosts===1,"a repeated singing request is not charged twice");checked((await post({...singing,audio:"wrong-kind"})).status===409,"same request ID cannot change its audio");
 providerStatus="failed";const doneSinging=await refresh(singing.id);checked(doneSinging.job.status==="failed"&&!objects.has("lyric-assets/owner/song/chorus-voice"),"once the singing shot is finished, its prepared audio is deleted");providerStatus="pending";}

// Studio credits (Dec 2026): members paying with credits use the Studio's key; credits are held, then kept on success or refunded on failure.
{
  const {DatabaseSync}=await import("node:sqlite");const {readdirSync}=await import("node:fs");
  const sql=new DatabaseSync(":memory:");for(const file of readdirSync("drizzle").filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync("drizzle/"+file,"utf8"));
  const statement=(query,parameters=[])=>({bind:(...values)=>statement(query,values),async all(){return{results:sql.prepare(query).all(...parameters)};},async first(column){const row=sql.prepare(query).get(...parameters);return row?(column?row[column]:row):null;},async run(){return{meta:{changes:sql.prepare(query).run(...parameters).changes}};},async execute(){return{meta:{changes:sql.prepare(query).run(...parameters).changes}};}});
  const db={prepare:statement,async batch(queries){sql.exec("begin");try{const result=[];for(const q of queries)result.push(await q.execute());sql.exec("commit");return result;}catch(e){sql.exec("rollback");throw e;}}};
  Object.assign(state.env,{DB:db,STUDIO_CREDITS_ENABLED:"1",STUDIO_MANAGED_PRODUCTION_APPROVED:"1",STUDIO_MANAGED_ELEVENLABS_KEY:"fixture-studio-key"});
  const wallet=()=>sql.prepare("select balance from credit_accounts where owner='owner'").get()?.balance;
  reset();state.key=null;
  let trial=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();
  checked(trial.credits.funding==="studio"&&wallet()===60&&sql.prepare("select count(*) n from credit_ledger where kind='welcome'").get().n===1,"a new account starts on the Explorer free trial (60 credits, once)");
  await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"));checked(wallet()===60&&sql.prepare("select count(*) n from credit_ledger where kind='welcome'").get().n===1,"the free trial is given only once");
  sql.prepare("delete from credit_ledger").run();sql.prepare("delete from credit_accounts").run();sql.prepare("insert into credit_accounts (owner) values ('owner')").run();
  let lib=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();
  checked(lib.configured===false&&lib.credits.funding==="own","without Studio credits and without a key, nothing is offered");
  sql.prepare("update credit_accounts set plan='creator',funding='studio',status='active',balance=100,period_end=? where owner='owner'").run(Date.now()+86400000);
  lib=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();
  checked(lib.configured===true&&lib.credits.funding==="studio"&&lib.credits.balance===100&&lib.credits.prices.picture===10&&lib.credits.prices.clip===100&&lib.credits.prices.singingPerSecond===20,"members on credits see their balance and the approved prices");
  checked((await post(create(id(),{creditsAccepted:9}))).status===402&&providerPosts===0,"a picture needs the exact 10-credit approval");
  const pic=create(id(),{creditsAccepted:10});let r=await result(pic);
  checked(r.job.status==="pending"&&lastKey==="fixture-studio-key"&&wallet()===90,"credit-paid picture uses the Studio's key and holds 10 credits");
  await result(pic);checked(providerPosts===1&&wallet()===90,"retrying the same request neither posts nor charges again");
  providerStatus="completed";r=await refresh(pic.id);checked(r.job.status==="ready"&&wallet()===90&&sql.prepare("select status from production_jobs where id=?").get(pic.id).status==="complete","a finished picture keeps its credits");
  providerStatus="pending";const bad=create(id(),{creditsAccepted:10});await result(bad);checked(wallet()===80,"second picture held");
  providerStatus="failed";r=await refresh(bad.id);checked(r.job.status==="failed"&&wallet()===90,"a failed picture is refunded");
  postFailure=422;const refused=create(id(),{creditsAccepted:10});r=await result(refused);checked(r.job.status==="failed"&&wallet()===90,"a request ElevenLabs refuses is refunded at once");postFailure=0;
  networkFailure=true;const lost=create(id(),{creditsAccepted:10});r=await result(lost);checked(r.job.status==="unknown"&&wallet()===80,"an uncertain request keeps its credits held until it is resolved");networkFailure=false;
  {const k="lyric-assets/owner/song/visual-jobs/"+lost.id+".json";const rec=JSON.parse(new TextDecoder().decode(objects.get(k).data));rec.createdAt=new Date(Date.now()-31*60*1000).toISOString();await bucket.put(k,JSON.stringify(rec));
   const listed=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();const closed=listed.jobs.find(j=>j.id===lost.id);
   checked(closed.status==="failed"&&/returned/.test(closed.error)&&wallet()===90,"after 30 minutes an unconfirmed credit-paid request is closed and refunded");
   await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"));checked(wallet()===90,"it is refunded only once");
   sql.prepare("update credit_accounts set balance=80 where owner='owner'").run();}
  await bucket.put("lyric-assets/owner/song/me",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});
  sql.prepare("update credit_accounts set balance=50 where owner='owner'").run();
  checked((await post(create(id(),{mode:"animate",reference:"me",prompt:"Slow drift",creditsAccepted:100}))).status===402&&providerPosts===4,"not enough credits for a clip: nothing is sent");
  sql.prepare("update credit_accounts set balance=500 where owner='owner'").run();
  const clip=create(id(),{mode:"animate",reference:"me",prompt:"Slow drift",creditsAccepted:100});providerStatus="pending";await result(clip);checked(wallet()===400,"a moving clip holds 100 credits");
  const half=new Uint8Array(44+22050*2*15);half.set(new TextEncoder().encode("RIFF"),0);half.set(new TextEncoder().encode("WAVE"),8);const v=new DataView(half.buffer);v.setUint16(22,1,true);v.setUint32(24,22050,true);v.setUint16(34,16,true);v.setUint32(40,22050*2*15,true);
  await bucket.put("lyric-assets/owner/song/fifteen",half,{httpMetadata:{contentType:"audio/wav"},customMetadata:{kind:"lipsync"}});
  const singReq=extra=>create(id(),{mode:"sing",faceConsent:"me",prompt:"Music video singing (k): Chorus. sings",reference:"me",audio:"fifteen",...extra});
  checked((await post(singReq({creditsAccepted:200}))).status===402,"singing is priced from the real audio length");
  await result(singReq({creditsAccepted:300}));checked(wallet()===100,"a 15-second singing shot holds 300 credits");
  lib=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();checked(!JSON.stringify(lib).includes("fixture-studio-key"),"the Studio's key is never shown");
  Object.assign(state.env,{STUDIO_CREDITS_ENABLED:"0"});state.key="fixture-private-key";
}

// Smart routing (Dec 2026): fal first for the owner and Studio-credit members, ElevenLabs as the backup.
{
  reset();const clearJobs=()=>{for(const k of [...objects.keys()])if(k.includes("/visual-jobs/"))objects.delete(k);};state.role="owner";state.env.FAL_KEY="fixture-fal-key";falPosts=[];falStatus="IN_QUEUE";falPostFailure=0;falNetwork=false;falResultFailure=0;
  downloadUrl="https://v3b.fal.media/files/picture.png";
  const pic=create();let r=await result(pic);
  checked(r.job.status==="pending"&&falPosts.length===1&&falPosts[0].path==="/fal-ai/nano-banana"&&providerPosts===0,"pictures go to fal first, ElevenLabs is not charged");
  checked(falPosts[0].body.aspect_ratio==="9:16"&&falPosts[0].body.prompt===pic.prompt&&!("image_urls" in falPosts[0].body),"the picture keeps the chosen shape and description");
  await result(pic);checked(falPosts.length===1,"the same request is never sent to fal twice");
  falStatus="IN_PROGRESS";r=await refresh(pic.id);checked(r.job.status==="generating","fal progress is shown");
  falStatus="COMPLETED";r=await refresh(pic.id);checked(r.job.status==="ready"&&objects.has("lyric-assets/owner/song/"+pic.id),"a finished fal picture is saved privately");
  checked(requests.some(q=>q.url==="https://queue.fal.run/fal-ai/nano-banana/requests/fal-req-1/status"),"fal status is read from the model's app");
  checked(!JSON.stringify(r).includes("fal-req")&&!JSON.stringify(r).includes("fal.media"),"fal references stay private");

  clearJobs();falPostFailure=422;const refused=create();r=await result(refused);
  checked(r.job.status==="pending"&&providerPosts===1&&falPosts.length===2,"when fal clearly refuses, the backup (ElevenLabs) makes it");falPostFailure=0;
  downloadUrl="https://storage.googleapis.com/generations/provider-id?signature=private";providerStatus="completed";r=await refresh(refused.id);
  checked(r.job.status==="ready","the backup's result is saved through the ElevenLabs path");providerStatus="pending";

  clearJobs();falNetwork=true;const lost=create();r=await result(lost);
  checked(r.job.status==="unknown"&&providerPosts===1,"if fal may have accepted it, the backup is NOT started (no double charge)");falNetwork=false;

  clearJobs();state.env.STUDIO_VISUAL_ROUTE="image=elevenlabs,fal";const owner=create();await result(owner);
  checked(providerPosts===2&&falPosts.length===3,"the owner's routing setting changes the order without a rebuild");delete state.env.STUDIO_VISUAL_ROUTE;

  await bucket.put("lyric-assets/owner/song/face",image,{httpMetadata:{contentType:"image/png"},customMetadata:{kind:"background"}});
  clearJobs();await result(create(id(),{references:["face"],faceConsent:"me"}));const withPhotos=falPosts.at(-1);
  checked(withPhotos.path==="/fal-ai/nano-banana/edit"&&withPhotos.body.image_urls.length===1&&withPhotos.body.image_urls[0].startsWith("data:image/png;base64,"),"photos of the artist go to the photo-keeping picture model");

  downloadUrl="https://v3b.fal.media/files/clip.mp4";mime="video/mp4";output=new Uint8Array([0,0,0,24,...new TextEncoder().encode("ftypisom"),0,0,0,0]);
  clearJobs();const clip=create(id(),{mode:"animate",reference:"face",prompt:"Slow drift"});await result(clip);const anim=falPosts.at(-1);
  checked(anim.path==="/fal-ai/kling-video/v2.5-turbo/pro/image-to-video"&&anim.body.image_url.startsWith("data:image/png;base64,")&&anim.body.duration==="5","moving clips use Kling on fal with the chosen picture");
  falStatus="COMPLETED";r=await refresh(clip.id);
  checked(r.job.status==="ready"&&requests.some(q=>q.url.includes("/fal-ai/kling-video/requests/")),"a finished fal clip is saved, checked under its app");
  clearJobs();await result(create(id(),{mode:"video",prompt:"Stars over the sea",format:"wide"}));
  checked(falPosts.at(-1).path==="/fal-ai/kling-video/v2.5-turbo/pro/text-to-video"&&falPosts.at(-1).body.aspect_ratio==="16:9","short videos use Kling text-to-video in the chosen shape");

  clearJobs();falStatus="COMPLETED";falResultFailure=422;mime="image/png";output=image;const blocked=create();await result(blocked);r=await refresh(blocked.id);
  checked(r.job.status==="failed","a result fal refuses to give is marked failed (so credits can be returned)");falResultFailure=0;

  clearJobs();downloadUrl="https://evil.example/files/x.png";falStatus="COMPLETED";const odd=create();await result(odd);r=await refresh(odd.id);
  checked(r.job.status==="failed"&&!requests.some(q=>q.url.startsWith("https://evil.example")),"fal results are only downloaded from fal's own storage");

  clearJobs();state.role="creator";const before=falPosts.length;await result(create());
  checked(falPosts.length===before&&providerPosts===3,"members on their own key are never billed to the Studio's fal account");
  clearJobs();state.role="owner";falPostFailure=422;postFailure=403;tier="pro";const both=create();r=await result(both);
  checked(r.job.status==="failed"&&/fal\.ai \(422\)/.test(r.job.error)&&/ElevenLabs \(403\)/.test(r.job.error),"when both services refuse, the member sees each reason (fal first), not only the backup's");falPostFailure=0;postFailure=0;
  delete state.env.FAL_KEY;state.role=undefined;
}

// Music video batches on the server (Dec 2026): approved once, made three at a time, clips wait for their picture,
// and the work keeps going without the page.
{
  reset();state.env.STUDIO_BATCH_PASS_MS="5";
  const waitFor=async(test,label)=>{for(let i=0;i<400;i++){if(await test())return true;await new Promise(r=>setTimeout(r,10));}throw new Error("Timed out: "+label);};
  const items=[{key:"picture:a",mode:"image",prompt:"Music video scene (k): A. A quiet road"},{key:"picture:b",mode:"image",prompt:"Music video scene (k): B. A harbor"},
    {key:"clip:a",mode:"animate",prompt:"Music video clip (k): A. Slow drift",after:"picture:a"},{key:"picture:c",mode:"image",prompt:"Music video scene (k): C. A field",references:["nobody"]}];
  const batch=extra=>({action:"batch",song:"song",source:"recording",format:"wide",items,billingConsent:true,rightsConsent:true,...extra});
  checked((await post(batch({billingConsent:false}))).status===400&&providerPosts===0,"a batch needs the cost approved first");
  checked((await post(batch({items:[{key:"clip:a",mode:"animate",prompt:"x",after:"picture:z"}]}))).status===400,"a clip must wait for a picture in the same batch");
  providerStatus="pending";
  let r=await post(batch());checked(r.status===200&&(await r.json()).batch.status==="running","the approved batch starts on the server");
  await waitFor(()=>providerPosts===2,"two pictures start");
  checked(providerPosts===2,"pictures start; the clip waits for its picture");
  checked((await post(batch())).status===409,"a second batch can't start while one is running");
  let lib=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();
  const third=lib.batch.items.find(i=>i.key==="picture:c");
  checked(third.skipped&&/permission|own|photo/i.test(third.error),"an item that breaks a rule is skipped with its reason, and nothing is charged for it");
  providerStatus="completed";
  await waitFor(()=>providerPosts===3,"the clip starts once its picture is ready");
  const clipPost=JSON.parse(requests.filter(x=>x.method==="POST").at(-1).body);
  checked(!!clipPost.start_frame,"the clip starts from the finished picture");
  providerStatus="failed";
  await waitFor(async()=>(await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json()).batch.status==="done","the batch finishes");
  lib=await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json();
  checked(lib.batch.status==="done"&&/could not be made/.test(lib.batch.message),"the batch finishes by itself and says what could not be made");
  checked(lib.jobs.filter(j=>j.status==="ready").length===2,"the finished pictures are saved");
  providerStatus="pending";const before=providerPosts;
  r=await post(batch({items:[{key:"picture:d",mode:"image",prompt:"Music video scene (k): D. Rain"},{key:"picture:e",mode:"image",prompt:"Music video scene (k): E. Snow"},{key:"picture:f",mode:"image",prompt:"Music video scene (k): F. Dawn"},{key:"picture:g",mode:"image",prompt:"Music video scene (k): G. Dusk"}]}));
  checked(r.status===200,"a new batch can start after the last one finished");
  await waitFor(()=>providerPosts===before+3,"three at a time");
  checked(providerPosts===before+3,"never more than three running at once");
  r=await post({action:"batch-stop",song:"song"});checked((await r.json()).batch.status==="stopped","pause stops new items from starting");
  await new Promise(res=>setTimeout(res,60));checked(providerPosts===before+3,"after a pause nothing new is started");
  delete state.env.STUDIO_BATCH_PASS_MS;
}

// Picture check (Dec 2026): before a paid clip, Claude looks at its picture; a broken one is remade once, then the clip uses the new one.
{
  const waitFor=async(test,label)=>{for(let i=0;i<400;i++){if(await test())return true;await new Promise(r=>setTimeout(r,10));}throw new Error("Timed out: "+label);};
  const library=async()=>(await (await route.GET(new Request("https://studio.test/api/studio/visual-generation?song=song"))).json());
  const items=[{key:"picture:a",mode:"image",prompt:"Music video scene (k): A. A quiet road at dawn"},{key:"clip:a",mode:"animate",prompt:"Music video clip (k): A. Slow drift",after:"picture:a"}];
  const run=async(answers,posts)=>{
    reset();state.env.STUDIO_BATCH_PASS_MS="5";state.env.ANTHROPIC_API_KEY="fixture-claude-key";claudeAnswers=[...answers];claudeCalls=[];providerStatus="completed";
    const r=await post({action:"batch",song:"song",source:"recording",format:"wide",items,billingConsent:true,rightsConsent:true});
    assert.equal(r.status,200);
    await waitFor(()=>providerPosts===posts,"the clip starts");
    providerStatus="failed"; // the fixture's provider can't return a real video; the clip's result isn't what is tested here
    await waitFor(async()=>(await library()).batch.status==="done","the checked batch finishes");
    return library();
  };
  let lib=await run(["redo"],3);
  const posts=requests.filter(x=>x.method==="POST"&&x.url.includes("/v1/flows/")).map(x=>JSON.parse(x.body));
  checked(claudeCalls.length===1&&claudeCalls[0].headers.get("x-api-key")==="fixture-claude-key","Claude looks at the picture once, with the Studio's Claude key");
  const sent=claudeCalls[0].body.messages[0].content;
  checked(sent[0].type==="image"&&sent[0].source.data===Buffer.from(image).toString("base64")&&/A quiet road/.test(sent[1].text),"Claude sees the real picture and its scene description");
  checked(posts.length===3&&/Avoid this problem: no text or letters/.test(JSON.stringify(posts[1]))&&JSON.stringify(posts[1]).includes("Music video scene (k): A."),"a broken picture is remade once with the fix, keeping its scene name");
  checked(!!posts[2].start_frame,"the clip is made only after the remade picture is ready");
  const pic=lib.batch.items.find(i=>i.key==="picture:a");
  checked(pic.check==="remade"&&pic.checkNote==="Garbled letters on the wall"&&/remade 1/.test(lib.batch.message),"the member is told which picture was remade and why");
  checked(!JSON.stringify(lib).includes("fixture-claude-key"),"the Claude key never reaches the page");
  lib=await run(["keep"],2);
  checked(providerPosts===2&&claudeCalls.length===1&&lib.batch.items[0].check==="keep"&&/checked 1 picture/.test(lib.batch.message),"a good picture is kept: no extra picture, the clip follows");
  lib=await run(["down"],2);
  checked(providerPosts===2&&lib.batch.items[0].check==="unchecked"&&lib.batch.status==="done","if Claude can't answer, the picture is kept and the video still gets made");
  state.env.STUDIO_PICTURE_CHECK="off";lib=await run(["redo"],2);
  checked(claudeCalls.length===0&&providerPosts===2,"the owner can turn the picture check off");
  // A picture made earlier (outside this batch) is checked too; a broken one holds its clip instead of being remade (no unapproved charge).
  const earlier=async answer=>{
    reset();delete state.env.STUDIO_PICTURE_CHECK;state.env.STUDIO_BATCH_PASS_MS="5";state.env.ANTHROPIC_API_KEY="fixture-claude-key";claudeAnswers=[answer];claudeCalls=[];providerStatus="completed";
    const pic=create(id(),{prompt:"Music video scene (k): A. A quiet road at dawn"});await result(pic);await refresh(pic.id);
    const before=providerPosts;
    const r=await post({action:"batch",song:"song",source:"recording",format:"wide",items:[{key:"clip:a",mode:"animate",prompt:"Music video clip (k): A. Slow drift",reference:pic.id}],billingConsent:true,rightsConsent:true});
    assert.equal(r.status,200);
    await waitFor(async()=>{const b=(await library()).batch;return b.status==="done"||b.items[0].jobId;},"the earlier-picture batch moves");
    return {lib:await library(),posts:providerPosts-before};
  };
  let e=await earlier("redo");
  checked(e.posts===0&&e.lib.batch.items[0].skipped&&/Claude checked this picture/.test(e.lib.batch.items[0].error)&&/A quiet road/.test(claudeCalls[0].body.messages[0].content[1].text),"an earlier broken picture holds its clip (nothing charged) and is judged by its own description");
  e=await earlier("keep");providerStatus="failed";await waitFor(async()=>(await library()).batch.status==="done","the kept clip finishes");
  checked(e.posts===1&&e.lib.batch.items[0].check==="keep","an earlier good picture goes straight to its clip");
  delete state.env.STUDIO_PICTURE_CHECK;delete state.env.ANTHROPIC_API_KEY;delete state.env.STUDIO_BATCH_PASS_MS;
}

console.log(`${checks} AI visual API checks passed. No live provider requests, user records or credits used.`);
