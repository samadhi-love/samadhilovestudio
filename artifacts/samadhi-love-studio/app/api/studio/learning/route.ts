import {privateWorkspace} from "../../../studio-access";
import {privateHeaders} from "../store";
import {readBoundedText} from "../request-errors";
import {recordSignal,scoreboard,engineSuggestion,setupLearning,learningEnabled,type LearningSignal} from "../../../server/learning";
import {readSwitchboard} from "../../../server/engine-switchboard";
import {falMusicModel} from "../../../server/fal-music";
import {ownerAction,traced} from "../../../server/request-context";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
/** Actions members take on their own songs. "made" is recorded only by the server when a song is created. */
const memberSignals:readonly LearningSignal[]=["favorite","download","video","retake","delete"];

/** Owner: the scoreboard and, when the numbers are clear, a suggestion (never an automatic switch). */
async function GETHandler(){
  const access=await privateWorkspace();
  if(!access||access.role!=="owner")return json({error:"The learning scoreboard is owner-only."},403);
  const board=await readSwitchboard(),score=await scoreboard();
  const primaryModel=board.primary==="minimax"?board.minimaxModel:falMusicModel;
  const suggestion=score.enabled?engineSuggestion(score.byModel,primaryModel):null;
  return json({...score,primaryModel,suggestion:suggestion?{...suggestion,engine:suggestion.model.includes("minimax")?"minimax":"ace-step"}:null});
}
/** Members: one quiet signal per song and action. Owner: {setup:true} creates the learning table once. */
async function POSTHandler(request:Request){
  const access=await privateWorkspace();
  if(!access)return json({error:"Sign in first."},401);
  if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Open the Studio directly."},403);
  let input:{songId?:unknown;signal?:unknown;setup?:unknown};
  try{input=JSON.parse(await readBoundedText(request,512));}catch{return json({error:"Invalid request."},400);}
  if(input?.setup===true){
    if(access.role!=="owner")return json({error:"Only the owner can start learning."},403);
    try{await setupLearning();ownerAction("learning.setup",access.id,{});return json({enabled:await learningEnabled()});}
    catch{return json({error:"Learning could not be set up. Check that the Studio database is connected."},503);}
  }
  if(typeof input?.songId!=="string"||!memberSignals.includes(input.signal as LearningSignal))return json({error:"Invalid signal."},400);
  return json({recorded:await recordSignal(access.id,input.songId,input.signal as LearningSignal)});
}
export const GET=traced(GETHandler);
export const POST=traced(POSTHandler);
