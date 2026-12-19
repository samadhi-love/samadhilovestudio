import test from "node:test";
import assert from "node:assert/strict";
import React,{act} from "react";
import {JSDOM} from "jsdom";
import {LyricVideoPro} from "../app/lyric-video-pro";
import {freshSong} from "../app/studio-data";
import {newProSettings} from "../app/lyric-pro-data";
import type {ElevenLabsKey} from "../app/elevenlabs-key";

// Redesign (Dec 2026): on the Video screen the music video maker comes first, once; other tools wait under "More tools".
test("Video screen shows the maker first, once, with nothing charged on open",async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:"https://studio.test"});
 Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Image:dom.window.Image,localStorage:dom.window.localStorage,requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},IS_REACT_ACT_ENVIRONMENT:true});
 Object.defineProperty(document,"fonts",{value:{load:async()=>[]}});
 window.matchMedia=(()=>({matches:false,addEventListener(){},removeEventListener(){}})) as any;
 dom.window.HTMLCanvasElement.prototype.getContext=(()=>null) as any;
 (dom.window.HTMLElement.prototype as any).scrollIntoView=()=>{};
 const base={...freshSong("video-simple","Love and Light",0),audioId:"original",audioFormat:"mp3" as const};
 const project={theme:"cosmic" as const,motion:"drift" as const,format:"wide" as const,cues:[{time:1,end:4,text:"Love and light"}],pro:{...newProSettings(base,60),updatedAt:"2026-12-19T12:00:00.000Z"}};
 const song={...base,lyricVideo:project};
 const oldFetch=globalThis.fetch;let paidCalls=0;
 globalThis.fetch=async(url,init)=>{
  if(String(url)==="/api/studio/lyric-project"&&init?.method==="PUT"){const input=JSON.parse(String(init.body));return Response.json({project:input.project,data:{songs:[song],templates:[]},revision:1});}
  if(init?.method==="POST"){paidCalls++;throw new Error("No paid calls in this test");}
  return Response.json({versions:[],workspace:"video-simple-owner"});
 };
 const {createRoot}=await import("react-dom/client"),root=createRoot(document.getElementById("root")!);
 const provider={connected:true,busy:false,status:{available:true,saved:true,musicAccess:"available"}} as ElevenLabsKey;
 try{
  await act(async()=>root.render(<LyricVideoPro musicVideo songs={[song]} initialSongId={song.id} saving={false} save={async()=>true} elevenLabs={provider} connectionSettings={()=>{}} upload={()=>{}} generate={async()=>undefined} importFile={async()=>undefined} persisted={()=>{}} persistBusy={()=>{}} dirty={()=>{}}/>));
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,600));});
  assert.equal(document.querySelector('[data-testid="heading-video"]')?.textContent,"Music Video");
  assert.equal(document.querySelectorAll("#music-video-panel").length,1,"the maker appears exactly once");
  const controls=document.querySelector(".lvp-controls")!;
  assert.equal(controls.children[0]?.getAttribute("aria-label"),"Screen size","the screen size (YouTube, Phone, Square) comes first");
  assert.equal(controls.children[1]?.id,"music-video-panel","then the maker");
  assert.equal(document.querySelectorAll('[data-testid="qv-purpose"]').length,1,"the size picker shows once, not again further down");
  for(const id of ["youtube","shorts","phone","square"])assert.ok(document.querySelector(`[data-testid="qv-purpose-${id}"]`),id);
  assert.match(controls.children[0]!.textContent!,/Made for/);
  assert.equal(document.querySelector('[data-testid="button-open-music-video"]'),null,"no extra 'Make a music video' button on the Video screen");
  const more=document.querySelector<HTMLDetailsElement>('[data-testid="details-fine-tune"]')!;
  assert.match(more.querySelector("summary")!.textContent!,/More tools/);
  assert.equal(more.open,false,"other tools stay folded away");
  assert.equal(document.body.textContent!.includes("How to make a music video"),false);
  assert.equal(paidCalls,0,"opening the Video screen charges nothing");
 }finally{await act(async()=>root.unmount());globalThis.fetch=oldFetch;dom.window.close();}
});
