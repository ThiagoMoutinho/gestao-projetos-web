"use client";

import { Bell } from "lucide-react";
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
  activateNotifications,
  deactivateNotifications,
  getNotificationSettings,
} from "@/lib/api/generated/notificações-do-acompanhamento/notificações-do-acompanhamento";

type Settings = {
  activationEnabled: boolean;
  activationCutoff: string | null;
  activatedAt: string | null;
  canManage: boolean;
};

export function AdminNotificationsPanel({ canManage }: { canManage: boolean }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"activate" | "deactivate" | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await getNotificationSettings();
      if (res.status !== 200) {
        setError("Não foi possível carregar as configurações.");
        return;
      }
      setSettings(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao carregar notificações.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!settings && !error) {
    return <p className="text-sm text-muted-foreground">Carregando notificações…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!settings) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Situação</dt>
            <dd className="font-medium">{settings.activationEnabled ? "Ativadas" : "Desativadas"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Corte</dt>
            <dd className="font-medium">{settings.activationCutoff ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ativadas em</dt>
            <dd className="font-medium">
              {settings.activatedAt ? new Date(settings.activatedAt).toLocaleString("pt-BR") : "—"}
            </dd>
          </div>
        </dl>
      </div>
      {canManage ? (
        <div className="flex flex-wrap gap-2">
          {settings.activationEnabled ? (
            <Button type="button" variant="outline" onClick={() => setDialog("deactivate")}>
              Desativar envios
            </Button>
          ) : (
            <Button type="button" onClick={() => setDialog("activate")}>
              Ativar envios
            </Button>
          )}
        </div>
      ) : null}

      <ActivationDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onDone={async () => {
          setDialog(null);
          await load();
        }}
      />
    </div>
  );
}

function ActivationDialog({
  mode,
  onClose,
  onDone,
}: {
  mode: "activate" | "deactivate" | null;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [cutoff, setCutoff] = useState("");
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const open = mode !== null;

  async function submit() {
    if (!mode) return;
    setBusy(true);
    try {
      if (mode === "activate") {
        const res = await activateNotifications({
          cutoff,
          justification: justification.trim(),
          confirm: "ATIVAR",
        });
        if (res.status !== 200) throw new ApiError(res.status, "ERROR", "Falha ao ativar.");
        toast.success("Notificações ativadas.");
      } else {
        const res = await deactivateNotifications({ justification: justification.trim() });
        if (res.status !== 200) throw new ApiError(res.status, "ERROR", "Falha ao desativar.");
        toast.success("Notificações desativadas.");
      }
      setCutoff("");
      setJustification("");
      await onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operação não concluída.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <EditDialogContent>
        <EditDialogHeader
          icon={Bell}
          title={mode === "activate" ? "Ativar notificações" : "Desativar notificações"}
          details="A justificativa fica no histórico administrativo de settings."
          onClose={onClose}
        />
        <EditDialogBody>
          <div className="grid gap-3">
            {mode === "activate" ? (
              <div className="grid gap-2">
                <Label htmlFor="notif-cutoff">Data de corte (AAAA-MM-DD)</Label>
                <Input id="notif-cutoff" value={cutoff} onChange={(event) => setCutoff(event.target.value)} placeholder="2026-01-01" />
              </div>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="notif-justification">Justificativa</Label>
              <Input
                id="notif-justification"
                value={justification}
                onChange={(event) => setJustification(event.target.value)}
                placeholder="Mínimo de 5 caracteres"
              />
            </div>
          </div>
        </EditDialogBody>
        <EditDialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={
              busy ||
              justification.trim().length < 5 ||
              (mode === "activate" && !/^\d{4}-\d{2}-\d{2}$/.test(cutoff))
            }
            onClick={() => void submit()}
          >
            Confirmar
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
  );
}
