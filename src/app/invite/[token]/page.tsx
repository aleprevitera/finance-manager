import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { acceptInvite } from "@/lib/actions/members";
import { InviteCard } from "./invite-card";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  // Look up invite using admin client (bypasses RLS)
  console.log("[INVITE DEBUG] service key exists:", !!process.env.SUPABASE_SERVICE_ROLE_KEY);
  console.log("[INVITE DEBUG] service key starts with:", process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 10));
  console.log("[INVITE DEBUG] token:", token);

  const { data: invite, error: inviteError } = await admin
    .from("workspace_members")
    .select("*, workspaces(name)")
    .eq("invite_token", token)
    .maybeSingle();

  console.log("[INVITE DEBUG] result:", { invite: !!invite, inviteError });

  if (!invite) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="bg-card text-card-foreground mx-auto w-full max-w-md rounded-lg border p-8 text-center shadow-sm">
          <h1 className="mb-2 text-xl font-semibold">Invito non valido</h1>
          <p className="text-muted-foreground">
            Questo link di invito non esiste o è stato rimosso.
          </p>
        </div>
      </div>
    );
  }

  if (invite.joined_at) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="bg-card text-card-foreground mx-auto w-full max-w-md rounded-lg border p-8 text-center shadow-sm">
          <h1 className="mb-2 text-xl font-semibold">Invito già accettato</h1>
          <p className="text-muted-foreground">
            Questo invito è già stato utilizzato.
          </p>
        </div>
      </div>
    );
  }

  // Check if user is logged in
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Show login card
    const workspaceName =
      (invite.workspaces as { name: string } | null)?.name ?? "un workspace";
    return <InviteCard workspaceName={workspaceName} token={token} />;
  }

  // User is logged in — accept the invite
  await acceptInvite(token);
  redirect("/dashboard");
}
