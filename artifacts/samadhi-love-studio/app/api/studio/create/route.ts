import { clearButRichVocals, polishChunks, qualityTags } from "../../../music-quality";
import { rateLimited } from "../../../server/rate-limit";
import { familySafe } from "../../../family-voices";
import { polishFor } from "../../../production-polish";
import { describeInstruments } from "../../../instrument-sounds";
import {isMusicalAd} from "../../../musical-ad";
import { defaultLanguageChoice, resolveLanguage, singingDirection, languageStyles, generatedScriptIssue, musicDialects,type LanguageProfile } from "../../../music-language";
import { vocalStyles } from "../../../vocal-matching";
import { labelPartSingers, teamFromDirection } from "../../../singer-team";
import {titlesFromLyrics} from "../../../song-cover";
import {genreTags} from "../../../music-genres";
import { performanceWeight, songOpenings, type SongOpening } from "../../../song-opening";
import { withProductionUsage, managedProviderKey, jobExecution } from "../../../credits/production";
import { attachRenderedMix, projectRoot } from "../../../project-assets";
import { isExplicitSong } from "../../../clean-content";
import {storePaidAudio,finishPaidAudio} from "../../../server/audio-storage";
import { directSections, isSectionDirections, type SectionDirection } from "../../../song-section-directions";
import { applyChunkStyleCues, fitSections, lyricStyleCues, lyricDirectionScopes, maxEngineSections, notationStyles, productionLyricChunks } from "../../../lyric-style-cues";
import { stampSong } from "../../../song-library";
import { serverStorage as env } from "../../../server/storage";
import { cleanWordsMessage, hasExplicitWords } from "../../../clean-content";
import { freshSong, emptyCreatorStudio, initialStudio, type Studio, type Song } from "../../../studio-data";
import { isTrackDuration, creationDuration } from "../../../track-duration";
import { elevenLabsFailureMessage, elevenLabsRequest, musicModel as model, stemFormats, stemOutputFormat } from "../elevenlabs/provider";
import { resolveElevenLabsKey } from "../elevenlabs/vault";
import { audioKey, maxStudioBytes, privateHeaders, readStudio, writeStudio } from "../store";

import { privateWorkspace } from "../../../studio-access";
import { reserveCreatorGeneration } from "../../../creator-accounts";
import {musicEngineStatus,falKey} from "../../../server/music-engine";
import {falSongInput,generateFal,downloadFalAudio,FalRejected,falMusicModel,falFitNotes,type FalInput} from "../../../server/fal-music";
import {writeStudioLyrics,songwriterKey,type SongwriterResult} from "../../../server/songwriter";
import {minimaxSongInput,minimaxMusicModel,minimaxQueue} from "../../../server/minimax-music";
import {readSwitchboard,memberEngineOrder,type MemberEngine} from "../../../server/engine-switchboard";
import {recordSignal,songShape,mainGenre,writerGuidance} from "../../../server/learning";
import {saveJobDocument} from "../../../server/job-runner";
import { readBoundedText, recoverableRoute } from "../request-errors";

export const dynamic = "force-dynamic";
const options = { headers: privateHeaders };

function writtenLyricsIssue(lyrics:string,profile?:LanguageProfile){
  if(!performanceWeight(lyrics)||lyrics.length>5000)return "The lyric writer did not return usable lyrics. Try again or add your own lyrics.";
  if(hasExplicitWords(lyrics))return "The written lyrics triggered the clean-content rules. Try a different description.";
  return profile?generatedScriptIssue(profile,lyrics)??"":"";
}

function problem(error: string, status: number) {
  return Response.json({ error }, { status, headers: privateHeaders });
}

function chunkDurations(weights: number[], duration: number) {
  let remaining = duration;
  let remainingWeight = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight, index) => {
    const after = weights.length - index - 1;
    const ideal = remainingWeight ? Math.round(remaining * weight / remainingWeight) : remaining;
    const milliseconds = Math.min(120000, remaining - 3000 * after, Math.max(3000, remaining - 120000 * after, ideal));
    remaining -= milliseconds;
    remainingWeight -= weight;
    return milliseconds;
  });
}

/** The Studio Songwriter's music prompt as ONE engine style hint: positive phrases only ("no …"/"avoid …" never become
 *  requests), at most 10, joined with " · " so the hint list keeps the whole sound together and it is never cut in
 *  the middle (19 Dec 2026), and the member's own choices still come first. */
export function songwriterSound(musicPrompt?: string) {
  const parts = (musicPrompt ?? "").split(/[,;.\n]/).map(part => part.trim()).filter(part => part.length >= 3 && part.length <= 80 && !/^(no|avoid|without|not)\b/i.test(part)).slice(0, 10);
  return parts.length ? "Sound: " + parts.join(" · ") : "";
}

