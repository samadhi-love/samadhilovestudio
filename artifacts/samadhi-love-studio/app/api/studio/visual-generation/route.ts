import { rateLimited } from "../../../server/rate-limit";
import { serverStorage as env } from "../../../server/storage";
import { privateWorkspace } from "../../../studio-access";
import { hasExplicitWords, isExplicitSong } from "../../../clean-content";
import { visualActive, visualDownloadUrl, visualId, visualRequestId, visualSignature, type VisualJob, type VisualMode } from "../../../visual-generation-data";
import { privateHeaders, readStudio } from "../store";
import { readBoundedText, recoverableRoute } from "../request-errors";
import { resolveElevenLabsKey } from "../elevenlabs/vault";
import { visualFailure, visualJson, visualPayload, visualPlan, visualProvider } from "./provider";
import { providerMediaRequest, falRequest, falMediaRequest } from "../../../server/ai-provider";
import { falKey } from "../../../server/music-engine";
import { falQueueApp, falVisualEndpoint, falVisualFailure, falVisualOutput, falVisualPayload, visualRoute, type VisualService } from "./fal-visual";
import { CreditError, ensureCreditAccount, managedAvailable, reserveJob, settleJob } from "../../../credits/account-ledger";
import { visualPrices, type Operation } from "../../../credits/data";
import { mentionsChildren } from "../../../music-video-plan";
import { checkPicture, pictureCheckMaxBytes, remakePrompt } from "../../../server/picture-check";
import { songwriterKey } from "../../../server/songwriter";
import { readSwitchboard } from "../../../server/engine-switchboard";

export const dynamic = "force-dynamic";
type StoredJob = VisualJob & { providerId?:string; reference?:string; references?:string[]; audio?:string; touchedAt?:number;
  /** "studio": paid with Studio credits through the Studio's own ElevenLabs key (credits held until the result arrives). */
  funding?:"studio"|"own"; credits?:number;
  /** For photos of a person and singing shots: who the member confirmed the face belongs to, and when. Private record. */
  faceConsent?:"me"|"permission"; consentAt?:string;
  /** Which service made it (smart routing, Dec 2026). Older jobs without it were made by ElevenLabs. */
  provider?:VisualService; falApp?:string };

