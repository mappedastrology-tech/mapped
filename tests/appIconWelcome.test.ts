import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const py = (code: string) => execFileSync("python3", ["-c", code], { encoding: "utf8" }).trim();

test("the iPhone icon is 1024 square with no transparency (App Store rule)", () => {
  assert.equal(py(`from PIL import Image;i=Image.open('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');print(i.size, i.mode)`), "(1024, 1024) RGB");
});

test("every icon is the favicon on black, so the beta and the store build match", () => {
  for (const f of ["public/apple-touch-icon.png", "public/icon-192.png", "public/icon-512.png", "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"]) {
    // corners are black and opaque; the centre holds the light paper of the cut-out m
    const out = py(`from PIL import Image;i=Image.open('${f}').convert('RGBA');w,h=i.size;print(i.getpixel((1,1)), max(i.convert('L').getdata()))`);
    assert.match(out, /^\(0, 0, 0, 255\) (2[0-9]{2})$/, f + " " + out);
  }
});

test("the launch screens are warm ink, not the framework placeholder", () => {
  for (const f of ["ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png", "android/app/src/main/res/drawable-port-xxhdpi/splash.png"]) {
    assert.equal(py(`from PIL import Image;i=Image.open('${f}').convert('RGB');print(i.getpixel((2,2)))`), "(20, 17, 14)", f);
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
