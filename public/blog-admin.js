// The public blog HTML is shared and cached. Resolve permissions only in this browser.
(function () {
  const actions = document.getElementById("blog-actions");
  const { url, key } = document.currentScript.dataset;
  const client = window.supabase.createClient(url, key, { auth: { detectSessionInUrl: false } });
  let check = 0;

  client.auth.onAuthStateChange((_event, session) => {
    const current = ++check;
    actions.hidden = true;
    if (!session) return;

    // Run the query outside Supabase's auth callback, after its session lock is released.
    setTimeout(async () => {
      const { data } = await client.from("staff_roles").select("role").eq("user_id", session.user.id).maybeSingle();
      if (check === current) actions.hidden = data?.role !== "admin";
    }, 0);
  });
})();