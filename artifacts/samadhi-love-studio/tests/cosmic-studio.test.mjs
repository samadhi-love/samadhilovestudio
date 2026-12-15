import test from "node:test";
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {build} from "esbuild";
import React,{act} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createRoot} from "react-dom/client";
import {JSDOM} from "jsdom";

const root=fileURLToPath(new URL("../",import.meta.url));
const output=path.join(root,"generated-artifacts/tests/cosmic-studio/screens.mjs");
await mkdir(path.dirname(output),{recursive:true});
await build({
  stdin:{contents:`
    export {StudioNavigation} from "./app/studio-navigation";
    export {SongSky,SongSkyToggle} from "./app/song-sky";
    export {QuickCreate} from "./app/quick-create";
    export {RecordingDesk} from "./app/recording-desk";
    export {LyricVideoStudio} from "./app/lyric-video-studio";
    export {ExploreScreen} from "./app/studio-screens";
    export {Community} from "./app/community/community";
    export {AuthPortal} from "./app/auth-portal";
    export {ClaimOwner} from "./app/owner/claim";
    export {SongCard,SongHubProvider} from "./app/song-card";
    export {VideoFormatPicker} from "./app/video-format-picker";
    export {FlowerOfLife} from "./app/cosmic-flower-of-life";
    export {DivineSpark} from "./app/cosmic-channel";
    export {StudioWelcome} from "./app/studio-welcome";
    export {freshSong} from "./app/studio-data";
    export {screens,screenHome} from "./app/studio-routes";
    export {brand} from "./app/brand";`,resolveDir:root,loader:"tsx"},
  outfile:output,bundle:true,format:"esm",platform:"node",jsx:"automatic",packages:"external",
  plugins:[{name:"offline-cosmic-screens",setup(b){
    b.onResolve({filter:/\.css$/},()=>({path:"css",namespace:"cosmic-fixture"}));
    b.onResolve({filter:/client$/},args=>{
      if(args.path.includes("community/client")||(args.path==="./client"&&args.importer.includes("/community/")))
        return {path:"community",namespace:"cosmic-fixture"};
    });
    b.onLoad({filter:/.*/,namespace:"cosmic-fixture"},({path})=>({loader:"js",contents:path==="css"?"":`
      export class CommunityError extends Error {}
      export async function communityRequest(){throw new Error("No network writes in presentation tests.");}
      export function useCommunityResource(url){return {data:globalThis.__cosmicCommunity??null,error:"",loading:false,refresh:async()=>true};}
    `}));
  }}],
});
const ui=await import(pathToFileURL(output));
const el=React.createElement,noop=()=>{};
const render=(Component,props={})=>renderToStaticMarkup(el(Component,props));
const domOf=(Component,props)=>new JSDOM(render(Component,props));
const source=file=>readFile(path.join(root,"app",file),"utf8");
const welcomeLines=[
  "Welcome to SAMADHI LOVE",
  "A UNIQUE CREATIVE PLATFORM WHERE MUSIC, POSITIVE VIBES AND FREQUENCY MEET",
  "♫ ✧ ❨ Music is for the soul ❩ ✧ ♫",
];

