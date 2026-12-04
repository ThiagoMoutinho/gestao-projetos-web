"use client";

import { KeyRound, Shield } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
  type AdminCapability,
  type AdminCapabilityCatalogItem,
  type AdminCapabilityGrant,
  type AdminCapabilityGrantChange,
  grantAdminCapability,
  listAdminCapabilityCatalog,
  listAdminCapabilityGrantChanges,
  listAdminCapabilityGrants,
  revokeAdminCapability,
} from "@/lib/api/platform-admin";

type AdminUser = { id: string; name: string; email: string; role: string; isActive: boolean };

export function AdminGrantsPanel() {
  const [catalog, setCatalog] = useState<AdminCapabilityCatalogItem[]>([]);
  const [grants, setGrants] = useState<AdminCapabilityGrant[]>([]);
  const [changes, setChanges] = useState<AdminCapabilityGrantChange[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<AdminCapabilityGrant | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [catalogRows, grantRows, changeRows, usersRes] = await Promise.all([
        listAdminCapabilityCatalog(),
        listAdminCapabilityGrants(),
        listAdminCapabilityGrantChanges(),
        listUsersForAdmin(),
      ]);
      setCatalog(catalogRows);
      setGrants(grantRows);
      setChanges(changeRows);
      if (usersRes.status === 200) {
        setUsers(
          (usersRes.data.data as AdminUser[]).filter((user) => user.role === "ADMIN" && user.isActive),
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao carregar capacidades.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const labelOf = useMemo(() => {
    const map = new Map(catalog.map((item) => [item.code, item.label]));
    return (code: AdminCapability) => map.get(code) ?? code;
  }, [catalog]);

  const byUser = useMemo(() => {
    const map = new Map<string, AdminCapabilityGrant[]>();
    for (const grant of grants) {
      const list = map.get(grant.userId) ?? [];
      list.push(grant);
      map.set(grant.userId, list);
    }
    return [...map.entries()].map(([userId, items]) => ({
      userId,
      userName: items[0]?.userName ?? userId,
      userEmail: items[0]?.userEmail ?? "",
      items: items.sort((a, b) => a.capability.localeCompare(b.capability)),
    }));
  }, [grants]);

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (catalog.length === 0 && grants.length === 0) {
    return <p className="text-sm text-muted-foreground">Carregando capacidades…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Capacidades nominais de plataforma. Só usuários ADMIN recebem grants; não há autoelevação nem SUPER_ADMIN.
        </p>
        <Button type="button" onClick={() => setGrantOpen(true)}>
          Conceder capacidade
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Catálogo</h2>
        </div>
        <ul className="divide-y">
          {catalog.map((item) => (
            <li key={item.code} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-[13px] text-muted-foreground">{item.description}</p>
              </div>
              <code className="shrink-0 text-xs text-muted-foreground">{item.code}</code>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Atribuições por usuário</h2>
        </div>
        {byUser.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nenhuma capacidade nominal atribuída.</p>
        ) : (
          <ul className="divide-y">
            {byUser.map((group) => (
              <li key={group.userId} className="px-4 py-4">
                <div className="mb-2">
                  <p className="text-sm font-semibold">{group.userName}</p>
                  <p className="text-[13px] text-muted-foreground">{group.userEmail}</p>
                </div>
                <ul className="flex flex-col gap-2">
                  {group.items.map((grant) => (
                    <li
                      key={grant.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/30 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{labelOf(grant.capability)}</p>
                        <p className="text-[12px] text-muted-foreground">
                          {grant.capability} · desde {new Date(grant.grantedAt).toLocaleString("pt-BR")}
                        </p>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={() => setRevokeTarget(grant)}>
                        Revogar
                      </Button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Histórico recente</h2>
        </div>
        {changes.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Sem concessões ou revogações registradas.</p>
        ) : (
          <ul className="divide-y">
            {changes.slice(0, 20).map((change) => (
              <li key={change.id} className="px-4 py-3 text-sm">
                <p className="font-medium">
                  {change.action === "GRANT" ? "Concedeu" : "Revogou"} {labelOf(change.capability)}
                </p>
                <p className="text-[13px] text-muted-foreground">
                  Usuário {change.userId} · {new Date(change.createdAt).toLocaleString("pt-BR")} · {change.reason}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <GrantDialog
        open={grantOpen}
        users={users}
        catalog={catalog}
        onClose={() => setGrantOpen(false)}
        onDone={async () => {
          setGrantOpen(false);
          await load();
        }}
      />
      <RevokeDialog
        grant={revokeTarget}
        label={revokeTarget ? labelOf(revokeTarget.capability) : ""}
        onClose={() => setRevokeTarget(null)}
        onDone={async () => {
          setRevokeTarget(null);
          await load();
        }}
      />
    </div>
  );
}

function GrantDialog({
  open,
  users,
  catalog,
  onClose,
  onDone,
}: {
  open: boolean;
  users: AdminUser[];
  catalog: AdminCapabilityCatalogItem[];
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [userId, setUserId] = useState("");
  const [capability, setCapability] = useState<AdminCapability | "">("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setUserId(users[0]?.id ?? "");
      setCapability(catalog[0]?.code ?? "");
      setReason("");
    }
  }, [open, users, catalog]);

  async function submit() {
    if (!userId || !capability) return;
    setBusy(true);
    try {
      await grantAdminCapability({ userId, capability, reason: reason.trim() });
      toast.success("Capacidade concedida.");
      await onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível conceder.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <EditDialogContent>
        <EditDialogHeader
          icon={Shield}
          title="Conceder capacidade"
          details="Somente ADMIN ativo. A operação é auditada e não pode ser feita sobre o próprio usuário."
          onClose={onClose}
        />
        <EditDialogBody>
          <div className="grid gap-3">
            <OptionCombobox
              label="Usuário ADMIN"
              value={userId}
              onChange={setUserId}
              options={users.map((user) => ({ value: user.id, label: `${user.name} (${user.email})` }))}
            />
            <OptionCombobox
              label="Capacidade"
              value={capability}
              onChange={(value) => setCapability(value as AdminCapability)}
              options={catalog.map((item) => ({ value: item.code, label: item.label }))}
            />
            <div className="grid gap-2">
              <Label htmlFor="grant-reason">Justificativa</Label>
              <Input
                id="grant-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Mínimo de 5 caracteres"
              />
            </div>
          </div>
        </EditDialogBody>
        <EditDialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" disabled={busy || reason.trim().length < 5 || !userId || !capability} onClick={() => void submit()}>
            Conceder
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
  );
}

function RevokeDialog({
  grant,
  label,
  onClose,
  onDone,
}: {
  grant: AdminCapabilityGrant | null;
  label: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (grant) setReason("");
  }, [grant]);

  async function submit() {
    if (!grant) return;
    setBusy(true);
    try {
      await revokeAdminCapability({
        userId: grant.userId,
        capability: grant.capability,
        reason: reason.trim(),
      });
      toast.success("Capacidade revogada.");
      await onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível revogar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={grant !== null} onOpenChange={(next) => !next && onClose()}>
      <EditDialogContent>
        <EditDialogHeader
          icon={KeyRound}
          title="Revogar capacidade"
          description={grant ? `${grant.userName} · ${label}` : undefined}
          details="A revogação é imediata e fica no histórico. Não é possível revogar a própria capacidade."
          onClose={onClose}
        />
        <EditDialogBody>
          <div className="grid gap-2">
            <Label htmlFor="revoke-reason">Justificativa</Label>
            <Input
              id="revoke-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Mínimo de 5 caracteres"
            />
          </div>
        </EditDialogBody>
        <EditDialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" disabled={busy || reason.trim().length < 5} onClick={() => void submit()}>
            Revogar
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
  );
}
