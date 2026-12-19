import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdirSync} from "node:fs";

// Video Director (18 Dec 2026): offline; Claude is a fake. Nothing is generated or paid for.
const directory="generated-artifacts/tests/video-director";
mkdirSync(directory,{recursive:true});
await build({stdin:{contents:`
export * from "./app/server/video-director";
export {readPictureVerdict,remakePrompt,checkPicture,pictureCheckMaxBytes} from "./app/server/picture-check";
export {musicScenePrompt,musicClipPrompt} from "./app/music-video-plan";
export {isMusicVideoSettings,defaultMusicVideo} from "./app/lyric-pro-data";
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,platform:"node",format:"esm",packages:"external",outfile:`${directory}/api.mjs`});
const api=await import(`../${directory}/api.mjs`);

const parts=[{name:"Verse",lyrics:"Every journey starts within"},{name:"Chorus",lyrics:"One breath one heart"},{name:"Bridge",lyrics:""}];
const input={title:"One Breath",style:"warm golden hour, film grain",story:"Two old friends meet again at a Lebanese village festival",kind:"music",parts,withPerson:false};
const reply=obj=>new Response(JSON.stringify({content:[{type:"text",text:"Here is the plan:\n"+JSON.stringify(obj)}]}),{status:200,headers:{"content-type":"application/json"}});

test("the Director is asked for one shot per part, one cast, camera moves, in the song's order",()=>{
  assert.match(api.directorSystem,/One shot per song part/);assert.match(api.directorSystem,/CAST: describe the main people ONCE/);
  assert.match(api.directorSystem,/Adults only/);assert.match(api.directorSystem,/No text, words or logos/);
  assert.match(api.directorSystem,/never say what someone is not wearing, and never name a religion/,"plain, respectful cast descriptions (test video said hijab-free)");
  const message=api.directorMessage(input);
  assert.match(message,/1\. Verse: "Every journey starts within"/);assert.match(message,/3\. Bridge: \(instrumental\)/);
  assert.match(message,/Lebanese village festival/);assert.match(message,/invent an original cast/);
});

test("the shot list is cleaned: only the song's parts, in order, short, clean; one cast",async()=>{
  const plan=api.readDirectorPlan(JSON.stringify({cast:"a woman in her thirties with curly black hair and a cream dress; a man in his thirties with a grey beard",shots:[
    {part:"Chorus",scene:"Wide shot: the friends dance the dabke in the square at sunset, lanterns glowing",motion:"dynamic push-in with the dancers"},
    {part:"Verse",scene:"Close-up: she walks up a stone lane at golden hour, looking for him","motion":"slow drift"},
    {part:"Not a part",scene:"ignored",motion:"x"},
  ]}),parts);
  assert.deepEqual(plan.shots.map(s=>s.part),["Verse","Chorus"],"song order, unknown parts dropped");
  assert.match(plan.cast,/curly black hair/);
  assert.throws(()=>api.readDirectorPlan("no json here",parts),/didn't return a shot list/);
  assert.throws(()=>api.readDirectorPlan(JSON.stringify({cast:"x",shots:[{part:"Nope",scene:"y"}]}),parts),/didn't match/);
  const long=api.readDirectorPlan(JSON.stringify({cast:"c".repeat(500),shots:[{part:"Verse",scene:"s".repeat(900),motion:"m".repeat(400)}]}),parts);
  assert.equal(long.cast.length,280);assert.equal(long.shots[0].scene.length,280);assert.equal(long.shots[0].motion.length,150);
});

test("directVideo calls Anthropic with the owner's chosen model and returns the plan",async()=>{
  const calls=[];
  const plan=await api.directVideo("sk-test","claude-sonnet-5-5",input,async(url,init)=>{calls.push({url,init});return reply({cast:"two friends in their thirties",shots:[{part:"Verse",scene:"A stone lane at dusk",motion:"slow drift"}]});});
  assert.equal(calls[0].url,"https://api.anthropic.com/v1/messages");assert.equal(JSON.parse(calls[0].init.body).model,"claude-sonnet-5-5");
  assert.equal(calls[0].init.headers["x-api-key"],"sk-test");assert.equal(plan.shots.length,1);
  await assert.rejects(api.directVideo("k","m",input,async()=>new Response("",{status:529})),/couldn't answer/);
});

test("the cast goes into every picture (unless photos are used); the motion goes into each clip",()=>{
  const base={title:"One Breath",style:"warm",kind:"music",look:"real",withPerson:false,cast:"a woman with curly black hair"};
  assert.match(api.musicScenePrompt(parts[0],base),/same people appear in every scene of this video: a woman with curly black hair/);
  assert.doesNotMatch(api.musicScenePrompt(parts[0],{...base,withPerson:true}),/curly black hair/,"reference photos win over the written cast");
  assert.match(api.musicClipPrompt({name:"Chorus"},"warm","real","an orbit around the dancers"),/an orbit around the dancers/);
  assert.match(api.musicClipPrompt({name:"Chorus"},"warm","real"),/slow push-in/,"without a Director move, the old default stays");
});

test("saved video settings accept the cast and moves, within limits",()=>{
  const ok={...api.defaultMusicVideo,cast:"two friends",sceneMotion:{Chorus:"orbit"}};
  assert.equal(api.isMusicVideoSettings(ok),true);
  assert.equal(api.isMusicVideoSettings({...ok,cast:"x".repeat(301)}),false);
  assert.equal(api.isMusicVideoSettings({...ok,sceneMotion:{Chorus:"m".repeat(161)}}),false);
  assert.equal(api.isMusicVideoSettings(api.defaultMusicVideo),true,"old saved settings still load");
});

test("picture check: lenient verdicts, clean fixes, and it never blocks a video", async()=>{
  assert.deepEqual(api.readPictureVerdict('{"verdict":"keep"}'),{verdict:"keep",problem:"",fix:""});
  assert.deepEqual(api.readPictureVerdict('Sure: {"verdict":"redo","problem":"Melted hands","fix":"natural relaxed hands"}'),{verdict:"redo",problem:"Melted hands",fix:"natural relaxed hands"});
  assert.equal(api.readPictureVerdict('{"verdict":"redo","problem":"x","fix":""}').verdict,"keep","a redo without a usable fix keeps the picture");
  assert.equal(api.readPictureVerdict("no json here"),null);
  assert.equal(api.readPictureVerdict('{"verdict":"maybe"}'),null);
  const long=api.remakePrompt("Music video scene (k): Chorus. "+"x".repeat(1600),"no text");
  assert.ok(long.length<=1500&&long.startsWith("Music video scene (k): Chorus.")&&long.endsWith("Avoid this problem: no text"),"the scene name stays first and the fix fits");
  let called=0;const fake=async()=>{called++;return Response.json({content:[{type:"text",text:'{"verdict":"keep"}'}]});};
  assert.equal(await api.checkPicture("",  "claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/png",size:2},fake),null,"no key: no check");
  assert.equal(await api.checkPicture("k","claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/png",size:api.pictureCheckMaxBytes+1},fake),null,"too big for Claude: kept without a check");
  assert.equal(await api.checkPicture("k","claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/gif",size:2},fake),null);
  assert.equal(called,0);
  assert.equal((await api.checkPicture("k","claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/png",size:2},fake)).verdict,"keep");
  assert.equal(await api.checkPicture("k","claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/png",size:2},async()=>{throw new Error("offline");}),null,"a network failure keeps the picture");
});

test("Claude requests never send `temperature` (newer Claude models refuse it with a 400)", async()=>{
  const bodies=[];const fake=async(_u,init)=>{bodies.push(JSON.parse(init.body));return Response.json({content:[{type:"text",text:'{"verdict":"keep"}'}]});};
  await api.checkPicture("k","claude-sonnet-5-5",{prompt:"p",base64:"AA",mime:"image/png",size:2},fake);
  await api.directVideo("k","claude-sonnet-5-5",{title:"t",style:"",story:"",kind:"music",parts:[{name:"Chorus",lyrics:"la"}],withPerson:false},fake).catch(()=>null);
  assert.equal(bodies.length,2);
  for(const body of bodies)assert.ok(!("temperature" in body),"no temperature in "+body.model+" request");
});