test("Create shows the three exact welcome lines once in Simple and Advanced views",async()=>{
  for(const beginner of [true,false]){
    const doc=new JSDOM(renderToStaticMarkup(el("main",{"data-simple":beginner},
      el(ui.StudioWelcome,{view:"overview",visible:true}),
    ))).window.document;
    assert.equal(doc.querySelectorAll(".divine-spark--banner").length,1);
    for(const line of welcomeLines)assert.equal(doc.body.textContent.split(line).length-1,1);
    assert.equal(doc.querySelector(".welcome-note-field").textContent,"♪♫♬♩");
    assert.equal(doc.querySelectorAll(".welcome-message .sacred-symbol").length,2);
  }
  const studio=await source("studio.tsx");
  assert.equal((studio.match(/<StudioWelcome\b/g)??[]).length,1);
  assert.match(studio,/<StudioWelcome view=\{view\} visible=\{loaded && !song && !pane && !modal\}/);
  assert.doesNotMatch(studio,/<DivineSpark\b/);
});
test("other Studio screens and obscured Create states never mount the old welcome",()=>{
  for(const screen of ui.screens){
    const html=render(ui.StudioWelcome,{view:ui.screenHome[screen],visible:true});
    assert.equal(html.includes(welcomeLines[0]),screen==="create",screen);
  }
  for(const view of ["create","prompt-lab","vocal-director","templates"])
    assert.equal(domOf(ui.StudioWelcome,{view,visible:true}).window.document.querySelectorAll(".divine-spark--banner").length,1);
  assert.equal(render(ui.StudioWelcome,{view:"overview",visible:false}),"");
});
test("reused welcome artwork has unique references when rendered twice",()=>{
  const doc=new JSDOM(renderToStaticMarkup(el(React.Fragment,null,
    el(ui.DivineSpark,{variant:"banner"}),el(ui.DivineSpark,{variant:"banner"}),
  ))).window.document;
  const ids=[...doc.querySelectorAll("[id]")].map(node=>node.id);
  assert.equal(ids.length,new Set(ids).size);
  for(const section of doc.querySelectorAll(".divine-spark--banner")){
    assert.equal(section.querySelector("h2").id,section.getAttribute("aria-labelledby"));
    for(const node of section.querySelectorAll("[fill],[clip-path]"))
      for(const attr of ["fill","clip-path"]){
        const match=node.getAttribute(attr)?.match(/^url\(#(.+)\)$/);
        if(match)assert.ok([...section.querySelectorAll("[id]")].some(target=>target.id===match[1]));
      }
  }
});
test("welcome banner defines compact layout, phone stacking and full reduced-motion opt-out",async()=>{
  const css=await source("divine-spark-banner.css");
  assert.match(css,/min-height:110px/);
  assert.match(css,/#ffe9a8/);
  assert.match(css,/@media\s*\(max-width:700px\)[\s\S]*flex-direction:column/);
  assert.match(css,/@media\s*\(prefers-reduced-motion:reduce\)[\s\S]*::before[\s\S]*::after[\s\S]*animation:none!important/);
  assert.match(css,/divine-banner-spin/);
  assert.match(css,/divine-banner-float/);
});
const navProps={activeView:"overview",owner:false,navigate:()=>true,settings:noop,guide:noop};
const song=(id,name,date)=>({...ui.freshSong(id,name,0),createdAt:date,audioId:`audio-${id}`,audioFormat:"mp3"});

async function mounted(element,fn){
  const dom=new JSDOM('<div id="root"></div>',{url:"https://offline.test"});
  const keys=["window","document","navigator","HTMLElement","Element","Node","IS_REACT_ACT_ENVIRONMENT"];
  const descriptors=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,value:key==="IS_REACT_ACT_ENVIRONMENT"?true:key==="window"?dom.window:dom.window[key]});
  dom.window.scrollTo=noop;
  dom.window.matchMedia=()=>({matches:true,addEventListener:noop,removeEventListener:noop});
  const app=createRoot(dom.window.document.getElementById("root"));
  try{await act(async()=>app.render(element));await fn(dom.window.document,app);}
  finally{await act(async()=>app.unmount());dom.window.close();for(const [key,descriptor]of descriptors)descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key];}
}

test("all ten screens retain their real IDs and a calm six-entry navigation (Music Video is its own option, Dec 14 2026)",async()=>{
  const css=await source("cosmic-theme.css");
  for(const screen of ui.screens){
    assert.ok(css.includes(`data-cosmic-screen=${screen}`),screen);
    const doc=domOf(ui.StudioNavigation,{...navProps,activeView:ui.screenHome[screen],activeScreen:screen,beginner:false}).window.document;
    assert.equal(doc.querySelectorAll(".studio-mobile-dock button").length,6);
    for(const id of ["create","songs","lyric-video","music-video","record","explore"])assert.ok(doc.querySelector(`[data-testid="nav-${id}"]`));
    assert.match(doc.querySelector('[data-testid="nav-songs"]').textContent,/Songs/);
    assert.match(doc.querySelector('[data-testid="nav-lyric-video"]').textContent,/LyriVid/);
    assert.equal(doc.querySelectorAll(".simple-main-navigation button").length,6,"never more than six primary items");
    assert.match(doc.querySelector('[data-testid="nav-music-video"]').textContent,/Music Video/);
    for(const hidden of ["world-sounds","mix-edit","promote"])assert.equal(doc.querySelector(`[data-testid="nav-${hidden}"]`),null,hidden);
    assert.ok(doc.querySelector('[data-testid="toggle-account"]'),"settings, plan, guide live in one Account group");
    if(screen==="plan-credits"){assert.ok(doc.querySelector('[data-testid="nav-settings"]'));assert.ok(doc.querySelector('[data-testid="nav-plan-credits"]'));}
    const parent={"world-sounds":"create","mix-edit":"songs",promote:"songs"}[screen]??(screen==="plan-credits"?null:screen);
    if(parent)assert.equal(doc.querySelector(`[data-testid="nav-${parent}"]`).getAttribute("aria-current"),"page",`${screen} highlights ${parent}`);
  }
  for(const screen of ["settings","guide","plan-credits"])assert.ok(css.includes(`data-cosmic-screen=${screen}`));
});

