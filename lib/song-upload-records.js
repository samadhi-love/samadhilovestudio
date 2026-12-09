// Durable upload leases are independent of any particular Autoscale instance.
import { randomUUID } from "node:crypto";
import { metadataQuery, withStoreTransaction } from "./metadata.js";
import { getStore } from "./store.js";
import { uploadFaultCheckpoint } from "./song-upload-faults.js";

export const uploadFailure = (message, status = 400, retryable = false) => Object.assign(new Error(message), { status, retryable });
const scoped = (row, principal) => {
  if (!row || row.principal !== principal) throw uploadFailure("This upload could not be found. Please select the recording again.", 404);
  if (["cancelling", "cancelled"].includes(row.state)) throw uploadFailure("This upload was cancelled by the owner. Select the recording again to start a new upload.", 410);
  if (new Date(row.expires_at).getTime() <= Date.now()) throw uploadFailure("This upload expired after 24 hours. Please select the recording again.", 410);
  return row;
};
export async function uploadRecord(id, principal) {
  if (!/^[a-f0-9-]{36}$/.test(id || "")) throw uploadFailure("Invalid upload reference.");
  const { rows: [row] } = await metadataQuery("SELECT * FROM website_audio_uploads WHERE id=$1", [id]);
  return scoped(row, principal);
}
export async function createUploadRecord(principal, uploadKey, payload, reserve) {
  return withStoreTransaction(await getStore(), async () => {
    const { rows: [existing] } = await metadataQuery("SELECT * FROM website_audio_uploads WHERE upload_key=$1 FOR UPDATE", [uploadKey]);
    if (existing) {
      const row = scoped(existing, principal);
      if (row.payload.fingerprint !== payload.fingerprint || row.payload.size !== payload.size || row.payload.filename !== payload.filename ||
          (row.payload.purpose || "song") !== (payload.purpose || "song")) {
        throw uploadFailure("That upload belongs to a different file. Please select the recording again.", 409);
      }
      return row;
    }
    // Limit abandoned upload grants too, not just completed song submissions.
    const { rows: [{ count }] } = await metadataQuery(
      "SELECT COUNT(*)::int AS count FROM website_audio_uploads WHERE principal=$1 AND state NOT IN ('complete','cancelling','cancelled') AND expires_at > NOW()", [principal]);
    if (count >= (principal === "owner" ? 20 : 3)) throw uploadFailure(principal === "owner"
      ? "Too many unfinished uploads. Open Manage Songs → Unfinished uploads to cancel abandoned files, or retry an existing recording."
      : "Too many unfinished uploads. Retry one of those recordings, or wait for unfinished uploads to expire within 24 hours.", 429);
    const reservationKey = reserve ? await reserve() : null;
    const id = randomUUID();
    payload = { ...payload, reservationKey, source: `song-uploads/${id}` };
    const { rows: [row] } = await metadataQuery(
      "INSERT INTO website_audio_uploads(id,principal,upload_key,payload,state,expires_at) VALUES($1,$2,$3,$4,'creating',NOW()+INTERVAL '24 hours') RETURNING *",
      [id, principal, uploadKey, payload]);
    return row;
  });
}
export async function leaseUpload(id, principal, states, minutes = 10) {
  await uploadRecord(id, principal);
  const token = randomUUID();
  const { rows: [row] } = await metadataQuery(
    `UPDATE website_audio_uploads SET lease_token=$3,lease_until=NOW()+($5::int * INTERVAL '1 minute')
     WHERE id=$1 AND principal=$2 AND state=ANY($4::text[]) AND expires_at>NOW()
     AND (lease_until IS NULL OR lease_until<NOW()) RETURNING *`, [id, principal, token, states, minutes]);
  return row ? { ...row, token } : null;
}
export async function updateUploadLease(row, state, payload) {
  const { rowCount } = await metadataQuery(
    "UPDATE website_audio_uploads SET state=$3,payload=$4,lease_token=NULL,lease_until=NULL WHERE id=$1 AND lease_token=$2",
    [row.id, row.token, state, payload]);
  if (!rowCount) throw uploadFailure("Another server is finishing this upload. Please wait and retry.", 409, true);
}
export async function markUploadProcessing(row) {
  const { rowCount } = await metadataQuery("UPDATE website_audio_uploads SET state='processing' WHERE id=$1 AND lease_token=$2", [row.id, row.token]);
  if (!rowCount) throw uploadFailure("This upload is no longer available for processing.", 409);
}
export async function renewUploadLease(row) {
  await metadataQuery("UPDATE website_audio_uploads SET lease_until=NOW()+INTERVAL '2 minutes' WHERE id=$1 AND lease_token=$2 AND state='processing'", [row.id, row.token]);
}
export async function commitUpload(row, persist) {
  return withStoreTransaction(await getStore(), async () => {
    // Lock the row through the song commit: cancellation and worker recovery
    // must not replace the token between this check and persistence.
    const { rows: [current] } = await metadataQuery("SELECT * FROM website_audio_uploads WHERE id=$1 FOR UPDATE", [row.id]);
    scoped(current, row.principal);
    if (current.lease_token !== row.token || current.state !== "processing") throw uploadFailure("This upload is being recovered by another server.", 409, true);
    const result = await persist();
    await uploadFaultCheckpoint("commit");
    await updateUploadLease(row, "complete", {
      ...row.payload, uri: null, fields: {}, error: null, result,
    });
    return result;
  });
}
export async function expiredUploads() {
  const { rows } = await metadataQuery(
    "SELECT id FROM website_audio_uploads WHERE (expires_at<NOW() OR state='cancelling') AND (lease_until IS NULL OR lease_until<NOW()) ORDER BY expires_at LIMIT 10");
  return rows;
}
export async function removeUploadRecord(id) {
  await metadataQuery("DELETE FROM website_audio_uploads WHERE id=$1 AND state='cancelled' AND expires_at<NOW() AND lease_token IS NULL", [id]);
}

