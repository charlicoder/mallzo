import type { NextConfig } from "next";

// English is served at the plain URLs and Arabic under /ar (see app/[lang]).
// Visitors who chose Arabic, or are in a GCC country, are sent from the plain URL to /ar. Crawlers never
// are, so each URL always gives them the same language.
const GCC = "(BH|KW|OM|QA|SA|AE)";
const GEO_HEADERS = ["cloudfront-viewer-country", "cf-ipcountry", "x-vercel-ip-country", "x-country-code"];
const BOTS = ".*([Bb]ot|BOT|[Cc]rawl|[Ss]pider|Google|facebookexternalhit|facebookcatalog|WhatsApp|BingPreview|Slurp|ChatGPT|Claude|Perplexity).*";
// Pages only: not /ar or /en, the API, webhooks, Next internals or files.
const PAGE = "/:path((?!(?:ar|en)(?:/|$)|api/|wp/|_next/|opengraph-image|.*\\.).+)";

type Condition = NonNullable<Awaited<ReturnType<NonNullable<NextConfig["redirects"]>>>[number]["has"]>[number];

function arabicRedirects() {
  const noChoice: Condition[] = [
    { type: "cookie", key: "NEXT_LOCALE" },
    { type: "header", key: "user-agent", value: BOTS },
  ];
  const rules: { has: Condition[]; missing?: Condition[] }[] = [
    { has: [{ type: "cookie", key: "NEXT_LOCALE", value: "ar" }] },
    // Country header set by the CDN; without one, the region in Accept-Language (e.g. "ar-KW").
    ...GEO_HEADERS.map((key) => ({ has: [{ type: "header" as const, key, value: GCC }], missing: noChoice })),
    {
      has: [{ type: "header", key: "accept-language", value: `.*-${GCC}\\b.*` }],
      missing: [...noChoice, ...GEO_HEADERS.map((key) => ({ type: "header" as const, key }))],
    },
  ];
  return rules.flatMap((rule) => [
    { source: "/", destination: "/ar", permanent: false, ...rule },
    { source: PAGE, destination: "/ar/:path", permanent: false, ...rule },
  ]);
}

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      ...arabicRedirects(),
    ];
  },
  async rewrites() {
    // afterFiles: public files and static routes (robots.txt, sitemap.xml, /api, /wp) win over these.
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: "/en" },
        { source: "/:path((?!(?:ar|en)(?:/|$)).+)", destination: "/en/:path" },
      ],
      fallback: [],
    };
  },
  // Meta calls the webhook as /wp/callback/ (trailing slash) and does not follow redirects.
  skipTrailingSlashRedirect: true,
  // Put <title> and meta tags in <head> for every visitor. AI crawlers (GPTBot, OAI-SearchBot…) don't run
  // JavaScript and aren't on Next's default list of bots that get non-streamed metadata.
  htmlLimitedBots: /.*/,
  images: {
    loader: "custom",
    loaderFile: "./lib/imageLoader.ts",
    remotePatterns: [{ protocol: "https", hostname: "m.media-amazon.com" }],
  },
  experimental: {
    // Keep visited pages in the browser's router cache so switching language / going back is instant.
    staleTimes: { dynamic: 60, static: 300 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