/** Members on Studio credits use the Studio's ElevenLabs key; everyone else keeps using their own connection. */
async function visualFunding(owner:string) {
  if(env.STUDIO_CREDITS_ENABLED!=="1"||!managedAvailable()||!env.DB)return {studio:false,balance:0};
  const account=await ensureCreditAccount(owner);
  return {studio:account.funding==="studio",balance:account.balance};
}
/** After this long, an unconfirmed request stops counting as running (and, if paid with credits, is refunded). */
const uncertainAfter=30*60*1000;
const visualOperation=(mode:VisualMode):Operation=>mode==="image"?"picture":mode==="sing"?"singing":"clip";
/** Seconds of sung audio in a prepared 16-bit WAV, read from its header. */
function wavSeconds(bytes:Uint8Array){
  if(bytes.length<44)return 0;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),channels=view.getUint16(22,true),rate=view.getUint32(24,true),bits=view.getUint16(34,true);
  const size=view.getUint32(40,true);
  return channels&&rate&&bits?Math.min(size,bytes.length-44)/(rate*channels*bits/8):0;
}
/** Credits move only when the outcome is known: kept when the result is saved, returned when it fails. */
async function settleVisual(owner:string,job:StoredJob){
  if(job.status!=="ready"&&job.status!=="failed")return;
  // The prepared piece of the song a singing shot used is only needed until the shot is finished; then it is deleted.
  if(job.audio&&visualId(job.audio))try{await env.BUCKET?.delete(`lyric-assets/${encodeURIComponent(owner)}/${job.song}/${job.audio}`);}catch{/* a leftover file is harmless */}
  if(job.funding!=="studio")return;
  try{await settleJob(owner,job.id,job.status==="failed");}catch{/* The held job stays visible in Credits & Usage for owner recovery. */}
}
const prefix = (owner:string,song:string) => `lyric-assets/${encodeURIComponent(owner)}/${song}/`;
const jobKey = (owner:string,song:string,id:string) => prefix(owner,song)+"visual-jobs/"+id+".json";
const problem = (error:string,status:number) => Response.json({error},{status,headers:privateHeaders});
const publicJob = ({providerId: _provider, reference: _reference, references: _references, audio: _audio, touchedAt: _touch, provider: _service, falApp: _app, faceConsent: _consent, consentAt: _consentAt, ...job}:StoredJob):VisualJob => job;
/** fal is paid by the Studio, so it is used for members on Studio credits and for the owner, never for own-key members. */
const falAllowed=(role:string,studio:boolean)=>!!falKey()&&(studio||role==="owner");
/** A media link from a finished fal job: fal's own storage or Google Cloud Storage, never anything else. */
function falDownload(value:string){
  try{const url=new URL(value);
    if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
    if(url.hostname==="fal.media"||url.hostname.endsWith(".fal.media"))return {url:url.href,fetch:falMediaRequest};
    if(url.hostname==="storage.googleapis.com")return {url:url.href,fetch:providerMediaRequest};
  }catch{/* not a URL */}
  return null;
}
const json = (value:unknown) => Response.json(value,{headers:privateHeaders});
async function listJobs(owner:string,song:string) {
  const objects = await env.BUCKET!.list({prefix:prefix(owner,song)+"visual-jobs/",limit:101});
  const jobs = await Promise.all(objects.objects.map(async o => {
    const item = await env.BUCKET!.get(o.key);
    return item ? JSON.parse(await item.text()) as StoredJob : null;
  }));
  return {jobs:jobs.filter((j):j is StoredJob=>!!j).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),full:objects.truncated};
}
async function ownedSong(owner:string,id:string) {
  const {data} = await readStudio(owner);
  const song = data?.songs.find(s=>s.id===id&&!s.deletedAt);
  return song&&!isExplicitSong(song) ? song : null;
}
async function getVisuals(request:Request) {
  const access = await privateWorkspace();
  if (!access) return problem("Sign in to open your visual library.",401);
  const song = new URL(request.url).searchParams.get("song");
  if (!visualId(song)) return problem("Choose a song first.",400);
  if (!await ownedSong(access.id,song)) return problem("Song not found in your library.",404);
  if (!env.BUCKET) return problem("Private visual storage is unavailable.",503);
  const {jobs} = await listJobs(access.id,song);
  // Requests paid with Studio credits that could not be confirmed for 30 minutes are closed and refunded,
  // so credits are never stuck and the three running slots free up by themselves.
  for(const job of jobs){
    if(job.funding!=="studio"||!["unknown","submitting"].includes(job.status)||Date.now()-Date.parse(job.createdAt)<uncertainAfter)continue;
    const recordKey=jobKey(access.id,song,job.id),record=await env.BUCKET.get(recordKey);
    if(!record)continue;
    const closed:StoredJob={...job,status:"failed",error:"This request could not be confirmed within 30 minutes, so it was closed and its credits were returned."};
    const saved=await env.BUCKET.put(recordKey,JSON.stringify(closed),{onlyIf:{etagMatches:record.etag},httpMetadata:{contentType:"application/json"}});
    if(saved){await settleVisual(access.id,closed);Object.assign(job,closed);}
  }
  const key = await resolveElevenLabsKey(access.id);
  const funding = await visualFunding(access.id);
  const assets=await env.BUCKET.list({prefix:prefix(access.id,song),limit:1000,include:["customMetadata","httpMetadata"]} as R2ListOptions);
  const images=assets.objects.filter(o=>o.customMetadata?.kind==="background"&&(!o.customMetadata.generation||jobs.some(j=>j.id===o.customMetadata?.generation&&j.status==="ready"))&&visualId(o.key.slice(prefix(access.id,song).length))).map(o=>({id:o.key.slice(prefix(access.id,song).length),label:jobs.find(j=>j.asset===o.key.slice(prefix(access.id,song).length))?.prompt.slice(0,70)??"Uploaded image · "+o.key.split("/").pop()!.slice(0,8)}));
  // A music video batch running on the server: show where it stands, and resume it if this server restarted.
  const saved=await readBatch(access.id,song);
  if(saved?.batch.status==="running")void driveBatch({id:access.id,role:access.role},song);
  return json({configured:!!key||funding.studio||falAllowed(access.role,false),jobs:jobs.map(publicJob),images,batch:publicBatch(saved?.batch??null),
    credits:funding.studio?{funding:"studio",balance:funding.balance,prices:visualPrices}:{funding:"own"}});
}