test("one canonical theme supplies colors, fonts, panels and accessible motion opt-out",async()=>{
  const css=await source("cosmic-theme.css"),layout=await source("layout.tsx");
  for(const color of ["#150c32","#7fe9ff","#a77bff","#ff5fd2","#ffe9a8","#eef1ff","#c9cdf0","#a9afd8"])assert.ok(css.includes(color));
  for(const font of ["Syne","Space Grotesk","Cormorant Garamond"])assert.ok(css.includes(font));
  assert.ok(layout.includes('"./cosmic-theme.css"'));
  assert.ok(layout.includes("serverHostname={serverHostname}"));
  for(const file of ["cosmic-theme.css","cosmic-views.css","auth-pages.css","explore-cosmos.css"]){
    const text=await source(file);
    assert.match(text,/@media\s*\(prefers-reduced-motion:\s*reduce\)/,file);
    assert.match(text,/animation(?:-duration)?:\s*(?:none|0\.0?1ms|\.01ms)/,file);
  }
});

test("navigation respects reduced-motion preferences when moving between screens",async()=>{
  const opened=[],scrolls=[];
  await mounted(el(ui.StudioNavigation,{...navProps,openScreen:id=>{opened.push(id);return true;}}),async doc=>{
    window.scrollTo=options=>scrolls.push(options);
    await act(async()=>doc.querySelector('[data-testid="nav-songs"]').click());
    assert.deepEqual(opened,["songs"]);
    assert.deepEqual(scrolls,[{top:0,behavior:"auto"}]);
  });
});

test("Create renders the real guided form and truthful local/cost controls",()=>{
  const doc=domOf(ui.QuickCreate,{connected:false,saving:false,drafts:[],settings:noop,guided:noop,openDrafts:noop,generateSong:async()=>undefined,saveSketch:async()=>undefined}).window.document;
  assert.equal(doc.querySelector("#quick-create-heading").textContent,"Begin a song");
  assert.ok(doc.querySelector('[data-testid="input-song-description"]'));
  assert.match(doc.body.textContent,/Nothing is sent until you press Begin/);
  assert.equal(doc.querySelector('[data-testid="tab-mode-simple"]').getAttribute("aria-selected"),"true");
  assert.match(doc.querySelector('[data-testid="tab-mode-simple"]').textContent,/Just Begin/);
  assert.match(doc.querySelector('[data-testid="tab-mode-custom"]').textContent,/Shape It/);
  assert.match(doc.body.textContent,/No Vocals/);
  assert.equal(doc.querySelector('[data-testid="button-create-song"]').textContent.trim(),"Begin");
  // Just Begin carries no helpers, cost notes or take selector; ElevenLabs consent is a confirmation at Begin.
  assert.doesNotMatch(doc.body.textContent,/Help me describe it|double credits|ElevenLabs credits/);
  assert.equal(doc.querySelector('[data-testid="checkbox-make-two-versions"]'),null);
});

test("Record keeps actual idle state, recorder and Advanced gating",()=>{
  const props={active:true,requestedMode:"record",songs:[],saving:false,onCapture:noop,save:async()=>null,open:noop,mixTake:noop,vocalTake:noop,consolidated:true,advanced:false,beginSavedSong:noop};
  const doc=domOf(ui.RecordingDesk,props).window.document;
  assert.ok(doc.querySelector('.resonance-chamber[data-transport="idle"]'));
  assert.equal(doc.querySelector(".chamber-ripple"),null);
  assert.equal(doc.querySelector('[data-testid="details-recording-advanced"]'),null);
  assert.match(doc.body.textContent,/Every take stays private/);
  assert.match(doc.body.textContent,/8 minutes/);
  assert.ok(doc.querySelector('[data-testid="button-begin-song-from-take"]')?.disabled);
  assert.ok(domOf(ui.RecordingDesk,{...props,advanced:true}).window.document.querySelector('[data-testid="details-recording-advanced"]'));
});

