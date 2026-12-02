import assert from 'node:assert/strict';import test from 'node:test';import React,{act} from 'react';import {JSDOM} from 'jsdom';
test('the radio time display follows the song and a broken track skips to the next one',async()=>{
 const d=new JSDOM('<div id="root"></div>',{url:'https://studio.test'});
 Object.assign(globalThis,{window:d.window,document:d.window.document,HTMLElement:d.window.HTMLElement,HTMLAudioElement:d.window.HTMLAudioElement,HTMLMediaElement:d.window.HTMLMediaElement,localStorage:d.window.localStorage,IS_REACT_ACT_ENVIRONMENT:true});
 const played:string[]=[];d.window.HTMLMediaElement.prototype.pause=function(){};d.window.HTMLMediaElement.prototype.load=function(){};
 d.window.HTMLMediaElement.prototype.play=function(this:HTMLMediaElement){played.push(this.src);return Promise.resolve();};
 const {freshSong}=await import('../app/studio-data');const {StudioRadio}=await import('../app/radio');
 const songs=[freshSong('one','First song',0),freshSong('two','Second song',1)].map(s=>({...s,audioFormat:'mp3' as const}));
 const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root')!);
 try{
  await act(async()=>root.render(<StudioRadio active songs={songs} station={undefined} saving={false} save={async()=>true} pauseForRecording={false}/>));
  const audio=document.querySelector('audio')!;
  await act(async()=>(document.querySelector('.radio-play') as HTMLButtonElement).click());
  assert.match(played.at(-1)!,/one/);
  Object.defineProperty(audio,'currentTime',{configurable:true,get:()=>65,set:()=>{}});
  await act(async()=>{audio.dispatchEvent(new d.window.Event('timeupdate'));});
  assert.match(document.querySelector('.radio-progress')!.textContent!,/1:05/);
  await act(async()=>{audio.dispatchEvent(new d.window.Event('error'));});
  assert.match(played.at(-1)!,/two/,'skipped to the next track');
  assert.match(document.body.textContent!,/could not load, so the radio skipped/);
 }finally{await act(async()=>root.unmount());d.window.close();}
});
