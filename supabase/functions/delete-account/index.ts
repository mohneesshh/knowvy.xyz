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

/** Deletes every file under `<bucket>/<folder>/` before removing its owning user or org. */
async function removeFolder(bucket: string, folder: string) {
  const storage = admin.storage.from(bucket);
  while (true) {
    const { data, error } = await storage.list(folder, { limit: 100 });
    if (error) throw error;
    if (!data?.length) return;
    const paths = data.map((file) => `${folder}/${file.name}`);
    const { error: removeError } = await storage.remove(paths);
    if (removeError) throw removeError;
    if (data.length < 100) return;
  }
}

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

    // Staff own blog images, and removing the last admin would lock everyone out.
    const { data: staff, error: staffError } = await admin
      .from("staff_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (staffError) throw staffError;
    if (staff) return reply(403, { error: "Staff accounts cannot be deleted here. Remove the staff role first." });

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

    // Remove the user's uploaded files first: Supabase refuses to delete a user who owns files.
    await removeFolder("avatars", user.id);
    for (const org_id of orphaned) await removeFolder("logos", org_id);

    // The account goes next: if that fails, orphaned organisations have not been removed.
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