function lyricChunks(lyrics: string, prompt: string, duration: number, sectionDirections?: SectionDirection[], readStyles = true) {
  // Too many sections for the engine: join neighbours instead of refusing the song.
  const parsed = productionLyricChunks(lyrics,readStyles,!!sectionDirections,sectionDirections?.map(s=>s.name));
  const limit = Math.min(maxEngineSections, Math.floor(duration / 3000));
  // Per-section directions are matched by heading, so only plain lyrics are joined automatically.
  const sections = sectionDirections ? (parsed.length > limit ? null : parsed) : fitSections(parsed, limit);
  if (!sections) return null;
  const count = Math.max(sections.length, Math.ceil(duration / 120000));
  const positive_styles = prompt.split(/[,;\n]/).map(part => part.trim()).filter(Boolean).slice(0, 20);
  const lengths = chunkDurations(Array.from({ length: count }, (_, index) => sections[index] ? performanceWeight(sections[index].text) : 0), duration);
  const chunks = lengths.map((duration_ms, index) => {
    const section = sections[index]?.text ?? "";
    return {
      text: section ? (/^\[/.test(section) ? section : "[Verse]\n" + section) : "[Instrumental outro]",
      duration_ms,
      positive_styles: [...(sections[index]?.genre ? [sections[index].genre!] : []), ...notationStyles(sections[index]?.directions ?? []), ...positive_styles].slice(0,20),
      negative_styles: ["profanity", "sexually explicit lyrics", "graphic violence", "hateful or degrading language", "off-key vocals", "robotic or synthetic-sounding voice", "mumbled or slurred lyrics", "muddy mix"],
      context_adherence: "high",
    };
  });
  return { chunks };
}

function carryArrangementCues(chunks: { text?: string; duration_ms?: number; positive_styles?: unknown }[], arrangement: string, readStyles = true, names: string[] = []) {
  const key = (name: string) => name.trim().toLowerCase().replace(/^verse$/, "verse 1");
  const scopes = lyricDirectionScopes(arrangement,readStyles,names), seen = new Map<string,number>();
  return chunks.map(chunk => {
    const heading = /^\s*\[([^\]\r\n]+)\]/.exec(chunk.text ?? "");
    const matching = heading ? scopes.sections.filter(s=>key(s.name)===key(heading[1])) : [];
    const index = heading ? seen.get(key(heading[1])) ?? 0 : 0;
    const section = matching[Math.min(index,matching.length-1)];
    if (heading) seen.set(key(heading[1]),index+1);
    return { ...chunk, positive_styles: [...(section?.genre?[section.genre]:[]),...notationStyles([...scopes.global,...section?.notes??[]]),...(Array.isArray(chunk.positive_styles)?chunk.positive_styles:[])].slice(0,20) };
  });
}

async function saveCreation(id: string, starter: Studio, update: (studio: Studio) => Studio) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = await readStudio(id);
    const data = update(current.data ?? starter);
    const content = JSON.stringify(data);
    if (new TextEncoder().encode(content).length > maxStudioBytes) break;
    const saved = await writeStudio(id, current.revision, content);
    if (saved) return readStudio(id);
  }
  return null;
}

