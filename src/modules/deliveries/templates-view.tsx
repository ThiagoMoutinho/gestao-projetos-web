"use client";

import { ChevronDown, Code2, FileCheck2, FileText, History, Landmark, ListChecks, Pencil, Server, ShieldCheck, Workflow } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { PageLoadError } from "@/components/page-load-error";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listDeliveryChecklistTemplates } from "@/lib/api/generated/conformidade-de-entrega/conformidade-de-entrega";
import { cn } from "@/lib/utils";
import { canManageTemplates, isWritableNature, NATURE_LABEL, NATURES, type Nature } from "@/modules/projects/delivery-compliance";
import { OVERVIEW_CARD, SectionEmpty } from "@/modules/projects/overview-panel";

import { TemplateEditorDialog, type ChecklistTemplate } from "./template-editor-dialog";

/** Rótulo curto das abas. PROCESSOS (legado) não tem aba: só existe no histórico. */
const SHORT: Record<Nature, string> = { SISTEMAS: "Sistemas", INFRAESTRUTURA: "Infraestrutura", SEGURANCA: "Segurança", GOVERNANCA: "Governança", PROCESSOS: "Processos" };
const NATURE_ICON: Record<Nature, typeof Code2> = { SISTEMAS: Code2, INFRAESTRUTURA: Server, SEGURANCA: ShieldCheck, GOVERNANCA: Landmark, PROCESSOS: Workflow };

type State = { status: "loading" } | { status: "ready"; templates: ChecklistTemplate[] } | { status: "error" };

const day = (value: string | null) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
};

/**
 * Modelos de checklist por natureza (Sistemas, Infraestrutura, Segurança e Governança): revisão publicada, rascunho (só para quem
 * gerencia) e histórico. Dados e regras da Conformidade de Entrega: mesmo
 * endpoint e o mesmo salvar/publicar. Ver é liberado a todos; editar, só a ADMIN e PMO (a API repete a regra).
 */
