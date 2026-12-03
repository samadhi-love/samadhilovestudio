// A tiny, safe Markdown renderer for the site's own teachings.
// Supports: ## and ### headings, paragraphs, - and 1. lists, > quotes,
// pipe tables, line breaks (a line ending in \\), **bold**, *italic*, [links](https://...) and site links [label](/path).
// All text is HTML-escaped first, so nothing in the content can inject markup.

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) =>
    `<a href="${url}" rel="noopener noreferrer" target="_blank">${label}</a>`);
  // Links to other pages of this site: [label](/teachings/slug) or [label](#section).
  out = out.replace(/\[([^\]]+)\]\(((?:\/(?!\/)|#)[A-Za-z0-9/_.~?=&;#-]*)\)/g, (_, label, url) => `<a href="${url}">${label}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>");
  return out;
}

export function renderMarkdown(md) {
  const lines = String(md).replace(/\r/g, "").split("\n");
  const html = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      i++; continue;
    }
    if (line.startsWith(">")) {
      const block = [];
      while (i < lines.length && lines[i].startsWith(">")) { block.push(lines[i].replace(/^>\s?/, "")); i++; }
      html.push(`<blockquote>${renderMarkdown(block.join("\n"))}</blockquote>`);
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) { rows.push(lines[i]); i++; }
      const cells = (row) => row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      html.push(`<div class="table-wrap"><table><thead><tr>${head.map((c, i) => `<th scope="col">${c.trim() ? inline(c) : `<span class="sr-only">${emptyHeadLabel(head, body, i)}</span>`}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="swipe-hint" aria-hidden="true">Swipe the table sideways to see more →</p>`);
      continue;
    }
    if (/^- /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items = [];
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i]) : /^- /.test(lines[i]))) {
        items.push(lines[i].replace(ordered ? /^\d+\. / : /^- /, "")); i++;
      }
      const tag = ordered ? "ol" : "ul";
      html.push(`<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</${tag}>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,3}\s|>|\||- |\d+\. )/.test(lines[i])) { para.push(lines[i]); i++; }
    // A line ending in a backslash keeps its line break (used for prayers and verse).
    // A paragraph written wholly in Arabic script reads right to left, a little larger.
    const arabic = /^[\u0600-\u06FF\u0750-\u077F\s]+$/.test(para.join(" "));
    html.push(`<p${arabic ? ' class="arabic" dir="rtl" lang="ar"' : ""}>${para.map((l, k) => inline(l.replace(/\\$/, "")) + (k < para.length - 1 ? (/\\$/.test(l) ? "<br>" : " ") : "")).join("")}</p>`);
  }
  return html.join("\n");
}

// A blank header cell gets a label only screen readers hear (audit L1), so nothing visible changes.
function emptyHeadLabel(head, body, i) {
  if (body.length && body.every((r) => /^\s*\d+\s*$/.test(r[i] || ""))) return "Number";
  if (head.every((c) => !c.trim())) return i === 0 ? "Item" : "Detail";
  return "Item";
}