async function postVisuals(request:Request) {
  const access = await privateWorkspace();
  if (!access) return problem("Sign in to generate visuals.",401);
  { const tooFast = rateLimited("visuals", access.id); if (tooFast) return tooFast; }
  if (request.headers.get("origin") !== new URL(request.url).origin) return problem("Open Studio directly to generate visuals.",403);
  let input:Record<string,unknown>;
  try { input=JSON.parse(await readBoundedText(request,8000)); } catch { return problem("Check the visual request.",400); }
  if (input?.action==="batch"||input?.action==="batch-stop") return batchAction({id:access.id,role:access.role},input);
  return handleVisual({id:access.id,role:access.role},input);
}
type Member={id:string;role:string};
/** Everything after sign-in, so the background queue can act for the member with the same rules and records. */
async function handleVisual(access:Member,input:Record<string,unknown>):Promise<Response> {
  if (!input||!visualId(input.song)) return problem("Choose a song first.",400);
  const song=await ownedSong(access.id,input.song);
  if (!song) return problem("Song not found in your library.",404);
  const bucket=env.BUCKET;
  if (!bucket) return problem("Private visual storage is unavailable.",503);
  const ownKey=await resolveElevenLabsKey(access.id);
  const funding=await visualFunding(access.id);
  const managedKey=funding.studio?env.STUDIO_MANAGED_ELEVENLABS_KEY!:null;
  const needKey="Connect your own ElevenLabs key in Settings first. Visual generation needs Pro or higher and Image & Video (Flows) permission.";
  if(input.action==="check") return managedKey?json({tier:null,eligible:true,funding:"studio"}):falAllowed(access.role,false)?json({tier:null,eligible:true,funding:"own"}):ownKey?json(await visualPlan(ownKey)):problem(needKey,409);
  if(!visualRequestId(input.id))return problem("Use a valid generation request ID.",400);
  const recordKey=jobKey(access.id,song.id,input.id), record=await bucket.get(recordKey);
  if(input.action==="create") {
    const mode=input.mode as VisualMode;
    if(!["image","animate","video","sing"].includes(mode)||typeof input.prompt!=="string"||!input.prompt.trim()||input.prompt.length>1500||hasExplicitWords(input.prompt)||!["vertical","wide","square"].includes(String(input.format)))return problem("Describe a positive visual in up to 1,500 characters and choose a video shape.",400);
    if(input.billingConsent!==true||input.rightsConsent!==true)return problem("Confirm provider billing and permission to use your prompt and image before generating.",400);
    if(!visualId(input.source)||input.source!==(song.audioId??song.id)&&!song.audioHistory?.some(a=>a.audioId===input.source))return problem("This recording changed. Reopen its video project before generating.",409);
    const reference=(mode==="animate"||mode==="sing")&&visualId(input.reference)?input.reference:undefined;
    if(mode==="animate"&&!reference)return problem("Choose one of this song’s uploaded or generated images to animate.",400);
    if(mode==="sing"&&!reference)return problem("Choose a photo of the singer for this singing shot.",400);
    const audioId=mode==="sing"&&visualId(input.audio)?input.audio:undefined;
    if(mode==="sing"&&!audioId)return problem("Prepare the part of the song this singing shot sings first.",400);
    // Reference photos of the artist keep the same person in every picture (images only, up to five).
    const rawReferences=input.references===undefined?[]:input.references;
    if(!Array.isArray(rawReferences)||rawReferences.length>5||!rawReferences.every(visualId)||new Set(rawReferences).size!==rawReferences.length)return problem("Use up to five different reference photos from this song.",400);
    const references=mode==="image"&&rawReferences.length?rawReferences as string[]:undefined;
    // A real person's face (reference photos or a singing shot) needs their consent, adults only, never children.
    const usesFace=!!references?.length||mode==="sing";
    const faceConsent=input.faceConsent==="me"||input.faceConsent==="permission"?input.faceConsent:undefined;
    if(usesFace&&!faceConsent)return problem("Confirm that the person in the photo is you, or an adult who gave you permission to use their face.",400);
    if(usesFace&&mentionsChildren(String(input.prompt)))return problem("Photos of real people can't be used for scenes about children. Remove the photos of the person, or change the story.",400);
    if(record) {
      const job=JSON.parse(await record.text()) as StoredJob;
      if(job.mode!==mode||job.prompt!==input.prompt.trim()||job.source!==input.source||job.format!==input.format||job.reference!==reference||JSON.stringify(job.references??[])!==JSON.stringify(references??[])||job.audio!==audioId)return problem("This request ID already belongs to another generation. Refresh the library.",409);
      return json({job:publicJob(job)}); // Never send a billable request twice.
    }
    const existing=await listJobs(access.id,song.id);
    if(existing.full||existing.jobs.length>=100)return problem("This song has reached its 100-generation history limit. Reuse saved visuals or choose another project.",409);
    if(existing.jobs.filter(j=>visualActive(j)||j.status==="unknown"&&Date.now()-Date.parse(j.createdAt)<uncertainAfter).length>=3)return problem("Finish or recover the active visual jobs before starting another.",409);
    const key=managedKey??ownKey;
    // Smart routing: the first service that can take this kind of creation, then its backup.
    const services=visualRoute(mode,env.STUDIO_VISUAL_ROUTE).filter(s=>s==="fal"?falAllowed(access.role,!!managedKey):!!key);
    if(!services.length)return problem(needKey,409);
    if(services[0]==="elevenlabs"&&!managedKey){
      const plan=await visualPlan(key!);
      if(plan.eligible===false&&services.length===1)return problem("Your ElevenLabs workspace needs Pro or higher for its Image & Video API. Your music connection is unchanged.",402);
      if(plan.eligible===false)services.shift();
    }
    let frame:{content_base64:string;mime_type:string}|undefined;
    const ownedImage=async(id:string)=>{
      const asset=await bucket.get(prefix(access.id,song.id)+id), mime=asset?.httpMetadata?.contentType??"";
      if(!asset||asset.customMetadata?.kind!=="background"||!["image/png","image/jpeg","image/webp"].includes(mime)||asset.size>15*1024*1024)return "Choose an owned JPG, PNG or WebP image up to 15 MB.";
      const bytes=new Uint8Array(await asset.arrayBuffer());
      if(!visualSignature(bytes,mime))return "This reference is not a readable image file. Upload a new PNG, JPG or WebP.";
      let binary="";
      for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      return {content_base64:btoa(binary),mime_type:mime,size:bytes.length};
    };
    if(reference) {
      const image=await ownedImage(reference);
      if(typeof image==="string")return problem(image,400);
      frame={content_base64:image.content_base64,mime_type:image.mime_type};
    }
    let sung:{content_base64:string;mime_type:string}|undefined,sungSeconds=0;
    if(audioId){
      const asset=await bucket.get(prefix(access.id,song.id)+audioId);
      if(!asset||asset.customMetadata?.kind!=="lipsync"||asset.httpMetadata?.contentType!=="audio/wav"||asset.size>12*1024*1024)return problem("Prepare the part of the song again; that audio is not available.",400);
      const bytes=new Uint8Array(await asset.arrayBuffer());
      if(!visualSignature(bytes,"audio/wav"))return problem("That audio is not a readable WAV file. Prepare the part again.",400);
      let binary="";
      for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      sung={content_base64:btoa(binary),mime_type:"audio/wav"};
      sungSeconds=wavSeconds(bytes);
      if(!(sungSeconds>=1&&sungSeconds<=60))return problem("A singing shot can sing from 1 second up to about a minute.",400);
    }
    const referenceImages:{content_base64:string;mime_type:string}[]=[];
    let referenceBytes=0;
    for(const id of references??[]){
      const image=await ownedImage(id);
      if(typeof image==="string")return problem(image,400);
      referenceBytes+=image.size;
      if(referenceBytes>24*1024*1024)return problem("These reference photos are too large together. Use smaller photos (about 4 MB each).",400);
      referenceImages.push({content_base64:image.content_base64,mime_type:image.mime_type});
    }
    // Studio credits are set aside before the paid request and only kept once the result is saved.
    let held:{credits:number}|undefined;
    if(managedKey){
      try{held=await reserveJob(access.id,visualOperation(mode),sungSeconds,input.id,typeof input.creditsAccepted==="number"?input.creditsAccepted:null);}
      catch(error){return problem(error instanceof CreditError?error.message:"Your credits could not be checked. Nothing was charged; try again.",error instanceof CreditError?error.status:503);}
    }
    const job:StoredJob={...(held?{funding:"studio" as const,credits:held.credits}:{}),id:input.id,song:song.id,source:input.source,mode,prompt:input.prompt.trim(),format:input.format as VisualJob['format'],createdAt:new Date().toISOString(),status:"submitting",...(usesFace?{faceConsent,consentAt:new Date().toISOString()}:{}),reference,...(references?{references}:{}),...(audioId?{audio:audioId}:{}),touchedAt:Date.now()};
    // This immutable receipt must exist before the paid POST. Ambiguous outcomes require recovery, never automatic resubmission.
    const claim=await bucket.put(recordKey,JSON.stringify(job),{onlyIf:{etagDoesNotMatch:"*"},httpMetadata:{contentType:"application/json"}});
    if(!claim){if(held)await settleVisual(access.id,{...job,status:"failed"});return problem("This generation was already submitted. Refresh its status.",409);}
    // Each service is tried once. A clear "no" before acceptance moves on to the backup; anything unclear stops,
    // so a paid request is never sent twice. Credits were held once above and settle once below.
    // Each refusal is kept, so a failure shows every service's reason (not only the backup's).
    const refusals:string[]=[];
    for(const [index,service] of services.entries()){
      job.provider=service;
      const last=index===services.length-1;
      try {
        if(service==="fal"){
          const endpoint=falVisualEndpoint(mode,referenceImages.length>0);
          const response=await falRequest(falKey(),"/"+endpoint,{method:"POST",body:JSON.stringify(falVisualPayload(mode,job.prompt,job.format,frame,referenceImages,sung)),signal:AbortSignal.timeout(45_000)});
          if(!response.ok){
            const status=response.status;await response.body?.cancel();
            if([400,401,402,403,404,422,429].includes(status)){job.status="failed";job.error=falVisualFailure(status);refusals.push(`fal.ai (${status}): ${job.error}`);if(last)break;continue;}
            job.status="unknown";job.error=falVisualFailure(status);break;
          }
          const body=await visualJson(response);
          if(!visualId(body.request_id))throw new Error("Unknown provider receipt");
          job.providerId=body.request_id;job.falApp=falQueueApp(endpoint);job.status="pending";job.error=undefined;break;
        }
        const response=await visualProvider(key!,mode==="image"?"image":"video",undefined,visualPayload(mode,job.prompt,job.format,frame,referenceImages,sung));
        if(!response.ok) {
          const status=response.status;await response.body?.cancel();
          if([400,401,402,403,404,422,429].includes(status)){job.status="failed";job.error=visualFailure(status);refusals.push(`ElevenLabs (${status}): ${job.error}`);if(last)break;continue;}
          job.status="unknown";job.error=visualFailure(status);break;
        }
        const body=await visualJson(response);
        if(!visualId(body.id)||body.status!=="pending")throw new Error("Unknown provider receipt");
        job.providerId=body.id;job.status="pending";job.error=undefined;break;
      } catch {
        job.status="unknown";
        job.error=service==="fal"?"fal.ai may have accepted the request. Check again shortly; Studio will not submit it again automatically.":"The provider may have accepted the request. Check ElevenLabs Image & Video history, then recover its generation ID here. Studio will not submit it again automatically.";
        break;
      }
    }
    if(job.status==="failed"&&refusals.length>1)job.error=refusals.join(" · ").slice(0,600);
    await bucket.put(recordKey,JSON.stringify(job),{onlyIf:{etagMatches:claim.etag},httpMetadata:{contentType:"application/json"}});
    await settleVisual(access.id,job);
    return json({job:publicJob(job)});
  }
  if(!record)return problem("This generation is not in your private library.",404);
  let job=JSON.parse(await record.text()) as StoredJob;
  if(input.action!=="refresh"&&input.action!=="recover")return problem("Choose a supported visual action.",400);
  // A credit-paid job is checked with the Studio's key; a personal one with the member's own key.
  const key=job.provider==="fal"?falKey()||null:job.funding==="studio"?env.STUDIO_MANAGED_ELEVENLABS_KEY||null:ownKey;
  if(!key)return problem(job.provider==="fal"?"The Studio's fal.ai connection is missing. The owner should check FAL_KEY in Secrets.":needKey,409);
  if(job.status==="ready"||job.status==="failed")return json({job:publicJob(job)});
  if(job.status==="submitting"&&Date.now()-(job.touchedAt??0)<90000)return json({job:publicJob(job)});
  if(job.status==="importing"&&Date.now()-(job.touchedAt??0)<90000)return json({job:publicJob(job)});
  if(input.action==="recover") {
    if(!["unknown","submitting"].includes(job.status)||!visualId(input.providerId))return problem("Paste the generation ID from your own ElevenLabs history for this unresolved request.",400);
    job.providerId=input.providerId;
  }
  if(!job.providerId) {
    job={...job,status:"unknown",error:"No provider receipt was saved. Check ElevenLabs Image & Video history before generating again; paste its generation ID to recover without another charge."};
    await bucket.put(recordKey,JSON.stringify(job),{onlyIf:{etagMatches:record.etag}});
    return json({job:publicJob(job)});
  }
  let body:Record<string,unknown>;
  if(job.provider==="fal"){
    const app=job.falApp??"";
    if(!/^fal-ai\/(?:nano-banana|kling-video|creatify)$/.test(app))return problem("This generation's fal.ai reference is incomplete. Contact support; nothing was charged twice.",502);
    const status=await falRequest(key,`/${app}/requests/${job.providerId}/status`,{signal:AbortSignal.timeout(30_000)});
    if(!status.ok){await status.body?.cancel();return problem("Could not check fal.ai right now. Try again shortly.",502);}
    const state=await visualJson(status);
    if(state.status==="IN_QUEUE")body={id:job.providerId,status:"pending"};
    else if(state.status==="IN_PROGRESS")body={id:job.providerId,status:"generating"};
    else if(state.status==="COMPLETED"){
      const output=await falRequest(key,`/${app}/requests/${job.providerId}`,{signal:AbortSignal.timeout(30_000)});
      if(!output.ok){
        const code=output.status;await output.body?.cancel();
        if(code>=400&&code<500)body={id:job.providerId,status:"failed",failure_reason:code===422?"moderated":"error"};
        else return problem("fal.ai finished, but its result could not be read yet. Check again shortly.",502);
      } else {
        const file=falVisualOutput(job.mode,await visualJson(output)),link=file&&falDownload(file.url);
        body=file&&link?{id:job.providerId,status:"completed",content_mime_type:file.mime,content_url:link.url,fal:true}:{id:job.providerId,status:"failed",failure_reason:"error"};
      }
    } else return problem("fal.ai returned an unknown job state. Check again later.",502);
  } else {
    const response=await visualProvider(key,job.mode==="image"?"image":"video",job.providerId);
    if(!response.ok){const status=response.status;await response.body?.cancel();return problem(visualFailure(status),502);}
    body=await visualJson(response);
  }
  if(body.id!==job.providerId)return problem("The provider returned a different generation. Retry checking status.",502);
  if(body.status==="failed")job={...job,status:"failed",error:body.failure_reason==="moderated"?"The provider declined this visual under its content rules. Revise the prompt before starting another generation.":job.provider==="fal"?"fal.ai could not finish this visual. Your credits were returned; try a different description.":"ElevenLabs could not finish this visual. Check provider history and billing before starting another generation."};
  else if(body.status==="pending"||body.status==="generating")job={...job,status:body.status,error:undefined};
  else if(body.status==="completed") {
    const mime=typeof body.content_mime_type==="string"?body.content_mime_type:"",falLink=body.fal===true&&typeof body.content_url==="string"?falDownload(body.content_url):null,url=falLink?falLink.url:visualDownloadUrl(body.content_url);
    if(!url||!(job.mode==="image"?["image/png","image/jpeg","image/webp"]:["video/mp4"]).includes(mime))return problem("The provider returned an unsupported visual format or storage host. Your paid result remains in ElevenLabs; contact support or download and upload it manually.",502);
    const lock=await bucket.put(recordKey,JSON.stringify({...job,status:"importing",touchedAt:Date.now()}),{onlyIf:{etagMatches:record.etag}});
    if(!lock)return problem("Another tab is saving this visual. Check again shortly.",409);
    const asset=prefix(access.id,song.id)+job.id,limit=(job.mode==="image"?15:120)*1024*1024;
    try {
      const media=await (falLink?falLink.fetch:providerMediaRequest)(url);
      const length=Number(media.headers.get("Content-Length"));
      if(!media.ok||!media.body||!Number.isSafeInteger(length)||length<1||length>limit){await media.body?.cancel();throw new Error();}
      // R2 requires a known-length stream. This also rejects truncated or oversized provider bodies.
      const stream=new FixedLengthStream(length);
      let size=0,header=new Uint8Array();
      const bounded=new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){size+=chunk.length;if(size>limit)throw new Error("Media too large");if(header.length<32){const next=new Uint8Array(Math.min(32,header.length+chunk.length));next.set(header);next.set(chunk.subarray(0,next.length-header.length),header.length);header=next;}controller.enqueue(chunk);}});
      // Stream the short clip into R2: never materialize 120 MB inside a Worker.
      const pipe=media.body.pipeThrough(bounded).pipeTo(stream.writable);
      await Promise.all([pipe,bucket.put(asset,stream.readable,{httpMetadata:{contentType:mime},customMetadata:{song:song.id,kind:job.mode==="image"?"background":"sourceVideo",source:job.source,createdAt:job.createdAt,generation:job.id}})]);
      if(!size||!visualSignature(header,mime))throw new Error();
      // Recheck deletion/ownership after a long provider download; never resurrect removed project data.
      if(!await ownedSong(access.id,song.id))throw new Error();
      job={...job,status:"ready",asset:job.id,mime,error:undefined};
    } catch {
      // Preserve paid bytes even when ownership recheck or final metadata save
      // fails. The durable provider job can import again without a new charge.
      job={...job,status:"pending",error:"Your visual was generated, but its private copy could not finish. Check again to retry the download without paying for another generation."};
    }
    await bucket.put(recordKey,JSON.stringify(job),{onlyIf:{etagMatches:lock.etag},httpMetadata:{contentType:"application/json"}});
    await settleVisual(access.id,job);
    return json({job:publicJob(job)});
  } else return problem("The provider returned an unknown job state. Check again later.",502);
  const saved=await bucket.put(recordKey,JSON.stringify(job),{onlyIf:{etagMatches:record.etag},httpMetadata:{contentType:"application/json"}});
  if(saved)await settleVisual(access.id,job);
  return json({job:publicJob(job)});
}

