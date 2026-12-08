import { brand } from "../brand";
import { ContactLine, PolicyShell, operator } from "../policy-shell";
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  const op = operator();
  return <PolicyShell eyebrow="PRIVACY POLICY" title="Privacy Policy">
    <p>This policy explains what {op.name} collects when you use {brand.name}, why, who it is shared with, and the choices you have. We do not sell your personal information.</p>

    <h2>What we collect</h2>
    <ul>
      <li><strong>Account details</strong>: your email, name and account ID from our sign-in service, plus your creator name and settings.</li>
      <li><strong>Your creations</strong>: songs, lyrics, recordings, photos, pictures, clips, videos and project settings you make or upload.</li>
      <li><strong>Consent records</strong>: when you confirm whose face or voice you are using, we record what you confirmed and when.</li>
      <li><strong>Usage and billing</strong>: credits used, plan, payment status and a history of what was made. Card details are entered on Stripe and never reach us.</li>
      <li><strong>Technical data</strong>: basic logs (such as time, browser type and errors) to keep the Studio secure and working.</li>
    </ul>

    <h2>Why we use it</h2>
    <p>To run your account, save and play your work, make what you ask for, charge and track credits, give support, prevent abuse, and keep the service secure. We do not use your private songs, photos or voice to train our own AI models.</p>

    <h2>Who we share it with</h2>
    <p>Only the services needed to run the Studio, and only what each one needs:</p>
    <ul>
      <li><strong>Clerk</strong>: sign-in and account security.</li>
      <li><strong>Stripe</strong>: payments and billing.</li>
      <li><strong>Cloudflare</strong> and <strong>Replit</strong>: hosting, storage and database.</li>
      <li><strong>ElevenLabs</strong> and <strong>fal</strong>: AI music, voice, picture and video generation. When you press Create, the text, audio or photos needed for that request are sent to them.</li>
    </ul>
    <p>Each provider has its own privacy terms. We may also share information if the law requires it, or to protect people from harm.</p>

    <h2>What others can see</h2>
    <p>Your work is private until you choose to share or publish it. A share link lets anyone who has it listen or watch; turning a link off stops new plays, but cannot take back copies already saved by others. Published work appears in the community with your creator name.</p>

    <h2>Cookies and storage</h2>
    <p>We use cookies needed for sign-in and security, browser storage to remember your Studio settings and drafts, and a first-party cookie (30 days) on the public player to count listens anonymously. We do not use advertising cookies.</p>

    <h2>How long we keep it</h2>
    <p>We keep your account and creations while your account is open. Photos you remove from the music video maker are deleted unless a video still uses them. Billing records are kept as long as tax and accounting law requires. When you ask us to delete your account, we delete your account data and files within 30 days, except records we must keep by law.</p>

    <h2>Your choices and rights</h2>
    <p>You can download your songs and videos at any time. You can ask us to see, correct, export or delete your personal information. <ContactLine before="To ask,"/>. Please write from the email on your account; we reply within 30 days. Depending on where you live, you may have extra rights under local law; we will honor them.</p>

    <h2>Age</h2>
    <p>The Studio is for adults 18 and older. We do not knowingly collect information from children. If you believe a child has used the Studio, contact us and we will delete the account.</p>

    <h2>Changes</h2>
    <p>If we change this policy, we will update the date at the top and, for important changes, tell you in the Studio or by email.</p>
  </PolicyShell>;
}
