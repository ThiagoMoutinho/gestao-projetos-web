"use client";

import { Settings2 } from "lucide-react";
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
import { OptionCombobox } from "@/components/option-combobox";
import { ApiError } from "@/lib/api/fetcher";
import {
  type ConfigurationGroup,
  type ConfigurationGroupCode,
  type ConfigurationOption,
  createConfigurationOption,
  listConfigurationGroups,
  listConfigurationOptions,
  updateConfigurationOption,
} from "@/lib/api/platform-admin";

const STRUCTURAL_GROUPS = new Set<ConfigurationGroupCode>([
  "EAP_EVIDENCE_KIND",
  "RESOLUTION_OWNER_KIND",
  "DELIVERY_EVIDENCE_KIND",
]);

export function AdminCatalogPanel({ canManage }: { canManage: boolean }) {
  const [groups, setGroups] = useState<ConfigurationGroup[]>([]);
  const [groupCode, setGroupCode] = useState<ConfigurationGroupCode | "">("");
  const [options, setOptions] = useState<ConfigurationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listConfigurationGroups();
      setGroups(rows);
      setGroupCode((current) => current || rows[0]?.code || "");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha ao carregar catálogos.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOptions = useCallback(async (code: ConfigurationGroupCode) => {
    try {
      setOptions(await listConfigurationOptions(code, true));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha ao carregar opções.");
      setOptions([]);
    }
  }, []);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  useEffect(() => {
    if (groupCode) void loadOptions(groupCode);
  }, [groupCode, loadOptions]);

  async function setActive(option: ConfigurationOption, isActive: boolean) {
    if (!groupCode) return;
    try {
      await updateConfigurationOption(groupCode, option.id, { isActive });
      toast.success(isActive ? "Opção reativada." : "Opção desativada.");
      await loadOptions(groupCode);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível alterar a opção.");
    }
  }

  async function saveLabel(option: ConfigurationOption, label: string) {
    if (!groupCode || label.trim() === option.label) return;
    try {
      await updateConfigurationOption(groupCode, option.id, { label: label.trim() });
      toast.success("Rótulo atualizado.");
      await loadOptions(groupCode);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar o rótulo.");
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando catálogos…</p>;
  }

  const selected = groups.find((group) => group.code === groupCode);
  const canCreate = canManage && groupCode && !STRUCTURAL_GROUPS.has(groupCode);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1">
          <OptionCombobox
            label="Grupo"
            value={groupCode}
            onChange={(value) => setGroupCode(value as ConfigurationGroupCode)}
            options={groups.map((group) => ({ value: group.code, label: group.label }))}
          />
        </div>
        {canCreate ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            Nova opção
          </Button>
        ) : null}
      </div>
      {selected?.description ? <p className="text-sm text-muted-foreground">{selected.description}</p> : null}
      {STRUCTURAL_GROUPS.has(groupCode as ConfigurationGroupCode) ? (
        <p className="rounded-md border border-border/70 bg-muted/40 px-3 py-2 text-[13px] text-muted-foreground">
          Grupo estrutural: novos códigos exigem alteração no código. Você pode editar rótulos e desativar opções não
          protegidas; regras de elegibilidade e validação permanecem no sistema.
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-[12px] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Código</th>
              <th className="px-4 py-2.5 font-medium">Rótulo</th>
              <th className="px-4 py-2.5 font-medium">Ordem</th>
              <th className="px-4 py-2.5 font-medium">Situação</th>
              {canManage ? <th className="px-4 py-2.5 font-medium text-right">Ações</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y">
            {options.map((option) => (
              <OptionRow
                key={option.id}
                option={option}
                canManage={canManage}
                onSaveLabel={(label) => saveLabel(option, label)}
                onToggle={() => setActive(option, !option.isActive)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {canCreate && groupCode ? (
        <CreateOptionDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          groupCode={groupCode}
          onCreated={async () => {
            setCreateOpen(false);
            await loadOptions(groupCode);
          }}
        />
      ) : null}
    </div>
  );
}

function OptionRow({
  option,
  canManage,
  onSaveLabel,
  onToggle,
}: {
  option: ConfigurationOption;
  canManage: boolean;
  onSaveLabel: (label: string) => void;
  onToggle: () => void;
}) {
  const [label, setLabel] = useState(option.label);
  useEffect(() => setLabel(option.label), [option.label]);

  return (
    <tr>
      <td className="px-4 py-3 font-mono text-[12px]">{option.code}</td>
      <td className="px-4 py-3">
        {canManage ? (
          <Input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            onBlur={() => onSaveLabel(label)}
            className="h-9"
          />
        ) : (
          option.label
        )}
      </td>
      <td className="px-4 py-3 text-muted-foreground">{option.sortOrder}</td>
      <td className="px-4 py-3">
        {option.isActive ? "Ativa" : "Inativa"}
        {option.protected ? " · protegida" : ""}
      </td>
      {canManage ? (
        <td className="px-4 py-3 text-right">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={option.protected && option.isActive}
            onClick={onToggle}
          >
            {option.isActive ? "Desativar" : "Reativar"}
          </Button>
        </td>
      ) : null}
    </tr>
  );
}

function CreateOptionDialog({
  open,
  onOpenChange,
  groupCode,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupCode: ConfigurationGroupCode;
  onCreated: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await createConfigurationOption(groupCode, { code: code.trim().toUpperCase(), label: label.trim() });
      toast.success("Opção criada.");
      setCode("");
      setLabel("");
      await onCreated();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar a opção.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <EditDialogContent>
        <EditDialogHeader
          icon={Settings2}
          title="Nova opção de catálogo"
          description={groupCode}
          details="O código é estável e não deve ser renomeado depois de usado em registros históricos."
          onClose={() => onOpenChange(false)}
        />
        <EditDialogBody>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="cfg-code">Código</Label>
              <Input id="cfg-code" value={code} onChange={(event) => setCode(event.target.value)} placeholder="MOTIVO_EXEMPLO" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cfg-label">Rótulo</Label>
              <Input id="cfg-label" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Texto exibido" />
            </div>
          </div>
        </EditDialogBody>
        <EditDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" disabled={busy || code.trim().length < 2 || label.trim().length < 2} onClick={() => void submit()}>
            Criar
          </Button>
        </EditDialogFooter>
      </EditDialogContent>
    </Dialog>
  );
}
