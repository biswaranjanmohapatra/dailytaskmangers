import { createFileRoute } from "@tanstack/react-router";

import { fetchLeetCode } from "@/lib/leetcode";

/** Public LeetCode progress for ?user=name, cached for 10 minutes to stay polite. */
export const Route = createFileRoute("/api/leetcode")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const result = await fetchLeetCode(new URL(request.url).searchParams.get("user") ?? "");
        const status = result.ok
          ? 200
          : { invalid: 400, "not-found": 404, unavailable: 503 }[result.reason];
        return Response.json(result, {
          status,
          headers: { "cache-control": result.ok ? "public, max-age=60, s-maxage=600" : "no-store" },
        });
      },
    },
  },
});
