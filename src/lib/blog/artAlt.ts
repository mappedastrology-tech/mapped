/** What a painting shows, for people who can't see it and for search engines. */
const SIGN: Record<string, string> = {
  aries: "a ram for Aries", taurus: "a bull for Taurus", gemini: "twins for Gemini", cancer: "a crab for Cancer",
  leo: "a lion for Leo", virgo: "a woman holding wheat for Virgo", libra: "a pair of scales for Libra", scorpio: "a scorpion for Scorpio",
  sagittarius: "a centaur with a bow for Sagittarius", capricorn: "a goat with a fish's tail for Capricorn", aquarius: "a water bearer for Aquarius", pisces: "two fish for Pisces",
};
const SHOWS: Record<string, string> = {
  "almanac-yule": "a burning Yule log with a sprig of holly", "almanac-imbolc": "a bowl of milk and a straw Brigid's cross",
  "almanac-ostara": "a nest with three speckled eggs", "almanac-beltane": "a hawthorn branch in bloom, tied with ribbons",
  "almanac-litha": "a wreath of yellow midsummer flowers", "almanac-lughnasadh": "a loaf of bread on a sheaf of wheat",
  "almanac-mabon": "a basket of apples, grapes and hazelnuts", "almanac-samhain": "a carved, glowing turnip lantern",
  "almanac-sunday-sun": "a golden Sun", "almanac-monday-moon": "a silver mirror shaped like a crescent Moon",
  "almanac-wednesday-mercury": "a glass bottle with drops of the metal mercury", "chiron-centaur": "the centaur Chiron",
  "chakra-crown": "a violet lotus with many petals", "chakra-third-eye": "a dark blue lotus with a triangle inside",
  "num-1": "a single standing stone, like the number 1", "num-7": "a stack of seven books", "num-11": "two tall candles side by side, like the number 11",
  "num-22": "a stone arch, half golden and half red, for the number 22",
  "cosmic-eye": "a Sun with curling rays", "parchment-stars-pair": "two paper stars", "zodiac-wheel-fragment-1": "three red eyes cut from old paper",
  "cloud-sunset-pink": "a cloud at sunset", "crystal-ball": "a crystal ball",
  "tier1-simmer-pot": "a copper pot with orange slices and cinnamon simmering in it", "time-mercury-retrograde": "a pair of round glasses on a folded sheet of paper",
  "zodiac-big-three": "a dish with a Sun, a Moon and a rising Sun charm", "pp-long-night": "a rocking chair with a blanket and a lantern beside it",
};

/** The words for a painting, from its file name. A picture that isn't listed is named for the post it's on. */
export function artAlt(src: string, about: string): string {
  const name = src.split("/").pop()!.replace(/\.[a-z0-9]+(\?.*)?$/, "");
  const sign = SIGN[name.replace(/^(sign\.|zodiac-)/, "")];
  if (sign) return `A painting of ${sign}`;
  if (SHOWS[name]) return `A painting of ${SHOWS[name]}`;
  const title = name.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  if (src.includes("/moons/")) return `A painting of the ${title}`;
  if (src.includes("/planets/")) return `A painting of the planet ${title}`;
  return `A painting for ${about}`;
}
