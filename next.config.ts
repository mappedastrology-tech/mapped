import type { NextConfig } from "next";

/**
 * Two builds from one codebase (see PLATFORMS.md):
 *
 *  - Web build (default): SSR pages + the 28 API routes, deployed to Netlify.
 *  - App build (APP_BUILD=1): a static export of the frontend only, bundled
 *    into the Capacitor iOS/Android shells. Run it via `npm run build:app`,
 *    which also moves src/app/api aside — static export rejects route handlers
 *    that read Request, and all of ours do.
 */
const isAppBuild = process.env.APP_BUILD === "1";

const nextConfig: NextConfig = isAppBuild
  ? {
      output: "export",
      // The app build moves src/app/api aside, and several tests import those
      // routes. Next type-checks every included file, so the app build uses a
      // config that leaves the tests out.
      typescript: { tsconfigPath: "tsconfig.app.json" },
      // Separate output dir so an app build never clobbers the web build.
      distDir: ".next-app",
      // No Node server in the app, so no on-demand image optimization.
      images: { unoptimized: true },
      // Emit dir/index.html, which the Capacitor webview resolves correctly
      // for deep paths like /library/tarot-foundations.
      trailingSlash: true,
    }
  : {
      // Netlify's deploy context ("production", "deploy-preview", ...), fixed
      // at build time so lib/blog/preview.ts can refuse drafts on the live site.
      env: { MAPPED_DEPLOY_CONTEXT: process.env.CONTEXT ?? "" },
      // geo-tz (birthplace → IANA zone, lib/astro/geoTimezone) reads its
      // boundary data from node_modules/geo-tz/data at runtime via __dirname.
      // Kept out of the bundle so that path resolves, and the data files are
      // traced into the routes that use it.
      serverExternalPackages: ["geo-tz"],
      outputFileTracingIncludes: {
        "/share/**": ["./assets/share/**"],
        "/api/geocode": ["./src/data/cities.tsv.gz"],
        "/api/timezone": ["./node_modules/geo-tz/data/timezones.geojson.*"],
        "/api/chart/calculate": ["./node_modules/geo-tz/data/timezones.geojson.*"],
        "/api/chart/solar-return": ["./node_modules/geo-tz/data/timezones.geojson.*"],
      },
    };

export default nextConfig;
