/** Full web addresses for structured data. Google asks for whole addresses there, and ours were only the part after the domain. */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";
export const abs = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path}`);
/** JSON-LD, safe inside a script tag. */
export const jsonLdText = (x: unknown) => JSON.stringify(x).replace(/</g, "\\u003c");
