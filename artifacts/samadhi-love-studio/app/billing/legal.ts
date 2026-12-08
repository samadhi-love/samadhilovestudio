import { serverStorage as env } from "../server/storage";
export function publicLegalUrl(value?: string) { try { const url = new URL(value ?? ""); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; } }
/** The Studio's own policy page at `path`, when the public origin is a plain https address. */
function ownPage(path: string) {
  try { const origin = new URL(env.STUDIO_PUBLIC_ORIGIN ?? ""); return origin.protocol === "https:" && !origin.username && !origin.password ? new URL(path, origin.origin).href : null; } catch { return null; }
}
export function legalDetails() {
  const contact = (env.STUDIO_SUPPORT_EMAIL ?? env.STUDIO_BILLING_CONTACT_EMAIL)?.trim();
  return { business: env.STUDIO_LEGAL_BUSINESS_NAME?.trim() ?? "", contact: contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? contact : null,
    // A setting wins; otherwise the Studio's own /terms, /privacy and /refunds pages are the published policies.
    terms: publicLegalUrl(env.STUDIO_TERMS_URL) ?? ownPage("/terms"), privacy: publicLegalUrl(env.STUDIO_PRIVACY_URL) ?? ownPage("/privacy"), refunds: publicLegalUrl(env.STUDIO_REFUND_URL) ?? ownPage("/refunds") };
}
