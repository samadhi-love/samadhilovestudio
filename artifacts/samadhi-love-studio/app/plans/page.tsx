import {brand} from "../brand";
import { billingReady, paymentMode } from "../billing/config";
import { PlanCards } from "./plan-cards";
import { redirect } from "next/navigation";
import { privateWorkspace } from "../studio-access";
import { legacyPageRedirect } from "../studio-routes";
export const dynamic = "force-dynamic";
export default async function PlansPage() {
  const workspace = await privateWorkspace();
  if (workspace) redirect(legacyPageRedirect("/plans", workspace.role));
  const ready = billingReady() && paymentMode() === "live";
  return <main className="member-shell"><header className="member-nav"><a className="brand" href="/community"><img src="/favicon.svg" alt=""/><strong>{brand.name}</strong></a><div className="actions"><a href="/community">Discover music</a><a className="secondary small" href="/login">Member login</a></div></header>
    <section className="member-hero"><p className="eyebrow">ONE CREATIVE HOME · YOUR MUSIC, YOUR JOURNEY</p><h1>Your next song<br/>starts here.</h1><p>Create music, record your voice and bring your lyrics to life in one Studio. Start free, then choose a clear monthly production allowance.</p><span className="member-state">{ready ? "Monthly memberships available" : "Free member registration open · paid plans preparing for launch"}</span></section>
    <PlanCards ready={ready}/><section className="member-explain"><p>*A three-minute song with 2 takes uses 50 credits (one take uses half). A scene picture uses 10 credits, a 4-second moving clip 100, and a singing shot 20 credits a second. You always see the exact credits before anything is made, and anything that fails is refunded. Monthly credits renew each month; top-up credits never expire.</p><p>Local editing and device-rendered exports do not consume SAMADHI credits. Your originals remain private unless you explicitly share or publish. Commercial-use permission depends on the source material, provider agreement and applicable rights; a subscription does not guarantee copyright ownership.</p></section>
    <section className="member-faq"><h2>Clear allowances. No surprises.</h2><details><summary>Do I need my own ElevenLabs account?</summary><p>No. Every plan, including the free Explorer trial, uses Studio credits on the Studio’s own connections. You can still connect your own ElevenLabs account if you prefer.</p></details><details><summary>What happens at renewal or cancellation?</summary><p>When subscriptions open, verified monthly payments replace the subscription allowance for that billing period. Included credits do not roll over. Cancel through Manage billing; cancellation scheduled for period end keeps the current paid allowance until that date. Your private songs remain available.</p></details><details><summary>Do failed jobs use credits?</summary><p>Credits are reserved before Studio-funded processing and released after an unsuccessful job. Interrupted requests may need owner review. A new variation is a new processing request, with its own estimate.</p></details><details><summary>Why are there no annual offers or unlimited AI plans?</summary><p>We are starting with monthly allowances that can be priced against real processing costs. Annual plans and unlimited server processing are not offered in this release. If you run out, you can add a top-up; top-up credits never expire.</p></details></section>
    <footer className="member-footer"><a href="/membership-notice">Membership, privacy &amp; music-rights notice</a><a href="/members">My membership</a><a href="/credits">Credits &amp; Usage</a></footer>
  </main>;
}
