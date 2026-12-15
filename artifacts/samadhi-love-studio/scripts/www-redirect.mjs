// Dec 14 2026: www.versualstudio.com is linked in Replit, but Studio sign-in only
// works on the main address (versualstudio.com). A visitor on www was signed in
// in the browser but signed out on the server, and bounced back to sign-in.
// So every www request is sent, permanently, to the same page on the main address.
import http from "node:http";
import { syncBuiltinESMExports } from "node:module";

/** The visitor's host: the forwarded host from Replit's edge, else the Host header. */
export function requestHost(headers) {
  const raw = headers["x-forwarded-host"] ?? headers.host ?? "";
  return String(Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

/** Where to send a www request, or null when the request should be served as usual. */
export function wwwRedirectTarget(headers, url, apexHost) {
  const apex = String(apexHost ?? "").toLowerCase();
  if (!apex || apex.startsWith("www.")) return null;
  if (requestHost(headers) !== `www.${apex}`) return null;
  const path = typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/";
  return `https://${apex}${path}`;
}

/** Answer a www request with a redirect. Returns true when it did. */
export function redirectWww(req, res, apexHost) {
  const target = wwwRedirectTarget(req.headers, req.url, apexHost);
  if (!target) return false;
  res.writeHead(308, { Location: target, "Cache-Control": "public, max-age=3600" });
  res.end();
  return true;
}

/**
 * Put the redirect in front of every HTTP server created after this call (the
 * Vinext production server). Its own request handler still serves everything else.
 */
export function installWwwRedirect(apexHost) {
  const original = http.createServer;
  http.createServer = function createServerWithWwwRedirect(...args) {
    const at = args.findIndex(arg => typeof arg === "function");
    if (at === -1) return original.apply(this, args);
    const handler = args[at];
    args[at] = function wwwAwareHandler(req, res) {
      if (redirectWww(req, res, apexHost)) return;
      return handler.call(this, req, res);
    };
    return original.apply(this, args);
  };
  syncBuiltinESMExports();
  return () => { http.createServer = original; syncBuiltinESMExports(); };
}
