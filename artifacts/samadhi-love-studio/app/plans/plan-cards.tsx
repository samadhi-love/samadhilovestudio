import { creditPrice, plans, visualPrices } from "../credits/data";
/** Plan cards explain each plan by what it makes (Samadhi, Dec 2026), then list the credit price of each thing. */
export function PlanCards({ ready = false }: { ready?: boolean }) {
  return <>
    <div className="member-plans">{Object.entries(plans).map(([id, plan]) => <article className={`member-plan ${id === "pro" ? "member-plan-featured" : ""}`} key={id}>
      <div className="member-plan-label">{id === "pro" ? "MOST POPULAR" : id === "free" ? "TRY IT FREE" : id === "studio" ? "FOR REGULAR RELEASES" : "YOUR FIRST SONGS"}</div>
      <h2>{plan.name}</h2>
      <div className="member-plan-price">{plan.price ? `$${plan.price.toFixed(2)}` : "$0"}<small>{plan.price ? " USD / month" : ""}</small></div>
      <p className="member-plan-makes" data-testid={`plan-makes-${id}`}>{plan.makes}</p>
      <strong>{id === "free" ? `${plan.credits} credits to try, no card needed` : `${plan.credits.toLocaleString()} credits every month`}</strong>
      <ul><li>Lyrics written for you and word-by-word timing: free</li><li>Lyric videos: free and unlimited</li><li>Every song downloads, no download limit</li><li>Your songs stay private until you share</li><li>Change plan any time</li></ul>
      <a className={id === "pro" ? "primary" : "secondary"} href={"/members?plan=" + id}>{id === "free" ? "Create free account" : ready ? `Choose ${plan.name}` : `Select ${plan.name} for launch`}</a>
      {id !== "free" && <small>{ready ? "Monthly. Cancel any time. Review the charge before paying." : "Proposed plan. No payment will be collected."}</small>}
    </article>)}</div>
    <section className="member-credit-prices" aria-label="What things cost in credits" data-testid="credit-price-list">
      <h2>What each thing costs</h2>
      <table><tbody>
        <tr><td>A song, two takes to choose from (Studio voice)</td><td>{creditPrice("song", 180)} credits · {creditPrice("song", 240)} if over 3 minutes</td></tr>
        <tr><td>A song with the premium voice, one take</td><td>{creditPrice("music", 60)} credits a minute</td></tr>
        <tr><td>Lyrics written for you, word-by-word timing, lyric video</td><td>Free</td></tr>
        <tr><td>A music video picture</td><td>{visualPrices.picture} credits</td></tr>
        <tr><td>A moving clip (4 seconds)</td><td>{visualPrices.clip} credits</td></tr>
        <tr><td>A singing shot (your photo sings)</td><td>{visualPrices.singingPerSecond} credits a second</td></tr>
      </tbody></table>
      <p>A music video where the chorus moves usually needs about 4 pictures and 1 clip: about 32 credits. You always see the exact credits and approve them before anything is made, and failed attempts are refunded.</p>
    </section>
  </>;
}
