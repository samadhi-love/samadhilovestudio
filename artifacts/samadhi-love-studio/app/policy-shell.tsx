import type { ReactNode } from "react";
import { brand } from "./brand";
import { legalDetails } from "./billing/legal";

/** Date the public policies were last changed. Update it whenever the wording of Terms, Privacy, Refunds or Help changes. */
export const policyUpdated = "December 8, 2026";

/** Who runs the Studio and how to reach them, with plain fallbacks until the owner fills in the settings. */
export function operator() {
  const legal = legalDetails();
  return { name: legal.business || brand.name, contact: legal.contact };
}

/** "{before} email support@…" once the support email is set; until then it points to the Help page. */
export function ContactLine({ before }: { before: string }) {
  const { contact } = operator();
  return contact
    ? <>{before} email <a href={"mailto:" + contact} data-testid="link-support-email">{contact}</a></>
    : <>{before} see the <a href="/help">Help page</a> for how to reach support</>;
}

/** Shared frame for the public Terms, Privacy, Refunds and Help pages. */
export function PolicyShell({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <main className="member-shell">
    <header className="member-nav"><a className="brand" href="/"><strong>{brand.name}</strong></a>
      <div className="actions"><a href="/plans">Plans</a><a href="/help">Help</a></div></header>
    <article className="member-panel member-policy">
      <p className="eyebrow">{eyebrow} · Last updated {policyUpdated}</p>
      <h1>{title}</h1>
      {children}
    </article>
    <footer className="member-footer" data-testid="policy-footer">
      <a href="/terms">Terms of Service</a><a href="/privacy">Privacy Policy</a><a href="/refunds">Refunds &amp; credits</a><a href="/help">Help &amp; support</a><a href="/membership-notice">Membership notice</a>
    </footer>
  </main>;
}
