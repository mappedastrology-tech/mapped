import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";

const IOS_ICON = "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png";

/** Every pixel as red, green, blue, alpha. */
async function pixels(file: string) {
  const { data, info } = await sharp(file).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, at: (x: number, y: number) => [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)] };
}

test("the iPhone icon is 1024 square with no transparency (App Store rule)", async () => {
  const { width, height, channels, hasAlpha, space } = await sharp(IOS_ICON).metadata();
  assert.deepEqual({ width, height, channels, hasAlpha, space }, { width: 1024, height: 1024, channels: 3, hasAlpha: false, space: "srgb" });
});

test("every icon is the favicon on black, so the beta and the store build match", async () => {
  for (const f of ["public/apple-touch-icon.png", "public/icon-192.png", "public/icon-512.png", IOS_ICON, "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"]) {
    // corners are black and opaque; the centre holds the light paper of the cut-out m
    const { data, at } = await pixels(f);
    assert.deepEqual(at(1, 1), [0, 0, 0, 255], f);
    let lightest = 0;
    for (let i = 0; i < data.length; i += 4) lightest = Math.max(lightest, 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    assert.ok(lightest >= 200, `${f} ${lightest}`);
  }
});

test("the launch screens are warm ink, not the framework placeholder", async () => {
  for (const f of ["ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png", "android/app/src/main/res/drawable-port-xxhdpi/splash.png"]) {
    assert.deepEqual((await pixels(f)).at(2, 2).slice(0, 3), [20, 17, 14], f);
  }
});

test("the native shell paints warm ink behind the app, not the old purple-black", () => {
  const cap = readFileSync("capacitor.config.ts", "utf8");
  assert.doesNotMatch(cap, /0e0a14/i);
  assert.equal((cap.match(/backgroundColor: "#14110E"/g) || []).length, 2);
});

test("the welcome screen opens with tonight's moon and the greeting", () => {
  const w = readFileSync("src/app/welcome/page.tsx", "utf8");
  assert.match(w, /<MoonPhaseIcon phase=\{sky\.phase\}/);
  assert.match(w, /\{sky\.greeting\}\./);
  assert.match(w, /className="min-h-dvh flex flex-col px-6"/);
  assert.match(w, /useEffect\(\(\) => \{\n\s+const now = new Date\(\);\n\s+setSky/);
});
