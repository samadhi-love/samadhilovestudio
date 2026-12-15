import {brand} from "../brand";
import { chatGPTSignInPath, chatGPTSignOutPath } from "../chatgpt-auth";
import { creatorAccount, creatorBetaEnabled } from "../creator-accounts";
import { studioAccess, ownerSetup } from "../studio-access";
import { redirect } from "next/navigation";
import Studio from "../studio";
import { RegisterCreator } from "./register";
import { SessionCatchUp } from "../session-catch-up";

export const dynamic = "force-dynamic";

export default async function CreatorPage() {
  const access = await studioAccess();
  // The owner never sees the creator sign-up box: go straight to the studio.
  if (access.role === "owner") redirect("/owner");
  if (access.role === "subscriber" && await ownerSetup()) redirect("/owner");
  const open = creatorBetaEnabled();
  const account = open && access.role === "subscriber" ? await creatorAccount(access.id) : null;
  if (open && account && !account.suspended) return <Studio creatorName={account.displayName} signOut={chatGPTSignOutPath("/creator")}/>;

  return <main className="listener-shell"><div className="listener-hero">
    <p className="eyebrow">{brand.name} · CREATOR ACCOUNTS</p><h1>Your private workspace</h1>
    {!open ? <p>Creator registration is currently closed.</p> : account?.suspended ? <p>This creator account is suspended.</p> :
      access.role === "guest" ? <><SessionCatchUp/><p>Sign in to start a song, make a lyric video, or return to your private projects.</p><a className="primary" href={chatGPTSignInPath("/creator")} target="_top">Sign in to My Studio</a><p><a href="/sign-up?return_to=%2Fcreator">Create a Studio account</a></p></> :
      <>
        <p>Your songs, prompts, recordings, favorites, and provider key stay in your account. Generation uses your own provider key and plan.</p>
        <RegisterCreator/>
      </>}
    <div className="actions"><a href="/members">Member account</a><a href="/plans">Plans &amp; subscriptions</a><a href="/subscriber">Listening room</a></div>
  </div></main>;
}
