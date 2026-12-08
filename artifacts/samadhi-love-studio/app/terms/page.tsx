import { brand } from "../brand";
import { ContactLine, PolicyShell, operator } from "../policy-shell";
export const dynamic = "force-dynamic";

export default function TermsPage() {
  const op = operator();
  return <PolicyShell eyebrow="TERMS OF SERVICE" title="Terms of Service">
    <p>These terms are an agreement between you and {op.name} (“we”, “us”), which runs {brand.name}. By creating an account or using the Studio, you agree to them. If you do not agree, please do not use the Studio.</p>

    <h2>1. Who can use the Studio</h2>
    <p>You must be 18 or older to create an account. You are responsible for keeping your sign-in secure and for everything done through your account.</p>

    <h2>2. What the Studio does</h2>
    <p>{brand.name} helps you write and generate songs, record your voice, make pictures, clips and music videos, and share your work. Some features send your instructions, text, audio or photos to outside AI providers to produce the result you asked for. AI results can be unexpected, imperfect or similar to other material; always review a result before you use or share it.</p>

    <h2>3. Your work and your rights</h2>
    <p>You keep the rights you hold in what you upload and create. You give us permission to store, process and display your material only as needed to run the Studio for you, for example to save it, play it back, make what you request, and show it to others when you choose to share or publish it.</p>
    <p>We cannot promise that AI-generated output is original, can be copyrighted, or is cleared for commercial use. Whether you may use a result commercially can also depend on the AI provider’s terms. It is your responsibility to check before releasing music or videos.</p>

    <h2>4. What you must not do</h2>
    <ul>
      <li>Upload or use material (music, lyrics, recordings, photos, voices) that you do not own or have permission to use.</li>
      <li>Use anyone’s face or voice without their permission, use photos of children, celebrities or public figures, or make anyone appear to say or do something they would not approve. See the <a href="/membership-notice#faces">faces and voices rules</a>.</li>
      <li>Create content that is illegal, hateful, harassing, sexual involving minors, or that promotes violence.</li>
      <li>Try to break, overload, copy or get around the Studio’s limits, credits or security.</li>
    </ul>
    <p>We may remove content or suspend accounts that break these rules. Anyone can report misuse from the community pages.</p>

    <h2>5. Plans, credits and payment</h2>
    <p>Prices, monthly credits and what each action costs are shown on the <a href="/plans">Plans page</a> and before anything is made. Paid plans renew every month until you cancel. Payments are handled by Stripe; we never see or store your card number. Credits have no cash value and cannot be transferred. How refunds and unused credits work is explained on the <a href="/refunds">Refunds &amp; credits page</a>.</p>

    <h2>6. Cancelling and closing your account</h2>
    <p>You can cancel a paid plan at any time from Manage billing; your plan stays active until the end of the period you paid for. To close your account and delete your data, contact support (see the <a href="/privacy">Privacy Policy</a>). We may close accounts that break these terms.</p>

    <h2>7. Service changes</h2>
    <p>We are a small, growing service. Features, AI providers and prices may change. If we change prices for a plan you pay for, we will tell you before your next renewal. We will update these terms when needed and change the date at the top; continuing to use the Studio after a change means you accept it.</p>

    <h2>8. No guarantees and limits on liability</h2>
    <p>The Studio is provided “as is”. We work to keep it running and your files safe, but we cannot promise it will always be available or error-free, so keep your own copies of anything important. To the extent the law allows, we are not liable for indirect or lost-profit damages, and our total liability to you is limited to the amount you paid us in the three months before the claim.</p>

    <h2>9. Contact</h2>
    <p><ContactLine before="Questions about these terms?"/>.</p>
  </PolicyShell>;
}
