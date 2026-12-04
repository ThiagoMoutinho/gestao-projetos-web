"use client";

import { Bell, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { OptionCombobox } from "@/components/option-combobox";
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
import { listUsersForAdmin } from "@/lib/api/generated/administração-de-usuários/administração-de-usuários";
import {
  activateNotifications,
  createNotificationRule,
  deactivateNotifications,
  getNotificationSettings,
  listNotificationRules,
  updateNotificationRule,
} from "@/lib/api/generated/notificações-do-acompanhamento/notificações-do-acompanhamento";
import type { CreateNotificationRuleBody } from "@/lib/api/generated/model/createNotificationRuleBody";
import type { ListNotificationRules200DataItem } from "@/lib/api/generated/model/listNotificationRules200DataItem";

type Settings = {
  activationEnabled: boolean;
  activationCutoff: string | null;
  activatedAt: string | null;
  canManage: boolean;
};

type AdminUser = { id: string; name: string; email: string; role: string; isActive: boolean };

const KIND_LABEL: Record<string, string> = {
  PREVENTIVE: "Preventivo",
  OVERDUE: "Atraso",
  ESCALATION: "Escalonamento",
  OPERATIONAL: "Operacional",
};

const VISIBILITY_LABEL: Record<string, string> = {
  TO: "Para (TO)",
  CC: "Cópia (CC)",
};

export function AdminNotificationsPanel({ canManage }: { canManage: boolean }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [rules, setRules] = useState<ListNotificationRules200DataItem[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"activate" | "deactivate" | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [settingsRes, rulesRes] = await Promise.all([getNotificationSettings(), listNotificationRules()]);
      if (settingsRes.status !== 200) {
        setError("Não foi possível carregar as configurações.");
        return;
      }
      setSettings(settingsRes.data);
      if (rulesRes.status === 200) {
        setRules(rulesRes.data.data);
      }
      try {
        const usersRes = await listUsersForAdmin();
        if (usersRes.status === 200) {
          setUsers((usersRes.data.data as AdminUser[]).filter((user) => user.isActive));
        }
      } catch {
        setUsers([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao carregar notificações.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleRule(rule: ListNotificationRules200DataItem, enabled: boolean) {
    try {
      const res = await updateNotificationRule(rule.id, {
        enabled,
        justification: enabled ? "Reativação da regra pela Administração." : "Desativação da regra pela Administração.",
      });
      if (res.status !== 200) throw new ApiError(res.status, "ERROR", "Falha ao atualizar a regra.");
      toast.success(enabled ? "Regra ativada." : "Regra desativada.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar a regra.");
    }
  }

  if (!settings && !error) {
    return <p className="text-sm text-muted-foreground">Carregando notificações…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!settings) return null;

  return (
    <div className="space-y-5">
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

      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Regras de destinatários</h2>
            <p className="text-[13px] text-muted-foreground">
              Tipos de evento e kinds permanecem estruturais; a Administração configura destinatários e ativação.
            </p>
          </div>
          {canManage ? (
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Nova regra
            </Button>
          ) : null}
        </div>
        {rules.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nenhuma regra cadastrada.</p>
        ) : (
          <ul className="divide-y">
            {rules.map((rule) => (
              <li key={rule.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold">
                    {KIND_LABEL[rule.kind] ?? rule.kind} · {VISIBILITY_LABEL[rule.visibility] ?? rule.visibility}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {rule.source === "ROLE"
                      ? `Perfil ${rule.role ?? "—"}`
                      : `Usuário ${rule.userName ?? rule.userId ?? "—"}`}
                    {rule.enabled ? "" : " · desativada"}
                  </p>
                </div>
                {canManage ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void toggleRule(rule, !rule.enabled)}
                  >
                    {rule.enabled ? "Desativar" : "Ativar"}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ActivationDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onDone={async () => {
          setDialog(null);
          await load();
        }}
      />
      <CreateRuleDialog
        open={createOpen}
        users={users}
        onClose={() => setCreateOpen(false)}
        onDone={async () => {
          setCreateOpen(false);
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

function CreateRuleDialog({
  open,
  users,
  onClose,
  onDone,
}: {
  open: boolean;
  users: AdminUser[];
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [kind, setKind] = useState<CreateNotificationRuleBody["kind"]>("PREVENTIVE");
  const [source, setSource] = useState<CreateNotificationRuleBody["source"]>("ROLE");
  const [role, setRole] = useState<"PMO" | "ADMIN">("PMO");
  const [userId, setUserId] = useState("");
  const [visibility, setVisibility] = useState<CreateNotificationRuleBody["visibility"]>("TO");
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setKind("PREVENTIVE");
      setSource("ROLE");
      setRole("PMO");
      setUserId(users[0]?.id ?? "");
      setVisibility("TO");
      setJustification("");
    }
  }, [open, users]);

  const userOptions =
    kind === "ESCALATION" && visibility === "TO"
      ? users.filter((user) => user.role === "COORDENADOR")
      : users;

  async function submit() {
    setBusy(true);
    try {
      const body: CreateNotificationRuleBody = {
        kind,
        source,
        visibility,
        justification: justification.trim(),
        ...(source === "ROLE" ? { role } : { userId }),
      };
      const res = await createNotificationRule(body);
      if (res.status !== 201) throw new ApiError(res.status, "ERROR", "Falha ao criar regra.");
      toast.success("Regra criada.");
      await onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível criar a regra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <EditDialogContent>
        <EditDialogHeader
          icon={Bell}
          title="Nova regra de destinatário"
          details="Kinds e eventos são estruturais. Escalonamento TO exige usuário com perfil COORDENADOR."
          onClose={onClose}
        />
        <EditDialogBody>
          <div className="grid gap-3">
            <OptionCombobox
              label="Tipo de aviso"
              value={kind}
              onChange={(value) => setKind(value as CreateNotificationRuleBody["kind"])}
              options={[
                { value: "PREVENTIVE", label: "Preventivo" },
                { value: "OVERDUE", label: "Atraso" },
                { value: "ESCALATION", label: "Escalonamento" },
                { value: "OPERATIONAL", label: "Operacional" },
              ]}
            />
            <OptionCombobox
              label="Origem"
              value={source}
              onChange={(value) => setSource(value as CreateNotificationRuleBody["source"])}
              options={[
                { value: "ROLE", label: "Por perfil (PMO ou ADMIN)" },
                { value: "USER", label: "Por usuário" },
              ]}
            />
            {source === "ROLE" ? (
              <OptionCombobox
                label="Perfil"
                value={role}
                onChange={(value) => setRole(value as "PMO" | "ADMIN")}
                options={[
                  { value: "PMO", label: "PMO" },
                  { value: "ADMIN", label: "ADMIN" },
                ]}
              />
            ) : userOptions.length > 0 ? (
              <OptionCombobox
                label="Usuário"
                value={userId}
                onChange={setUserId}
                options={userOptions.map((user) => ({
                  value: user.id,
                  label: `${user.name} (${user.role})`,
                }))}
              />
            ) : (
              <div className="grid gap-2">
                <Label htmlFor="rule-user-id">ID do usuário</Label>
                <Input id="rule-user-id" value={userId} onChange={(event) => setUserId(event.target.value)} />
              </div>
            )}
            <OptionCombobox
              label="Visibilidade"
              value={visibility}
              onChange={(value) => setVisibility(value as CreateNotificationRuleBody["visibility"])}
              options={[
                { value: "TO", label: "Para (TO)" },
                { value: "CC", label: "Cópia (CC)" },
              ]}
            />
            <div className="grid gap-2">
              <Label htmlFor="rule-justification">Justificativa</Label>
              <Input
                id="rule-justification"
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
            disabled={busy || justification.trim().length < 5 || (source === "USER" && !userId.trim())}
            onClick={() => void submit()}
          >
            Criar regra
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
  );
}
