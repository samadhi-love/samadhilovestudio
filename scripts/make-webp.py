#!/usr/bin/env python3
"""Makes a lighter WebP twin for each JPG/PNG picture in public/images (Samadhi, Dec 11 2026: performance).

The original files are never changed. Each twin sits beside its original as NAME.EXT.webp and is listed in
public/images/webp.json with a fingerprint of its original: if an original is later swapped under the
same name, the server stops using the old twin by itself. The server sends the twin to browsers that accept WebP (nearly all), and the original
to the rest, at the same address. A twin is kept only when it is at least 20% smaller AND looks the same as the original:
PSNR >= 40 dB for drawings and transparent pictures, >= 38 dB for photos (already JPEG-compressed),
measured on every visible pixel.
Run again after adding pictures: python3 scripts/make-webp.py   (needs Pillow)
"""
import hashlib, json, math, os, sys
from PIL import Image, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "images")
MANIFEST = os.path.join(ROOT, "webp.json")

def visible(im):
    # What the eye sees: colour under fully transparent pixels does not count, so compare premultiplied colour.
    if im.mode != "RGBA":
        return im
    r, g, b, a = im.split()
    return Image.merge("RGBA", [ImageChops.multiply(c, a) for c in (r, g, b)] + [a])

def psnr(a, b):
    a, b = visible(a), visible(b)
    diff = ImageChops.difference(a, b)
    hist = diff.histogram()
    sq = sum(v * ((i % 256) ** 2) for i, v in enumerate(hist))
    n = a.size[0] * a.size[1] * len(a.getbands())
    mse = sq / n
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)

def make(path):
    im = Image.open(path)
    alpha = im.mode in ("RGBA", "LA", "P") and ("transparency" in im.info or im.mode in ("RGBA", "LA"))
    src = im.convert("RGBA" if alpha else "RGB")
    need = 38 if path.lower().endswith((".jpg", ".jpeg")) else 40
    best = None
    tries = [dict(lossless=True, method=6)] if alpha and max(src.size) <= 256 else []
    tries += [dict(quality=q, method=6, alpha_quality=100) for q in (82, 86, 90, 94)]
    for opts in tries:
        out = path + ".webp.tmp"
        src.save(out, "WEBP", **opts)
        back = Image.open(out).convert(src.mode)
        score = psnr(src, back)
        size = os.path.getsize(out)
        if score >= need:
            if best is None or size < best[1]:
                if best: os.remove(best[0])
                best = (out + ".keep", size, score, opts)
                os.replace(out, best[0])
            else:
                os.remove(out)
            if "quality" in opts:
                break  # higher qualities only grow larger
            continue
        os.remove(out)
    return best

def main():
    manifest = {}
    saved = kept = 0
    for folder, _, names in os.walk(ROOT):
        for name in sorted(names):
            if not name.lower().endswith((".jpg", ".jpeg", ".png")) or ".w800." in name:
                continue
            path = os.path.join(folder, name)
            rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
            orig = os.path.getsize(path)
            best = make(path)
            twin = path + ".webp"
            if best and best[1] <= orig * 0.8:
                os.replace(best[0], twin)
                manifest[rel] = {"webp": rel + ".webp", "bytes": best[1], "original": orig, "psnr": round(best[2], 1),
                                 "sha1": hashlib.sha1(open(path, "rb").read()).hexdigest()[:16]}
                saved += orig - best[1]; kept += 1
            else:
                if best: os.remove(best[0])
                if os.path.exists(twin): os.remove(twin)
    with open(MANIFEST, "w") as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
    print(f"{kept} twins, {saved // 1024} KB lighter in total")

if __name__ == "__main__":
    main()