async function createMusic(request: Request) {
  const job=jobExecution.get(request);
  const access = job?{id:job.owner,role:job.role}:await privateWorkspace();
  if (!access) return problem("Sign in to use Create.", 401);
  if (!job) { const tooFast = rateLimited("create", access.id); if (tooFast) return tooFast; }
  const id = access.id;
  const expectedWorkspace = request.headers.get("X-Studio-Workspace");
  if (expectedWorkspace && expectedWorkspace !== id) return problem("Your signed-in account changed. Reload before creating music; no generation request was sent.", 409);
  const starter = access.role === "owner" ? initialStudio : emptyCreatorStudio;
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return problem("Open the studio directly to use Create.", 403);

  const body = await readBoundedText(request, 80_000);
  if (body.length > 20000) return problem("These creation inputs are too long.", 413);
  let input;
  try { input = JSON.parse(body); } catch { return problem("Invalid creation request.", 400); }
  // Songs for kids are sung by friendly adult voices: never child or child-like vocals (both engines).
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const pick = (name: string) => typeof input[name] === "string" ? input[name] as string : undefined;
    const fields = { prompt: pick("prompt"), voice: pick("voice"), genres: pick("genres"), description: pick("description"), negativeStyle: pick("negativeStyle") };
    const safe = familySafe(fields);
    if (safe !== fields) for (const [name, value] of Object.entries(safe)) if (value !== undefined) input[name] = value;
  }
  if(input?.musicalAd!==undefined&&!isMusicalAd(input.musicalAd))return problem("Check the musical advertisement brief.",400);
  if (input?.openingMode !== undefined && (typeof input.openingMode !== "string" || !Object.hasOwn(songOpenings,input.openingMode))) return problem("Choose a supported song opening.",400);
  const openingMode: SongOpening = input?.openingMode ?? "auto";
  const text = (name: string) => typeof input?.[name] === "string" ? input[name] as string : "";
  const negativeStyle=text("negativeStyle").trim();
  if(input?.negativeStyle!==undefined&&typeof input.negativeStyle!=="string")return problem("Describe the sounds to leave out in words.",400);
  if(negativeStyle.length>500)return problem("Keep Leave Out to 500 characters or fewer.",400);
  if(input?.spark!==undefined&&(typeof input.spark!=="number"||!Number.isFinite(input.spark)||input.spark<0||input.spark>2))
    return problem("Choose a Spark setting between Familiar and Adventurous.",400);
  if (hasExplicitWords(text("title"), text("description"), text("prompt"), text("lyrics"), text("voice"), text("arrangement"),text("instruments"),text("genres"),input?.musicalAd?JSON.stringify(input.musicalAd):""))
    return problem(cleanWordsMessage, 422);
  let languageProfile: LanguageProfile | undefined;
  if (input?.action === "lyric-plan" || input?.action === "song" && input?.instrumental !== true) {
    try {
      languageProfile = resolveLanguage({
        language: input.language ?? defaultLanguageChoice.language,
        dialect: input.dialect ?? "",
        selected: input.selected ?? (input.language ? undefined : false),
      }, text("lyrics"), typeof input.languagePrompt === "string" ? input.languagePrompt.slice(0,1600) : text("prompt"));
    } catch (error) { return problem((error as Error).message, 400); }
  }
  const selectedEngine=input?.action==="song"||input?.action==="lyric-plan"?await musicEngineStatus(access):null;
  // Members spending Studio credits always use the Studio's ACE-Step engine (fal.ai). Their credits are priced
  // for it, so there is never an ElevenLabs fallback on Studio credits. The funding header is set by the
  // credits wrapper after it reserved the credits; incoming copies are always overwritten.
  const studioFunded=request.headers.get("X-Samadhi-Production-Funding")==="studio"&&(input?.action==="song"||input?.action==="lyric-plan");
  if(studioFunded&&!falKey())return problem("Song making on Studio credits is paused for a moment. Your credits were not used.",503);
  // Owner switchboard: member engine order, trial share and model versions (read once per request).
  const board=input?.action==="song"||input?.action==="lyric-plan"?await readSwitchboard():null;
  // Members' engine order (switchboard). ElevenLabs goes first only when the owner switched it on and made it first
  // (19 Dec 2026); it uses the Studio's own ElevenLabs plan key from Secrets, never a member's.
  const memberOrderAll:MemberEngine[]=studioFunded&&board?memberEngineOrder(board):["ace-step"];
  const studioElevenKey=((env as Cloudflare.Env&{STUDIO_MANAGED_ELEVENLABS_KEY?:string}).STUDIO_MANAGED_ELEVENLABS_KEY??"").trim();
  const elevenMember=studioFunded&&input?.action==="song"&&memberOrderAll[0]==="elevenlabs"&&!!studioElevenKey;
  let useFal=studioFunded||selectedEngine?.engine==="ace-step";
  if(input?.action==="song"&&input.spark!==undefined&&!useFal)return problem("Spark is available with ACE-Step. Your words have not been sent.",400);
  let engineNotice=selectedEngine?.notice??"";
  if(input?.versions!==undefined&&input.versions!==1&&input.versions!==2)return problem("Choose one or two takes.",400);
  // A creator cannot opt into the owner's fal key through request fields.
  if(access.role!=="owner"&&!studioFunded&&(input?.engine==="ace-step"||input?.versions===2))return problem("ACE-Step is currently owner-only.",403);
  let key: string | null;
  if(studioFunded)key=null; // no paid ElevenLabs backup on Studio credits
  else try { key = managedProviderKey(request) ?? await resolveElevenLabsKey(id); }
  catch {
    if(!useFal)return problem("Could not read the saved ElevenLabs key. Update it in Settings → AI Music Providers.",503);
    key=null;engineNotice="Your ElevenLabs connection could not be read. ACE-Step can still sing supplied lyrics.";
  }
  if (!key&&!useFal) return problem("Open Settings → AI Music Providers to connect ElevenLabs.", 400);
  const execution=jobExecution.get(request);
  const call = (path: string, payload: object) => {
    if(execution)execution.providerStarted=true;
    if(!key)throw new Error("Connect ElevenLabs to write lyrics from a description, or supply your own words for ACE-Step.");
    return elevenLabsRequest(key, path, payload, 300_000);
  };
  let pendingCreationId: string | null = null;
  async function preservedProblem(error: string, status: number) {
    if (!pendingCreationId) return problem(error,status);
    const saved = await saveCreation(id,starter,studio=>({...studio,songs:studio.songs.map(song=>song.id===pendingCreationId&&song.generation?{...song,generation:{...song.generation,status:"incomplete"}}:song)}));
    return Response.json({error:error+" Your approved writing draft is preserved in My Originals.",...(saved??{}),songId:pendingCreationId},{status,headers:privateHeaders});
  }

  try {
    if (input?.action === "preview-voice" || input?.action === "save-voice") {
      if (access.role !== "owner") return problem("Voice design is available in the owner workspace.", 403);
      const description = text("description").trim();
      if (description.length < 20 || description.length > 1000)
        return problem("Describe the voice in 20 to 1,000 characters.", 400);

      if (input.action === "preview-voice") {
        const response = await call("text-to-voice/design?output_format=mp3_22050_32", {
          voice_description: description, text: "From the silence comes the light. Take a breath and listen. Each voice has a place in this moment, and every moment can begin again.",
        });
        if (!response.ok) return problem(await elevenLabsFailureMessage(response, "voice"), 502);
        const result = await response.json() as { previews?: { generated_voice_id: string; audio_base_64: string }[] };
        if (!Array.isArray(result.previews) || !result.previews.length)
          return problem("No voice previews came back. Try a different description.", 502);
        const previews = result.previews.slice(0, 3).map(preview => ({
          id: preview.generated_voice_id, audio: preview.audio_base_64,
        }));
        return Response.json({ previews }, options);
      }

      const name = text("title").trim();
      const previewId = text("previewId");
      if (!name || name.length > 80 || !/^[\w-]{1,128}$/.test(previewId))
        return problem("Name the voice and choose a preview.", 400);
      const response = await call("text-to-voice", {
        voice_name: name, voice_description: description, generated_voice_id: previewId,
      });
      if (!response.ok) return problem(await elevenLabsFailureMessage(response, "voice"), 502);
      const result = await response.json() as { voice_id?: string };
      if (!result.voice_id) return problem("ElevenLabs did not return a saved voice.", 502);
      const voice = { id: result.voice_id, name, description };
      const saved = await saveCreation(id, starter, studio => ({ ...studio, voices: [...(studio.voices ?? []), voice] }));
      if (!saved) return problem("The voice was created in ElevenLabs, but the studio could not save its profile.", 409);
      return Response.json(saved, options);
    }

    if (input?.action === "lyric-plan") {
      const prompt = text("prompt").trim(), duration = creationDuration(input);
      if (!prompt || prompt.length > 1600 || !isTrackDuration(duration)) return problem("Describe the song and choose Auto or a length from 0:03 to 6:00.",400);
      if (access.role === "creator" && !managedProviderKey(request) && !await reserveCreatorGeneration(id)) return problem("This account reached its daily provider attempt limit.",429);
      // Studio Songwriter (18 Dec 2026): Claude writes, the fal.ai writer is the backup (only where the Studio pays fal).
      if(useFal||songwriterKey()){
        let written:SongwriterResult|undefined;
        try{written=await writeStudioLyrics({description:prompt,singing:singingDirection(languageProfile!),duration,opening:songOpenings[openingMode].direction},{falKey:useFal?falKey():"",model:board?.songwriterModel,guidance:await writerGuidance(text("genres"))});}
        catch(error){if(!key)return problem(error instanceof Error?error.message:"The lyric writer could not finish. Try again or add your own lyrics.",502);}
        const issue=written?writtenLyricsIssue(written.lyrics,languageProfile!):"";
        if(written&&!issue)return Response.json({lyrics:written.lyrics,languageProfile,...(written.musicPrompt?{musicPrompt:written.musicPrompt}:{}),...(written.title?{suggestedTitle:written.title}:{}),writer:written.writer},options);
        if(!key)return problem(issue||"The lyric writer could not finish. Try again or add your own lyrics.",422);
      }
      const response=await call("music/plan",{model_id:model,prompt:singingDirection(languageProfile!)+"\nCreate original clean lyrics with explicit section headings. Keep sung phrasing clear, leave breath spaces, and follow the requested language or dialect exactly. "+songOpenings[openingMode].direction+" "+prompt,music_length_ms:duration*1000});
      if(!response.ok)return problem(await elevenLabsFailureMessage(response,"music"),502);
      const plan=await response.json() as {chunks?:{text?:string}[]};
      const lyrics=Array.isArray(plan.chunks)?plan.chunks.map(c=>c.text??"").join("\n\n"):"";
      if(!performanceWeight(lyrics)||lyrics.length>5000||hasExplicitWords(lyrics))return problem("The provider did not return a usable lyric draft. Try again or enter your own lyrics.",422);
      const scriptIssue = generatedScriptIssue(languageProfile!, lyrics);
      if (scriptIssue) return problem(scriptIssue, 422);
      return Response.json({lyrics,languageProfile},options);
    }

    const bucket = env.BUCKET;
    if (!bucket) return problem("Audio storage is temporarily unavailable.", 503);
    const title = text("title").trim();
    const prompt = text("prompt").trim();
    const instrumental = input?.instrumental === true;
    const captionReady = !instrumental && input?.captionReady !== false;
    const voice = instrumental ? "" : text("voice").trim();
    // Duets, groups and chants: label each part with who sings it (Tent songs keep their own section directions).
    const singingTeam = !instrumental && !text("sectionDirections") ? teamFromDirection(voice) : undefined;
    const teamLyrics = instrumental ? "" : labelPartSingers(text("lyrics"), singingTeam);
    const suppliedLyrics = instrumental ? "" : teamLyrics.length <= 5000 ? teamLyrics : text("lyrics");
    const arrangement = text("arrangement").trim();
    const instruments=text("instruments").trim(),genres=text("genres").trim();
    const readLyricStyles = input?.readLyricStyles !== false;
    const duration = creationDuration(input ?? {});
    if (input?.action !== "song" || title.length > 100 || !prompt || prompt.length > 1600 ||
      suppliedLyrics.length > 5000 || instruments.length>500 || genres.length>600 || voice.length > 1000 || arrangement.length > 2000 || !isTrackDuration(duration))
      return problem("Check the song prompt, lyrics and length.", 400);
    if(input?.musicalAd&&input.musicalAd.seconds!==duration)return problem("The ad length and song request must match.",400);
    if (suppliedLyrics.trim() && !performanceWeight(suppliedLyrics)) return problem("These lyrics contain section headings or directions but no words to perform. Add your lyrics, or choose Write lyrics for me instead.",400);
    const coded=lyricStyleCues(suppliedLyrics+"\n"+arrangement);if(coded.errors.length)return problem(coded.errors[0],400);

    if (input?.captionReady===true && instrumental) return problem("Caption-ready vocal production needs a song with vocals.",400);

    let sectionDirections: SectionDirection[] | undefined;
    const rawSections = text("sectionDirections");
    if (!instrumental && rawSections) {
      let parsed: unknown;
      try { parsed = JSON.parse(rawSections); } catch { return problem("Check the Tent’s section directions.", 400); }
      if (!isSectionDirections(parsed) || parsed.some(section => hasExplicitWords(section.genre, section.instruments, section.voice)))
        return problem("Check the Tent’s section genres and pronunciation notes.", 400);
      sectionDirections = parsed;
    }
    const before = await readStudio(id);
    const requestedProject = text("projectId");
    const sourceProject = requestedProject ? before.data?.songs.find(s => s.id === requestedProject && !s.deletedAt && !isExplicitSong(s)) : undefined;
    if (requestedProject && !sourceProject) return problem("Choose an available project before generating.", 400);
    const queuedId=execution?.songId;
    if(queuedId&&!before.data?.songs.some(song=>song.id===queuedId&&song.creationDraft&&!song.deletedAt))
      return problem("This writing draft changed. No generation was started.",409);
    let draft = stampSong(freshSong(queuedId||crypto.randomUUID(), title || "Untitled song", (before.data ?? starter).songs.length));
    if (sourceProject) draft.projectId = projectRoot(before.data!.songs, sourceProject).id;
    if(input?.musicalAd){draft.musicalAd=input.musicalAd;draft.notes.promotion=JSON.stringify({kind:"musical-ad/v1",...input.musicalAd});}
    draft.stage = "Production";
    draft.audioFormat = "mp3";
    draft.creationDraft = true;
    draft.creationSeconds = duration;
    draft.sectionDirections = sectionDirections;
    if (instrumental) draft.creationKind = "instrumental";
    draft.notes.prompt = [prompt, "Opening: " + songOpenings[openingMode].name, arrangement && "Arrangement code\n" + arrangement].filter(Boolean).join("\n\n");
    draft.notes.vocals = voice;
    draft.notes.instruments=instruments;
    if(genres)draft.tags=genreTags(genres);
    // The singer comes first: the engine keeps at most 20 style hints, and the voice must never be the one cut off.
    // The member's own choices come first (the engine keeps at most 20 style hints); the Studio Songwriter's sound,
    // when Claude wrote the words, fills in right after them (19 Dec 2026: "users can use real intelligence").
    const directionWith = (sound: string, withLanguage = true) => [voice && "Vocal direction: " + voice, withLanguage && languageProfile && singingDirection(languageProfile), prompt, instruments&&"Featured instruments: "+describeInstruments(instruments), sound, "Production: "+polishFor([prompt,genres,instruments].join(" "))+".", songOpenings[openingMode].direction, captionReady && clearButRichVocals, "Clean, uplifting original lyrics. Avoid profanity, vulgar or sexually explicit language, graphic violence, hate, and degrading expressions."].filter(Boolean).join("\n");
    const direction = directionWith("");
    // Style hints for the song's parts: the language rule is added to every part as ONE whole hint later
    // (languageStyles), so its comma-split copy is left out here instead of using up the 20 slots (19 Dec 2026).
    const styleDirection = (sound = "") => directionWith(sound, !languageProfile);
    const durationMs = duration * 1000;

    const bpm = /\b\d{2,3}\s*BPM\b/i.exec(prompt)?.[0] ?? "";
    const applyDirections = <T extends { text?: string; positive_styles?: unknown }>(chunks: T[]) => {
      const coded=applyChunkStyleCues(chunks,readLyricStyles,sectionDirections?.map(s=>s.name));
      return sectionDirections ? directSections(coded, sectionDirections, bpm, voice) : { chunks:coded, missing: [] };
    };
    const lyricPlan = suppliedLyrics.trim() ? lyricChunks(suppliedLyrics, styleDirection(), durationMs, sectionDirections,readLyricStyles) : null;
    if (suppliedLyrics.trim() && !lyricPlan) return problem("These lyrics are too long for this song length. Choose a longer song or shorten the lyrics.", 400);
    let plan: object | null = lyricPlan;
    let falWriterProblem="";
    let lyricWriter=suppliedLyrics.trim()?"member":"";
    let writerSound="";
    if (lyricPlan) {
      const directed = applyDirections(lyricPlan.chunks);
      if (directed.missing.length)
        return problem("Add these section headings to your lyrics: " + directed.missing.map(name => "[" + name + "]").join(", ") + ".", 422);
      plan = { chunks: directed.chunks };
    }
    if (sectionDirections && sectionDirections.length * 3000 > durationMs)
      return problem("Choose at least three seconds per section.", 422);
    if (access.role === "creator" && !managedProviderKey(request) && !await reserveCreatorGeneration(id))
      return problem("This creator account reached its daily generation attempt limit. The limit resets at midnight UTC.", 429);
    if (suppliedLyrics.trim()) {
      draft.notes.lyrics = suppliedLyrics;
    } else if (!instrumental&&useFal&&await (async()=>{
      // Studio Songwriter (Claude, a few cents) writes the words before ACE-Step sings them; the fal.ai writer is the backup.
      let written="";
      try{const wrote=await writeStudioLyrics({description:prompt,singing:languageProfile?singingDirection(languageProfile):"",duration,opening:songOpenings[openingMode].direction,arrangement,voice,genres},{falKey:falKey(),model:board?.songwriterModel,guidance:await writerGuidance(genres)});written=wrote.lyrics;lyricWriter=wrote.writer;writerSound=songwriterSound(wrote.musicPrompt);}
      catch(error){falWriterProblem=error instanceof Error?error.message:"The lyric writer could not finish.";return false;}
      const teamWritten=labelPartSingers(written,singingTeam);if(teamWritten.length<=5000)written=teamWritten;
      const issue=writtenLyricsIssue(written,languageProfile);
      if(issue){falWriterProblem=issue;return false;}
      const writtenPlan=lyricChunks(written,styleDirection(writerSound),durationMs,sectionDirections,readLyricStyles);
      if(writtenPlan){
        const directed=applyDirections(writtenPlan.chunks);
        if(directed.missing.length){falWriterProblem="The lyric writer missed these sections: "+directed.missing.join(", ")+". Try again or add your own lyrics.";return false;}
        plan={chunks:directed.chunks};
      }
      draft.notes.lyrics=written;
      if(writerSound)draft.notes.prompt=[draft.notes.prompt,"Studio Songwriter sound: "+writerSound.replace(/^Sound: /,"")].filter(Boolean).join("\n\n");
      return true;
    })()) {
      // Lyrics written by the fal.ai writer; plan is set when the ElevenLabs backup can use it.
    } else if (!instrumental) {
      if(!key&&studioFunded)return problem((falWriterProblem||"The lyric writer could not finish.")+" Try again or add your own lyrics. Your credits were returned.",falWriterProblem?502:400);
      if(!key)return problem(falWriterProblem?falWriterProblem+" Add your own lyrics, or connect ElevenLabs as a backup writer.":"ACE-Step can sing your supplied lyrics. Connect ElevenLabs for automatic lyric writing, or add your own lyrics first.",falWriterProblem?502:400);
      const arrangementGuide = arrangement
        ? "\nFollow this section order and keep the indicated performers and delivery. Directions in braces are production cues. Keep spoken and whispered passages distinct from sung lyrics.\n" + (readLyricStyles?arrangement:applyChunkStyleCues([{text:arrangement}],false)[0].text)
        : "";
      const sectionGuide = sectionDirections ? "\nUse every one of these exact headings in order. Write each section in its assigned language or dialect.\n" +
        sectionDirections.map(section => "[" + section.name + "] " + section.genre + " with " + section.instruments + ". " + section.voice).join("\n") : "";
      const response = await call("music/plan", {
        prompt: "Write an original song with sung lyrics. " + direction.slice(0, arrangement ? 1800 : undefined) + arrangementGuide + sectionGuide,
        music_length_ms: durationMs, model_id: model,
      });
      if (!response.ok) return problem(await elevenLabsFailureMessage(response, "music"), 502);
      const generated = await response.json() as { chunks?: { text?: string; duration_ms?: number }[] };
      if (!Array.isArray(generated.chunks) || !generated.chunks.length)
        return problem("The music service returned an empty arrangement.", 502);
      if (generated.chunks.length > 30 || generated.chunks.length * 3000 > durationMs)
        return problem("The generated arrangement needs more time. Choose a longer track length or try again.", 422);
      const directed = carryArrangementCues(generated.chunks, arrangement,readLyricStyles,sectionDirections?.map(s=>s.name));
      draft.notes.lyrics = directed.map(chunk => chunk.text ?? "").join("\n\n");
      const scriptIssue = generatedScriptIssue(languageProfile!, draft.notes.lyrics);
      if (scriptIssue) return problem(scriptIssue, 422);
      if (!performanceWeight(draft.notes.lyrics)) return problem("The provider returned section directions without sung words. Try again or supply your own lyrics. No audio generation was started.",502);
      if (hasExplicitWords(draft.notes.lyrics, ...generated.chunks.flatMap(chunk => {
        const styles = (chunk as { positive_styles?: unknown }).positive_styles;
        return Array.isArray(styles) ? styles : [];
      }))) return problem("The generated lyrics triggered the clean-content rules. Try a different prompt.", 422);
      const styled = applyDirections(directed);
      if (styled.missing.length)
        return problem("The music provider omitted these sections: " + styled.missing.join(", ") + ". Try again or supply your own sectioned lyrics.", 422);
      const chunks = [...styled.chunks];
      while (chunks.length * 120000 < durationMs) chunks.push({ text: "[Instrumental outro]", duration_ms: 120000, positive_styles: [] });
      const lengths = chunkDurations(chunks.map(chunk => chunk.duration_ms && chunk.duration_ms > 0 ? chunk.duration_ms : 1), durationMs);
      plan = { ...generated, chunks: chunks.map((chunk, index) => ({ ...chunk, duration_ms: lengths[index] })) };
    }

    const finalChunks = (plan as { chunks?: { text?: string; positive_styles?: unknown }[] } | null)?.chunks;
    if (Array.isArray(finalChunks)) {
      const coded = applyChunkStyleCues(finalChunks, readLyricStyles,sectionDirections?.map(s=>s.name));
      const styled = sectionDirections ? coded : vocalStyles(coded, voice);
      const languageChunks=languageProfile ? languageStyles(styled, languageProfile) : styled;
      const avoided = negativeStyle?languageChunks.map(chunk=>{
        const prior=(chunk as typeof chunk&{negative_styles?:unknown}).negative_styles;
        return {...chunk,negative_styles:[...(Array.isArray(prior)?prior.filter((style):style is string=>typeof style==="string"):[]),negativeStyle]};
      }):languageChunks;
      // Studio-quality sound: quality tags, a role for each song part (verse, chorus, bridge…) and a stronger avoid list.
      plan = { ...plan, chunks: polishChunks(avoided as { text?: string; positive_styles?: unknown; negative_styles?: unknown }[]) };
    }
    if(input.autoTitle===true&&draft.notes.lyrics.trim()){const suggested=titlesFromLyrics(draft.notes.lyrics)[0];if(suggested)draft.name=suggested;}
    let falInput:FalInput|undefined;
    if(useFal){
      try{falInput=falSongInput({prompt,lyrics:draft.notes.lyrics,voice,genres,instruments,arrangement,duration,language:languageProfile?.resolved??"en",dialect:languageProfile?.dialect?musicDialects[languageProfile.dialect]:undefined,instrumental,versions:input.versions===2?2:1,negativeStyle,spark:input.spark});}
      catch(error){
        if(elevenMember)falInput=undefined; // ElevenLabs sings this one; the fal backups cannot take these inputs
        else{
          engineNotice=error instanceof Error?error.message:"ACE-Step cannot use these inputs. Using ElevenLabs.";
          if(!key)return problem(engineNotice+(studioFunded?" Your credits were returned.":" Connect ElevenLabs for this song."),400);
          useFal=false;
        }
      }
      // Directions too long for ACE-Step: with ElevenLabs connected (owner, own key) nothing is dropped and ElevenLabs sings;
      // with no other engine (members on Studio credits) the directions are fitted and the member is told.
      if(falInput&&falFitNotes.get(falInput)){
        if(key&&!studioFunded){engineNotice="These combined directions exceed ACE-Step's 512-character limit. Using ElevenLabs without dropping your directions.";useFal=false;falInput=undefined;}
        else if(!elevenMember)engineNotice=[engineNotice,falFitNotes.get(falInput)].filter(Boolean).join(" ");
      }
    }
    const outputIds=useFal&&falInput?.num_outputs===2?[draft.id,crypto.randomUUID()]:[draft.id];
    draft.generation = { ...(request.headers.get("X-Production-Id")&&/^[a-f0-9-]{36}$/i.test(request.headers.get("X-Production-Id")!)?{requestId:request.headers.get("X-Production-Id")!}:{}),provider: useFal?"fal.ai":"ElevenLabs", model:useFal?falMusicModel:model, ...(useFal?{outputIds}:{}),audioId: draft.id, status:"generating", approvedLyrics: draft.notes.lyrics, compositionPlan: useFal?falInput:plan,
      createdAt: new Date().toISOString(), captionReady, timingSource: "not-provided", languageProfile };
    // Preserve every approved writing/arrangement draft before the audio request.
    {
      const writing = await saveCreation(id,starter,studio=>{
        const prior=studio.songs.find(song=>song.id===draft.id);
        if(queuedId&&!prior?.creationDraft)throw new Error("The draft changed before generation.");
        return {...studio,songs:[{...prior,...draft,notes:{...prior?.notes,...draft.notes},audioFormat:undefined},...studio.songs.filter(song=>song.id!==draft.id)]};
      });
      if (!writing) return problem("The approved writing draft could not save. Generation was not started.",409);
      pendingCreationId = draft.id;
    }
    // Members' song engines follow the owner's switchboard (18 Dec 2026): first engine, then the backup.
    const memberOrder:MemberEngine[]=memberOrderAll.filter(engine=>engine!=="elevenlabs");
    // Learning loop: what made this song (shape numbers only, never the words) for the owner's scoreboard.
    const learnFacts=()=>({model:draft.generation?.model??"",genre:mainGenre(genres),language:instrumental?"none":languageProfile?.resolved??"en",writer:instrumental?"none":lyricWriter||"elevenlabs",shape:songShape(draft.notes.lyrics??"")});
    // One finishing path for every ElevenLabs song (owner or member): store, attach, receipt, learning signal.
    const finishElevenLabs=async(audio:ArrayBuffer)=>{
      draft.generation = { ...draft.generation!, status:"complete" };
      draft.creationDraft=false;
      draft.updatedAt=new Date().toISOString();
      try{draft=await storePaidAudio(id,draft,audio);}
      catch{return preservedProblem("ElevenLabs returned your recording, but it could not be stored. Check ElevenLabs history before generating again. Open My Songs and Recover unfinished songs to check for a stored copy.",502);}
      const saved = await saveCreation(id, starter, studio => {
        const source = draft.projectId && studio.songs.find(s => s.id === draft.projectId && !s.deletedAt);
        const completed = studio.songs.find(s => s.id === draft.id);
        const audioSong = completed ? { ...completed, audioFormat: draft.audioFormat,audioId:draft.audioId, generation: draft.generation,creationDraft:false,updatedAt:draft.updatedAt } : draft;
        return { ...studio, songs: source ? attachRenderedMix(studio.songs, source, audioSong) : completed ? studio.songs.map(s => s.id === draft.id ? audioSong : s) : [draft, ...studio.songs] };
      });
      if (saved) {
        // Receipt cleanup must never turn a committed, paid song into a failed
        // creation. Recovery also excludes attached songs without reading receipts.
        try{
          if(!await finishPaidAudio(id,draft))console.warn("Paid song saved; recovery receipt changed before completion.");
        }catch{console.warn("Paid song saved; recovery receipt completion is pending.");}
        await recordSignal(id,draft.id,"made",learnFacts());
        return Response.json({ ...saved, songId: draft.id,...(engineNotice?{engineNotice:engineNotice+(input.spark!==undefined?" Spark does not apply to ElevenLabs.":"")}:{}) }, options);
      }
      return problem("Your recording is safely stored but could not be attached. Open My Songs and choose Recover unfinished songs. Do not generate it again.", 409);
    };
    const elevenBody=()=>instrumental
      ? { model_id: model, prompt: [songOpenings[openingMode].direction, prompt, "Production: " + qualityTags.join(", ") + "."].join("\n"), music_length_ms: durationMs, force_instrumental: true }
      : { model_id: model, composition_plan: plan };
    // Members, ElevenLabs first (19 Dec 2026): one request on the Studio's plan. A clear refusal (4xx: minutes used up,
    // too long, busy) means nothing was made, so the backup engines take the song. A timeout or server error stops
    // here without a second paid request.
    if(elevenMember){
      if(!plan&&!instrumental||durationMs>300_000){
        engineNotice=[engineNotice,durationMs>300_000?"ElevenLabs makes songs up to 5 minutes, so the backup engine made this one.":""].filter(Boolean).join(" ");
      }else{
        const elevenGeneration=draft.generation;
        draft.generation={...draft.generation!,provider:"ElevenLabs",model,outputIds:undefined};
        if(execution)execution.providerStarted=true;
        let response:Response;
        try{response=await elevenLabsRequest(studioElevenKey,"music?output_format="+await stemOutputFormat(studioElevenKey),elevenBody(),300_000);}
        catch{return preservedProblem("ElevenLabs did not answer in time. Check My Songs before trying again; no second engine was started.",502);}
        if(response.ok){
          if(!response.headers.get("content-type")?.includes("audio"))return preservedProblem("ElevenLabs did not return an audio file.",502);
          const audio=await response.arrayBuffer();
          if(!audio.byteLength||audio.byteLength>20*1024*1024)return preservedProblem("The music service returned an invalid audio file.",502);
          return await finishElevenLabs(audio);
        }
        if(response.status<400||response.status>=500)return preservedProblem(await elevenLabsFailureMessage(response,"music")+" No second engine was started.",502);
        console.warn(JSON.stringify({level:"warn",event:"member.elevenlabs.refused",status:response.status}));
        draft.generation=elevenGeneration;
        engineNotice=[engineNotice,"ElevenLabs was unavailable just now, so the backup engine made your song.",falInput&&falFitNotes.get(falInput)].filter(Boolean).join(" ");
        if(!falInput||!memberOrder.length)return preservedProblem(await elevenLabsFailureMessage(response,"music")+" No backup engine could take this song.",502);
      }
    }
    if(studioFunded&&useFal&&!memberOrder.length)return problem("Song making on Studio credits is paused for a moment. Your credits were not used.",503);
    if(useFal&&falInput){
      try{
        if(execution)execution.providerStarted=true;
        const accepted=async(providerRequestId:string)=>{
          draft.generation={...draft.generation!,providerRequestId};
          // This is private, durable queue provenance, not an instruction to
          // replay. Startup recovery may mark the app job failed, never resubmit.
          if(execution?.id)await saveJobDocument(id,execution.id,"provider",{provider:"fal.ai",model:draft.generation?.model??falMusicModel,providerRequestId,outputIds});
          const saved=await saveCreation(id,starter,studio=>({...studio,songs:studio.songs.map(song=>song.id===draft.id?{...song,generation:draft.generation}:song)}));
          if(!saved)throw new Error("Your song was accepted but its reference could not save. Check fal.ai history before trying again.");
        };
        const aceInput=falInput;
        const runEngine=async(which:MemberEngine):Promise<{requestId:string;files:{url:string}[]}>=>{
          if(which==="minimax"){
            let mm;try{mm=minimaxSongInput(aceInput);}catch{throw new FalRejected(422);} // nothing was sent: safe to use the other engine
            draft.generation={...draft.generation!,model:board?.minimaxModel??minimaxMusicModel};
            const files:{url:string}[]=[];let first="";
            for(let take=0;take<outputIds.length;take++){
              try{const {requestId,result}=await generateFal(falKey(),mm,take?async()=>{}:accepted,undefined,"/"+(board?.minimaxModel??minimaxMusicModel),minimaxQueue);first||=requestId;if(result.audio)files.push(result.audio);}
              catch(error){if(!take)throw error;break;} // a later take failing keeps the saved first take; nothing is replayed
            }
            return {requestId:first,files};
          }
          draft.generation={...draft.generation!,model:falMusicModel};
          const {requestId,result}=await generateFal(falKey(),aceInput,accepted);
          return {requestId,files:Array.isArray(result.audios)&&result.audios.length?result.audios.map(item=>item.audio):result.audio?[result.audio]:[]};
        };
        let ran;
        try{ran=await runEngine(memberOrder[0]??"ace-step");}
        catch(error){
          // Only a clear refusal before acceptance moves to the backup engine; anything unclear stops (no double charge).
          const backup=memberOrder[1];
          if(!(error instanceof FalRejected)||!backup)throw error;
          engineNotice=[engineNotice,backup==="minimax"?"The main song engine was unavailable, so the backup engine (MiniMax) made your song. Its length follows your lyrics.":"The backup engine was unavailable, so ACE-Step made your song."].filter(Boolean).join(" ");
          ran=await runEngine(backup);
        }
        if(!memberOrder.includes("ace-step")||memberOrder[0]==="minimax"&&!engineNotice.includes("backup"))
          engineNotice=[engineNotice,"Made with MiniMax. Its length follows your lyrics."].filter(Boolean).join(" ");
        const {requestId,files}=ran;
        const savedIds:string[]=[];let warning="";
        for(let index=0;index<Math.min(files.length,outputIds.length);index++){
          try{
            const downloaded=await downloadFalAudio(files[index].url);
            let take:Song={...structuredClone(draft),id:outputIds[index],audioId:outputIds[index],name:index?`${draft.name.slice(0,88)} · Take 2`:draft.name,
              ...(index?{projectId:draft.projectId??draft.id}:{}),audioFormat:downloaded.format,creationDraft:false,updatedAt:new Date().toISOString(),
              generation:{...draft.generation!,providerRequestId:requestId,outputIndex:index,audioId:outputIds[index],status:"complete" as const}};
            take=await storePaidAudio(id,take,downloaded.audio);
            const attached=await saveCreation(id,starter,studio=>{
              const existing=studio.songs.find(s=>s.id===take.id);
              return {...studio,songs:existing?studio.songs.map(s=>s.id===take.id?{...s,...take,notes:{...s.notes,...take.notes}}:s):[take,...studio.songs]};
            });
            if(!attached)throw new Error("Your recording is stored privately. My Songs recovery can attach it; do not generate it again.");
            savedIds.push(take.id);
            try{await finishPaidAudio(id,take);}catch{console.warn("Paid fal recording saved; receipt completion is pending.");}
          }catch(error){warning=error instanceof Error?error.message:"A take could not be stored. Check fal.ai history and My Songs recovery.";}
        }
        if(savedIds.length!==outputIds.length)warning=warning||"ACE-Step returned fewer takes than requested. Saved takes are safe; no replacement was generated.";
        if(!savedIds.length)return preservedProblem(warning||"ACE-Step returned no usable recordings. Check fal.ai history before trying again.",502);
        for(const takeId of savedIds)await recordSignal(id,takeId,"made",learnFacts());
        return Response.json({...await readStudio(id),songId:savedIds[0],songIds:savedIds,...(warning?{warning}:{}),...(engineNotice?{engineNotice}:{})},options);
      }catch(error){
        console.warn("ACE-Step attempt did not complete normally",{
          requestId:draft.generation?.requestId??crypto.randomUUID(),
          errorType:error instanceof Error?error.name:"Error",
          ...(error instanceof FalRejected?{httpStatus:error.status}:{}),
        });
        if(error instanceof FalRejected&&key&&(plan||instrumental)){
          engineNotice="ACE-Step could not accept this song. Using your ElevenLabs connection instead.";
          draft.generation={...draft.generation!,provider:"ElevenLabs",model,compositionPlan:plan,outputIds:undefined};
        }else return preservedProblem(error instanceof Error?error.message:"ACE-Step could not finish. Check fal.ai history before confirming Try again; no backup was started.",502);
      }
    }
    const musicBody = elevenBody();
    // 192 kbps when this ElevenLabs plan allows it (Creator and above), otherwise the standard 128 kbps. Checked before any music is made.
    const response = await call("music?output_format=" + (key ? await stemOutputFormat(key) : stemFormats.standard), musicBody);
    if (!response.ok) return preservedProblem(await elevenLabsFailureMessage(response, "music"), 502);
    if (!response.headers.get("content-type")?.includes("audio"))
      return preservedProblem("ElevenLabs did not return an audio file.", 502);
    const audio = await response.arrayBuffer();
    if (!audio.byteLength || audio.byteLength > 20 * 1024 * 1024)
      return preservedProblem("The music service returned an invalid audio file.", 502);
    return await finishElevenLabs(audio);
  } catch (error) {
    console.warn("Creation did not finish", { errorType: error instanceof Error ? error.name : "Error", detail: error instanceof Error ? error.message.slice(0, 160) : "" });
    return preservedProblem("Creation could not finish. Check your drafts and ElevenLabs account before retrying.", 502);
  }
}

