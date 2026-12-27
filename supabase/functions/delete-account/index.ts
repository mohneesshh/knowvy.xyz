// Deletes the caller's own account. The user id comes from their verified token,
// never from the request body.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "Use POST" });

  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return reply(401, { error: "Please sign in again." });

  try {
    const { data: profile, error: profileError } = await admin
      .from("profiles").select("suspended_at").eq("id", user.id).single();
    if (profileError) throw profileError;
    // Otherwise a suspended person could delete and sign up again clean.
    if (profile.suspended_at) {
      return reply(403, { error: "This account is suspended. Contact us to have it deleted." });
    }

    // Organisations where the caller is the only person on the team.
    const { data: mine, error: mineError } = await admin
      .from("org_members").select("org_id").eq("user_id", user.id);
    if (mineError) throw mineError;
    const orphaned: string[] = [];
    for (const { org_id } of mine) {
      const { count, error } = await admin
        .from("org_members").select("*", { count: "exact", head: true })
        .eq("org_id", org_id).neq("user_id", user.id);
      if (error) throw error;
      if (count === 0) orphaned.push(org_id);
    }

    // The account goes first: if that fails, nothing else has been removed.
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    if (orphaned.length) {
      const { error } = await admin.from("organisations").delete().in("id", orphaned);
      if (error) console.error("delete orphaned organisations", orphaned, error);
    }
    return reply(200, { ok: true });
  } catch (error) {
    console.error("delete-account", error);
    return reply(500, { error: "Could not delete the account. Please try again." });
  }
});
