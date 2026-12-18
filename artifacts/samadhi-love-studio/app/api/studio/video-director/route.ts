import {privateWorkspace} from "../../../studio-access";
import {privateHeaders} from "../store";
import {readBoundedText,recoverableRoute} from "../request-errors";
import {serverStorage as env} from "../../../server/storage";
import {hasExplicitWords,cleanWordsMessage} from "../../../clean-content";
import {directVideo,type DirectorInput} from "../../../server/video-director";
import {readSwitchboard} from "../../../server/engine-switchboard";
import {songwriterKey} from "../../../server/songwriter";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
/** Free for signed-in members, a few cents each for the Studio, so a daily limit keeps it fair. */
const directorDailyLimit=20;
const usageKey=(owner:string)=>`private/video-director-usage/${encodeURIComponent(owner)}/${new Date().toISOString().slice(0,10)}.json`;

export const POST=recoverableRoute(async(request:Request)=>{
  const access=await privateWorkspace();
  if(!access)return json({error:"Sign in to use the Video Director."},401);
  if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Open the Studio directly."},403);
  const key=songwriterKey();
  if(!key)return json({error:"The Video Director isn't switched on yet."},503);
  let raw:Partial<DirectorInput>&{parts?:unknown};
  try{raw=JSON.parse(await readBoundedText(request,12000));}catch{return json({error:"Invalid request."},400);}
  const text=(v:unknown,max:number)=>typeof v==="string"?v.slice(0,max):"";
  const parts=Array.isArray(raw.parts)?raw.parts.slice(0,8).map(p=>({name:text((p as {name?:unknown}).name,60).trim(),lyrics:text((p as {lyrics?:unknown}).lyrics,260)})).filter(p=>p.name):[];
  if(!parts.length)return json({error:"This song has no parts to direct yet."},400);
  const input:DirectorInput={title:text(raw.title,100),style:text(raw.style,400),story:text(raw.story,800),kind:raw.kind==="music"?"music":"lyric",parts,withPerson:raw.withPerson===true};
  if(hasExplicitWords(input.title,input.style,input.story))return json({error:cleanWordsMessage},422);
  const bucket=env.BUCKET;
  const used=bucket?await bucket.get(usageKey(access.id)).then(o=>o?o.json<{count?:number}>():null).then(v=>typeof v?.count==="number"?v.count:0).catch(()=>0):0;
  if(used>=directorDailyLimit)return json({error:`You've used today's ${directorDailyLimit} Video Director plans. It's back tomorrow.`},429);
  await bucket?.put(usageKey(access.id),JSON.stringify({count:used+1}),{httpMetadata:{contentType:"application/json"}});
  try{
    const plan=await directVideo(key,(await readSwitchboard()).songwriterModel,input);
    return json({...plan,remaining:Math.max(0,directorDailyLimit-used-1)});
  }catch(error){return json({error:error instanceof Error?error.message:"The Video Director couldn't answer just now."},502);}
},"The Video Director couldn't answer just now.");