const paidCreation = withProductionUsage(recoverableRoute(createMusic, "Creation could not finish. Check saved drafts before retrying; existing recordings are preserved."));
// Reject invalid/unavailable choices before accounting; uncertain text defaults to English.
// Keep that wrapper and its authentication, quota and refund behavior unchanged.
export const POST = recoverableRoute(async (request: Request) => {
  let input;
  try { input = JSON.parse(await readBoundedText(request.clone() as unknown as Request, 80_000)); }
  catch { return problem("Invalid creation request.", 400); }
  if((input?.action==="song"||input?.action==="lyric-plan")&&!isTrackDuration(creationDuration(input)))
    return problem("Choose Auto or a song length from 0:03 to 6:00.",400);
  if (input?.action === "lyric-plan" || input?.action === "song" && input?.instrumental !== true) {
    try { resolveLanguage({language: input.language ?? defaultLanguageChoice.language, dialect: input.dialect ?? "", selected: input.selected ?? (input.language ? undefined : false)}, typeof input.lyrics === "string" ? input.lyrics : "", typeof input.languagePrompt === "string" ? input.languagePrompt.slice(0,1600) : typeof input.prompt === "string" ? input.prompt : ""); }
    catch (error) { return problem((error as Error).message, 400); }
  }
  return paidCreation(request);
}, "Creation could not finish. Existing recordings are preserved.");
