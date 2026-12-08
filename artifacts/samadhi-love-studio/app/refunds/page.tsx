import { ContactLine, PolicyShell } from "../policy-shell";
export const dynamic = "force-dynamic";

export default function RefundsPage() {
  return <PolicyShell eyebrow="REFUNDS & CREDITS" title="Refunds & credits, in plain words">
    <h2>If something fails, you get your credits back</h2>
    <p>Before anything is made, the Studio shows the exact credits and holds them. If the song, picture, clip or singing shot fails, those credits go straight back to your balance. If a job gets stuck, the Studio closes it and returns the credits automatically; if one ever needs a person to look at it, we will. You never pay credits for a result you did not receive.</p>

    <h2>A result you don’t like</h2>
    <p>AI results vary. A result that was made successfully uses its credits, even if you decide to try again. Making a new version is a new request with its own price, always shown first. Tip: use “Sample” or try one scene before making a whole video.</p>

    <h2>Monthly credits and top-ups</h2>
    <ul>
      <li>Monthly plan credits renew each billing month and do not roll over.</li>
      <li>Top-up credits never expire while your account is open.</li>
      <li>The free starter credits are a one-time gift.</li>
      <li>Credits have no cash value and cannot be exchanged for money or moved to another account.</li>
    </ul>

    <h2>Cancelling a plan</h2>
    <p>Cancel any time from Manage billing. You keep your plan and its credits until the end of the month you paid for, and you will not be charged again. Your songs and videos stay in your account.</p>

    <h2>Money refunds</h2>
    <p>Subscription payments are generally not refunded for a month that has started. We will refund you if you were charged by mistake, charged twice, or charged after cancelling, and we will look at any other problem fairly. Ask within 30 days of the charge. This does not limit any refund rights you have under the law where you live.</p>

    <h2>How to ask</h2>
    <p><ContactLine before="To ask,"/>. Include the email on your account and the date of the charge. We aim to answer within 2 business days.</p>
  </PolicyShell>;
}
