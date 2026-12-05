import { uploadRecord, uploadFailure } from "./song-upload-records.js";
import { getStore } from "./store.js";
export const animatedCoverKeys = song => [song?.animatedCover?.video, song?.animatedCover?.poster].filter(Boolean);
export async function resolveAnimatedCover(id) {
  if (!id) return null;
  const row = await uploadRecord(id, "owner");
  const cover = row.payload.result?.animatedCover;
  if (row.state !== "complete" || row.payload.purpose !== "cover" || !cover ||
      !/^media\/[a-f0-9]{12}\.mp4$/.test(cover.video) || !/^media\/[a-f0-9]{12}\.jpg$/.test(cover.poster)) {
    throw uploadFailure("The animated cover is not ready. Please upload it again.");
  }
  const store = await getStore();
  if (!(await store.exists(cover.video)) || !(await store.exists(cover.poster))) throw uploadFailure("The animated cover is missing from storage. Please upload it again.");
  return { video: cover.video, poster: cover.poster, type: "video/mp4", width: cover.width, height: cover.height, duration: cover.duration };
}
