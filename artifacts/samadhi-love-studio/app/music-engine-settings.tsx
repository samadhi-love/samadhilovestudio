"use client";
import {useEffect,useRef,useState} from "react";
import {disconnectedEngine,type MusicEngine,type MusicEngineStatus} from "./music-engine-data";
export function useMusicEngine(scope=""){
  const [status,setStatus]=useState(disconnectedEngine),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const sequence=useRef(0);
  async function update(engine?:MusicEngine){
    const current=++sequence.current;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/studio/music-engine",{method:engine?"PUT":"GET",cache:"no-store",...(engine?{headers:{"Content-Type":"application/json"},body:JSON.stringify({engine})}:{})});
      const result=await response.json() as MusicEngineStatus&{error?:string};
      if(!response.ok)throw new Error(result.error??"Music settings could not be read.");
      if(typeof result.owner!=="boolean"||!["ace-step","elevenlabs"].includes(result.engine)||!["ace-step","elevenlabs"].includes(result.preferred))throw new Error("Music settings could not be read.");
      if(current===sequence.current)setStatus(result as MusicEngineStatus);
    }catch(error){if(current===sequence.current)setError(error instanceof Error?error.message:"Music settings could not be read.");}
    finally{if(current===sequence.current)setBusy(false);}
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- counter ref is bumped on purpose so late results from this run are ignored
  useEffect(()=>{setStatus(disconnectedEngine);void update();const refresh=()=>void update();window.addEventListener("focus",refresh);return()=>{sequence.current++;window.removeEventListener("focus",refresh);};},[scope]);
  return {status,error,busy,update};
}
export function MusicEngineSettings({access,advanced}:{access:ReturnType<typeof useMusicEngine>;advanced:boolean}){
  if(!advanced||!access.status.owner)return null;
  return <section className="provider-settings" aria-label="Music engine">
    <h3>Music engine · Advanced</h3>
    <label className="field">Owner&apos;s music engine<select value={access.status.preferred} disabled={access.busy} onChange={event=>void access.update(event.target.value as MusicEngine)}>
      <option value="ace-step">ACE-Step 1.5 · thinking quality</option><option value="elevenlabs">ElevenLabs</option>
    </select></label>
    <p className="muted">{access.status.notice||"ACE-Step is owner-funded and owner-only. Other creators keep their own ElevenLabs connection."}</p>
    {!access.status.configured&&<p className="muted">To connect ACE-Step, create a fal.ai account and add FAL_KEY in this project&apos;s Secrets. Never paste it into chat. Then refresh this panel.</p>}
    <p className="muted">Auto length uses Studio&apos;s song planner. With ACE-Step, the same fal.ai account also writes lyrics from your description (about a tenth of a cent); ElevenLabs is only a backup writer. Precise captions still use your ElevenLabs connection. Your private hum takes are not sent to either engine.</p>
    <button className="secondary" type="button" disabled={access.busy} onClick={()=>void access.update()}>Refresh engine status</button>
    {access.error&&<p role="alert">{access.error}</p>}
    <MemberEngineSwitchboard/>
  </section>;
}
type Board={aceStep:boolean;minimax:boolean;elevenlabs:boolean;primary:"ace-step"|"minimax"|"elevenlabs";trialShare:number;minimaxModel:string;songwriterModel:string;updatedAt?:string};
type ScoreRow={model:string;genre:string;made:number;kept:number;deleted:number;keptRate:number};
type Learning={enabled:boolean;byModel:ScoreRow[];byGenre:ScoreRow[];primaryModel:string;suggestion:{engine:"ace-step"|"minimax";message:string}|null};
/** Owner switchboard for members' songs (18 Dec 2026): on/off per engine (emergency off) and which goes first. */
export function MemberEngineSwitchboard(){
  const [board,setBoard]=useState<Board|null>(null),[note,setNote]=useState(""),[busy,setBusy]=useState(false);
  async function send(next?:Board){
    setBusy(true);setNote("");
    try{
      const response=await fetch("/api/studio/engines",{method:next?"PUT":"GET",cache:"no-store",...(next?{headers:{"Content-Type":"application/json"},body:JSON.stringify(next)}:{})});
      const result=await response.json() as Board&{error?:string};
      if(!response.ok)throw new Error(result.error??"The switchboard could not be read.");
      setBoard({aceStep:result.aceStep,minimax:result.minimax,elevenlabs:result.elevenlabs===true,primary:result.primary,trialShare:result.trialShare??0,minimaxModel:result.minimaxModel??"fal-ai/minimax-music/v2.6",songwriterModel:result.songwriterModel??"claude-sonnet-5-5",updatedAt:result.updatedAt});if(next)setNote("Saved. New member songs use this right away.");
    }catch(error){setNote(error instanceof Error?error.message:"The switchboard could not be read.");}
    finally{setBusy(false);}
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- read once when the panel opens
  useEffect(()=>{void send();},[]);
  if(!board)return note?<p role="alert">{note}</p>:null;
  const off=!board.aceStep&&!board.minimax&&!board.elevenlabs;
  return <fieldset className="engine-switchboard" data-testid="engine-switchboard" disabled={busy}>
    <legend>Members&apos; song engines</legend>
    <label className="qc-check"><input type="checkbox" data-testid="switch-ace-step" checked={board.aceStep} onChange={e=>void send({...board,aceStep:e.target.checked})}/> ACE-Step 1.5 (fal.ai) · about 4¢ per minute</label>
    <label className="qc-check"><input type="checkbox" data-testid="switch-minimax" checked={board.minimax} onChange={e=>void send({...board,minimax:e.target.checked})}/> MiniMax Music 2.6 (fal.ai) · about 15¢ per song · length follows the lyrics</label>
    <label className="qc-check"><input type="checkbox" data-testid="switch-elevenlabs" checked={board.elevenlabs}
      onChange={e=>void send({...board,elevenlabs:e.target.checked,primary:!e.target.checked&&board.primary==="elevenlabs"?(board.minimax?"minimax":"ace-step"):board.primary})}/> ElevenLabs Music (your ElevenLabs plan) · uses your plan&apos;s monthly minutes</label>
    <label className="field">Goes first<select data-testid="select-primary-engine" value={board.primary} onChange={e=>{const primary=e.target.value as Board["primary"];void send({...board,primary,...(primary==="elevenlabs"?{elevenlabs:true}:{})});}}>
      <option value="elevenlabs">ElevenLabs (MiniMax, then ACE-Step back it up)</option><option value="ace-step">ACE-Step (MiniMax is the backup)</option><option value="minimax">MiniMax (ACE-Step is the backup)</option>
    </select></label>
    {off&&<p role="alert" data-testid="text-engines-off">All engines are off: members cannot make songs until one is switched back on. Their credits are not used.</p>}
    <p className="muted">The backup is used only when the first engine clearly refuses before accepting a song, or is switched off, so nobody is charged twice. When ElevenLabs goes first, Claude writes the words and ElevenLabs sings them on your plan; when its monthly minutes run out, the backup makes the song.</p>
    <label className="field">Trial share<select data-testid="select-trial-share" value={board.trialShare} onChange={e=>void send({...board,trialShare:Number(e.target.value)})}>
      {[0,10,20,30].map(n=><option key={n} value={n}>{n?`${n}% of member songs try the other engine first`:"Off: the first engine always goes first"}</option>)}
    </select></label>
    <details className="qc-fold"><summary>Model versions (move forward when a better version is out)</summary>
      <ModelField label="MiniMax model" testId="input-minimax-model" value={board.minimaxModel} pattern={/^fal-ai\/minimax-music\/v\d{1,2}(?:\.\d{1,2})?$/} example="fal-ai/minimax-music/v2.6" save={v=>void send({...board,minimaxModel:v})}/>
      <ModelField label="Songwriter (Claude) model" testId="input-songwriter-model" value={board.songwriterModel} pattern={/^claude-(?:sonnet|opus)-[a-z0-9][a-z0-9.-]{0,30}$/} example="claude-sonnet-5-5" save={v=>void send({...board,songwriterModel:v})}/>
      <p className="muted">Only versions of the same families are accepted. Make one test song after changing a version.</p>
    </details>
    {note&&<p role="status">{note}</p>}
    <LearningPanel makeFirst={engine=>void send({...board,primary:engine})}/>
  </fieldset>;
}
function ModelField({label,testId,value,pattern,example,save}:{label:string;testId:string;value:string;pattern:RegExp;example:string;save:(v:string)=>void}){
  const [text,setText]=useState(value);const ok=pattern.test(text.trim());
  return <div className="field"><label>{label}<input data-testid={testId} value={text} onChange={e=>setText(e.target.value)} placeholder={example}/></label>
    {text.trim()!==value&&<button type="button" className="secondary small" disabled={!ok} onClick={()=>save(text.trim())}>{ok?"Use this version":"Not a supported version name"}</button>}</div>;
}
/** The learning loop's scoreboard (owner-only): what members keep, per engine and genre, with a suggestion to approve. */
function LearningPanel({makeFirst}:{makeFirst:(engine:"ace-step"|"minimax")=>void}){
  const [data,setData]=useState<Learning|null>(null),[note,setNote]=useState(""),[busy,setBusy]=useState(false);
  async function load(){try{const r=await fetch("/api/studio/learning",{cache:"no-store"});if(r.ok)setData(await r.json() as Learning);}catch{/* the scoreboard is optional */}}
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read once when the panel opens
  useEffect(()=>{void load();},[]);
  async function start(){
    setBusy(true);setNote("");
    try{const r=await fetch("/api/studio/learning",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({setup:true})});const body=await r.json() as {error?:string};
      if(!r.ok)throw new Error(body.error??"Learning could not be set up.");setNote("Learning is on. The scoreboard fills in as members make and keep songs.");await load();}
    catch(error){setNote(error instanceof Error?error.message:"Learning could not be set up.");}finally{setBusy(false);}
  }
  if(!data)return null;
  return <section className="learning-panel" data-testid="learning-panel">
    <h4>🧠 Learning from what members keep</h4>
    {!data.enabled?<><p className="muted">When on, each song records which engine and writer made it and its song shape (numbers only, never the words), and whether members like, download, make a video of, retry or delete it.</p>
      <button type="button" className="secondary" data-testid="button-start-learning" disabled={busy} onClick={()=>void start()}>Start learning</button></>:<>
      {data.suggestion&&<div className="learning-suggestion" data-testid="learning-suggestion"><p>💡 {data.suggestion.message}</p>
        <button type="button" className="secondary small" data-testid="button-accept-suggestion" onClick={()=>makeFirst(data.suggestion!.engine)}>Make {data.suggestion.engine==="minimax"?"MiniMax":"ACE-Step"} first</button></div>}
      {data.byModel.length?<table className="learning-table"><thead><tr><th>Engine</th><th>Songs</th><th>Kept</th><th>Deleted</th></tr></thead>
        <tbody>{data.byModel.map(r=><tr key={r.model}><td>{r.model}{r.model===data.primaryModel?" · first":""}</td><td>{r.made}</td><td>{r.keptRate}%</td><td>{r.deleted}</td></tr>)}</tbody></table>
        :<p className="muted">No songs yet in the last 90 days.</p>}
      {data.byGenre.length>0&&<details className="qc-fold"><summary>By genre</summary><table className="learning-table"><tbody>{data.byGenre.slice(0,30).map(r=><tr key={r.genre+r.model}><td>{r.genre||"(no genre)"}</td><td>{r.model}</td><td>{r.made}</td><td>{r.keptRate}%</td></tr>)}</tbody></table></details>}
      <p className="muted">&ldquo;Kept&rdquo; means liked, downloaded or turned into a video. Suggestions appear after 30+ songs per engine. Nothing switches by itself.</p></>}
    {note&&<p role="status">{note}</p>}
  </section>;
}
