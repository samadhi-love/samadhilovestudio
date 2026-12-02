import {brand as studioBrand} from "./brand";
/** A scene may also carry a short moving clip made from its picture (music videos, Dec 2026). */
/** sync: a singing shot. It plays from the start of each matching song part (never looped), so the lips match the words. */
export type SceneClip={asset:string;duration:number;sync?:boolean;start?:number};
export type AdPhotoStory={photos:{asset:string;name:string;clip?:SceneClip}[];motion:'zoom'|'drift'|'still';fit:'cover'|'contain';transition:'dissolve'|'cut';prompt:string;
 /** Samadhi (Nov 2026): picture scenes change with the song parts (verse, chorus…). Missing = on whenever the song has parts. */
 followSections?:boolean};
export function isAdPhotoStory(value:unknown):value is AdPhotoStory{const v=value as AdPhotoStory;return !!v&&Array.isArray(v.photos)&&v.photos.length<=8&&v.photos.every(p=>p&&/^[\w-]{1,80}$/.test(p.asset)&&typeof p.name==='string'&&p.name.length<=100&&(p.clip===undefined||!!p.clip&&/^[\w-]{1,80}$/.test(p.clip.asset)&&Number.isFinite(p.clip.duration)&&p.clip.duration>0&&p.clip.duration<=60&&(p.clip.sync===undefined||typeof p.clip.sync==='boolean')&&(p.clip.start===undefined||Number.isFinite(p.clip.start)&&p.clip.start>=0)))&&['zoom','drift','still'].includes(v.motion)&&['cover','contain'].includes(v.fit)&&['dissolve','cut'].includes(v.transition)&&typeof v.prompt==='string'&&v.prompt.length<=1500&&(v.followSections===undefined||typeof v.followSections==='boolean');}
/** Equal scene timing is deterministic in preview and export; no random or wall-clock animation. */
export type SongPart={name:string;time:number;end:number};
export type PhotoScene={start:number;end:number;photo:number};
/** One picture scene per song part inside [start,end]. Parts with the same name (every "Chorus") share one picture,
 * so the chorus always comes back to its own scene. Before the first part, the first part's picture shows.
 * Returns null when the song has fewer than two timed parts (then pictures share the time equally, as before). */
