import { createFileRoute } from "@tanstack/react-router";

import { handleCoding } from "@/lib/coding/server";

/** Public LeetCode and Codeforces statistics for a signed-in user; see lib/coding/server.ts. */
export const Route = createFileRoute("/api/coding")({
  server: { handlers: { GET: ({ request }) => handleCoding(request) } },
});
