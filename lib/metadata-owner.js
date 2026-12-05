import { escapeHtml as e } from "./md.js";
import { inspectMigration, importMetadata, inspectTransfer } from "./metadata-import.js";
import { sourceHash } from "./metadata.js";

export async function ownerDatabasePage(store, shell, message = "") {
  const report = await inspectMigration(store);
  return shell("Database", `<p><a href="/owner">← Back</a></p><h1>Database and data safety</h1>
${message ? `<p role="status">${e(message)}</p>` : ""}
<p>${report.database.ready ? "The database import is complete. Songs and owner metadata use PostgreSQL transactions." : "Read-only pre-import mode: existing data is still visible. Metadata writes are blocked until the import is verified."}</p>
${report.database.counts ? `<h2>Current database counts</h2><ul>${Object.entries(report.database.counts).map(([key, value]) => `<li>${e(key)}: ${value}</li>`).join("")}</ul>` : ""}
<h2>Preserved JSON source inventory</h2><ul>${Object.entries(report.counts).map(([key, value]) => `<li>${e(key)}: ${value}</li>`).join("")}</ul>
<p>Missing settings objects use the existing effective defaults. Original JSON objects, recordings and pictures are not rewritten or removed.</p>
${!report.database.ready && !report.database.schemaPending && store.metadata ? `<form method="post" action="/owner/database/import" class="owner-form">
<input type="hidden" name="digest" value="${e(report.digest)}"><label><input type="checkbox" name="confirmed" value="1" required> I have paused metadata edits/uploads in both preview and live, and any old deployment has finished serving writes. Import this verified source into this environment's database.</label>
<button class="btn btn-gold" type="submit">Import and verify preserved data</button></form>` : ""}
${report.database.schemaPending ? "<p>Database schema is pending. Development applies it through the normal schema command; production receives it when you Publish. This page never creates tables at startup.</p>" : ""}
${!report.database.ready && !report.database.schemaPending && store.metadata ? `<h2>Bring preview database changes to the initial live import</h2><p>If preview data changed after its JSON import, download its complete owner database export and review it here. This is only for initializing an empty database, never overwriting an existing one. Changes to the legacy/live source since that export's initial migration will stop the transfer.</p>
<form method="post" action="/owner/database/transfer-preview" enctype="multipart/form-data" class="owner-form"><label>Complete owner JSON export<input type="file" name="transfer" accept="application/json,.json" required></label><button class="btn btn-ghost" type="submit">Review database export</button></form>` : ""}
<h2>Download</h2><p><a class="btn btn-gold" href="/owner/export">Download backup</a></p>
<p>The JSON download contains website records and media references, not recording/picture bytes or passwords. Keep private submissions and contact details private.</p>
<h2>Automatic database recovery</h2><p>Use Replit Database → Production → Settings → Advanced → Scheduled backups. Enable daily backups and choose 14-day retention if your plan offers it. Confirm the displayed retention and available restore points there; this website cannot verify or enable them. No scheduled database dump runs inside the website.</p>
<p>Production and development databases are separate. Publish applies the schema; startup imports the current shared legacy JSON and verifies it before serving requests. Pause legacy uploads and edits during cutover, then review the live database counts here. Preview-only database changes need a separately reviewed merge; never overwrite an existing production database.</p>`);
}
export async function ownerTransferPreview(store, bytes, shell) {
  if (!bytes) throw new Error("Choose the owner JSON export.");
  const report = await inspectTransfer(store, bytes);
  return shell("Review database transfer", `<p><a href="/owner/database">← Back</a></p><h1>Review initial database transfer</h1><ul>${Object.entries(report.counts).map(([key, value]) => `<li>${e(key)}: ${value}</li>`).join("")}</ul>
<p>These are the counts from the selected export. Originals stay untouched. Re-select the same file to confirm; both its fingerprint and the legacy source are checked again before any import.</p>
<form method="post" action="/owner/database/import" enctype="multipart/form-data" class="owner-form">
<input type="hidden" name="digest" value="${e(report.sourceDigest)}"><input type="hidden" name="transferDigest" value="${e(report.transferDigest)}">
<label>The same owner JSON export<input type="file" name="transfer" accept="application/json,.json" required></label>
<label><input type="checkbox" name="confirmed" value="1" required> I verified these counts and paused all legacy metadata writers before this initial import.</label><button class="btn btn-gold" type="submit">Import and verify reviewed export</button></form>`);
}
export async function ownerDatabaseImport(store, fields, bytes) {
  if (fields.confirmed !== "1") throw new Error("Confirm that legacy writers are paused before importing.");
  if (bytes && (!fields.transferDigest || sourceHash(bytes) !== fields.transferDigest)) throw new Error("This is not the reviewed export. Review it again; nothing was imported.");
  if (!bytes && fields.transferDigest) throw new Error("Re-select the reviewed export.");
  return importMetadata(store, { digest: fields.digest, ...(bytes ? { transfer: JSON.parse(bytes.toString("utf8")) } : {}) });
}
