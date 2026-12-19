/**
 * Versual Pro look (Dec 2026 redesign). The look and theme are applied before the page paints,
 * so there is no flash of the old design. "classic" brings back the previous look unchanged.
 */
export const designStorageKey = "versual-design";
export const proThemeStorageKey = "versual-pro-theme";
export const navStorageKey = "versual-nav";
export type ProTheme = "cosmic" | "dark" | "light";
export const proThemes: { id: ProTheme; name: string }[] = [
  { id: "cosmic", name: "Cosmic" }, { id: "dark", name: "Dark" }, { id: "light", name: "Light" },
];
export const earlyProScript = `(function(){try{var d=document.documentElement,s=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
if(s(${JSON.stringify(designStorageKey)})!=="classic")d.setAttribute("data-design","pro");
var t=s(${JSON.stringify(proThemeStorageKey)});d.setAttribute("data-pro-theme",t==="dark"||t==="light"?t:"cosmic")}catch(e){}})();`;
export function applyProTheme(theme: ProTheme) {
  document.documentElement.setAttribute("data-pro-theme", theme);
  try { localStorage.setItem(proThemeStorageKey, theme); } catch { /* the choice still applies for this visit */ }
}
export function applyDesign(pro: boolean) {
  if (pro) document.documentElement.setAttribute("data-design", "pro"); else document.documentElement.removeAttribute("data-design");
  try { localStorage.setItem(designStorageKey, pro ? "pro" : "classic"); } catch { /* applies for this visit */ }
}
