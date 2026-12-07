import { existsSync } from "node:fs";

// Probe on every render: an owner-added image is picked up without a restart.
export function dedicationAssets(root = new URL("../public/", import.meta.url)) {
  return {
    plate: existsSync(new URL("four-sacred-expressions.webp", root)) ? "/four-sacred-expressions.webp" : null,
    share: existsSync(new URL("four-sacred-expressions-share.jpg", root)) ? "/four-sacred-expressions-share.jpg" : null,
  };
}
