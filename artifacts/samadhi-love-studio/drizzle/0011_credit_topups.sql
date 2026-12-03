-- Never-expiring top-up credits (Dec 2026). `topup` is the part of `balance` bought as top-ups;
-- monthly credits are spent first. `topup_used` lets a refunded job return top-up credits as top-up credits.
ALTER TABLE `credit_accounts` ADD `topup` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `production_jobs` ADD `topup_used` integer DEFAULT 0 NOT NULL;
