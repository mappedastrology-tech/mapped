import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync("src/app/account/page.tsx", "utf8");

// On a laptop the settings sit in two columns that don't stretch their
// children. Without w-full these two pills shrank to the width of their words.
for (const [label, handler] of [
  ["Sign out", "onClick={handleSignOut}"],
  ["Delete account", "onClick={() => setShowDeleteConfirm(true)}"],
]) {
  test(`${label} fills its column on every screen size`, () => {
    const at = src.indexOf(handler);
    assert.ok(at > 0);
    const className = src.slice(at).match(/className="([^"]+)"/)?.[1] ?? "";
    assert.match(className, /(^|\s)w-full(\s|$)/);
  });
}
