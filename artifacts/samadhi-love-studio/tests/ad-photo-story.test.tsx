import test from 'node:test';import assert from 'node:assert/strict';import {isAdPhotoStory,photoStoryFrame,photoPromptLook,adVisualBrief} from '../app/ad-photo-story';import {newProSettings,assetUrl} from '../app/lyric-pro-data';import {freshSong} from '../app/studio-data';import {drawProFrame,squeezedLine} from '../app/lyric-pro-render';import {captionCenterY,captionWidthShare} from '../app/lyric-caption-render';import {isLyricProject,type LyricProject} from '../app/lyric-video-data';
const story={photos:[{asset:'photo-one',name:'One'},{asset:'photo-two',name:'Two'}],motion:'zoom' as const,fit:'contain' as const,transition:'dissolve' as const,prompt:'Slow zoom'};
test('photo timing clamps, changes scenes and dissolves deterministically within excerpt',()=>{assert.equal(photoStoryFrame(20,20,30,2,true).index,0);assert.equal(photoStoryFrame(25,20,30,2,true).index,1);assert.equal(photoStoryFrame(100,20,30,2,true).index,1);assert(photoStoryFrame(24.9,20,30,2,true).blend>0);assert.equal(photoStoryFrame(24.9,20,30,2,false).blend,0);assert.equal(photoStoryFrame(-10,20,30,2,true).progress,0);});
test('bounded private asset schema rejects invalid data and supports old projects',()=>{assert(isAdPhotoStory(story));for(const invalid of [{...story,photos:Array(9).fill(story.photos[0])},{...story,photos:[{asset:'https://other.test/image',name:'x'}]},{...story,motion:'fake'},{...story,prompt:'x'.repeat(1501)}])assert(!isAdPhotoStory(invalid));const song=freshSong("photo-ad","Photo ad",0),project={theme:'cosmic',format:'vertical',motion:'still',cues:[],pro:newProSettings(song,30)} as LyricProject;assert(isLyricProject(project));project.pro!.adPhotoStory=story;assert(isLyricProject(project));assert.deepEqual(JSON.parse(JSON.stringify(project)).pro.adPhotoStory,story);});
test('motion prompt uses supported options and generated AI brief preserves brand instruction',()=>{assert.deepEqual(photoPromptLook('floating camera, whole product, punchy cuts'),{motion:'drift',fit:'contain',transition:'cut'});assert.equal(photoPromptLook('static product').motion,'still');assert.match(adVisualBrief('My brand','Buy today','Warm light'),/My brand/);assert.match(adVisualBrief('My brand','Buy today','Warm light'),/Leave text and logos out/);});
test('preview and export paint the same owned photos in all three formats',()=>{const song=freshSong("photo-ad","Photo ad",0);const one={naturalWidth:800,naturalHeight:600},two={naturalWidth:600,naturalHeight:800};for(const format of ['wide','vertical','square'] as const){const project={theme:'cosmic',format,motion:'still',cues:[],pro:newProSettings(song,30)} as LyricProject;project.pro!.range={start:10,end:30};project.pro!.intro=0;project.pro!.outro=0;project.pro!.adPhotoStory=story;const images=new Map([[assetUrl(song.id,'photo-one'),one],[assetUrl(song.id,'photo-two'),two]]) as unknown as Map<string,HTMLImageElement>;const frames:unknown[][]=[];const ctx=new Proxy({canvas:{width:720,height:1280}},{get:(t,k)=>k==='canvas'?t.canvas:k==='measureText'?(s:string)=>({width:s.length*10}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(...args:unknown[])=>{if(k==='drawImage')frames.push(args);},set:()=>true}) as unknown as CanvasRenderingContext2D;drawProFrame(ctx,12,project,'Ad',images,{clean:true});assert.equal(frames[0][0],one);frames.length=0;drawProFrame(ctx,2,project,'Ad',images,{clean:true,exportTime:true});assert.equal(frames[0][0],one);frames.length=0;drawProFrame(ctx,22,project,'Ad',images,{clean:true});assert.equal(frames[0][0],two);}});
import React,{act,useState} from 'react';import {JSDOM} from 'jsdom';import {AdvertisingVideoControls} from '../app/advertising-video-controls';
test('ad controls reorder and remove photos, apply prompt and keep honest AI status',async()=>{const dom=new JSDOM('<div id="root"></div>',{url:'https://studio.test'});Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root')!);const song=freshSong('ui-ad','Ad',0);let current:LyricProject={theme:'cosmic',format:'vertical',motion:'still',cues:[],pro:{...newProSettings(song,30),adPhotoStory:story}};function Harness(){const[p,setP]=useState(current);current=p;return <AdvertisingVideoControls project={p} change={setP} disabled={false} upload={()=>{}} uploadPhotos={()=>{}}/>;}try{await act(async()=>root.render(<Harness/>));await act(async()=>document.querySelector<HTMLButtonElement>('[aria-label="Move photo 2 earlier"]')!.click());assert.equal(current.pro!.adPhotoStory!.photos[0].asset,'photo-two');const textarea=document.querySelector('textarea')!;await act(async()=>{Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype,'value')!.set!.call(textarea,'floating camera, whole product, punchy cuts');textarea.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});await act(async()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Apply motion direction')!.click());assert.equal(current.pro!.adPhotoStory!.motion,'drift');assert.equal(current.pro!.adPhotoStory!.transition,'cut');await act(async()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Remove')!.click());assert.equal(current.pro!.adPhotoStory!.photos.length,1);assert.match(document.body.textContent!,/use Create AI visuals above with an eligible ElevenLabs connection/);}finally{await act(async()=>root.unmount());dom.window.close();}});
test('before the singing starts the video shows the song title and "by" the artist; lyrics squeezed into the intro are skipped',()=>{
 const song=freshSong("intro-card","I AM the Light",0);
 const texts:string[]=[];
 const ctx=new Proxy({canvas:{width:720,height:1280}},{get:(t,k)=>k==='canvas'?t.canvas:k==='measureText'?(s:string)=>({width:s.length*10}):k==='createRadialGradient'||k==='createLinearGradient'||k==='createPattern'?()=>({addColorStop(){}}):(...args:unknown[])=>{if(k==='fillText')texts.push(String(args[0]));},set:()=>true}) as unknown as CanvasRenderingContext2D;
 const project={theme:'cosmic',format:'vertical',motion:'still',cues:[
   {time:0.1,end:0.4,text:"I remember who I am I remember who I am"},
   {time:14,end:18,text:"Woke up from the dream that said I was small"},
 ],pro:newProSettings(song,60)} as unknown as LyricProject;
 project.pro!.range={start:0,end:60};project.pro!.intro=0;project.pro!.outro=0;
 drawProFrame(ctx,3,project,'I AM the Light',new Map());
 assert.ok(texts.includes('I AM the Light'),"title shows during the intro");
 assert.ok(texts.includes('by SAMADHI LOVE'),"artist shows under the title");
 assert.ok(!texts.some(t=>/remember/.test(t)),"a line squeezed into the intro is not shown");
 texts.length=0;
 drawProFrame(ctx,15,project,'I AM the Light',new Map());
 assert.ok(texts.some(t=>/dream|Woke/.test(t)),"real lyrics show when the singing starts");
 assert.ok(!texts.includes('by SAMADHI LOVE'));
 assert.equal(squeezedLine({text:"I am the light",time:10,end:12}),false,"normal singing is kept");
 assert.equal(squeezedLine({text:"one two three four five six seven eight",time:0,end:0.5}),true);
});
test('phone videos keep lyrics out of the area TikTok, Reels and Shorts cover (bottom and right side)',()=>{
 const H=1920;
 for(const position of [0.5,0.72,0.9,0.99]){
  for(const half of [40,150,280]){
   const y=captionCenterY(true,H,half,position);
   assert.ok(y+half<=H*0.76+0.5,`block bottom ${Math.round(y+half)} stays above ${H*0.76} (position ${position})`);
   assert.ok(y-half>=H*0.2-0.5,"and below the top bar");
  }
 }
 assert.ok(captionCenterY(false,1080,60,0.95)+60<=1080*0.84+0.5,"wide videos keep their own margin");
 assert.equal(captionWidthShare(true),0.74,"right-hand buttons stay clear");
 assert.equal(captionWidthShare(false),0.8);
});

test('picture scenes follow the song parts: each part gets its own picture and the chorus returns to its picture',async()=>{
 const {photoScenesForParts}=await import('../app/ad-photo-story');
 const parts=[{name:'Verse 1',time:10,end:30},{name:'Chorus',time:30,end:45},{name:'Verse 2',time:45,end:65},{name:'Chorus',time:65,end:80},{name:'Bridge',time:80,end:95}];
 const scenes=photoScenesForParts(parts,0,100,3)!;
 assert.deepEqual(scenes.map(s=>s.photo),[0,1,0,1,2],'verse, chorus, verse, chorus, bridge');
 assert.equal(scenes[0].start,0,'the first picture covers the intro');
 assert.equal(scenes.at(-1)!.end,100,'the last picture holds to the end');
 for(let i=1;i<scenes.length;i++)assert.equal(scenes[i].start,scenes[i-1].end,'no gaps between scenes');
 assert.equal(photoStoryFrame(35,0,100,3,true,scenes).index,1,'the chorus shows the chorus picture');
 assert.equal(photoStoryFrame(50,0,100,3,true,scenes).index,0,'verse 2 returns to the verse picture');
 assert.equal(photoStoryFrame(70,0,100,3,true,scenes).index,1,'the second chorus returns to its picture');
 assert.equal(photoStoryFrame(85,0,100,3,true,scenes).index,2,'the bridge gets the third picture');
 const nearChange=photoStoryFrame(29.9,0,100,3,true,scenes);
 assert.ok(nearChange.blend>0&&nearChange.next===1,'it dissolves into the chorus picture just before the chorus');
 assert.equal(photoStoryFrame(29.9,0,100,3,false,scenes).blend,0,'a clean cut never blends');
 assert.equal(photoScenesForParts([{name:'Verse',time:0,end:50}],0,100,2),null,'with fewer than two parts, pictures share the time equally as before');
 assert.equal(photoScenesForParts(undefined,0,100,2),null);
 const clip=photoScenesForParts(parts,40,70,2)!;
 assert.equal(clip[0].start,40);assert.equal(clip.at(-1)!.end,70,'an excerpt keeps scenes inside the selected range');
 assert(isAdPhotoStory({...story,followSections:false}));
 assert(!isAdPhotoStory({...story,followSections:'yes'} as never),'the switch must be a real yes/no');
});

test('scene changes land on the nearest beat, but never jump far or swallow a part',async()=>{
 const {photoScenesForParts,snapToBeat}=await import('../app/ad-photo-story');
 const beats=Array.from({length:200},(_,i)=>i*0.5);
 assert.equal(snapToBeat(30.2,beats),30,'a change just after the beat moves onto it');
 assert.equal(snapToBeat(30.2,undefined),30.2,'no beat grid, no change');
 assert.equal(snapToBeat(30.2,[10,50]),30.2,'beats far away are ignored');
 const parts=[{name:'Verse',time:10.1,end:30.2},{name:'Chorus',time:30.2,end:45.3},{name:'Verse 2',time:45.3,end:60}];
 const scenes=photoScenesForParts(parts,0,60,2,beats)!;
 assert.deepEqual(scenes.map(s=>s.start),[0,30,45.5],'the chorus picture arrives on the beat');
 for(let i=1;i<scenes.length;i++)assert.equal(scenes[i].start,scenes[i-1].end);
});

test('one picture per kind of song part, written from that part\'s own words, found again after reload',async()=>{
 const {songPartsForScenes,partScenePrompt,readyPartJobs,partPromptTag}=await import('../app/part-scenes');
 const {applyPartScenes}=await import('../app/visual-generation-data');
 const song=freshSong('parts','Parts',0);
 const project={theme:'cosmic',format:'vertical',motion:'still',cues:[
  {time:11,end:14,text:'Woke up from the dream'},{time:31,end:34,text:'I am the light'},{time:46,end:49,text:'Walking the shore'},{time:66,end:69,text:'I am the light again'},{time:81,end:84,text:'Stars in my hands'}],
  pro:newProSettings(song,100)} as unknown as import('../app/lyric-video-data').LyricProject;
 const p=project.pro!;p.range={start:0,end:100};
 p.sections=[{id:'a',name:'Verse 1',time:10,end:30},{id:'b',name:'Chorus',time:30,end:45},{id:'c',name:'Verse 2',time:45,end:65},{id:'d',name:'Chorus',time:65,end:80},{id:'e',name:'Bridge',time:80,end:95}];
 const parts=songPartsForScenes(project);
 assert.deepEqual(parts.map(x=>x.name),['Verse','Chorus','Bridge'],'verse, chorus and bridge, each once');
 assert.match(parts[1].lyrics,/I am the light/);
 const prompt=partScenePrompt(parts[1]);
 assert.ok(prompt.startsWith(partPromptTag('Chorus')));assert.match(prompt,/I am the light/);assert.match(prompt,/No lettering/);assert.ok(prompt.length<=1500);
 const job=(name:string,asset:string,status='ready',createdAt='2026-11-29T10:00:00Z')=>({id:asset,song:p.sourceSongId,source:p.sourceAudioId,mode:'image' as const,prompt:partPromptTag(name)+' x',format:'vertical' as const,createdAt,status:status as 'ready',asset});
 const jobs=[job('Verse','v1'),job('Chorus','c-old','ready','2026-11-29T09:00:00Z'),job('Chorus','c-new'),job('Bridge','b1','generating')];
 const ready=readyPartJobs(parts,jobs,p.sourceAudioId);
 assert.equal(ready[1]!.asset,'c-new','the newest finished chorus picture is used');
 assert.equal(ready[2],undefined,'a picture still being made is not used yet');
 const done=applyPartScenes(project,[jobs[0],jobs[2],{...jobs[3],status:'ready'}]);
 assert.deepEqual(done.pro!.adPhotoStory!.photos.map(x=>x.asset),['v1','c-new','b1'],'scenes follow the part order');
 assert.equal(done.pro!.adPhotoStory!.followSections,true);
 assert.throws(()=>applyPartScenes(project,[{...jobs[0],source:'other'}]),/Reopen/);
});
