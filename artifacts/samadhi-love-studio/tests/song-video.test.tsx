import test from "node:test";
import assert from "node:assert/strict";
import React,{act} from "react";
import {JSDOM} from "jsdom";
import type {VisualJob} from "../app/visual-generation-data";
import {newProSettings,isProSettings} from "../app/lyric-pro-data";
import {freshSong} from "../app/studio-data";
import type {LyricProject} from "../app/lyric-video-data";
import {applyPartClips,clipTime,isPartClips,openPartFootage,partClipMoment,partClipsFootage,readyPartClips,sceneVideoPrompt,defaultSceneText} from "../app/song-video";
import {activeAdMedia} from "../app/active-visual-source";
import {footageTime,type FootageDecoder} from "../app/advertising-footage";
import {SongVideoScenes,songVideoParts} from "../app/song-video-scenes";
import {QuickVideoPanel} from "../app/quick-video-panel";

const song=freshSong("song-video","Ocean of light",0);
function makeProject():LyricProject{
  const project:LyricProject={theme:"cosmic",motion:"still",format:"wide",cues:[{text:"Woke up from the dream",time:5,end:8},{text:"I am the light",time:20,end:23},{text:"Walking the shore",time:35,end:38},{text:"I am the light again",time:50,end:53}],pro:{...newProSettings(song,60),range:{start:0,end:60}}};
  project.pro!.sections=[{id:"a",name:"Verse 1",time:0,end:19},{id:"b",name:"Chorus",time:19,end:34},{id:"c",name:"Verse 2",time:34,end:49},{id:"d",name:"Chorus",time:49,end:60}];
  return project;
}
const clipJob=(n:number,part:string,status:VisualJob["status"]="ready"):VisualJob=>({id:"00000000-0000-4000-8000-00000000000"+n,song:song.id,source:song.audioId??song.id,mode:"video",prompt:`Song part: ${part}. Moving scene. A scene`,format:"wide",createdAt:`2026-12-02T12:00:0${n}Z`,status,...(status==="ready"?{asset:"clip-"+n,mime:"video/mp4"}:{})});

test("parts become scenes: one per kind of part, every chorus shares one; songs without parts get three even scenes",()=>{
  const project=makeProject();
  assert.deepEqual(songVideoParts(project).map(p=>p.name),["Verse","Chorus"],"Verse 1 and Verse 2 share a scene, as do both choruses");
  const bare=makeProject();bare.pro!.sections=[];
  const parts=songVideoParts(bare);
  assert.deepEqual(parts.map(p=>p.name),["Opening","Middle","Ending"]);
  assert.match(parts[0].lyrics,/Woke up/);
  const prompt=sceneVideoPrompt(parts[0],defaultSceneText(parts[0],"Ocean of light"));
  assert.match(prompt,/^Song part: Opening\. Moving scene\./,"the part tag lets a reload find the clip again");
  assert.ok(prompt.length<=1500);
  assert.doesNotMatch(defaultSceneText(parts[0]),/lyrics on screen/);
});

test("applying clips keeps audio, captions and timing; replaces a single video or photo story; is validated and never mutates",()=>{
  const project=makeProject();project.pro!.backgroundVideo={asset:"old",duration:5,trimStart:0,trimEnd:5,loop:true,fit:"cover"};
  const before=JSON.stringify(project);
  const next=applyPartClips(project,[clipJob(1,"Verse"),clipJob(2,"Chorus")],[4,4.2]);
  assert.equal(JSON.stringify(project),before,"input not mutated");
  assert.deepEqual(next.cues,project.cues);assert.equal(next.pro!.sourceAudioId,project.pro!.sourceAudioId);assert.deepEqual(next.pro!.range,project.pro!.range);
  assert.equal(next.pro!.backgroundVideo,undefined);assert.equal(next.pro!.adPhotoStory,undefined);assert.equal(next.pro!.useTemplateBackground,false);
  assert.deepEqual(next.pro!.partClips!.clips.map(c=>c.asset),["clip-1","clip-2"]);
  assert.ok(isProSettings(next.pro),"saved projects with Song Video scenes still pass the project check");
  assert.ok(!isPartClips({clips:[]}));assert.ok(!isPartClips({clips:[{asset:"../x",name:"a",duration:4}]}));assert.ok(!isPartClips({clips:[{asset:"x",name:"a",duration:0}]}));
  assert.throws(()=>applyPartClips(project,[{...clipJob(1,"Verse"),song:"another"}],[4]));
  assert.throws(()=>applyPartClips(project,[{...clipJob(1,"Verse"),mode:"image"}],[4]));
  assert.throws(()=>applyPartClips(project,[clipJob(1,"Verse")],[]));
});