/** "Verse 1" and "Verse 2" are one kind of part; every "Chorus" is the same part. */
export const partKey=(name:string)=>name.trim().toLowerCase().replace(/\s*\d+$/,"")||"part";
/** Move a scene change to the nearest beat when one is close (within 0.6 s and half a beat), so pictures change on the music. */
export function snapToBeat(time:number,beats:readonly number[]|undefined){
 if(!beats?.length)return time;
 let lo=0,hi=beats.length-1;
 while(lo<hi){const mid=(lo+hi)>>1;if(beats[mid]<time)lo=mid+1;else hi=mid;}
 const candidates=[beats[lo-1],beats[lo]].filter((b):b is number=>Number.isFinite(b));
 const best=candidates.reduce((a,b)=>Math.abs(b-time)<Math.abs(a-time)?b:a,candidates[0]);
 const gap=beats.length>1?(beats[Math.min(beats.length-1,lo)]-beats[Math.max(0,lo-1)])||.5:.5;
 return Math.abs(best-time)<=Math.min(.6,Math.max(.12,gap/2))?best:time;
}
export function photoScenesForParts(parts:readonly SongPart[]|undefined,start:number,end:number,count:number,beats?:readonly number[]):PhotoScene[]|null{
 if(!parts||count<1||!(end>start))return null;
 const timed=parts.filter(p=>Number.isFinite(p.time)&&Number.isFinite(p.end)&&p.end>p.time&&p.end>start&&p.time<end).slice().sort((a,b)=>a.time-b.time);
 if(timed.length<2)return null;
 const key=partKey;
 const order=new Map<string,number>();
 const scenes:PhotoScene[]=[];
 for(const part of timed){
  const k=key(part.name);
  if(!order.has(k))order.set(k,order.size%count);
  const sceneStart=Math.max(start,part.time),sceneEnd=Math.min(end,part.end);
  if(sceneEnd<=sceneStart)continue;
  if(scenes.length&&sceneStart<scenes[scenes.length-1].end)scenes[scenes.length-1].end=sceneStart;
  scenes.push({start:sceneStart,end:sceneEnd,photo:order.get(k)!});
 }
 if(scenes.length<2)return null;
 scenes[0].start=start;
 for(let i=1;i<scenes.length;i++){
  const snapped=snapToBeat(scenes[i].start,beats);
  if(snapped>scenes[i-1].start+.25&&snapped<scenes[i].end-.25)scenes[i].start=snapped;
  scenes[i-1].end=scenes[i].start; // no gaps: each scene holds until the next part begins
 }
 scenes[scenes.length-1].end=end;
 return scenes;
}
export function photoStoryFrame(time:number,start:number,end:number,count:number,dissolve:boolean,scenes?:PhotoScene[]|null){
 if(scenes?.length){
  const t=Math.max(start,Math.min(end-.000001,time));
  let i=scenes.findIndex(s=>t>=s.start&&t<s.end);if(i<0)i=t<scenes[0].start?0:scenes.length-1;
  const scene=scenes[i],span=Math.max(.001,scene.end-scene.start),progress=Math.max(0,Math.min(1,(t-scene.start)/span));
  const following=scenes[i+1],fade=Math.min(.45,span*.25);
  const next=following?following.photo:scene.photo;
  return{index:scene.photo,progress,elapsed:t-scene.start,next,blend:dissolve&&following&&next!==scene.photo?Math.max(0,Math.min(1,(progress*span-(span-fade))/fade)):0};
 }
 const duration=Math.max(.001,end-start),elapsed=Math.max(0,Math.min(duration-.000001,time-start)),span=duration/Math.max(1,count),index=Math.min(count-1,Math.floor(elapsed/span)),progress=(elapsed-index*span)/span;
 return{index,progress,elapsed:elapsed-index*span,next:Math.min(count-1,index+1),blend:dissolve&&index<count-1?Math.max(0,Math.min(1,(progress*span-(span-Math.min(.45,span*.25)))/Math.min(.45,span*.25))):0};
}
/** Where to read a scene's clip: it plays forward, then back, so a 4-second clip covers a long song part smoothly. */
export function sceneClipTime(elapsed:number,duration:number){
 if(!(duration>0)||!Number.isFinite(elapsed))return 0;
 const d=Math.max(.05,duration-.05),cycle=((Math.max(0,elapsed)%(2*d))+2*d)%(2*d);
 return cycle<=d?cycle:2*d-cycle;
}
export function photoPromptLook(prompt:string):Pick<AdPhotoStory,'motion'|'fit'|'transition'>{return{motion:/\b(still|static|no motion)\b/i.test(prompt)?'still':/\b(pan(?:ning)?|drift(?:ing)?|float(?:ing)?)\b/i.test(prompt)?'drift':'zoom',fit:/\b(whole|uncropped|fit)\b/i.test(prompt)?'contain':'cover',transition:/\b(cuts?|punchy|fast)\b/i.test(prompt)?'cut':'dissolve'};}
export function adVisualBrief(brand:string,cta:string,prompt:string){return `Create a short product advertising visual for ${brand||'my brand'}. ${prompt||'Elegant product reveal, warm light, subtle cosmic atmosphere, clean space for branding.'}\nUse the uploaded product photo as reference. Preserve the product shape and identity. Do not invent product claims or endorsements. Leave text and logos out of the generated footage; I will overlay the exact logo and wording in ${studioBrand.name}. Final call to action added separately: ${cta||'Learn more'}. No soundtrack needed; the Studio song will be used.`;}
