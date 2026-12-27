/**
 * Dec 26 2026: typing a birthplace is answered from Mapped's own list.
 * OpenStreetMap's free search doesn't allow search-as-you-type.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { searchCities } from "../src/lib/cityList";

const read = (p: string) => readFileSync(p, "utf8");
const names = (q: string, n = 6) => searchCities(q, n).map((p) => p.display_name);

test("the built-in city list answers what people type", () => {
  assert.equal(names("san antonio")[0], "San Antonio, Texas, United States");
  assert.equal(names("nyc")[0], "New York City, New York, United States");
  assert.equal(names("sao paulo")[0], "São Paulo, Brazil");
  assert.equal(names("St. Louis, MO")[0], "St. Louis, Missouri, United States");
  assert.equal(names("waco tx")[0], "Waco, Texas, United States");
  assert.equal(names("Cologne")[0], "Köln, North Rhine-Westphalia, Germany");
  assert.deepEqual(names("xyzzyq"), []);
});

test("two places with one name can be told apart", () => {
  const medinas = searchCities("Medina, Texas");
  assert.deepEqual(medinas.map((m) => m.display_name), [
    "Medina, Zapata County, Texas, United States",
    "Medina, Bandera County, Texas, United States",
  ]);
  assert.equal(medinas[1].lat, "29.7966");
});

test("typing a city never reaches OpenStreetMap", () => {
  const src = read("src/components/CitySearch.tsx");
  const typing = src.slice(src.indexOf("const timer = setTimeout"), src.indexOf("return () => {\n      clearTimeout"));
  assert.doesNotMatch(typing, /wide/);
  assert.match(read("src/app/api/geocode/route.ts"), /get\("wide"\) !== "1"/);
  assert.match(read("next.config.ts"), /"\/api\/geocode": \["\.\/src\/data\/cities\.tsv\.gz"\]/);
  assert.ok(existsSync("src/data/cities.tsv.gz"));
});
