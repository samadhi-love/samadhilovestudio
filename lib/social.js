// Samadhi's social accounts: the defaults below, each replaceable (or hidden with an empty value) from the
// owner's saved links. socialLinks() -> [{ name, url }]; socialRow() -> the icon row (empty string when none).
import { savedLinks } from "./posts.js";
import { escapeHtml as e } from "./md.js";

export const DEFAULT_SOCIALS = [
  { name: "Instagram", url: "https://www.instagram.com/samadhilove1/" },
  { name: "X", url: "https://x.com/Samadhilove51" },
  { name: "Facebook", url: "https://www.facebook.com/profile.php?id=61570195997179" },
  { name: "YouTube", url: "https://www.youtube.com/@Samadhi-love" },
  { name: "TikTok", url: "https://www.tiktok.com/@samadhilove1" },
];

export function socialLinks() {
  let saved = {};
  try { saved = savedLinks() || {}; } catch { saved = {}; }
  return DEFAULT_SOCIALS.map((s) => ({ name: s.name, url: s.name in saved ? String(saved[s.name] || "").trim() : s.url }))
    .filter((s) => /^https:\/\/[^\s"<>]+$/.test(s.url));
}

const ICONS = {
  Instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/>',
  X: '<path d="M4 4l16 16M20 4L4 20" />',
  Facebook: '<path d="M14.5 8H17V4.5h-2.8C11.6 4.5 10.5 6 10.5 8.6V11H8v3.4h2.5V20h3.6v-5.6h2.6l.5-3.4h-3.1V9c0-.6.3-1 1.4-1z"/>',
  YouTube: '<rect x="2.8" y="5.5" width="18.4" height="13" rx="4"/><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor"/>',
  TikTok: '<path d="M13.5 4v10.6a3.1 3.1 0 1 1-3.1-3.1M13.5 4c.4 2.4 2 4 4.5 4.2"/>',
};

export function socialRow(label = "Find Samadhi on") {
  const list = socialLinks();
  if (!list.length) return "";
  const links = list.map((s) => `<a class="soc-link" href="${e(s.url)}" target="_blank" rel="me noopener" aria-label="${e(s.name)} (opens in a new tab)" title="${e(s.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[s.name] || '<circle cx="12" cy="12" r="8"/>'}</svg></a>`).join("");
  return `<div class="soc-row" role="group" aria-label="${e(label)}"><span class="soc-label">${e(label)}</span>${links}</div>`;
}
export const socialDefaults = DEFAULT_SOCIALS;