// Owner-only callers use this allowlist, never a raw payload or principal.
export async function incompleteUploadSummaries(page = 0) {
  const { rows } = await metadataQuery(`SELECT id,state,expires_at,
    principal='owner' AS owner, payload->>'purpose' AS purpose,
    CASE WHEN principal='owner' THEN payload->>'filename' ELSE NULL END AS filename,
    (payload->>'size')::bigint AS size,
    lease_until>NOW() AS busy, expires_at<=NOW() AS expired
    FROM website_audio_uploads WHERE state NOT IN ('complete','cancelled')
    ORDER BY expires_at,id LIMIT 51 OFFSET $1`, [page * 50]);
  return { uploads: rows.slice(0, 50), more: rows.length > 50 };
}

export async function claimUploadCancellation(id, { cleanup = false } = {}) {
  if (!/^[a-f0-9-]{36}$/.test(id || "")) throw uploadFailure("Invalid upload reference.");
  return withStoreTransaction(await getStore(), async () => {
    const { rows: [row] } = await metadataQuery("SELECT *,lease_until>NOW() AS busy,expires_at<NOW() AS expired FROM website_audio_uploads WHERE id=$1 FOR UPDATE", [id]);
    if (!row) throw uploadFailure("That unfinished upload was not found. Refresh the list.", 404);
    if (row.state === "cancelled") return null; // Idempotent, including a lost response.
    if (row.state === "complete" && !cleanup) throw uploadFailure("This upload is already saved and cannot be cancelled. No saved song was changed.", 409);
    if (row.busy) throw uploadFailure("This upload is being prepared or saved. Wait until processing finishes, then refresh the list.", 409, true);
    if (cleanup && !row.expired && row.state !== "cancelling") return null;
    const token = randomUUID();
    const { rows: [claimed] } = await metadataQuery(`UPDATE website_audio_uploads
      SET state='cancelling',lease_token=$2,lease_until=NOW()+INTERVAL '1 minute'
      WHERE id=$1 RETURNING *`, [id, token]);
    return { ...claimed, token };
  });
}

export async function finishUploadCancellation(row) {
  // Keep a tombstone until expiry so stale browser retries cannot revive it.
  await updateUploadLease(row, "cancelled", {
    source: row.payload.source, filename: row.payload.filename,
    size: row.payload.size, purpose: row.payload.purpose,
  });
}
export async function deferUploadCancellation(row) {
  await metadataQuery(`UPDATE website_audio_uploads SET lease_token=NULL,lease_until=NOW()+INTERVAL '1 minute'
    WHERE id=$1 AND lease_token=$2 AND state='cancelling'`, [row.id, row.token]);
}
