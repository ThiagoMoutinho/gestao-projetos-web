"use client";

import { UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  EditDialogBody,
  EditDialogContent,
  EditDialogFooter,
  EditDialogHeader,
} from "@/components/ui/edit-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/fetcher";
import {
  activateUser,
  deactivateUser,
  listUsersForAdmin,
} from "@/lib/api/generated/administração-de-usuários/administração-de-usuários";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  deactivatedAt: string | null;
};

export function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await listUsersForAdmin();
      if (res.status !== 200) {
        setError("Não foi possível carregar os usuários.");
        setUsers([]);
        return;
      }
      setUsers(res.data.data as AdminUser[]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao carregar usuários.");
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(user: AdminUser, reason: string) {
    setBusyId(user.id);
    try {
      if (user.isActive) {
        const res = await deactivateUser(user.id, { reason });
        if (res.status !== 200) throw new ApiError(res.status, "ERROR", "Falha ao desativar.");
      } else {
        const res = await activateUser(user.id, { reason });
        if (res.status !== 200) throw new ApiError(res.status, "ERROR", "Falha ao ativar.");
      }
      toast.success(user.isActive ? "Usuário desativado." : "Usuário reativado.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operação não concluída.");
    } finally {
      setBusyId(null);
    }
  }

  if (users === null) {
    return <p className="text-sm text-muted-foreground">Carregando usuários…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted/40 text-[12px] text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 font-medium">Nome</th>
            <th className="px-4 py-2.5 font-medium">E-mail</th>
            <th className="px-4 py-2.5 font-medium">Perfil</th>
            <th className="px-4 py-2.5 font-medium">Situação</th>
            <th className="px-4 py-2.5 font-medium text-right">Ação</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map((user) => (
            <tr key={user.id} className="align-middle">
              <td className="px-4 py-3 font-medium">{user.name}</td>
              <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
              <td className="px-4 py-3">{user.role}</td>
              <td className="px-4 py-3">{user.isActive ? "Ativo" : "Inativo"}</td>
              <td className="px-4 py-3 text-right">
                <ActivationDialog
                  user={user}
                  busy={busyId === user.id}
                  onConfirm={(reason) => toggle(user, reason)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivationDialog({
  user,
  busy,
  onConfirm,
}: {
  user: AdminUser;
  busy: boolean;
  onConfirm: (reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const activating = !user.isActive;

  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setOpen(true)}>
        {activating ? "Reativar" : "Desativar"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
      <EditDialogContent>
        <EditDialogHeader
          icon={UserCog}
          title={activating ? "Reativar usuário" : "Desativar usuário"}
          description={user.name}
          details={
            activating
              ? "A justificativa fica no histórico de ativação."
              : "Sessões ativas serão encerradas. Não é possível desativar o último ADMIN."
          }
          tone={activating ? "success" : "attention"}
          onClose={() => setOpen(false)}
        />
        <EditDialogBody>
          <div className="grid gap-2">
            <Label htmlFor={`reason-${user.id}`}>Justificativa</Label>
            <Input
              id={`reason-${user.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Mínimo de 5 caracteres"
            />
          </div>
        </EditDialogBody>
        <EditDialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={reason.trim().length < 5 || busy}
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
              setOpen(false);
            }}
          >
            {activating ? "Reativar" : "Desativar"}
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
    </>
  );
}