test("the video maker sees one footage track for the whole song; a single uploaded video still wins; a chosen template turns it off",()=>{
  const next=applyPartClips(makeProject(),[clipJob(1,"Verse"),clipJob(2,"Chorus")],[4,4]);
  const media=activeAdMedia(next.pro);
  assert.equal(media.parts,true);assert.equal(media.footage!.loop,false);assert.equal(media.footage!.trimEnd,60);assert.equal(media.footage!.fit,"cover");
  assert.equal(footageTime(42,0,media.footage!),42,"footage time is simply time into the song");
  assert.equal(activeAdMedia({...next.pro!,backgroundVideo:{asset:"mine",duration:5,trimStart:0,trimEnd:5,loop:true,fit:"cover"}}).parts,undefined);
  assert.equal(activeAdMedia({...next.pro!,useTemplateBackground:true}).footage,undefined);
  assert.equal(partClipsFootage(makeProject().pro!),undefined);
});

test("timing: each part shows its own scene, choruses return to theirs, dissolves come at part changes, and short clips play forward and back",async()=>{
  const project=applyPartClips(makeProject(),[clipJob(1,"Verse"),clipJob(2,"Chorus")],[4,4]);
  const pro=project.pro!;
  assert.equal(partClipMoment(pro,project,5).index,0);
  assert.equal(partClipMoment(pro,project,25).index,1);
  assert.equal(partClipMoment(pro,project,40).index,0,"Verse 2 returns to the verse scene");
  assert.equal(partClipMoment(pro,project,55).index,1,"the last chorus returns to the chorus scene");
  assert.ok(partClipMoment(pro,project,33.95).blend>0,"a soft dissolve just before the chorus ends");
  assert.equal(partClipMoment(pro,project,25).blend,0);
  assert.ok(Math.abs(partClipMoment(pro,project,21).local-2)<1e-9,"time counts from the start of the part");
  for(const t of [0,1,3,4,5,8,13.7,100])assert.ok(clipTime(t,4)>=0&&clipTime(t,4)<=4,"never past the clip");
  assert.ok(clipTime(6,4)<clipTime(4,4),"after reaching the end it plays back");
  const asked:string[]=[];
  const fake=(asset:string):Promise<FootageDecoder>=>Promise.resolve({duration:4,dispose:()=>asked.push("closed "+asset),frameAt:async(seconds:number)=>{asked.push(`${asset}@${seconds.toFixed(2)}`);return {frame:{} as CanvasImageSource,width:1280,height:720,fit:"contain"};}});
  const decoder=await openPartFootage(project,fake);
  assert.equal(decoder.duration,60);
  const frame=await decoder.frameAt(25);
  assert.equal(frame.fit,"cover");assert.ok(asked.some(a=>a.startsWith("clip-2@")),"the chorus clip is used in the chorus");
  const edge=await decoder.frameAt(33.95);
  assert.ok(edge.nextFrame&&edge.blend!>0,"the next scene fades in");
  decoder.dispose();assert.ok(asked.includes("closed clip-1")&&asked.includes("closed clip-2"));
});

test("ready clips are matched to their part by tag, newest first, from this recording only",()=>{
  const parts=songVideoParts(makeProject());
  const older={...clipJob(1,"Chorus"),asset:"old-chorus",createdAt:"2026-12-01T00:00:00Z"};
  const other={...clipJob(3,"Verse"),source:"another-recording"};
  const image={...clipJob(4,"Verse"),mode:"image" as const};
  const ready=readyPartClips(parts,[older,clipJob(2,"Chorus"),other,image],song.audioId??song.id);
  assert.equal(ready[0],undefined,"no verse clip from this recording yet");
  assert.equal(ready[1]!.asset,"clip-2","the newest chorus clip");
});

async function dom(){const d=new JSDOM('<div id="root"></div>',{url:"https://studio.test"});Object.assign(globalThis,{window:d.window,document:d.window.document,HTMLElement:d.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});const {createRoot}=await import("react-dom/client");return {d,root:createRoot(document.getElementById("root")!)};}
const settle=async()=>{for(let i=0;i<6;i++)await act(async()=>{await new Promise(r=>setTimeout(r,0));});};

