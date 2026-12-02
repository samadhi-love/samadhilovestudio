import assert from 'node:assert/strict';import test from 'node:test';import React,{act} from 'react';import {JSDOM} from 'jsdom';
test('lock-screen shows the song and its buttons reach the player',async()=>{const d=new JSDOM('<div id="root"></div>',{url:'https://studio.test'});
 const handlers:Record<string,(()=>void)|null>={};const session={metadata:null as unknown,playbackState:'none',setActionHandler(n:string,h:(()=>void)|null){handlers[n]=h;}};
 Object.defineProperty(d.window.navigator,'mediaSession',{value:session});
 Object.defineProperty(globalThis,'navigator',{value:d.window.navigator,configurable:true});
 Object.assign(globalThis,{window:d.window,document:d.window.document,MediaMetadata:class{constructor(public init:{title:string;artist:string}){}},IS_REACT_ACT_ENVIRONMENT:true});
 const {useLockScreenControls}=await import('../app/media-session');const calls:string[]=[];
 function Harness({title,playing}:{title:string|null;playing:boolean}){useLockScreenControls(title?{title,artist:'Radio'}:null,playing,{play:()=>calls.push('play'),pause:()=>calls.push('pause'),next:()=>calls.push('next')});return null;}
 const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root')!);
 try{await act(async()=>root.render(<Harness title="Song A" playing/>));
  assert.equal((session.metadata as {init:{title:string}}).init.title,'Song A');assert.equal(session.playbackState,'playing');
  handlers.nexttrack!();handlers.pause!();assert.deepEqual(calls,['next','pause']);assert.equal(handlers.previoustrack,null);
  await act(async()=>root.render(<Harness title={null} playing={false}/>));assert.equal(session.metadata,null);assert.equal(handlers.play,null);
 }finally{await act(async()=>root.unmount());d.window.close();}});
