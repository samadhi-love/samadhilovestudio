import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdirSync} from "node:fs";

// Studio Songwriter (18 Dec 2026): Claude writes, the Studio checks, one rewrite, fal writer as backup.
// Fully offline: Claude and fal are fakes; no key, account or paid call is used.
const directory="generated-artifacts/tests/songwriter";
mkdirSync(directory,{recursive:true});
globalThis.__sw={env:{}};
await build({stdin:{contents:`
export * from "./app/server/songwriter";
export {fitAceDirections,falSongInput,falFitNotes} from "./app/server/fal-music";
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,platform:"node",format:"esm",packages:"external",outfile:`${directory}/api.mjs`,plugins:[{name:"offline",setup(b){
  b.onResolve({filter:/.*/},a=>{
    if(/server\/storage$/.test(a.path)||a.path==="./storage"&&a.importer.includes("/server/"))return {path:"storage",namespace:"fake"};
    if(/ai-provider$/.test(a.path))return {path:"fal",namespace:"fake"};
  });
  b.onLoad({filter:/.*/,namespace:"fake"},a=>({loader:"js",contents:{
    storage:"export const serverStorage=new Proxy({}, {get:(_,k)=>globalThis.__sw.env[k]});",
    fal:"export const falRequest=()=>{throw new Error('no network in tests')};export const falMediaRequest=falRequest;",
  }[a.path]}));
}}]});
const api=await import(`../${directory}/api.mjs`);

const good=`[Intro - Deep Male Spoken Voice]
Silence is the first song

[Verse 1 - Male]
Every journey starts within
Where the quiet waves begin
Every heartbeat soft and true
Is a road that leads to you

[Verse 2 - Female]
Every star that lights the night
Was a darkness turned to light
Every tear that ever fell
Holds a story it can tell

[Pre-Chorus - Call and Response]
In the stillness
(In the stillness)
Love is breathing through us all

[Chorus - Duet]
One breath, one heart
We were never far apart
One light, one sky
Every soul was born to fly

[Bridge - Female]
I don't need the world to stay
Peace is here inside today

[Final Chorus - Layered Harmonies]
One breath, one heart
We were never far apart
One light, one sky
Every soul was born to fly`;
const answer=(lyrics,extra="")=>`<title>One Breath, One Heart</title>\n<lyrics>\n${lyrics}\n</lyrics>\n<music_prompt>Melodic deep house, 118 BPM, warm male and female duet, very clear vocals, handpan, ney, spacious stereo${extra}</music_prompt>`;
const claudeReply=text=>new Response(JSON.stringify({content:[{type:"text",text}],stop_reason:"end_turn"}),{status:200,headers:{"content-type":"application/json"}});
const input={description:"a hopeful song about breathing as one",singing:"Sing in English.",duration:180,genres:"melodic deep house",voice:"male and female duet"};

test("the Songwriter request carries the craft recipe, the length plan and a pinned strong model",()=>{
  const req=api.songwriterRequest(input);
  assert.ok(!("temperature" in req),"newer Claude models refuse temperature (400), which silently sent every song to the backup writer");
  assert.equal(req.model,api.songwriterModel);assert.match(req.model,/claude-sonnet/);
  assert.match(req.system,/Plan: the core message/);assert.match(req.system,/call and response/i);assert.match(req.system,/Lebanese Arabic/);
  assert.match(req.system,/no artist names or signatures/);assert.match(req.system,/<music_prompt>/);
  assert.match(req.messages[0].content,/about 180 seconds/);assert.match(req.messages[0].content,/instrumental break/);
  const rev=api.songwriterRequest(input,{lyrics:"[Verse]\nx",issues:["Add a clear chorus with the hook."]});
  assert.equal(rev.messages.length,3);assert.match(rev.messages[2].content,/Add a clear chorus/);
});

test("answers are read into title, lyrics and music prompt; commentary outside the tags is dropped",()=>{
  const parsed=api.parseSongwriter("Sure! Here it is.\n"+answer(good));
  assert.equal(parsed.title,"One Breath, One Heart");assert.match(parsed.lyrics,/^\[Intro/);assert.doesNotMatch(parsed.lyrics,/Sure!/);
  assert.match(parsed.musicPrompt,/118 BPM/);
});

test("the Studio's checks catch weak drafts: no chorus, unsingable lines, too short, the owner's signature",()=>{
  assert.deepEqual(api.lyricQualityIssues(good,180),[]);
  const weak="[Verse]\nThis line is far too long to be sung in a single comfortable breath by anyone\nAnother line that keeps going and going without any musical shape at all\nshort\n[Outro]\nSAMADHI LOVE";
  const issues=api.lyricQualityIssues(weak,180).join(" | ");
  assert.match(issues,/chorus/);assert.match(issues,/one breath/);assert.match(issues,/too short/);assert.match(issues,/signature/);
});

test("a weak first draft is rewritten once; the better draft wins; the key goes only to Anthropic",async()=>{
  const calls=[];
  const fetcher=async(url,init)=>{calls.push({url,headers:init.headers,body:JSON.parse(init.body)});return claudeReply(calls.length===1?answer("[Verse]\nhello there\n[Outro]\nbye"):answer(good));};
  const result=await api.writeWithClaude("sk-test",input,fetcher);
  assert.equal(calls.length,2,"one rewrite");assert.equal(calls[0].url,"https://api.anthropic.com/v1/messages");
  assert.equal(calls[0].headers["x-api-key"],"sk-test");assert.match(calls[1].body.messages[2].content,/Rewrite the whole song/);
  assert.equal(result.writer,"claude");assert.match(result.lyrics,/One breath, one heart/);assert.equal(result.title,"One Breath, One Heart");
});

test("a good first draft needs no second call",async()=>{
  let n=0;const result=await api.writeWithClaude("k",input,async()=>{n++;return claudeReply(answer(good));});
  assert.equal(n,1);assert.equal(result.writer,"claude");
});

test("Claude down, or no Claude key: the fal writer (Gemini) is the quiet backup; neither connected is a clear message",async()=>{
  const falWriter=async(key,i)=>`[Verse]\nbackup words for ${i.description}\n[Chorus]\nla la`;
  const down=await api.writeStudioLyrics(input,{claudeKey:"k",falKey:"fal",fetcher:async()=>new Response("busy",{status:529}),falWriter});
  assert.equal(down.writer,"fal");assert.match(down.lyrics,/backup words/);
  const none=await api.writeStudioLyrics(input,{claudeKey:"",falKey:"fal",falWriter});
  assert.equal(none.writer,"fal");
  await assert.rejects(api.writeStudioLyrics(input,{claudeKey:"",falKey:"",falWriter}),/not connected/);
  // A member's song never carries the owner's signature, even if the writer adds it twice.
  const signed=await api.writeStudioLyrics(input,{claudeKey:"k",falKey:"fal",fetcher:async()=>claudeReply(answer(good+"\n\n[Signature]\nSAMADHI LOVE")),falWriter});
  assert.equal(signed.writer,"fal");
});

test("long detailed prompts are fitted to ACE-Step instead of refused, keeping the instruments and explaining why",()=>{
  const devotion="Beautiful Arabian Turkish organic melodic house fusion, 116 BPM, expressive male and female English duet, exceptionally clear vocals, precise pronunciation, rhythmic call and response, authentic oud, Turkish saz, ney flute, qanun, darbuka, riq, frame drums, expressive oriental strings, warm electronic bass and elegant melodic synths. Rich Middle Eastern melodic ornamentation, organic dance groove, memorable spiritual chorus, instrumental fusion drop, intimate breakdown and uplifting finale. Sophisticated production, balanced percussion, realistic instruments, spacious stereo mix. Joyful and devotional, not aggressive or overly clubby. Target 3 minutes. Song title: DEVOTION IN MOTION.";
  const fit=api.fitAceDirections(devotion);
  assert.ok(fit.text.length<=512,"fits");assert.ok(fit.note,"the member is told");
  assert.doesNotMatch(fit.text,/Song title|Target 3 minutes|Beautiful |Sophisticated |exceptionally /);
  for(const word of ["oud","Turkish saz","qanun","darbuka","116 BPM"])assert.match(fit.text,new RegExp(word));
  const huge=Array.from({length:80},(_,i)=>`style part ${i}`).join(", ");
  const cut=api.fitAceDirections(huge);assert.ok(cut.text.length<=512);assert.match(cut.text,/^style part 0/);assert.match(cut.note,/most important style words first/);
  assert.deepEqual(api.fitAceDirections("short and sweet"),{text:"short and sweet",note:""});
  const song=api.falSongInput({prompt:devotion,lyrics:"[Verse]\nla",voice:"",genres:"",instruments:"",arrangement:"",duration:120,language:"en",instrumental:false,versions:1});
  assert.ok(song.prompt.length<=512);assert.ok(api.falFitNotes.get(song),"a notice is kept beside the request");
  assert.equal(Object.keys(song).includes("note"),false,"nothing extra is sent to fal");
});