test("Video renders its real empty state and does not invent a ready song",()=>{
  const doc=domOf(ui.LyricVideoStudio,{songs:[],initialSongId:"",saving:false,save:async()=>true,elevenLabs:{connected:false},connectionSettings:noop,upload:noop}).window.document;
  assert.match(doc.body.textContent,/Make your video/);
  assert.match(doc.body.textContent,/Pick a vibe/);
  assert.ok(doc.querySelector("[data-observatory]"));
  assert.equal(doc.querySelector('a[download]'),null);
});

test("format labels are real accessible text, while format values and square stay unchanged",async()=>{
  const picked=[];
  await mounted(el(ui.VideoFormatPicker,{value:"vertical",change:id=>picked.push(id)}),async doc=>{
    const buttons=[...doc.querySelectorAll(".video-shape-option")];
    assert.match(buttons[0].textContent,/Phone · Reels & Shorts|YouTube/);
    assert.ok(buttons.some(b=>b.textContent.includes("Phone · Reels & Shorts")));
    assert.ok(buttons.some(b=>b.textContent.includes("YouTube")));
    await act(async()=>buttons.find(b=>b.textContent.includes("YouTube")).click());
    await act(async()=>doc.querySelector("details button").click());
    assert.deepEqual(picked,["wide","square"]);
  });
});

test("both portals wrap the unchanged sign-in content and use shared branding",async()=>{
  for(const mode of ["sign-in","sign-up"]){
    const doc=domOf(ui.AuthPortal,{mode,children:el("form",{"data-existing-widget":true}),note:el("p",{className:"studio-auth-note"},"Existing help")}).window.document;
    assert.equal(doc.querySelectorAll(".portal-rings > .ring").length,3);
    assert.ok(doc.querySelector("form[data-existing-widget]"));
    assert.match(doc.body.textContent,/THE PORTAL/);
    for(const text of Object.values(ui.brand))assert.ok(doc.body.textContent.includes(text));
  }
  const css=await source("auth-pages.css");
  assert.match(css,/\.portal-card\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css,/\.portal-card>\*\{[^}]*min-width:0/);
  assert.doesNotMatch(css,/\.cl-(?:formFieldInput|formButtonPrimary|socialButtonsBlockButton)/);
});

test("Claim owner keeps the verified-email explanation and blocked-account guard",()=>{
  const allowed=domOf(ui.ClaimOwner,{blocked:false,storageAvailable:true}).window.document;
  assert.ok(allowed.querySelector(".cosmic-claim"));
  assert.match(allowed.body.textContent,/verified sign-in email/);
  const blocked=domOf(ui.ClaimOwner,{blocked:true,storageAvailable:true}).window.document;
  assert.equal(blocked.querySelector("button.primary"),null);
  assert.match(blocked.body.textContent,/already been claimed/);
});

test("song sky uses only supplied real songs, connects actual versions and handles empty filters",async()=>{
  const first=song("first","نور & light","2025-01-01"),second={...song("second","A second take","2026-01-01"),projectId:"first"},other=song("other","Independent","2024-01-01");
  const all=[first,second,other],props={songs:all,allSongs:all,open:noop};
  const doc=domOf(ui.SongSky,props).window.document;
  assert.equal(doc.querySelectorAll("button.song-star").length,3);
  assert.equal(doc.querySelectorAll("line").length,1);
  assert.match(doc.querySelector('[data-testid="sky-star-first"]').getAttribute("aria-label"),/نور & light/);
  assert.equal(render(ui.SongSky,props),render(ui.SongSky,props));
  assert.equal(domOf(ui.SongSky,{...props,songs:[other]}).window.document.querySelectorAll("line").length,0);
  assert.equal(domOf(ui.SongSky,{...props,songs:[]}).window.document.querySelectorAll("button.song-star").length,0);
  const opened=[];
  await mounted(el(ui.SongSky,{...props,open:id=>opened.push(id)}),async doc=>{
    const button=doc.querySelector('[data-testid="sky-star-second"]');
    button.focus();assert.equal(doc.activeElement,button);
    await act(async()=>button.click());assert.deepEqual(opened,["second"]);
  });
});

