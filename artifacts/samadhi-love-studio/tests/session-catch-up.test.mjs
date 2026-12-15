// Dec 14 2026: after Google sign-in the first page could render before the
// browser had its sign-in cookie, so the owner was shown "Sign in" again.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../app/session-catch-up.tsx", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } });
const exports = {};
vm.runInNewContext(outputText, { exports, require: () => ({ useEffect() {}, useAuth: () => ({}) }) });

test("a session cookie is recognised only when it has a value", () => {
  assert.equal(exports.hasSessionCookie("a=1; __session=abc.def"), true);
  assert.equal(exports.hasSessionCookie("__session=x"), true);
  assert.equal(exports.hasSessionCookie("__session_pvu=x; __client_uat=1"), false);
  assert.equal(exports.hasSessionCookie("__session=; a=1"), false);
  assert.equal(exports.hasSessionCookie(""), false);
});

test("the page reloads at most once every 20 seconds, so it can never loop", () => {
  assert.equal(exports.mayCatchUp(100_000, null), true);
  assert.equal(exports.mayCatchUp(100_000, "95000"), false);
  assert.equal(exports.mayCatchUp(100_000, "70000"), true);
  assert.equal(exports.mayCatchUp(100_000, "junk"), true);
});

test("only the signed-out screens carry the catch-up", () => {
  const creator = readFileSync(new URL("../app/creator/page.tsx", import.meta.url), "utf8");
  const portal = readFileSync(new URL("../app/portal.tsx", import.meta.url), "utf8");
  assert.match(creator, /access\.role === "guest" \? <><SessionCatchUp\/>/);
  assert.match(portal, /access\.role === "guest" && <SessionCatchUp\/>/);
});
