import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Worker HTML doesn't load Next's client bundles. Serve the same SDK locally, including in out/.
export const dynamic = "force-static";

export async function GET() {
  const file = join(process.cwd(), "node_modules/@supabase/supabase-js/dist/umd/supabase.js");
  return new Response(await readFile(file, "utf8"), {
    headers: { "Content-Type": "application/javascript; charset=utf-8" },
  });
}