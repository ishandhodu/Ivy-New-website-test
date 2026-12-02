import createMDX from "@next/mdx";
import { withBotId } from "botid/next/config";
import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  // Drop the `X-Powered-By: Next.js` response header.
  poweredByHeader: false,

  // Pin the workspace root to this project. A stray `package-lock.json` in a
  // parent folder makes Next/Turbopack infer the wrong root (and emit a build
  // warning); this anchors it to the app directory.
  // The dev-only local database (`DATABASE_URL=pglite:…`, ADR-0050) loads its
  // WASM files from node_modules at runtime — never bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],

  turbopack: {
    root: fileURLToPath(new URL(".", import.meta.url)),
  },

  compiler: {
    // Strip `console.*` from production bundles, keeping error/warn for
    // monitoring. Left on in dev so logs stay available.
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  images: {
    // Modern formats — smaller than JPEG/PNG; the browser picks what it supports.
    formats: ["image/avif", "image/webp"],
    // Breakpoints `next/image` uses to build `srcset`. `deviceSizes` covers
    // full-width images (aligned with the adaptive-grid breakpoints + retina);
    // `imageSizes` covers smaller, fixed-width images and icons.
    deviceSizes: [360, 640, 768, 1024, 1280, 1440, 1920, 2560],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // React Compiler (automatic memoisation) is an opt-in performance win.
  // It requires the `babel-plugin-react-compiler` dev dependency and routes
  // the build through Babel — enable once installed:
  // reactCompiler: true,
};

// Blog posts are MDX files in `src/content/blog/`, imported by the blog routes
// (never MDX *pages*, so `pageExtensions` stays default). Plugins are named by
// string — Turbopack can't take JS functions (ADR-0047). `remark-gfm` adds
// tables/task lists; `rehype-slug` gives every heading the id the post's table
// of contents links to (same github-slugger as `lib/content/posts.ts`).
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: ["rehype-slug"],
  },
});

// Vercel BotID (ADR-0050): serves the challenge script from this origin so
// `next start` and previews work too. Adds only rewrites/headers under its
// own opaque path — nothing a page or `src/proxy.ts` matches.
export default withBotId(withMDX(nextConfig));
