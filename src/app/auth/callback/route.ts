import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Auto-create workspace if first login
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: existing } = await supabase
          .from("workspaces")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (!existing) {
          const name = user.user_metadata?.full_name || user.email || "Il mio workspace";
          await supabase.from("workspaces").insert({
            owner_id: user.id,
            name: `Finanze di ${name}`,
          });
        }

        // Link pending invites by email
        if (user.email) {
          await supabase
            .from("workspace_members")
            .update({ user_id: user.id, joined_at: new Date().toISOString() })
            .eq("email", user.email)
            .is("user_id", null);
        }

        // Set active workspace cookie
        const { data: workspace } = await supabase
          .from("workspaces")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (workspace) {
          const response = NextResponse.redirect(`${origin}${next}`);
          response.cookies.set("active-workspace", workspace.id, {
            path: "/",
            httpOnly: false,
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 365,
          });
          return response;
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth error - redirect to landing with error
  return NextResponse.redirect(`${origin}/?error=auth`);
}
