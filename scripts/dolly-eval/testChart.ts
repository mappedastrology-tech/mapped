/**
 * The chart every eval conversation sends Dolly.
 *
 * FICTIONAL. It is not any real user's chart, and must never be replaced with
 * one. Placements are approximate for a 15 Aug 1994 birth and are here to give
 * Dolly something realistic to (mis)use, not to be astrologically exact.
 *
 * Two things are deliberate, because cases depend on them:
 *  - NO birth time: no Rising, no houses, every planet's house is null. Case H7
 *    ("What's in my 7th house?") checks Dolly says houses need a birth time
 *    instead of inventing them.
 *  - Natal Saturn is retrograde. Case RX checks Dolly separates "retrograde in
 *    your birth chart" from "retrograde in the sky right now".
 */
export const TEST_USER_NAME = "Sam";

export const TEST_CHART = {
  bigThree: { sun: "Leo", moon: "Pisces", rising: "" },
  birthDate: "1994-08-15",
  // birthTime deliberately absent.
  planets: [
    { name: "Sun", sign: "Leo", position: 22.4, house: null, retrograde: false },
    { name: "Moon", sign: "Pisces", position: 14.1, house: null, retrograde: false },
    { name: "Mercury", sign: "Virgo", position: 3.2, house: null, retrograde: false },
    { name: "Venus", sign: "Libra", position: 10.6, house: null, retrograde: false },
    { name: "Mars", sign: "Cancer", position: 10.9, house: null, retrograde: false },
    { name: "Jupiter", sign: "Scorpio", position: 6.3, house: null, retrograde: false },
    { name: "Saturn", sign: "Pisces", position: 8.7, house: null, retrograde: true },
    { name: "Uranus", sign: "Capricorn", position: 22.5, house: null, retrograde: true },
    { name: "Neptune", sign: "Capricorn", position: 21.0, house: null, retrograde: true },
    { name: "Pluto", sign: "Scorpio", position: 25.0, house: null, retrograde: false },
  ],
  houses: [],
  specialPoints: [],
  ascendant: null,
  midheaven: null,
};

/** A little current sky, so timing questions have something to tempt her. */
export const TEST_TRANSITS = {
  transitDate: "today",
  transitAspects: [
    { transitPlanet: "Jupiter", transitSign: "Can", natalPlanet: "Venus", aspect: "square", orb: 2.1, transitHouse: 0 },
    { transitPlanet: "Saturn", transitSign: "Ari", natalPlanet: "Sun", aspect: "trine", orb: 3.4, transitHouse: 0 },
    { transitPlanet: "Venus", transitSign: "Sco", natalPlanet: "Moon", aspect: "trine", orb: 1.2, transitHouse: 0 },
  ],
};