test("Song Video scenes: nothing is paid before both boxes are ticked; then one clip per missing part, three at a time; finished scenes are placed automatically",async()=>{
  const {d,root}=await dom();
  const project=makeProject();const source=project.pro!.sourceAudioId;
  let jobs:VisualJob[]=[];const calls:Record<string,unknown>[]=[];const placed:VisualJob[][]=[];let lyrics=true;
  globalThis.fetch=(async(_input:unknown,options?:RequestInit)=>{
    if(options?.method==="POST"){const body=JSON.parse(String(options.body));calls.push(body);
      if(body.action==="create"){const made:VisualJob={...clipJob(1,"x"),id:body.id,prompt:body.prompt,source,status:"pending",asset:undefined};jobs=[made,...jobs];return Response.json({job:made});}
      const found=jobs.find(j=>j.id===body.id)!;return Response.json({job:found});}
    return Response.json({configured:true,jobs});}) as typeof fetch;
  const view=()=><SongVideoScenes project={project} songTitle="Ocean of light" disabled={false} applyClips={async list=>{placed.push(list);}} lyricsOn={lyrics} setLyricsOn={on=>{lyrics=on;}}/>;
  const button=(test:string)=>document.querySelector<HTMLButtonElement>(`[data-testid="${test}"]`)!;
  try{
    await act(async()=>root.render(view()));await settle();
    assert.match(document.body.textContent!,/0 of 2 scenes ready · 2 to make/);
    assert.equal(calls.length,0,"opening the panel never pays");
    assert.ok(button("song-video-make").disabled,"both boxes must be ticked first");
    const text=document.querySelector<HTMLTextAreaElement>('[data-testid="song-video-text-chorus"]')!;
    assert.match(text.value,/I am the light/,"the chorus scene starts from its own words");
    await act(async()=>{const set=Object.getOwnPropertyDescriptor(d.window.HTMLTextAreaElement.prototype,"value")!.set!;set.call(text,"Light breaking over the mountains");text.dispatchEvent(new d.window.Event("input",{bubbles:true}));});
    for(const box of document.querySelectorAll<HTMLInputElement>('.song-video-scenes input[type="checkbox"]:not([data-testid])'))await act(async()=>box.click());
    await act(async()=>button("song-video-make").click());await settle();
    const creates=calls.filter(c=>c.action==="create");
    assert.equal(creates.length,2,"one paid clip per missing part");
    assert.ok(creates.every(c=>c.mode==="video"&&c.billingConsent===true&&c.rightsConsent===true));
    assert.ok(creates.some(c=>String(c.prompt)==="Song part: Chorus. Moving scene. Light breaking over the mountains"),"the creator's own words are used");
    jobs=jobs.map((j,i)=>({...j,status:"ready",asset:"clip-"+i}));
    await act(async()=>root.render(view()));
    // finish the poll that checks the clips (it waits eight seconds in real use)
    await act(async()=>{await new Promise(r=>setTimeout(r,8100));});await settle();
    assert.equal(placed.length,1,"both scenes ready: placed on the song once, automatically");
    assert.deepEqual(placed[0].map(j=>j.prompt.split(".")[0]),["Song part: Verse","Song part: Chorus"],"in part order");
    assert.equal(calls.filter(c=>c.action==="create").length,2,"never made twice");
    await act(async()=>document.querySelector<HTMLInputElement>('[data-testid="song-video-lyrics"]')!.click());
    assert.equal(lyrics,false,"lyrics can be turned off");
  }finally{await act(async()=>root.unmount());d.window.close();}
});

test("LyriVid offers Lyric Video and Song Video; Song Video swaps the Vibe step for the scenes",async()=>{
  const {d,root}=await dom();
  const project=makeProject();let kind:"lyric"|"song"="lyric";
  const view=()=><QuickVideoPanel song={song} project={project} time={0} busy={false} captionState="synced" edit={()=>{}} make={()=>{}} progress={null} blocked={[]} addWords={()=>{}} fixWords={()=>{}} openFineTune={()=>{}}
    videoKind={kind} setVideoKind={k=>{kind=k;}} songVideo={<p data-testid="scenes-here">scenes</p>}/>;
  try{
    await act(async()=>root.render(view()));
    assert.ok(document.querySelector('[data-testid="qv-vibe"]'),"Lyric Video shows the Vibe step");
    assert.equal(document.querySelector('[data-testid="scenes-here"]'),null);
    await act(async()=>document.querySelector<HTMLButtonElement>('[data-testid="qv-kind-song"]')!.click());
    assert.equal(kind,"song");
    await act(async()=>root.render(view()));
    assert.ok(document.querySelector('[data-testid="scenes-here"]'),"Song Video shows its scenes");
    assert.equal(document.querySelector('[data-testid="qv-vibe"]'),null);
    assert.ok(document.querySelector('[data-testid="qv-make-video"]'),"the same Make my video step");
  }finally{await act(async()=>root.unmount());d.window.close();}
});
