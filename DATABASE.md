# Website metadata and recovery

## What uses PostgreSQL

Songs and ordered genres, private song submissions and their approval/listening-check state, upload quotas, social links and About portrait reference, owner AI settings, and owner posts use the website-prefixed tables in the managed PostgreSQL database. Static teachings remain in source code. Audio and image bytes remain in the existing App Storage bucket.

The old metadata object names are compatibility interfaces, not ongoing JSON writes. Their original App Storage objects are kept untouched as recovery references. They can contain older private submission details, so keep bucket access private. After database cutover, a database error does not resume JSON writes.

The repository uses parameterized SQL and a transaction-scoped PostgreSQL advisory lock for metadata read/modify/write work across server instances. Owner song/post/links/limits edit forms include conflict fingerprints. Media creation precedes catalogue insertion; cleanup intents are durable, reference-checked and retried on subsequent requests. SQL and App Storage are not a distributed transaction.

AI usage histories, knowledge objects and non-song Community data remain in their existing storage. This change does not claim that unrelated AI spend accounting has gained distributed reservations.

## Automatic startup import and production cutover

1. Development schema uses the normal shared Drizzle workflow. Publish applies that schema to production before the new service starts. There is no startup/build-hook DDL. Missing tables or columns stop startup with an actionable error, not an empty catalogue.
2. Both the managed adapter and `npm start` await initialization before opening their HTTP listening socket. An empty database receives the **current shared App Storage JSON**, not an earlier preview export. All six documents are imported, media existence is checked without downloading whole recordings, and values/order and counts are verified in one transaction.
3. The same PostgreSQL advisory lock serializes initialization and metadata writers across instances. Import cursors store only fingerprints and source ordering, not backup copies. Subsequent starts import late legacy additions and nonconflicting changes. Unchanged legacy records cannot resurrect database deletions, undo approvals or reset owner edits. Conflicting edits stop startup and roll back instead of silently choosing a winner.
4. Original objects are read again before commit; changes during import roll it back. **Pause uploads/edits on the old JSON-writing deployment during the publishing transition and let its in-flight requests drain.** Old code does not honor the new database lock, so startup alone cannot prevent it writing JSON *after* the final check. A later start can ingest nonconflicting late writes, but that is not a substitute for a controlled cutover.
5. Logs report verified counts and seeded-default counts, never submission names, emails, lyrics or settings values. Review the production counts at `/owner/database` after publishing. Production is not claimed migrated merely because the development startup passed.
6. The five existing social defaults are persisted when missing, without replacing custom URLs, explicit empty/hidden values or the portrait reference. They remain editable through the same owner links form.
7. Development and production remain separate managed databases. Publishing is not a continuous row sync. **Preview-only PostgreSQL uploads are not in the legacy JSON and must not be assumed to transfer automatically.** Preserve an owner download if such changes need a separately reviewed merge into initialized production; the legacy initial-export-review tool does not overwrite an initialized target.
8. Upgrading an older database with no import cursor is automatic when its recorded source hash still matches, or the document was never edited after its initial import. If both the source and database changed without a usable cursor, initialization stops for reconciliation. Do not reset the database or overwrite production with preview data to bypass that check.

## Owner download

`/owner/export` is authenticated, noindexed and not cached. **Download backup** exports one consistent read snapshot of all website metadata, including private song submissions/contacts, posts, links, settings, quotas and media references. It excludes passwords, API keys, session credentials and audio/image bytes. Keep it private.

## Automatic recovery

There is no in-app scheduled PostgreSQL dump or automatic database JSON snapshot to App Storage. Use **Database → Production → Settings → Advanced → Scheduled backups** to enable Replit-managed daily backups and choose **14-day retention** if the plan offers it. Verify the actual displayed configuration and restore points; the app cannot inspect or enable these settings. Managed production point-in-time recovery is configured in the same settings area.

Database recovery and metadata JSON exports do not restore deleted media bytes. Keep recordings/pictures separately if that protection is needed. Source JSON preservation is not continuous post-cutover backup.

## Verification

`npm test` runs the unit/regression suite without paid AI calls. The guide test explicitly selects its stand-in automatic-update mode rather than inheriting the workspace's runtime safety flag.

For the opt-in PostgreSQL/App Storage integration pass, run:

```
RUN_WEBSITE_DB_TESTS=1 node --test tests/metadata-postgres.test.js
```

This targets the development connection, creates uniquely identified fixtures, checks cross-process writes, real MP3/WAV conversion, moderation/quotas, rollback safety and owner export, then removes only those fixtures and verifies the original data/JSON objects are unchanged. Never point this pass at production.

`RUN_WEBSITE_DB_TESTS=1 node --test tests/metadata-startup.test.js` additionally simulates production boot against empty session-local TEMP tables with pre-existing JSON songs, submissions, quotas, links, settings and posts. It verifies first import, repeat startup, late uploads, a competing connection's lock exclusion, seeded/editable socials in real page templates, conflict rollback, missing-schema failure and initialization before listening. It copies no public rows and changes no original App Storage objects.
