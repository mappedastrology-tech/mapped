/**
 * The built-in city list (server only).
 *
 * Every keystroke in the city picker used to go to OpenStreetMap's donated
 * search, whose rules don't allow search-as-you-type. That made sign-up depend
 * on a service that was within its rights to turn us away. This answers from a
 * file we ship: 171,000 places of 1,000+ people, from GeoNames (CC BY 4.0).
 * Rebuild it with scripts/build-city-list.mjs.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

export interface CityPlace { display_name: string; lat: string; lon: string }

interface Row { name: string; region: string; country: string; lat: string; lon: string; district: string; key: string }

/** Lower case, no accents or punctuation, so "sao paulo" finds São Paulo. */
export function foldName(s: string): string {
  return s
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ł/g, "l").replace(/ø/g, "o").replace(/ß/g, "ss").replace(/đ/g, "d").replace(/ı/g, "i").replace(/æ/g, "ae")
    .replace(/['’‘`ʻ.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/^saint /, "st ").replace(/^ste /, "st ")
    .trim();
}

/** Names people type that the list spells another way. */
const ALSO_CALLED: Record<string, string> = {
  nyc: "New York City", "new york new york": "New York City", bombay: "Mumbai", calcutta: "Kolkata", madras: "Chennai",
  bangalore: "Bengaluru", saigon: "Ho Chi Minh City", peking: "Beijing", canton: "Guangzhou", kiev: "Kyiv",
  rangoon: "Yangon", leningrad: "Saint Petersburg", cologne: "Köln", seville: "Sevilla", saragossa: "Zaragoza",
  constantinople: "Istanbul", nuremberg: "Nürnberg", bronx: "The Bronx", trivandrum: "Thiruvananthapuram",
};

const STATES: Record<string, string> = {
  al: "Alabama", ak: "Alaska", az: "Arizona", ar: "Arkansas", ca: "California", co: "Colorado", ct: "Connecticut", de: "Delaware",
  dc: "District of Columbia", fl: "Florida", ga: "Georgia", hi: "Hawaii", id: "Idaho", il: "Illinois", in: "Indiana", ia: "Iowa",
  ks: "Kansas", ky: "Kentucky", la: "Louisiana", me: "Maine", md: "Maryland", ma: "Massachusetts", mi: "Michigan", mn: "Minnesota",
  ms: "Mississippi", mo: "Missouri", mt: "Montana", ne: "Nebraska", nv: "Nevada", nh: "New Hampshire", nj: "New Jersey",
  nm: "New Mexico", ny: "New York", nc: "North Carolina", nd: "North Dakota", oh: "Ohio", ok: "Oklahoma", or: "Oregon",
  pa: "Pennsylvania", ri: "Rhode Island", sc: "South Carolina", sd: "South Dakota", tn: "Tennessee", tx: "Texas", ut: "Utah",
  vt: "Vermont", va: "Virginia", wa: "Washington", wv: "West Virginia", wi: "Wisconsin", wy: "Wyoming",
};
const COUNTRY_ALSO: Record<string, string> = { usa: "US", us: "US", america: "US", uk: "GB", "great britain": "GB", uae: "AE", holland: "NL" };

let countryNames: Intl.DisplayNames | null = null;
function countryName(code: string): string {
  countryNames ??= new Intl.DisplayNames(["en"], { type: "region" });
  try { return countryNames.of(code) ?? code; } catch { return code; }
}

let rows: Row[] | null = null;
function load(): Row[] {
  if (rows) return rows;
  const text = gunzipSync(readFileSync(join(process.cwd(), "src/data/cities.tsv.gz"))).toString("utf8");
  rows = text.split("\n").map((line) => {
    const [name, region, country, lat, lon, , district] = line.split("\t");
    return { name, region, country, lat, lon, district: district ?? "", key: foldName(name) };
  });
  return rows;
}

/** Whether "texas", "tx", "usa" or "bandera county" fits this place. Prefixes count, since it is still being typed. */
function placeFits(row: Row, part: string): boolean {
  const state = row.country === "US" && STATES[part];
  if (state && state === row.region) return true;
  if (COUNTRY_ALSO[part] === row.country) return true;
  if (part.length < 3) {
    return row.country.toLowerCase() === part || (part.length > 0 && foldName(row.region).startsWith(part));
  }
  return foldName(row.region).startsWith(part) || foldName(countryName(row.country)).startsWith(part)
    || (row.district !== "" && foldName(row.district).startsWith(part));
}

function find(all: Row[], city: string, where: string[], limit: number): Row[] {
  if (!city) return [];
  // The file runs biggest first, so the first matches are the likeliest ones.
  // A place called exactly this comes ahead of a bigger one that only starts so.
  const exact: Row[] = [], starts: Row[] = [];
  for (const row of all) {
    if (!row.key.startsWith(city)) continue;
    const list = row.key === city || row.key === `${city} city` ? exact : starts;
    if (list.length >= limit) { if (exact.length >= limit) break; continue; }
    if (where.every((part) => placeFits(row, part))) list.push(row);
  }
  return [...exact, ...starts].slice(0, limit);
}

export function searchCities(query: string, limit = 6): CityPlace[] {
  const all = load();
  const parts = query.split(",").map(foldName).filter(Boolean);
  if (parts.length === 0) return [];
  const [typed, ...where] = parts;
  const city = ALSO_CALLED[typed] ? foldName(ALSO_CALLED[typed]) : typed;
  let found = find(all, city, where, limit);

  // "medina texas", with no comma: take words off the end as the region.
  const words = typed.split(" ");
  for (let n = 1; found.length === 0 && n < words.length; n++) {
    found = find(all, words.slice(0, -n).join(" "), [words.slice(-n).join(" "), ...where], limit);
  }

  return found.map((r) => ({
    display_name: [r.name, r.district, r.region === r.name ? "" : r.region, countryName(r.country)].filter(Boolean).join(", "),
    lat: r.lat,
    lon: r.lon,
  }));
}