export const GET=recoverableRoute(getVisuals,"The visual library could not open. Your saved song is unchanged.");
export const POST=recoverableRoute(postVisuals,"The visual request could not finish. Refresh its saved status before generating again.");

/* ── Music video batches on the server (Dec 2026) ─────────────────────────────────────────────
 * The member approves a whole batch once; the server then starts up to three items at a time, checks on them,
 * starts each clip or singing shot once the picture it needs is ready, and keeps going after the page closes.
 * Every item still goes through handleVisual, so prices, consent, limits and "never charged twice" are the same. */
type BatchItem={key:string;mode:VisualMode;prompt:string;reference?:string;references?:string[];audio?:string;after?:string;
  faceConsent?:"me"|"permission";creditsAccepted?:number;jobId?:string;skipped?:boolean;error?:string;
  /** Picture check before paid motion: kept as is, remade once (remadeFrom = the first picture), kept after a failed remake, or not checked. */
  check?:"keep"|"remade"|"kept"|"unchecked";remadeFrom?:string;checkNote?:string};
type Batch={id:string;song:string;source:string;format:string;status:"running"|"done"|"stopped";items:BatchItem[];startedAt:string;updatedAt:string;message:string};
const batchKey=(owner:string,song:string)=>prefix(owner,song)+"visual-batch.json";
const publicBatch=(b:Batch|null)=>b?{id:b.id,status:b.status,message:b.message,startedAt:b.startedAt,updatedAt:b.updatedAt,
  items:b.items.map(i=>({key:i.key,mode:i.mode,jobId:i.jobId??null,skipped:!!i.skipped,error:i.error??null,...(i.check?{check:i.check}:{}),...(i.checkNote?{checkNote:i.checkNote}:{})}))}:null;
