import {privateWorkspace} from "../../../studio-access";
import {privateHeaders} from "../store";
import {readBoundedText} from "../request-errors";
import {readSwitchboard,saveSwitchboard,cleanSwitchboard} from "../../../server/engine-switchboard";
import {ownerAction,traced} from "../../../server/request-context";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
/** Owner-only: members' song engines switchboard (18 Dec 2026). */
async function GETHandler(){
  const access=await privateWorkspace();
  if(!access||access.role!=="owner")return json({error:"This switchboard is owner-only."},403);
  return json(await readSwitchboard());
}
async function PUTHandler(request:Request){
  const access=await privateWorkspace();
  if(!access||access.role!=="owner")return json({error:"This switchboard is owner-only."},403);
  if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Open Settings directly."},403);
  try{
    const input=JSON.parse(await readBoundedText(request,1024));
    if(typeof input?.aceStep!=="boolean"||typeof input?.minimax!=="boolean"||(input?.elevenlabs!==undefined&&typeof input.elevenlabs!=="boolean")||!["ace-step","minimax","elevenlabs"].includes(input?.primary))return json({error:"Choose engines and which goes first."},400);
    if(input.primary==="elevenlabs"&&input.elevenlabs!==true)return json({error:"Switch ElevenLabs on before making it go first."},400);
    const saved=await saveSwitchboard(cleanSwitchboard(input));
    ownerAction("engine-switchboard.change",access.id,{aceStep:saved.aceStep,minimax:saved.minimax,elevenlabs:saved.elevenlabs,primary:saved.primary});
    return json(saved);
  }catch{return json({error:"The switchboard was not saved. Try again."},503);}
}
export const GET=traced(GETHandler);
export const PUT=traced(PUTHandler);
