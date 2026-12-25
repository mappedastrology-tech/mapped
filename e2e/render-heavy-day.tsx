/** Prints the Almanac's "If today feels heavy" panel as HTML for heavy-day.spec.ts. */
import { renderToStaticMarkup } from "react-dom/server";
import HeavyDay from "../src/components/almanac/HeavyDay";

process.stdout.write(renderToStaticMarkup(<HeavyDay waning phase="waning-gibbous" />));
