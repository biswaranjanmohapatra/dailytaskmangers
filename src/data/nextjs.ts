/**
 * Next.js topics for the Next.js tracker, taken from the official docs. Each URL was fetched and
 * returned the page title recorded in NEXTJS_VERIFIED. tests/nextjs.test.ts checks every row.
 */

/** Path -> page title observed when fetched. */
export const NEXTJS_VERIFIED: Readonly<Record<string, string>> = {
  "/docs/app/getting-started/installation": "Installation",
  "/docs/app/getting-started/project-structure": "Project structure and organization",
  "/docs/app/getting-started/layouts-and-pages": "Layouts and Pages",
  "/docs/app/getting-started/linking-and-navigating": "Linking and Navigating",
  "/docs/app/getting-started/server-and-client-components": "Server and Client Components",
  "/docs/app/getting-started/fetching-data": "Fetching Data",
  "/docs/app/getting-started/mutating-data": "Mutating Data",
  "/docs/app/getting-started/caching": "Caching",
  "/docs/app/getting-started/revalidating": "Revalidating",
  "/docs/app/getting-started/route-handlers": "Route Handlers",
  "/docs/app/getting-started/proxy": "Proxy",
  "/docs/app/getting-started/error-handling": "Error Handling",
  "/docs/app/getting-started/css": "CSS",
  "/docs/app/getting-started/images": "Image Optimization",
  "/docs/app/getting-started/fonts": "Font Optimization",
  "/docs/app/getting-started/metadata-and-og-images": "Metadata and OG images",
  "/docs/app/getting-started/deploying": "Deploying",
  "/docs/app/getting-started/upgrading": "Upgrading",
  "/docs/architecture/fast-refresh": "Fast Refresh",
  "/docs/architecture/nextjs-compiler": "Next.js Compiler",
  "/docs/architecture/accessibility": "Accessibility",
  "/docs/architecture/supported-browsers": "Supported Browsers",
  "/docs/app/glossary": "Next.js Glossary",
  "/docs/pages": "Pages Router",
};

/** [section, topic, Next.js docs URL] in the order a learner should take them. */
export const NEXTJS_ROWS: readonly [string, string, string][] = [
  ["Getting started", "Installation", "https://nextjs.org/docs/app/getting-started/installation"],
  [
    "Getting started",
    "Project structure",
    "https://nextjs.org/docs/app/getting-started/project-structure",
  ],
  ["Routing", "Layouts and pages", "https://nextjs.org/docs/app/getting-started/layouts-and-pages"],
  [
    "Routing",
    "Linking and navigating",
    "https://nextjs.org/docs/app/getting-started/linking-and-navigating",
  ],
  [
    "Rendering",
    "Server and client components",
    "https://nextjs.org/docs/app/getting-started/server-and-client-components",
  ],
  ["Data", "Fetching data", "https://nextjs.org/docs/app/getting-started/fetching-data"],
  [
    "Data",
    "Mutating data and server actions",
    "https://nextjs.org/docs/app/getting-started/mutating-data",
  ],
  ["Data", "Caching", "https://nextjs.org/docs/app/getting-started/caching"],
  ["Data", "Revalidating cached data", "https://nextjs.org/docs/app/getting-started/revalidating"],
  [
    "Routing",
    "Route handlers (API routes)",
    "https://nextjs.org/docs/app/getting-started/route-handlers",
  ],
  ["Routing", "Proxy", "https://nextjs.org/docs/app/getting-started/proxy"],
  ["Routing", "Error handling", "https://nextjs.org/docs/app/getting-started/error-handling"],
  ["Styling and assets", "CSS in Next.js", "https://nextjs.org/docs/app/getting-started/css"],
  [
    "Styling and assets",
    "Image optimization",
    "https://nextjs.org/docs/app/getting-started/images",
  ],
  ["Styling and assets", "Font optimization", "https://nextjs.org/docs/app/getting-started/fonts"],
  [
    "Styling and assets",
    "Metadata and Open Graph images",
    "https://nextjs.org/docs/app/getting-started/metadata-and-og-images",
  ],
  ["Deploying and upgrading", "Deploying", "https://nextjs.org/docs/app/getting-started/deploying"],
  ["Deploying and upgrading", "Upgrading", "https://nextjs.org/docs/app/getting-started/upgrading"],
  ["Architecture", "Fast Refresh", "https://nextjs.org/docs/architecture/fast-refresh"],
  ["Architecture", "Next.js compiler", "https://nextjs.org/docs/architecture/nextjs-compiler"],
  ["Architecture", "Accessibility", "https://nextjs.org/docs/architecture/accessibility"],
  ["Architecture", "Supported browsers", "https://nextjs.org/docs/architecture/supported-browsers"],
  ["Reference", "Glossary", "https://nextjs.org/docs/app/glossary"],
  ["Reference", "Pages Router", "https://nextjs.org/docs/pages"],
];
