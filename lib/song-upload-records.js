// Durable upload leases are independent of any particular Autoscale instance.
import { randomUUID } from "node:crypto";
import { metadataQuery, withStoreTransaction } from "./metadata.js";
import { getStore } from "./store.js";

export const uploadFailure = (message, status = 400, retryable = false) => Object.assign(new Error(message), { status, retryable });
const scoped = (row, principal) => {
  if (!row || row.principal !== principal) throw uploadFailure("This upload could not be found. Please select the recording again.", 404);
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
      "SELECT COUNT(*)::int AS count FROM website_audio_uploads WHERE principal=$1 AND state <> 'complete' AND expires_at > NOW()", [principal]);
    if (count >= (principal === "owner" ? 20 : 3)) throw uploadFailure("Too many unfinished uploads. Retry one of those recordings, or wait for unfinished uploads to expire within 24 hours.", 429);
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
  await metadataQuery("UPDATE website_audio_uploads SET state='processing' WHERE id=$1 AND lease_token=$2", [row.id, row.token]);
}
export async function renewUploadLease(row) {
  await metadataQuery("UPDATE website_audio_uploads SET lease_until=NOW()+INTERVAL '15 minutes' WHERE id=$1 AND lease_token=$2 AND state='processing'", [row.id, row.token]);
}
export async function commitUpload(row, persist) {
  return withStoreTransaction(await getStore(), async () => {
    const current = await uploadRecord(row.id, row.principal);
    if (current.lease_token !== row.token) throw uploadFailure("This upload is being recovered by another server.", 409, true);
    const result = await persist();
    await updateUploadLease(row, "complete", {
      ...row.payload, uri: null, fields: {}, error: null, result,
    });
    return result;
  });
}
export async function expiredUploads() {
  const { rows } = await metadataQuery(
    "SELECT * FROM website_audio_uploads WHERE expires_at<NOW() AND (lease_until IS NULL OR lease_until<NOW()) ORDER BY expires_at LIMIT 10");
  return rows;
}
export async function removeUploadRecord(id) {
  await metadataQuery("DELETE FROM website_audio_uploads WHERE id=$1 AND expires_at<NOW() AND (lease_until IS NULL OR lease_until<NOW())", [id]);
}
