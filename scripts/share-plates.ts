/**
 * Draws the pictures behind shared links (lib/share/plates): public/share.jpg
 * for the home page, and one plate per painting in assets/share/plates.
 * Run it after adding a painting: npx tsx scripts/share-plates.ts
 * CHROMIUM names a browser to use when Playwright's own isn't installed.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { STARTER_TERMS, termSlug } from "../src/lib/blog/explainers";
import { GLOSSARY_GROUPS } from "../src/lib/blog/paper";
import { SHARE_PAGES } from "../src/lib/share/pages";
import { allPlates, plateFile, type Plate } from "../src/lib/share/plates";

const root = resolve(__dirname, "..");
const pub = (p: string) => join(root, "public", p);
const out = join(root, "assets/share/plates");

function torn(seed: number) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p: [number, number][] = [];
  for (let i = 0; i <= 46; i++) p.push([(i / 46) * 100, r() * 1.7]);
  for (let i = 1; i <= 24; i++) p.push([100 - r() * 0.9, (i / 24) * 100]);
  for (let i = 46; i >= 0; i--) p.push([(i / 46) * 100, 100 - r() * 1.7]);
  for (let i = 24; i > 0; i--) p.push([r() * 0.9, (i / 24) * 100]);
  return `polygon(${p.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",")})`;
}

const url = (f: string) => `data:image/${f.endsWith("woff2") ? "woff2" : "webp"};base64,${readFileSync(pub(f)).toString("base64")}`;
/** The painting without the empty margin around it, so every one fills its space. */
async function trimmed(f: string) {
  const img = sharp(pub(f)).ensureAlpha();
  const { data, info } = await img.clone().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = 0, bottom = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * info.channels] < 60) continue;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const width = right - left + 1, height = bottom - top + 1;
  const png = await img.clone().extract({ left, top, width, height }).png().toBuffer();
  return { src: `data:image/png;base64,${png.toString("base64")}`, ratio: width / height };
}

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@1,6..96,400&family=DM+Sans:opsz,wght@9..40,700&display=block");
@font-face{font-family:IS;src:url(${url("fonts/instrument-serif-400.woff2")})}
@font-face{font-family:IS;font-style:italic;src:url(${url("fonts/instrument-serif-400-italic.woff2")})}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative}
img{position:absolute;object-fit:contain}.cut{filter:drop-shadow(0 12px 16px rgba(40,25,10,.32))}
.wm{position:absolute;font-size:44px;letter-spacing:-.01em;line-height:1}.wm i{font-family:'Bodoni Moda',serif}.wm b{font-family:'DM Sans',sans-serif}
.paper{background:#f1e6d0 url(${url("backgrounds/parchment-bg.webp")}) center 8%/cover;color:#1a2548}.paper .wm{left:124px;bottom:104px}
.sheet{position:absolute;left:54px;top:52px;width:1092px;height:526px;filter:drop-shadow(0 16px 22px rgba(70,50,20,.34))}
.sheet div{width:100%;height:100%;background:radial-gradient(ellipse at 45% 45%,#fdfaf5 50%,#ece1ea 118%)}
.sky{background:#0b1226 url(${url("night-sky-stars.webp")}) center/cover;color:#f3ecdc}.sky .wm{left:78px;bottom:62px}
.glow{position:absolute;inset:0;background:radial-gradient(circle at 82% 45%,rgba(92,82,150,.5),transparent 46%),linear-gradient(90deg,rgba(26,37,72,.65),rgba(26,37,72,.15))}
h1{position:absolute;left:122px;top:212px;font:400 118px/.98 IS;letter-spacing:-.02em}h1 em{color:#98472a}`;
/** A soft light round the Moon, so its dark side doesn't vanish into the night. */
const GLOW = "filter:drop-shadow(0 0 22px rgba(196,202,255,.42))";
const WM = `<div class="wm"><i>mapp</i><b>ed.</b></div>`;
const SHEET = `<div class="sheet"><div style="clip-path:${torn(77)}"></div></div>`;

const at = (src: string, x: number, y: number, w: number, h: number, extra = "", cls = "") =>
  `<img class="${cls}" src="${src}" style="left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;${extra}">`;

async function plateHtml({ style, art }: Plate) {
  const { src, ratio } = await trimmed(art);
  const fit = (w: number, h: number): [number, number] => (ratio > w / h ? [w, w / ratio] : [h * ratio, h]);
  if (style === "paper") {
    const card = art.startsWith("/tarot/");
    const [w, h] = card ? fit(300, 430) : fit(348, 420);
    return `<body class="paper">${SHEET}${at(src, 950, 315, w, h, card ? "transform:rotate(6deg);border-radius:12px" : "", "cut")}${WM}`;
  }
  const globe = /^\/(planets|moons)\//.test(art);
  const big = art.includes("saturn") ? at(src, 965, 292, 548, 548 / ratio) : globe && !art.includes("crescent") ? at(src, 1000, 310, 480 * Math.min(1, ratio), 480, art.includes("/moons/") ? GLOW : "") : at(src, 960, 305, ...fit(400, 440), art.includes("crescent") ? GLOW : "");
  let small = "";
  if (art.startsWith("/planets/")) {
    const s = await trimmed(art.includes("mars") ? "/moons/waning-crescent.webp" : "/planets/mars.webp");
    small = at(s.src, 742, 534, 104 * s.ratio, 104);
  }
  return `<body class="sky"><div class="glow"></div>${big}${small}${WM}`;
}

async function homeHtml() {
  const [lion, sun, moth] = await Promise.all(["/signs/sign.leo.webp", "/images/cosmic-eye.webp", "/images/learn/paper-sun.webp"].map(trimmed));
  return `<body class="paper">${SHEET}<h1>Your chart called.<br><em>It has notes.</em></h1>${WM}`
    + at(lion.src, 918, 368, 346 * lion.ratio, 346, "", "cut") + at(sun.src, 726, 106, 186, 186 / sun.ratio, "", "cut") + at(moth.src, 1020, 136, 136, 136 / moth.ratio, "", "cut");
}

async function main() {
  const terms = [
    ...STARTER_TERMS.map((t) => ({ slug: termSlug(t.term), term: t.term, category: t.category as string })),
    // Words the glossary groups name that aren't on the starter list.
    ...GLOSSARY_GROUPS.flatMap((g) => g.slugs).map((slug) => ({ slug, term: slug.replace(/-/g, " "), category: "basics" })),
  ];
  const plates = [...new Map([...allPlates(terms), ...Object.values(SHARE_PAGES).map((p) => p.plate)].map((p) => [plateFile(p), p])).values()];
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const jobs: [string, () => Promise<string>][] = [[pub("share.jpg"), homeHtml], ...plates.map((p): [string, () => Promise<string>] => [join(out, plateFile(p)), () => plateHtml(p)])];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--no-sandbox"] });
  await Promise.all([1, 2, 3, 4, 5].map(async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS}</style>${await job[1]()}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      if (!(await page.evaluate(() => document.fonts.check('italic 44px "Bodoni Moda"') && document.fonts.check('700 44px "DM Sans"')))) throw new Error("The logo's fonts didn't load");
      writeFileSync(job[0], await sharp(await page.screenshot()).jpeg({ quality: 90, mozjpeg: true }).toBuffer());
    }
  }));
  await browser.close();
  console.log(`${plates.length} plates and share.jpg drawn`);
}
void main();
