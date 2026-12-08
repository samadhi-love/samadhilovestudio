import { brand } from "../brand";
import { ContactLine, PolicyShell, operator } from "../policy-shell";
export const dynamic = "force-dynamic";

const faq: [string, string][] = [
  ["How do I make my first song?", "Open Create, describe your idea in a sentence or two (mood, style, what it is about), and press Create. You will see the credits before anything is made. When the song is ready, listen to it in Songs."],
  ["How do I turn a song into a video?", "In Songs, press Make video on your song. Choose a look or describe your own, check the scenes, and press Start. You approve the total credits once; the Studio then makes the scenes for you."],
  ["Can I put myself in the video?", "Yes. Add up to five photos of your own face (or of an adult who gave you permission), confirm whose face it is, and the Studio keeps the same person in every scene. Singing shots make the photo sing part of your song."],
  ["How do I download my song or video?", "Songs can be downloaded from the song’s menu. Videos are exported in your browser from the video screen; if your phone can’t handle 1080p, the Studio switches to 720p for you."],
  ["How do I share?", "Use Share on a song to get a private link anyone can open, or publish it to the community. You can turn a share link off at any time."],
  ["What are credits?", "Credits pay for AI work: a song, a scene picture, a moving clip or a singing shot. Editing, playing and exporting are free. The exact cost is always shown first, and anything that fails is refunded automatically."],
  ["Something failed or looks stuck. Did I lose credits?", "No. Failed or stuck jobs give their credits back automatically. If your balance still looks wrong, email us with the song name and time."],
  ["How do I cancel my plan?", "Go to Plan & credits, then Manage billing. Your plan stays active until the end of the month you paid for."],
  ["Who owns my music?", "You keep the rights you hold in what you create. Please read the Terms for how AI-generated material and commercial use work."],
];

export default function HelpPage() {
  const op = operator();
  return <PolicyShell eyebrow="HELP & SUPPORT" title={`How can we help?`}>
    <section className="member-notice-box" data-testid="help-contact">
      <h2>Contact support</h2>
      {op.contact
        ? <p>Email <a href={"mailto:" + op.contact} data-testid="link-help-email">{op.contact}</a>. Include the email on your account and, if it’s about a song or a charge, its name or date. We aim to answer within 2 business days.</p>
        : <p data-testid="text-support-pending">Our support email is being set up. In the meantime, use the report button in the community for content problems.</p>}
    </section>
    <h2>Common questions</h2>
    <div className="member-faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    <h2>Rules and policies</h2>
    <p>{brand.name} is for adults 18 and older. Please read the <a href="/terms">Terms of Service</a>, <a href="/privacy">Privacy Policy</a>, <a href="/refunds">Refunds &amp; credits</a> and the <a href="/membership-notice#faces">faces and voices rules</a>.</p>
    {op.contact && <p className="muted"><ContactLine before="Something not covered here?"/>.</p>}
  </PolicyShell>;
}
