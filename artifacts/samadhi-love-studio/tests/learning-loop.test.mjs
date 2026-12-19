import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdirSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";

// Learning loop (18 Dec 2026): offline, with an in-memory database standing in for D1.
const directory="generated-artifacts/tests/learning";
mkdirSync(directory,{recursive:true});
globalThis.__learn={env:{}};
await build({stdin:{contents:`
export * from "./app/server/learning";
export {memberEngineOrder,cleanSwitchboard,defaultSwitchboard} from "./app/server/engine-switchboard";
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,platform:"node",format:"esm",packages:"external",outfile:`${directory}/api.mjs`,plugins:[{name:"offline",setup(b){
  b.onResolve({filter:/.*/},a=>{if(/server\/storage$/.test(a.path)||a.path==="./storage"&&a.importer.includes("/server/"))return {path:"storage",namespace:"fake"};});
  b.onLoad({filter:/.*/,namespace:"fake"},()=>({loader:"js",contents:"export const serverStorage=new Proxy({}, {get:(_,k)=>globalThis.__learn.env[k]});"}));
}}]});
const sql=new DatabaseSync(":memory:");
function statement(query,parameters=[]){return{bind:(...values)=>statement(query,values),async all(){return{results:sql.prepare(query).all(...parameters)};},async first(){return sql.prepare(query).get(...parameters)??null;},async run(){sql.prepare(query).run(...parameters);return{};},async execute(){return sql.prepare(query).columns().length?this.all():this.run();}};}
globalThis.__learn.env.DB={prepare:q=>statement(q),async batch(list){for(const q of list)await q.execute();}};
const api=await import(`../${directory}/api.mjs`);

const lyrics=`[Intro - Deep Male Spoken Voice]
Silence is the first song
[Verse 1 - Male]
Every journey starts within
Where the quiet waves begin
[Pre-Chorus - Call and Response]
In the stillness
(In the stillness)
[Chorus - Duet]
One breath one heart
We were never far apart
[Final Chorus - Layered Harmonies]
One breath one heart
We were never far apart`;

test("song shape keeps numbers only, never the words",()=>{
  const shape=api.songShape(lyrics);
  assert.deepEqual(Object.keys(shape).sort(),["callResponse","choruses","duet","lines","sections","spokenIntro","wordsPerLine"]);
  assert.equal(shape.choruses,2);assert.equal(shape.spokenIntro,true);assert.equal(shape.callResponse,true);assert.equal(shape.duet,true);
  assert.doesNotMatch(JSON.stringify(shape),/journey|breath|stillness/);
  assert.equal(api.mainGenre("R&B, neo soul"),"r&b");
});

test("before the owner starts learning, nothing is recorded and nothing fails",async()=>{
  assert.equal(await api.learningEnabled(),false);
  assert.equal(await api.recordSignal("member-1","song-1","made",{model:"fal-ai/ace-step-1.5"}),false);
  assert.deepEqual(await api.scoreboard(),{enabled:false,byModel:[],byGenre:[]});
  assert.equal(await api.writerGuidance("r&b"),"");
});

test("the scoreboard counts kept songs per engine, once per action, with hashed accounts",async()=>{
  await api.setupLearning();assert.equal(await api.learningEnabled(),true);
  for(let i=0;i<40;i++){
    await api.recordSignal("member-"+(i%5),"ace-"+i,"made",{model:"fal-ai/ace-step-1.5",genre:"r&b",language:"en",writer:"claude",shape:api.songShape(lyrics)});
    await api.recordSignal("member-"+(i%5),"mm-"+i,"made",{model:"fal-ai/minimax-music/v2.6",genre:"r&b",language:"en",writer:"claude",shape:api.songShape(lyrics)});
    if(i<12)await api.recordSignal("member-"+(i%5),"ace-"+i,"favorite");
    if(i<24)await api.recordSignal("member-"+(i%5),"mm-"+i,"download");
  }
  await api.recordSignal("member-0","ace-0","favorite");// repeated: counted once
  await api.recordSignal("member-1","ace-1","delete");
  await api.recordSignal("member-0","ace-2","delete");// someone else's song: ignored
  const ids=sql.prepare("select distinct owner_hash from song_signals").all().map(r=>r.owner_hash);
  assert.ok(ids.every(id=>/^[0-9a-f]{24}$/.test(id)),"no account ids are stored");
  const board=await api.scoreboard();
  const ace=board.byModel.find(r=>r.model==="fal-ai/ace-step-1.5"),mm=board.byModel.find(r=>r.model==="fal-ai/minimax-music/v2.6");
  assert.equal(ace.made,40);assert.equal(ace.kept,12);assert.equal(ace.keptRate,30);assert.equal(ace.deleted,1);
  assert.equal(mm.keptRate,60);
  const tip=api.engineSuggestion(board.byModel,"fal-ai/ace-step-1.5");
  assert.equal(tip.model,"fal-ai/minimax-music/v2.6");assert.match(tip.message,/60% of the time vs 30%/);
  assert.equal(api.engineSuggestion(board.byModel,"fal-ai/minimax-music/v2.6"),null,"no suggestion when the first engine already leads");
  assert.equal(api.engineSuggestion(board.byModel.map(r=>({...r,made:10})),"fal-ai/ace-step-1.5"),null,"too few songs: no suggestion");
});

test("the Songwriter is told which song shapes members kept in that genre",async()=>{
  const text=await api.writerGuidance("R&B");
  assert.match(text,/What members kept most in r&b/);assert.match(text,/2 chorus repeats/);assert.match(text,/100% duets/);
  assert.equal(await api.writerGuidance("polka"),"","no guidance without enough kept songs");
});

test("trial share sends a small share of songs to the other engine first; versions only within supported families",()=>{
  const board=api.cleanSwitchboard({aceStep:true,minimax:true,primary:"ace-step",trialShare:10});
  assert.deepEqual(api.memberEngineOrder(board,()=>0.05),["minimax","ace-step"]);
  assert.deepEqual(api.memberEngineOrder(board,()=>0.5),["ace-step","minimax"]);
  assert.deepEqual(api.memberEngineOrder({...board,minimax:false},()=>0.05),["ace-step"],"no trial when the other engine is off");
  assert.equal(api.cleanSwitchboard({trialShare:99}).trialShare,50);
  assert.equal(api.cleanSwitchboard({minimaxModel:"fal-ai/minimax-music/v2.7"}).minimaxModel,"fal-ai/minimax-music/v2.7");
  assert.equal(api.cleanSwitchboard({minimaxModel:"fal-ai/some-other-model"}).minimaxModel,"fal-ai/minimax-music/v2.6");
  assert.equal(api.cleanSwitchboard({songwriterModel:"claude-opus-5-5"}).songwriterModel,"claude-opus-5-5");
  assert.equal(api.cleanSwitchboard({songwriterModel:"gpt-whatever"}).songwriterModel,"claude-sonnet-5-5");
});

test("ElevenLabs on the switchboard (19 Dec 2026): off by default, only first when chosen, backed by MiniMax then ACE-Step",()=>{
  assert.equal(api.defaultSwitchboard.elevenlabs,false);
  assert.equal(api.cleanSwitchboard({}).elevenlabs,false);
  assert.equal(api.cleanSwitchboard({elevenlabs:"yes"}).elevenlabs,false,"only a real true switches it on");
  const board=api.cleanSwitchboard({aceStep:true,minimax:true,elevenlabs:true,primary:"elevenlabs",trialShare:30});
  assert.equal(board.primary,"elevenlabs");
  for(const roll of [0.01,0.5,0.99])assert.deepEqual(api.memberEngineOrder(board,()=>roll),["elevenlabs","minimax","ace-step"],"no trial share moves ElevenLabs");
  assert.deepEqual(api.memberEngineOrder({...board,minimax:false},()=>0.5),["elevenlabs","ace-step"]);
  assert.deepEqual(api.memberEngineOrder({...board,elevenlabs:false},()=>0.5),["minimax","ace-step"],"switched off: the backups carry on");
  assert.deepEqual(api.memberEngineOrder(api.cleanSwitchboard({elevenlabs:true,primary:"ace-step"}),()=>0.5),["ace-step","minimax"],"never a silent backup");
  assert.equal(api.cleanSwitchboard({primary:"suno"}).primary,"ace-step");
});
