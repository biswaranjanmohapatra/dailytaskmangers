import { createFileRoute } from "@tanstack/react-router";

/** Server time for the streak and day rollover, so the phone clock cannot move the day. */
export const Route = createFileRoute("/api/time")({
  server: {
    handlers: {
      GET: () => Response.json({ now: Date.now() }, { headers: { "cache-control": "no-store" } }),
    },
  },
});
