import { plans, songPrice, topUps } from "../credits/data";
export function PlanCards({ ready = false }: { ready?: boolean }) {
  return <div className="member-plans">{Object.entries(plans).map(([id, plan]) => <article className={`member-plan ${id === "pro" ? "member-plan-featured" : ""}`} key={id}>
    <div className="member-plan-label">{id === "pro" ? "MOST POPULAR" : id === "free" ? "START CREATING" : id === "studio" ? "FOR ACTIVE CREATORS" : "YOUR FIRST ORIGINALS"}</div>
    <h2>{plan.name}</h2><p>{id === "free" ? "Explore your own private creative workspace." : id === "creator" ? "Make your first songs and lyric videos." : id === "pro" ? "Songs every week, plus music videos." : "Lots of songs, music videos and singing shots."}</p>
    <div className="member-plan-price">${plan.price}<small> USD / month</small></div>
    <strong>{id === "free" ? `${plan.credits} free credits once · no card required` : `${plan.credits.toLocaleString()} credits every month`}</strong>
    <p className="member-plan-makes" data-testid="plan-makes">{plan.makes}</p>
    <ul><li>Private songs, projects and recordings</li><li>Studio editing and local lyric-video tools</li><li>Explicit sharing and public publishing controls</li>{id !== "free" ? <><li>About {Math.floor(plan.credits / songPrice.twoTakesPerThreeMinutes)} songs a month, 2 takes each*</li><li>Lyric videos free, made on your device</li><li>Music videos, scene pictures, moving clips and singing shots</li><li>Top up any time: {topUps.small.credits} credits ${topUps.small.price} · {topUps.large.credits.toLocaleString()} credits ${topUps.large.price}</li></> : <><li>Try the whole song making: words, music and lyric video</li><li>Local instrumental and meditative creation</li><li>Upgrade or top up any time when the free credits run out</li></>}</ul>
    <a className={id === "pro" ? "primary" : "secondary"} href={"/members?plan=" + id}>{id === "free" ? "Create free account" : ready ? `Choose ${plan.name}` : `Select ${plan.name} for launch`}</a>
    {id !== "free" && <small>{ready ? "Monthly renewal. Review all charges before paying." : "Proposed plan. No payment will be collected."}</small>}
  </article>)}</div>;
}
