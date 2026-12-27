#!/usr/bin/env node
/**
 * Builds src/data/cities.tsv.gz, the city list behind /api/geocode.
 *
 *   npm i --no-save all-the-cities@3 cities.json@1 && node scripts/build-city-list.mjs
 *
 * Both packages are GeoNames data (places of 1,000+ people), CC BY 4.0, which
 * is why the picker credits GeoNames. One line a place, biggest first:
 * name, region, country code, latitude, longitude, population, district.
 */
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const require = createRequire(process.argv[2] ? `${process.argv[2]}/x.js` : import.meta.url);
const places = require("cities.json/cities.json");
const regions = new Map(require("cities.json/admin1.json").map((r) => [r.code, r.name]));
const districts = new Map(require("cities.json/admin2.json").map((r) => [r.code, r.name]));

// Historical, abandoned and destroyed places can't be anyone's birth city.
const GONE = new Set(["PPLH", "PPLQ", "PPLW", "PPLCH"]);
const clean = (s) => String(s ?? "").replace(/[\t\n]/g, " ").trim();

// Only this package has populations, and only that one has current regions, so
// each place takes its population from the entry of the same name beside it.
const sized = new Map();
for (const c of require("all-the-cities")) {
  const key = `${c.country}|${c.name}`;
  if (!sized.has(key)) sized.set(key, []);
  sized.get(key).push({ gone: GONE.has(c.featureCode), population: c.population, lat: c.loc.coordinates[1], lon: c.loc.coordinates[0] });
}
const rows = [];
for (const p of places) {
  const lat = Number(p.lat), lon = Number(p.lng);
  const near = (sized.get(`${p.country}|${p.name}`) ?? [])
    .find((c) => Math.abs(c.lat - lat) < 0.15 && Math.abs(c.lon - lon) < 0.15);
  if (near?.gone) continue;
  rows.push({
    name: clean(p.name), country: p.country, lat, lon, population: near?.population ?? 0,
    region: clean(regions.get(`${p.country}.${p.admin1}`)),
    district: clean(districts.get(`${p.country}.${p.admin1}.${p.admin2}`)),
  });
}
rows.sort((a, b) => b.population - a.population);

// The district (a US county) is kept only where the name and region alone fit
// two places: there are two Medinas in Texas, 200 miles apart.
const label = (r) => `${r.name}|${r.region}|${r.country}`;
const count = new Map();
for (const r of rows) count.set(label(r), (count.get(label(r)) ?? 0) + 1);
const seen = new Set();
const lines = [];
for (const r of rows) {
  const district = count.get(label(r)) > 1 ? r.district : "";
  // Two rows that would still read the same: keep the bigger place.
  const key = `${label(r)}|${district}`;
  if (seen.has(key)) continue;
  seen.add(key);
  lines.push([r.name, r.region, r.country, r.lat.toFixed(4), r.lon.toFixed(4), r.population, district].join("\t"));
}
mkdirSync("src/data", { recursive: true });
const out = gzipSync(lines.join("\n"), { level: 9 });
writeFileSync("src/data/cities.tsv.gz", out);
console.log(`${lines.length} places, ${(out.length / 1e6).toFixed(2)} MB; ${lines.filter((l) => !l.split("\t")[1]).length} without a region`);