test("one calm song menu reuses all four existing edit/creation handoffs without a repeated quick-action row",async()=>{
  const calls=[],saved=song("one","Private song","2026-01-01");
  const hub={busy:false,simple:true,folders:[],stemsConnected:false,preview:"",setPreview:noop,expanded:"",setExpanded:noop,save:async()=>true,action:action=>calls.push(action),archive:async()=>true,duplicate:async()=>true,publish:async()=>{},playlist:async()=>true};
  function Harness(){const[expanded,setExpanded]=React.useState("");return el(ui.SongHubProvider,{value:{...hub,expanded,setExpanded}},el(ui.SongCard,{song:saved}));}
  await mounted(el(Harness),async doc=>{
    assert.equal(doc.querySelectorAll(".song-card-quick-actions button").length,0);
    const pick=async label=>{await act(async()=>doc.querySelector('[aria-label="Song actions for Private song"]').click());const item=[...doc.querySelectorAll('[role="menuitem"]')].find(button=>button.textContent===label);assert.ok(item,label);await act(async()=>item.click());};
    await pick("Redo a Part");await pick("Keep Going");await pick("More tools");
    for(const label of ["Make another like this","Make a Short"]){const button=[...doc.querySelectorAll("button")].find(button=>button.textContent===label);assert.ok(button,label);await act(async()=>button.click());}
    assert.deepEqual(calls,["redo-part","extend","make-like-this","short-video"]);
    assert.equal(doc.querySelectorAll('[aria-label="Song actions for Private song"]').length,1);
  });
});

test("Explore retains original tab IDs and Listening Room without claiming an empty station is live",()=>{
  globalThis.__cosmicCommunity=null;
  const doc=domOf(ui.ExploreScreen,{tab:"radio",setTab:noop,signOut:"/logout",owner:false}).window.document;
  for(const id of ["discover","radio","party","listening-room"])assert.ok(doc.querySelector(`[data-testid="tab-${id}"]`),id);
  assert.equal(doc.querySelectorAll('[role="tab"]').length,3,"three Explore tabs");
  assert.equal(doc.querySelector('[data-testid="tab-following"]'),null,"Following filter appears only inside Discover");
  const discover=domOf(ui.ExploreScreen,{tab:"discover",setTab:noop,signOut:"/logout",owner:false}).window.document;
  assert.ok(discover.querySelector('[data-testid="tab-following"]'));
  assert.match(doc.body.textContent,/Only kind reactions/);
});

test("Following opens the existing Discover route rather than creating a new route",async()=>{
  const routes=[];globalThis.__cosmicCommunity=null;
  function Explore(){
    const[tab,setTab]=React.useState("radio");
    return el(ui.ExploreScreen,{tab,setTab:next=>{routes.push(next);setTab(next);},signOut:"/logout",owner:false});
  }
  await mounted(el(Explore),async doc=>{
    await act(async()=>doc.querySelector('[data-testid="tab-discover"]').click());
    await act(async()=>doc.querySelector('[data-testid="tab-following"]').click());
    assert.deepEqual(routes,["discover","discover"]);
    assert.equal(doc.querySelector('[data-testid="tab-following"]').getAttribute("aria-pressed"),"true");
    assert.ok(doc.querySelector('[data-testid="tab-listening-room"]'));
  });
});

test("community keeps real releases and reaction IDs but hides public numeric rankings",()=>{
  const release={id:"release-one",title:"A real fixture",artist:{id:"artist-one",name:"نور"},releasedAt:1,inspirational:false,comments:false,tags:["Oud"],art:0,stats:{listens:812345671,reactions:{like:812345672,love:812345673,inspired:812345674}}};
  globalThis.__cosmicCommunity={releases:[release],artists:[],sections:{"Most Loved":["release-one"],"Trending Songs":["release-one"],"New Releases":["release-one"],"Hidden Gems":[],"Inspirational Music":[]},featured:release,artist:null,comments:[],myComment:null,canEngage:true,reactionBySong:{},saved:[],following:[],playlists:[],own:[]};
  try{
    const doc=domOf(ui.Community,{songId:"release-one",artistId:null,signIn:"/login"}).window.document;
    assert.match(doc.body.textContent,/A real fixture/);
    assert.match(doc.body.textContent,/Felt this/);
    assert.doesNotMatch(doc.body.textContent,/812.?345.?67[1-4]/);
  }finally{globalThis.__cosmicCommunity=null;}
});

test("decorative geometry is deterministic and SVG coordinates are rounded",()=>{
  const markup=render(ui.FlowerOfLife);
  assert.equal(markup,render(ui.FlowerOfLife));
  const doc=new JSDOM(markup).window.document;
  for(const node of doc.querySelectorAll("[cx],[cy]"))for(const attr of ["cx","cy"]){
    const value=node.getAttribute(attr);if(value!==null)assert.match(value,/^-?\d+(?:\.\d{1,2})?$/);
  }
});
