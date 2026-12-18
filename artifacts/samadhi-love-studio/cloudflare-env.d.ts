declare namespace Cloudflare {
  interface Env {
    STUDIO_ROW_STORAGE?: "verified";
    DB?: D1Database;
    STUDIO_OWNER_EMAIL?: string;
    ELEVENLABS_API_KEY?: string;
    STUDIO_ELEVENLABS_VAULT_KEY?: string;
    /** Managed secret alias accepted for first-time Studio vault setup. */
    vault?: string;
    BUCKET?: R2Bucket;
    STUDIO_PUBLIC_ORIGIN?: string;
  }
}

declare namespace Cloudflare {
  interface Env {
    STUDIO_CREATOR_BETA?: string;
    STUDIO_CREDITS_ENABLED?: string;
    STUDIO_MANAGED_PRODUCTION_APPROVED?: string;
    STUDIO_MANAGED_ELEVENLABS_KEY?: string;
    STUDIO_MANAGED_MONTHLY_CREDIT_CAP?: string;
    STUDIO_MANAGED_CONCURRENCY_CAP?: string;
    STUDIO_MANAGED_VISUAL_CONCURRENCY_CAP?: string;
    STUDIO_BATCH_PASS_MS?: string;
    /** "off" turns off Claude's picture check before paid clips (on by default when ANTHROPIC_API_KEY is set). */
    STUDIO_PICTURE_CHECK?: string;
    /** Owner's order of services for music-video items, e.g. "image=fal,elevenlabs;sing=fal". */
    STUDIO_VISUAL_ROUTE?: string;
  }
}

declare namespace Cloudflare { interface Env { JAMENDO_CLIENT_ID?: string; } }

declare namespace Cloudflare { interface Env { AUDD_API_TOKEN?: string; } }

declare namespace Cloudflare { interface Env {
  STUDIO_BILLING_LAUNCH_APPROVED?: string;
  STUDIO_LEGAL_BUSINESS_NAME?: string;
  STUDIO_BILLING_CONTACT_EMAIL?: string;
  STUDIO_SUPPORT_EMAIL?: string;
  STUDIO_TERMS_URL?: string;
  STUDIO_PRIVACY_URL?: string;
  STUDIO_REFUND_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_CREATOR?: string;
  STRIPE_PRICE_PRO?: string;
  STRIPE_PRICE_STUDIO?: string;
  STRIPE_PRICE_TOPUP_SMALL?: string;
  STRIPE_PRICE_TOPUP_LARGE?: string;
  STRIPE_PORTAL_CONFIGURATION?: string;
  STRIPE_AUTOMATIC_TAX?: string;
} }
declare namespace Cloudflare { interface Env { ANTHROPIC_API_KEY?: string; } }
