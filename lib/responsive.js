// Audit H1 (Dec 3 2026): phone-size copies of the large pictures in public/images.
// public/images/responsive.json lists each original, its width and its 800-pixel WebP copy.
// Pages keep the same picture; phones simply download the smaller copy. The originals are untouched.
import { readFileSync, existsSync } from "node:fs";

const MANIFEST = new URL("../public/images/responsive.json", import.meta.url);
const list = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const smallFiles = new Set(Object.values(list).map((v) => v.small));

// Adds srcset and sizes to <img src="/images/NAME.jpg"> when a small copy exists and the tag has none yet.
export function responsiveImages(html) {
  return html.replace(/<img\b([^>]*?)\bsrc="\/images\/([A-Za-z0-9._-]+)"([^>]*)>/g, (tag, before, name, after) => {
    const item = list[name];
    if (!item || /\bsrcset=/.test(tag)) return tag;
    const end = after.replace(/\s*\/?$/, "");
    return `<img${before}src="/images/${name}"${end} srcset="/images/${item.small} 800w, /images/${name} ${item.w}w" sizes="(max-width: 900px) 100vw, 900px">`;
  });
}

// The file to serve for /images/NAME.w800.webp, or null.
export function smallCopyFile(pathname) {
  const m = /^\/images\/([A-Za-z0-9._-]+\.w800\.webp)$/.exec(pathname);
  return m && smallFiles.has(m[1]) ? [`public/images/${m[1]}`, "image/webp"] : null;
}
