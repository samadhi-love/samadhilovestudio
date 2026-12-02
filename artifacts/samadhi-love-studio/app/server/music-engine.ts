import {serverStorage as env} from "./storage";
import type {MusicEngine,MusicEngineStatus} from "../music-engine-data";
import {canSpend,ensureCreditAccount,managedAvailable} from "../credits/account-ledger";
const preferenceKey=(owner:string)=>`private/music-engine/${encodeURIComponent(owner)}.json`;
// Secret names are case-sensitive; accept common spellings so a lowercase Replit Secret still works.
export function falKey(){const e=env as Cloudflare.Env&Record<string,string|undefined>;return (e.FAL_KEY??e.Fal_key??e.Fal_Key??e.fal_key??e["FAL-KEY"]??e["fal-key"])?.trim()??"";}
/** Members on Studio credits (Dec 2026) sing with the Studio voice (ACE-Step on the Studio's fal account) by default,
 *  or choose the premium ElevenLabs voice. ACE-Step for a member only ever runs inside a credit reservation. */
export async function memberStudioVoice(owner:string){
  if(env.STUDIO_CREDITS_ENABLED!=="1"||!managedAvailable()||!falKey())return false;
  const account=await ensureCreditAccount(owner);
  return account.funding==="studio"&&canSpend(account);
}
async function savedEngine(owner:string):Promise<MusicEngine>{
  const saved=await env.BUCKET?.get(preferenceKey(owner));
  const value=saved?await saved.json<{engine?:unknown}>():null;
  return value?.engine==="elevenlabs"?"elevenlabs":"ace-step";
}
export async function musicEngineStatus(access:{id:string;role:string}):Promise<MusicEngineStatus>{
  if(access.role!=="owner"){
    if(!await memberStudioVoice(access.id))return {owner:false,preferred:"elevenlabs",engine:"elevenlabs",configured:false,notice:""};
    const preferred=await savedEngine(access.id);
    return {owner:false,member:true,preferred,engine:preferred,configured:true,notice:""};
  }
  const saved=await env.BUCKET?.get(preferenceKey(access.id));
  const value=saved?await saved.json<{engine?:unknown}>():null;
  const preferred:MusicEngine=value?.engine==="elevenlabs"?"elevenlabs":"ace-step";
  const configured=!!falKey();
  const engine=preferred==="ace-step"&&configured?"ace-step":"elevenlabs";
  return {owner:true,preferred,engine,configured,notice:preferred==="ace-step"&&!configured?"ACE-Step is not connected yet. Using your ElevenLabs connection instead.":""};
}
export async function saveMusicEngine(owner:string,engine:MusicEngine){
  if(!env.BUCKET)throw new Error("Private settings storage is unavailable.");
  const saved=await env.BUCKET.put(preferenceKey(owner),JSON.stringify({engine}),{httpMetadata:{contentType:"application/json"}});
  if(!saved)throw new Error("Engine preference could not be saved.");
}
