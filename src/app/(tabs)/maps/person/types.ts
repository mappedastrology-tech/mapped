/** The parts of a saved connection, and of the charts made from it, that these pages read. */
export interface Body { name: string; sign: string; position: number; absPosition: number; house: string | number | null; retrograde: boolean }
export interface Cusp { number: number; sign: string; absPosition: number }
export interface Asp { p1Name: string; p2Name: string; aspect: string; orbit?: number }
export interface Person {
  name: string; first: string; relationship: string; category: "partner" | "family" | "friend";
  birthDate: string; birthTime: string | null; noTime: boolean; city: string | null;
  latitude: number | null; longitude: number | null; timezone: string | null;
  /** Sign codes ("Tau"). The Moon is null when an unknown birth time leaves it open. */
  sun: string | null; moon: string | null; rising: string | null;
  /** Both signs ("Libra or Scorpio") when the Moon changed sign that day. */
  moonLabel: string;
  /** Planets that changed sign that day, when there is no birth time to tell which side. */
  unsure?: string[];
  /** Every body that changed sign that day, slow planets included, with both sign codes. */
  either?: Record<string, [string, string]>;
  /** Both Sun signs, when the Sun is one of them. `sun` is null then. */
  sunLabel?: string;
}
export interface MadeChart {
  bigThree?: { sun?: string; moon?: string; rising?: string };
  planets?: Body[]; houses?: Cusp[]; specialPoints?: Body[]; aspects?: Asp[];
  missingTime?: boolean; unknownTime?: boolean;
  returnDate?: string; returnUtc?: string;
}
export interface Transit {
  transitPlanet: string; transitSign: string; transitRetrograde: boolean; natalPlanet: string; natalSign: string;
  transitHouse: number; aspect: string; orb: number; alsoNatal?: string[]; startDate?: string; exactDate?: string; endDate?: string;
}
