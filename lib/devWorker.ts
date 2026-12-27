import worker from "@/worker";

/** Runs the Worker inside `next dev`, for the *.dev.ts routes. Cloudflare runs it directly when live. */
export function devWorker(request: Request) {
  return worker.fetch(request, {
    // The only static file the Worker reads is the home page, to borrow its styles.
    ASSETS: { fetch: (asset) => fetch(asset.url) },
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
