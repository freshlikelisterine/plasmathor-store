import type { NextConfig } from "next";

// GITHUB_PAGES=true builds a static copy for the online preview at
// https://freshlikelisterine.github.io/plasmathor-store/
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? "/plasmathor-store" : "";

const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // app/global-not-found.tsx: one 404 page for every unknown address (the root layout sits under [locale]).
  experimental: { globalNotFound: true },
  ...(pages
    ? {
        output: "export",
        basePath,
        trailingSlash: true,
        images: { loader: "custom", loaderFile: "./lib/image-loader.ts" },
      }
    : {
        images: { formats: ["image/avif", "image/webp"] },
        // The admin is never shown inside another site's frame.
        async headers() {
          return [{ source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Robots-Tag", value: "noindex" }] }];
        },
        // Temporary: which language sits at the root (RO or a picker) is still open.
        async redirects() {
          return [{ source: "/", destination: "/en", permanent: false }];
        },
      }),
};

export default config;