async function readBatch(owner:string,song:string){
  const object=await env.BUCKET?.get(batchKey(owner,song));
  return object?{batch:JSON.parse(await object.text()) as Batch,etag:object.etag}:null;
}
async function writeBatch(owner:string,batch:Batch,etag?:string){
  batch.updatedAt=new Date().toISOString();
  const saved=await env.BUCKET!.put(batchKey(owner,batch.song),JSON.stringify(batch),{...(etag?{onlyIf:{etagMatches:etag}}:{}),httpMetadata:{contentType:"application/json"}});
  return saved?saved.etag:null;
}
function validBatchItems(value:unknown):BatchItem[]|null{
  if(!Array.isArray(value)||!value.length||value.length>40)return null;
  const keys=new Set<string>(),items:BatchItem[]=[];
  for(const raw of value){
    const i=raw as BatchItem;
    if(!i||typeof i.key!=="string"||!/^[\w:.-]{1,80}$/.test(i.key)||keys.has(i.key)||!["image","animate","sing"].includes(i.mode)||typeof i.prompt!=="string"||!i.prompt.trim()||i.prompt.length>1500)return null;
    if(i.reference!==undefined&&!visualId(i.reference)||i.audio!==undefined&&!visualId(i.audio))return null;
    if(i.references!==undefined&&(!Array.isArray(i.references)||i.references.length>5||!i.references.every(visualId)))return null;
    if(i.after!==undefined&&!(keys.has(i.after)&&items.find(x=>x.key===i.after)?.mode==="image"))return null;
    if(i.faceConsent!==undefined&&i.faceConsent!=="me"&&i.faceConsent!=="permission")return null;
    if(i.creditsAccepted!==undefined&&!(Number.isInteger(i.creditsAccepted)&&i.creditsAccepted>=0&&i.creditsAccepted<=100000))return null;
    keys.add(i.key);
    items.push({key:i.key,mode:i.mode,prompt:i.prompt.trim(),...(i.reference?{reference:i.reference}:{}),...(i.references?{references:i.references}:{}),
      ...(i.audio?{audio:i.audio}:{}),...(i.after?{after:i.after}:{}),...(i.faceConsent?{faceConsent:i.faceConsent}:{}),...(i.creditsAccepted!==undefined?{creditsAccepted:i.creditsAccepted}:{})});
  }
  return items;
}
async function batchAction(access:Member,input:Record<string,unknown>):Promise<Response>{
  if(!visualId(input.song))return problem("Choose a song first.",400);
  const song=await ownedSong(access.id,input.song);
  if(!song)return problem("Song not found in your library.",404);
  if(!env.BUCKET)return problem("Private visual storage is unavailable.",503);
  const current=await readBatch(access.id,song.id);
  if(input.action==="batch-stop"){
    if(current&&current.batch.status==="running"){current.batch.status="stopped";current.batch.message="Paused. Scenes already started will still finish.";await writeBatch(access.id,current.batch,current.etag);}
    return json({batch:publicBatch(current?.batch??null)});
  }
  if(input.billingConsent!==true||input.rightsConsent!==true)return problem("Confirm the permission and cost before starting.",400);
  if(current?.batch.status==="running")return problem("Your music video is already being made. Pause it first to start a new batch.",409);
  const items=validBatchItems(input.items);
  if(!items||typeof input.source!=="string"||!visualId(input.source)||typeof input.format!=="string")return problem("Check the scenes to make.",400);
  const batch:Batch={id:crypto.randomUUID(),song:song.id,source:input.source,format:input.format,status:"running",items,startedAt:new Date().toISOString(),updatedAt:"",message:""};
  const saved=await writeBatch(access.id,batch,current?.etag);
  if(!saved)return problem("Your music video changed in another tab. Reload and try again.",409);
  void driveBatch(access,song.id);
  return json({batch:publicBatch(batch)});
}
/** One pass: check on running items, start what may start (three at a time), finish the batch when nothing is left. */
async function stepBatch(access:Member,song:string){
  const current=await readBatch(access.id,song);
  if(!current||current.batch.status!=="running")return current?.batch??null;
  const {batch}=current;let etag:string|null=current.etag;
  let jobs=(await listJobs(access.id,song)).jobs;
  const byId=()=>new Map(jobs.map(j=>[j.id,j]));
  for(const item of batch.items){
    const job=item.jobId?byId().get(item.jobId):undefined;
    if(job&&(visualActive(job)||job.status==="unknown"))await handleVisual(access,{action:"refresh",song,id:job.id}).catch(()=>null);
  }
  jobs=(await listJobs(access.id,song)).jobs;
  const now=byId();
  let running=jobs.filter(j=>visualActive(j)||j.status==="unknown"&&Date.now()-Date.parse(j.createdAt)<uncertainAfter).length;
  for(const item of batch.items){
    if(item.jobId||item.skipped||running>=3)continue;
    let reference=item.reference;
    if(item.after){
      const dep=batch.items.find(x=>x.key===item.after);
      let depJob=dep?.jobId?now.get(dep.jobId):undefined;
      // A remake that failed falls back to the first picture, so the clip is still made.
      if(dep?.remadeFrom&&depJob?.status==="failed"){const first=now.get(dep.remadeFrom);if(first?.status==="ready"&&first.asset){dep.jobId=dep.remadeFrom;dep.check="kept";depJob=first;}}
      if(dep?.skipped||depJob?.status==="failed"){item.skipped=true;item.error="Its picture could not be made.";continue;}
      if(depJob?.status!=="ready"||!depJob.asset)continue;
      // Before paying for motion, Claude looks at the picture once; a clearly broken one is remade once first.
      if(dep&&!dep.check){
        const verdict=await pictureVerdict(access,song,dep.prompt,depJob.asset);
        if(verdict?.verdict==="redo"){
          dep.remadeFrom=dep.jobId;dep.jobId=undefined;dep.check="remade";dep.checkNote=verdict.problem;dep.prompt=remakePrompt(dep.prompt,verdict.fix);
          etag=await writeBatch(access.id,batch,etag??undefined);
          if(!etag)return batch;
          continue;
        }
        dep.check=verdict?"keep":"unchecked";
      }
      reference=depJob.asset;
    } else if(item.mode==="animate"&&reference&&!item.check){
      // A picture made earlier (not in this batch) is also checked before paying for its motion. It is never remade
      // here, because that would be a new charge the member did not approve: the clip waits and the member decides.
      const verdict=await pictureVerdict(access,song,jobs.find(j=>j.asset===reference&&j.mode==="image")?.prompt??item.prompt,reference,true);
      if(verdict?.verdict==="redo"){
        item.check="kept";item.checkNote=verdict.problem;item.skipped=true;
        item.error=`Claude checked this picture before paying for motion: ${verdict.problem} Redo the picture, then make this clip.`;
        etag=await writeBatch(access.id,batch,etag??undefined);
        if(!etag)return batch;
        continue;
      }
      item.check=verdict?"keep":"unchecked";
    }
    item.jobId=crypto.randomUUID();
    etag=await writeBatch(access.id,batch,etag??undefined);
    if(!etag)return batch; // another pass is already working on this batch
    const reply=await handleVisual(access,{action:"create",song,id:item.jobId,source:batch.source,mode:item.mode,prompt:item.prompt,format:batch.format,
      reference:reference??"",...(item.references?{references:item.references}:{}),...(item.audio?{audio:item.audio}:{}),...(item.faceConsent?{faceConsent:item.faceConsent}:{}),
      ...(item.creditsAccepted!==undefined?{creditsAccepted:item.creditsAccepted}:{}),billingConsent:true,rightsConsent:true});
    if(!reply.ok){
      // A remake that can't start (for example, not enough credits) keeps the first picture instead.
      if(item.remadeFrom){await reply.body?.cancel();item.jobId=item.remadeFrom;item.check="kept";continue;}
      const message=String((await reply.json().catch(()=>({})) as {error?:string}).error??"This scene could not start.");
      item.skipped=true;item.error=message;
      if(reply.status===402){batch.status="stopped";batch.message="Out of credits. Your finished scenes are saved; add credits and press Start again to make the rest.";break;}
      continue;
    }
    running++;
  }
  if(batch.status==="running"){
    jobs=(await listJobs(access.id,song)).jobs;
    const later=new Map(jobs.map(j=>[j.id,j]));
    const open=batch.items.some(i=>!i.skipped&&(!i.jobId||(()=>{const j=later.get(i.jobId!);return !j||visualActive(j)||j.status==="unknown"&&Date.now()-Date.parse(j.createdAt)<uncertainAfter;})()));
    if(!open){
      batch.status="done";batch.message=batch.items.some(i=>i.skipped||i.jobId&&later.get(i.jobId)?.status==="failed")?"Finished, but some scenes could not be made. Try those again.":"Everything is made.";
      const checked=batch.items.filter(i=>i.check&&i.check!=="unchecked").length,remade=batch.items.filter(i=>i.check==="remade").length;
      if(checked)batch.message+=` Claude checked ${checked} picture${checked===1?"":"s"} before their clips${remade?` and remade ${remade} that looked wrong`:""}.`;
    }
  }
  await writeBatch(access.id,batch,etag??undefined);
  return batch;
}
/** Claude's look at one finished picture (see server/picture-check.ts). Null means "keep it": no key, too big, or no clear answer. */
async function pictureVerdict(access:Member,song:string,prompt:string,asset:string,generatedOnly=false){
  if(env.STUDIO_PICTURE_CHECK==="off")return null;
  const key=songwriterKey();
  if(!key||!env.BUCKET)return null;
  try{
    const object=await env.BUCKET.get(prefix(access.id,song)+asset);
    if(!object)return null;
    // Members' own uploaded photos are theirs to judge; only pictures the Studio made are checked here.
    if(generatedOnly&&!object.customMetadata?.generation){await object.body?.cancel();return null;}
    const mime=object.httpMetadata?.contentType??"";
    if(object.size>pictureCheckMaxBytes){await object.body?.cancel();return null;}
    const bytes=new Uint8Array(await object.arrayBuffer());
    let binary="";
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return await checkPicture(key,(await readSwitchboard()).songwriterModel,{prompt,base64:btoa(binary),mime,size:bytes.length});
  }catch{return null;}
}
const driving=new Set<string>();
/** Keeps a batch moving in the background (every 10 seconds, up to an hour per run); opening the Studio resumes it. */
async function driveBatch(access:Member,song:string){
  const id=access.id+"/"+song;
  if(driving.has(id))return;
  driving.add(id);
  try{
    for(let pass=0;pass<360;pass++){
      const batch=await stepBatch(access,song).catch(()=>null);
      if(!batch||batch.status!=="running")break;
      await new Promise(resolve=>setTimeout(resolve,Number(env.STUDIO_BATCH_PASS_MS)||10_000));
    }
  }finally{driving.delete(id);}
}
