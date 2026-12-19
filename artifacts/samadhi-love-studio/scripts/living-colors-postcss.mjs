/**
 * Living colors (Samadhi, Dec 15 2026: "all purple is aaahhh", then "changing into all of them,
 * blend each after 2 minutes"). At build time, every declaration that uses a purple/violet/magenta
 * color gets a second copy right after it, where that color follows three theme numbers:
 *   --vs-target (the look's main hue), --vs-spread (how much of each color's own hue is kept),
 *   --vs-sat (saturation factor), --vs-light (lightness factor). With no look set, colors are unchanged.
 * The original declaration stays first, so browsers without relative colors keep today's look,
 * and the cascade order of every rule is unchanged. Gold, white and other colors are never touched.
 * Lyric-video caption and template styles are skipped: what you preview must match the export.
 */

const SKIP_FILES = /(lyric-caption-templates|radio-scenes|background-chooser|versual-pro)\.css$/;
const SKIP_SELECTORS = /(caption|template|lvp-stage|lvp-preview|lyric-preview|video-preview|cap-|swatch|palette-chip|mvs-new|helper)/i;
const COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b|rgba?\(\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*[, ]\s*[\d.]+%?(?:\s*[,/]\s*[\d.]+%?)?\s*\)/gi;

function rgbOf(token) {
  const t = token.toLowerCase();
  if (t.startsWith("#")) {
    let h = t.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join("");
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  const nums = t.slice(t.indexOf("(") + 1, -1).split(/[\s,/]+/).filter(Boolean).slice(0, 3);
  return nums.map(n => n.endsWith("%") ? Math.round(parseFloat(n) * 2.55) : parseFloat(n));
}

/** Hue 0-360, saturation and lightness 0-1. */
export function hslOf([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** Purple, violet, indigo-violet and magenta: the colors the three looks replace. */
export function isPurple(token) {
  const rgb = rgbOf(token);
  if (rgb.some(n => !Number.isFinite(n))) return false;
  const [h, s, l] = hslOf(rgb);
  return h >= 238 && h <= 335 && s >= 0.12 && l > 0.03 && l < 0.96;
}

export function livingValue(value) {
  let changed = false;
  const out = value.replace(COLOR, token => {
    if (!isPurple(token)) return token;
    changed = true;
    return `hsl(from ${token} calc(var(--vs-target, 280) + (h - 280) * var(--vs-spread, 1)) calc(s * var(--vs-sat, 1)) calc(l * var(--vs-light, 1)) / alpha)`;
  });
  return changed ? out : null;
}

const plugin = () => ({
  postcssPlugin: "living-colors",
  Once(root, { AtRule }) {
    const file = root.source?.input?.file ?? "";
    if (SKIP_FILES.test(file)) return;
    const settings = new Map();
    root.walkDecls(decl => {
      // Named color settings (--side, --cosmic-accent…) follow the looks too, except the look numbers themselves.
      if (decl.prop.startsWith("--vs-") || decl.value.includes("var(--vs-target")) return;
      const rule = decl.parent;
      if (rule?.type !== "rule" || SKIP_SELECTORS.test(rule.selector)) return;
      if (rule.parent?.type === "atrule" && /keyframes/i.test(rule.parent.name)) return;
      const value = livingValue(decl.value);
      if (!value) return;
      if (!decl.prop.startsWith("--")) { decl.cloneAfter({ value }); return; }
      // A named color setting accepts any text, so an old browser would keep a value it can't use.
      // Its living copy goes in the same rule just after this one, only for browsers that understand it.
      if (!settings.has(rule)) settings.set(rule, []);
      settings.get(rule).push(decl.clone({ value }));
    });
    for (const [rule, decls] of settings) {
      const block = new AtRule({ name: "supports", params: "(color: hsl(from red h s l))" });
      const copy = rule.clone({ nodes: [] });
      for (const d of decls) copy.append(d);
      block.append(copy);
      rule.after(block);
    }
  },
});
plugin.postcss = true;
export default plugin;
