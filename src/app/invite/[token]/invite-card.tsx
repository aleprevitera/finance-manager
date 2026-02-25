"use client";

import { Button } from "@/components/ui/button";
import { signInWithGoogleAndRedirect } from "@/lib/actions/auth";
import { Users } from "lucide-react";

interface InviteCardProps {
  workspaceName: string;
  token: string;
}

export function InviteCard({ workspaceName, token }: InviteCardProps) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="bg-card text-card-foreground mx-auto w-full max-w-md rounded-lg border p-8 text-center shadow-sm">
        <div className="bg-primary/10 mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full">
          <Users className="text-primary h-6 w-6" />
        </div>
        <h1 className="mb-2 text-xl font-semibold">
          Sei stato invitato!
        </h1>
        <p className="text-muted-foreground mb-6">
          Sei stato invitato a unirti al workspace{" "}
          <span className="text-foreground font-medium">{workspaceName}</span>.
          Accedi per continuare.
        </p>
        <Button
          className="w-full"
          onClick={() => signInWithGoogleAndRedirect(`/invite/${token}`)}
        >
          Accedi con Google
        </Button>
      </div>
    </div>
  );
}
