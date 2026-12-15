/**
 * Camera studio storage on this device.
 *
 * - Settings, slides, pictures and music of the current project: IndexedDB (saved automatically).
 * - Recorded takes: the video bytes live in private browser file storage (OPFS) so a long take is never
 *   held in memory; their name, time and size live in IndexedDB.
 *
 * A take is written to disk while it is being recorded. If the page closes or crashes mid-take, the
 * part already recorded is still on disk and is offered back the next time the Camera screen opens.
 */

const dbName = "versual-camera";
const dbVersion = 1;

export type TakeStatus = "recording" | "ready";
export type TakeMeta = {
  id: string;
  title: string;
  at: string;
  status: TakeStatus;
  /** OPFS file holding the take (raw recorder file while recording, finished MP4 after). */
  file: string;
  type: string;
  extension: "mp4" | "webm";
  seconds: number;
  bytes: number;
  width: number;
  height: number;
  /** Plain note shown with the take, e.g. when MP4 could not be made on this browser. */
  note?: string;
};

export type StoredProject = { scene: unknown; updatedAt: string; music?: { id: string; name: string } | null; settings?: Record<string, unknown> };

let opening: Promise<IDBDatabase> | null = null;
function db(factory: IDBFactory = indexedDB): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const request = factory.open(dbName, dbVersion);
    request.onupgradeneeded = () => {
      const d = request.result;
      if (!d.objectStoreNames.contains("takes")) d.createObjectStore("takes", { keyPath: "id" });
      if (!d.objectStoreNames.contains("project")) d.createObjectStore("project");
      if (!d.objectStoreNames.contains("media")) d.createObjectStore("media");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { opening = null; reject(request.error ?? new Error("This browser's storage could not open.")); };
    request.onblocked = () => { opening = null; reject(new Error("Close other Versual Studio tabs, then try again.")); };
  });
  return opening;
}
/** Tests use a fresh in-memory database. */
export function resetDeviceStoreForTests() { opening = null; }

function run<T>(store: "takes" | "project" | "media", mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return db().then(d => new Promise<T>((resolve, reject) => {
    const tx = d.transaction(store, mode);
    const request = work(tx.objectStore(store));
    tx.oncomplete = () => resolve(request ? request.result : (undefined as T));
    tx.onerror = () => reject(tx.error ?? new Error("Saving on this device failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Saving on this device was stopped. The device may be full."));
  }));
}

// ---- project (autosave) ----
export const saveProject = (project: StoredProject) => run("project", "readwrite", s => { s.put(project, "current"); });
export const loadProject = () => run<StoredProject | undefined>("project", "readonly", s => s.get("current"));
export const saveMedia = (id: string, blob: Blob) => run("media", "readwrite", s => { s.put(blob, id); });
export const loadMedia = (id: string) => run<Blob | undefined>("media", "readonly", s => s.get(id));
export const deleteMedia = (id: string) => run("media", "readwrite", s => { s.delete(id); });

// ---- takes ----
export const putTake = (take: TakeMeta) => run("takes", "readwrite", s => { s.put(take); });
export async function listTakes() {
  const all = await run<TakeMeta[]>("takes", "readonly", s => s.getAll());
  return all.sort((a, b) => b.at.localeCompare(a.at));
}

async function opfsRoot() {
  if (!navigator.storage?.getDirectory) throw new Error("This browser can't keep recordings on the device. On iPhone, update iOS and use Safari with Private Browsing off.");
  return navigator.storage.getDirectory();
}
export async function readTakeFile(take: Pick<TakeMeta, "file" | "type">) {
  const root = await opfsRoot();
  const file = await (await root.getFileHandle(take.file)).getFile();
  return file.slice(0, file.size, take.type);
}
export async function removeFile(name: string) {
  const root = await opfsRoot();
  await root.removeEntry(name).catch(() => {});
}
export async function deleteTake(take: TakeMeta) {
  await removeFile(take.file);
  await run("takes", "readwrite", s => { s.delete(take.id); });
}

/** Ask the browser to keep this site's storage (not clear it when space is low). Never throws. */
export async function keepStorage() {
  try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; }
}
/** Free space this site may still use, in bytes, when the browser says. */
export async function freeSpace() {
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (!estimate?.quota) return null;
    return Math.max(0, estimate.quota - (estimate.usage ?? 0));
  } catch { return null; }
}