export function TemplatesView({ viewerRole, initialNature = null }: { viewerRole: string; initialNature?: Nature | null }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [nature, setNature] = useState<Nature>(initialNature && isWritableNature(initialNature) ? initialNature : "SISTEMAS");
  const [showDraft, setShowDraft] = useState(false);
  const [editing, setEditing] = useState(false);
  const manage = canManageTemplates({ globalRole: viewerRole });

  const reload = useCallback(async () => {
    try {
      const response = await listDeliveryChecklistTemplates();
      setState(response.status === 200 ? { status: "ready", templates: response.data.data } : { status: "error" });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega os modelos ao abrir a aba
    void reload();
  }, [reload]);

  if (state.status === "loading") {
    return (
      <div className="flex flex-col gap-4" role="status" aria-busy="true" aria-label="Carregando modelos">
        <Skeleton className="h-10 w-72 max-w-full rounded-lg" />
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card p-5">
          <Skeleton className="h-6 w-64 max-w-full" />
          <Skeleton className="mt-2 h-4 w-96 max-w-full" />
          <div className="mt-5 flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <PageLoadError
        title="Não foi possível carregar os modelos"
        description="A consulta dos modelos de checklist falhou neste momento. Tente de novo em instantes."
        onRetry={() => void reload()}
        compact
      />
    );
  }

  const template = state.templates.find((entry) => entry.nature === nature);
  const draft = manage ? template?.draft ?? null : null;
  const viewing = showDraft && draft ? draft : template?.published ?? null;
  const totalItems = viewing?.items.length ?? 0;
  const required = viewing ? viewing.items.filter((item) => item.required).length : 0;
  const optional = totalItems - required;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={nature}
          onValueChange={(value) => {
            setNature(value as Nature);
            setShowDraft(false);
          }}
        >
          <TabsList aria-label="Natureza do modelo" className="w-full sm:w-auto">
            {NATURES.map((value) => {
              const Icon = NATURE_ICON[value];
              const count = state.templates.find((entry) => entry.nature === value)?.published?.items.length ?? 0;
              return (
                <TabsTrigger key={value} value={value} className="flex-1 gap-1.5 px-4 sm:flex-none">
                  <Icon className="size-3.5" aria-hidden="true" />
                  {SHORT[value]}
                  {count > 0 ? <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">{count}</span> : null}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
        <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
          Ao criar uma entrega, o checklist é copiado da revisão publicada e não muda com edições posteriores do modelo. Segurança e Governança não têm documentos predefinidos.
        </p>
      </div>

      <section
        key={`${nature}-${showDraft}`}
        aria-label={`Modelo de checklist · ${NATURE_LABEL[nature]}`}
        className={cn(OVERVIEW_CARD, "motion-fade overflow-hidden")}
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 bg-muted/30 px-5 py-4 dark:border-border">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base leading-snug font-semibold tracking-[-0.01em] text-foreground">{NATURE_LABEL[nature]}</h2>
              {viewing ? (
                <span
                  className={
                    showDraft && draft
                      ? "inline-flex items-center rounded-full bg-status-attention-soft px-2.5 py-0.5 text-[11px] font-medium text-status-attention-ink"
                      : "inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"
                  }
                >
                  {showDraft && draft ? "Rascunho em edição" : `Revisão ${viewing.revision}`}
                </span>
              ) : null}
              {viewing?.isProposal ? (
                <span className="inline-flex items-center rounded-full bg-status-attention-soft px-2.5 py-0.5 text-[11px] font-medium text-status-attention-ink">
                  Proposta · validação CTIN
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {viewing
                  ? showDraft && draft
                    ? "Ainda não vale para novas entregas."
                    : viewing.publishedAt
                      ? `Publicada em ${day(viewing.publishedAt)}`
                      : "Revisão publicada"
                  : "Nenhuma revisão publicada."}
              </span>
              {totalItems > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    {totalItems} {totalItems === 1 ? "documento" : "documentos"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <FileCheck2 className="size-3.5 text-primary" aria-hidden="true" />
                    {required} {required === 1 ? "obrigatório" : "obrigatórios"}
                    {optional > 0 ? ` · ${optional} ${optional === 1 ? "opcional" : "opcionais"}` : ""}
                  </span>
                </>
              ) : null}
            </div>
            {draft && !showDraft ? (
              <p className="mt-1.5 text-xs text-status-attention-ink">Há um rascunho em edição, ainda não publicado.</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {draft ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowDraft((value) => !value)}>
                {showDraft ? "Ver revisão publicada" : "Ver rascunho"}
              </Button>
            ) : null}
            {manage && template ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil aria-hidden="true" /> Editar modelo
              </Button>
            ) : null}
          </div>
        </header>

        {viewing && viewing.items.length > 0 ? (
          <div aria-label="Documentos do modelo">
            <ol className="divide-y divide-border/60">
              {viewing.items.map((item, index) => (
                <li key={item.id} className="flex items-start gap-3.5 px-5 py-3 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none">
                  <span
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums text-muted-foreground"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      {item.documentType ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground" title="Identificação do documento">
                          {item.documentType}
                        </span>
                      ) : null}
                      <span
                        title={item.required ? "Obrigatório para a homologação e o encerramento." : "Não bloqueia a homologação nem o encerramento."}
                        className={
                          item.required
                            ? "inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                            : "inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        }
                      >
                        {item.required ? "Obrigatório" : "Opcional"}
                      </span>
                    </div>
                    {item.description ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
            {viewing.notes ? (
              <p className="border-t border-border/60 bg-muted/15 px-5 py-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Observações da revisão:</span> {viewing.notes}
              </p>
            ) : null}
          </div>
        ) : (
          <div role="status" className="px-4 py-4">
            <SectionEmpty
              compact
              icon={ListChecks}
              tone="blue"
              title="Nenhum documento neste modelo"
              description={
                nature === "SEGURANCA" || nature === "GOVERNANCA"
                  ? manage
                    ? "Esta natureza não tem documentos predefinidos. Use Editar modelo se a instituição definir o checklist."
                    : "Esta natureza não tem documentos predefinidos."
                  : manage
                    ? "Use Editar modelo para montar o checklist desta natureza."
                    : "Este modelo ainda não possui documentos publicados."
              }
            />
          </div>
        )}

        {template && template.revisions.length > 0 ? (
          <div className="border-t border-border/70 bg-muted/20 px-5 py-3 dark:border-border">
            <Collapsible>
              <CollapsibleTrigger className="group/rev flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                <History className="size-3.5" aria-hidden="true" />
                Histórico de revisões ({template.revisions.length})
                <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[panel-open]/rev:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className="mt-2.5 flex flex-col gap-1.5 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                  {[...template.revisions]
                    .sort((a, b) => b.revision - a.revision)
                    .map((entry) => (
                      <li key={entry.revision}>
                        <span className="font-medium text-foreground">Revisão {entry.revision}</span>
                        {entry.status === "RASCUNHO" ? " · rascunho" : entry.publishedAt ? ` · publicada em ${day(entry.publishedAt)}` : ""}
                        {entry.isProposal ? " · proposta" : ""}
                      </li>
                    ))}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          </div>
        ) : null}
      </section>

      {editing && template ? <TemplateEditorDialog key={template.nature} template={template} onClose={() => setEditing(false)} onSaved={() => void reload()} /> : null}
    </div>
  );
}
