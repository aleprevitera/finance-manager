"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, UserCheck, Clock, Copy, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { inviteMember, removeMember } from "@/lib/actions/members";
import { formatDate } from "@/lib/utils/format";
import type { WorkspaceMember } from "@/lib/types/models";

interface MembersListProps {
  members: WorkspaceMember[];
  workspaceId: string;
  isOwner: boolean;
}

function getInviteLink(token: string) {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${base}/invite/${token}`;
}

function CopyLinkButton({ token }: { token: string }) {
  async function handleCopy() {
    await navigator.clipboard.writeText(getInviteLink(token));
    toast.success("Link copiato!");
  }

  return (
    <Button variant="ghost" size="icon" onClick={handleCopy} title="Copia link invito">
      <Link className="h-4 w-4" />
    </Button>
  );
}

export function MembersList({
  members,
  workspaceId,
  isOwner,
}: MembersListProps) {
  const router = useRouter();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleInvite() {
    if (!email.trim()) return;
    setLoading(true);
    try {
      const data = await inviteMember(workspaceId, email.trim().toLowerCase());
      toast.success("Invito creato");
      setEmail("");
      setInviteOpen(false);
      if (data.invite_token) {
        setInviteLink(getInviteLink(data.invite_token));
        setLinkDialogOpen(true);
      }
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore nell'invito");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(memberId: string) {
    setLoading(true);
    try {
      await removeMember(memberId);
      toast.success("Membro rimosso");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nella rimozione"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(inviteLink);
    toast.success("Link copiato!");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          Gestisci i membri del workspace.
        </p>
        {isOwner && (
          <Button onClick={() => setInviteOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Invita Membro
          </Button>
        )}
      </div>

      {members.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nessun membro invitato.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Stato</TableHead>
              <TableHead>Data Invito</TableHead>
              {isOwner && <TableHead className="w-[100px]">Azioni</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => {
              const isJoined = member.joined_at !== null;
              return (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.email}</TableCell>
                  <TableCell>
                    {isJoined ? (
                      <Badge variant="default" className="gap-1">
                        <UserCheck className="h-3 w-3" />
                        Collegato
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" />
                        Invitato
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(member.invited_at)}
                  </TableCell>
                  {isOwner && (
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {!isJoined && member.invite_token && (
                          <CopyLinkButton token={member.invite_token} />
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemove(member.id)}
                          disabled={loading}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invita Membro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="member-email">Email</Label>
              <Input
                id="member-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@esempio.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setInviteOpen(false)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleInvite} disabled={loading}>
              Invita
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite Link Dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link di Invito</DialogTitle>
            <DialogDescription>
              Condividi questo link con il membro invitato per permettergli di
              unirsi al workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 py-4">
            <Input value={inviteLink} readOnly className="font-mono text-sm" />
            <Button variant="outline" size="icon" onClick={handleCopyLink}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setLinkDialogOpen(false)}>Chiudi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
