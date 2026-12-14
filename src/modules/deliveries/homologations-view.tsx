"use client";

import { CircleCheck, ClipboardCheck, ExternalLink, Eye, RotateCcw, Search, SearchX, Undo2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { OptionCombobox } from "@/components/option-combobox";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { NATURE_LABEL } from "@/modules/projects/delivery-compliance";
import { stamp } from "@/modules/projects/institutional-shared";
import { OVERVIEW_CARD, SectionEmpty } from "@/modules/projects/overview-panel";
import { paginate } from "@/modules/projects/project-portfolio";

import {
  DELIVERY_STATUS,
  HOMOLOGATION_STAGE,
  HOMOLOGATION_STAGES,
  deliverySuppliers,
  deliveryTitle,
  filterHomologations,
  homologationCounts,
  homologationLastSubmittedAt,
  homologationStage,
  homologationValidators,
  homologationWaitingDays,
  type HomologationSort,
  type HomologationStage,
} from "./deliveries-portfolio";
import { DeliveryPagination } from "./delivery-pagination";
import { ToneBadge } from "./delivery-sheet";
import type { DeliveryRecord } from "./load-deliveries";

const SORT_OPTIONS: Array<{ value: HomologationSort; label: string }> = [
  { value: "priority", label: "Ação prioritária" },
  { value: "recent", label: "Mais recentes" },
  { value: "project", label: "Projeto (A–Z)" },
  { value: "oldest", label: "Mais antigas" },
];

const shortDay = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const STAGE_VISUAL: Record<HomologationStage, { icon: typeof ClipboardCheck; tone: string; hint: string; empty: string; action: string }> = {
  AGUARDANDO_VALIDACAO: {
    icon: ClipboardCheck,
    tone: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
    hint: "Precisa de análise",
    empty: "Nenhuma entrega aguarda validação no momento.",
    action: "Validar no projeto",
  },
  DEVOLVIDA: {
    icon: Undo2,
    tone: "bg-status-critical-soft text-status-critical-ink ring-status-critical/30",
    hint: "Aguardando reenvio",
    empty: "Nenhuma entrega foi devolvida para correção.",
    action: "Ver no projeto",
  },
  HOMOLOGADA: {
    icon: CircleCheck,
    tone: "bg-success/15 text-success-foreground ring-success/30",
    hint: "Validação concluída",
    empty: "Nenhuma entrega foi homologada ainda.",
    action: "Ver no projeto",
  },
};

/**
 * Aba Homologações: as entregas que já têm documento em decisão ou decidido, separadas pelas etapas que a API realmente tem
 * (aguardando validação, devolvida para correção e homologada). Não decide nada aqui: os detalhes abrem no mesmo painel das Entregas e
 * as ações (validar, rejeitar, dispensar) seguem no cartão Conformidade de Entrega do projeto, com as permissões dele.
 */
export function HomologationsView({
  rows,
  projects,
  onOpen,
  scopedProjectId,
}: {
  rows: DeliveryRecord[];
  projects: Array<{ id: string; name: string }>;
  onOpen: (record: DeliveryRecord) => void;
  /** Quando definido, a fila fica restrita a esse projeto (sem filtro de projeto). */
  scopedProjectId?: string;
}) {
  const scoped = Boolean(scopedProjectId);
  const [stage, setStage] = useState<HomologationStage | "">("");
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState(scopedProjectId ?? "");
  const [supplier, setSupplier] = useState("");
  const [sort, setSort] = useState<HomologationSort>("priority");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);

  const counts = useMemo(() => homologationCounts(rows), [rows]);
  const inHomologation = counts.AGUARDANDO_VALIDACAO + counts.DEVOLVIDA + counts.HOMOLOGADA;
  const suppliers = useMemo(
    () => deliverySuppliers(rows.filter((row) => homologationStage(row.status) !== null)),
    [rows],
  );
  const effectiveProjectId = scopedProjectId ?? projectId;
  const visible = useMemo(
    () => filterHomologations(rows, { query, projectId: effectiveProjectId, supplier, stage, sort }),
    [rows, query, effectiveProjectId, supplier, stage, sort],
  );
  const paged = paginate(visible, page, pageSize);
  const filtered = query.trim() !== "" || (!scoped && projectId !== "") || supplier !== "" || stage !== "";
  const onlyStage = stage !== "" && query.trim() === "" && (scoped || projectId === "") && supplier === "";
  const projectOptions = [{ value: "", label: "Todos os projetos" }, ...projects.map((project) => ({ value: project.id, label: project.name }))];
  const supplierOptions = [{ value: "", label: "Todos os fornecedores" }, ...suppliers.map((name) => ({ value: name, label: name }))];

  function pick(next: HomologationStage | "") {
    setStage(next);
    setPage(1);
  }
  function clear() {
    setQuery("");
    if (!scoped) setProjectId("");
    setSupplier("");
    pick("");
  }

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Etapas da homologação" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {HOMOLOGATION_STAGES.map((item) => {
          const visual = STAGE_VISUAL[item];
          const Icon = visual.icon;
          const selected = stage === item;
          return (
            <Card
              key={item}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`${HOMOLOGATION_STAGE[item].label}: ${counts[item]}${selected ? ", filtro ativo" : ""}`}
              title={HOMOLOGATION_STAGE[item].hint}
              onClick={() => pick(selected ? "" : item)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  pick(selected ? "" : item);
                }
              }}
              className={cn(
                OVERVIEW_CARD,
                "min-h-[96px] cursor-pointer flex-row items-center gap-3.5 px-4 py-3.5 outline-none transition-[border-color,background-color,box-shadow] duration-200 ease-out hover:border-primary/35 hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-primary/25 motion-reduce:transition-none",
                selected && "border-primary/45 bg-primary/[0.04] ring-1 ring-primary/25",
              )}
            >
              <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", visual.tone)} aria-hidden="true">
                <Icon className="size-5" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-xs text-muted-foreground">{HOMOLOGATION_STAGE[item].label}</p>
                <p className="text-2xl leading-none font-semibold tracking-tight tabular-nums text-foreground">{counts[item]}</p>
                <p className="truncate text-[11px] text-muted-foreground">{visual.hint}</p>
              </div>
            </Card>
          );
        })}
      </section>

      <section aria-label="Lista de homologações" className={cn(OVERVIEW_CARD, "overflow-hidden")}>
        <div className="flex flex-wrap items-center gap-2.5 bg-muted/20 p-4">
          <div className="relative min-w-[16rem] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar por título, projeto ou fornecedor…"
              aria-label="Buscar homologações"
              className="h-10 pl-9"
            />
          </div>
          {scoped ? null : (
            <div className="w-full sm:w-52">
              <OptionCombobox
                label="Filtrar por projeto"
                value={projectId}
                onChange={(value) => {
                  setProjectId(value);
                  setPage(1);
                }}
                options={projectOptions}
              />
            </div>
          )}
          {suppliers.length > 0 ? (
            <div className="w-full sm:w-48">
              <OptionCombobox
                label="Filtrar por fornecedor"
                value={supplier}
                onChange={(value) => {
                  setSupplier(value);
                  setPage(1);
                }}
                options={supplierOptions}
              />
            </div>
          ) : null}
          <div className="w-full sm:w-48">
            <OptionCombobox
              label="Filtrar por etapa"
              value={stage}
              onChange={(value) => pick(value as HomologationStage | "")}
              options={[{ value: "", label: "Todas as etapas" }, ...HOMOLOGATION_STAGES.map((item) => ({ value: item, label: HOMOLOGATION_STAGE[item].label }))]}
            />
          </div>
          {inHomologation > 1 ? (
            <div className="w-full sm:w-44">
              <OptionCombobox
                label="Ordenar homologações"
                value={sort}
                onChange={(value) => {
                  setSort(value as HomologationSort);
                  setPage(1);
                }}
                options={SORT_OPTIONS}
              />
            </div>
          ) : null}
          {filtered ? (
            <Button type="button" variant="ghost" size="sm" onClick={clear} className="text-muted-foreground hover:text-foreground">
              <RotateCcw aria-hidden="true" /> Limpar
            </Button>
          ) : null}
        </div>

        {inHomologation === 0 ? (
          <div role="status" className="border-t border-border px-4 py-4">
            <SectionEmpty
              compact
              icon={ClipboardCheck}
              tone="blue"
              title="Nenhuma entrega em homologação"
              description="Uma entrega entra aqui quando o fornecedor envia o primeiro documento do checklist para validação."
            />
          </div>
        ) : visible.length === 0 ? (
          <div role="status" className="flex flex-col items-center border-t border-border px-4 pb-6 pt-2">
            <SectionEmpty
              compact
              icon={onlyStage ? ClipboardCheck : SearchX}
              tone="blue"
              title={onlyStage ? STAGE_VISUAL[stage].empty : "Nenhuma entrega encontrada"}
              description={onlyStage ? undefined : "Ajuste a busca ou os filtros para visualizar outros resultados."}
            />
            {filtered ? (
              <Button type="button" variant="outline" size="sm" onClick={clear}>
                Limpar filtros
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="relative w-full min-w-0 overflow-x-auto border-t border-border">
            <table className="w-full text-left lg:min-w-[980px]">
              <thead className="bg-muted/50 text-label font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                <tr className="border-b border-border">
                  <th scope="col" className="py-3 pr-2.5 pl-4">Entrega</th>
                  <th scope="col" className="hidden px-2.5 py-3 md:table-cell">Projeto</th>
                  <th scope="col" className="hidden px-2.5 py-3 lg:table-cell">Fornecedor</th>
                  <th scope="col" className="hidden px-2.5 py-3 xl:table-cell">Validador</th>
                  <th scope="col" className="hidden px-2.5 py-3 lg:table-cell">Último envio</th>
                  <th scope="col" className="hidden px-2.5 py-3 md:table-cell">Espera</th>
                  <th scope="col" className="px-2.5 py-3">Situação</th>
                  <th scope="col" className="px-3 py-3 text-right"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody key={[query, projectId, supplier, stage, sort, paged.current, pageSize].join("|")} className="motion-fade">
                {paged.items.map((record) => {
                  const current = homologationStage(record.status) ?? "AGUARDANDO_VALIDACAO";
                  const visual = STAGE_VISUAL[current];
                  const StageIcon = visual.icon;
                  const validators = homologationValidators(record.version);
                  const waitingDays = current === "AGUARDANDO_VALIDACAO" ? homologationWaitingDays(record.version.items) : null;
                  const submittedAt = homologationLastSubmittedAt(record.version.items);
                  const supplierLabel = record.suppliers.length > 0 ? record.suppliers.join(", ") : "Não informado";
                  const validatorLabel = validators.length > 0 ? validators.join(", ") : "Não designado";
                  const waitingLabel =
                    current === "AGUARDANDO_VALIDACAO"
                      ? waitingDays === null
                        ? "Aguardando análise"
                        : waitingDays === 0
                          ? "Enviada hoje"
                          : waitingDays === 1
                            ? "Há 1 dia"
                            : `Há ${waitingDays} dias`
                      : current === "DEVOLVIDA"
                        ? "Com o responsável"
                        : "Concluída";
                  const accent =
                    current === "AGUARDANDO_VALIDACAO"
                      ? "border-l-status-validation"
                      : current === "DEVOLVIDA"
                        ? "border-l-status-critical"
                        : "border-l-status-done";
                  return (
                    <tr
                      key={record.id}
                      onClick={() => onOpen(record)}
                      className={cn(
                        "cursor-pointer border-b border-border/60 transition-colors duration-150 last:border-b-0 hover:bg-muted/40 motion-reduce:transition-none dark:border-border",
                        current === "DEVOLVIDA" && "bg-status-critical-soft/20",
                        current === "AGUARDANDO_VALIDACAO" && "bg-status-validation-soft/20",
                      )}
                    >
                      <td className={cn("max-w-[20rem] border-l-[3px] py-3 pr-2.5 pl-4", accent)}>
                        <div className="flex min-w-0 items-start gap-3">
                          <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset", visual.tone)} aria-hidden="true">
                            <StageIcon className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">{deliveryTitle(record)}</p>
                            <p className="truncate text-xs text-muted-foreground">{NATURE_LABEL[record.nature]}</p>
                            <p className="truncate text-xs text-muted-foreground md:hidden">{record.projectName}</p>
                            <p className="truncate text-xs text-muted-foreground lg:hidden">{supplierLabel}</p>
                            <p className="truncate text-xs text-muted-foreground md:hidden">{validatorLabel}</p>
                            <p className="mt-1 text-[11px] text-muted-foreground md:hidden">{waitingLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden max-w-[14rem] px-2.5 py-3 text-sm md:table-cell">
                        <span className="block truncate" title={record.projectName}>{record.projectName}</span>
                      </td>
                      <td className="hidden max-w-[11rem] px-2.5 py-3 text-sm lg:table-cell">
                        <span className="block truncate" title={record.suppliers.join(", ")}>
                          {record.suppliers.length > 0 ? record.suppliers.join(", ") : <span className="text-muted-foreground">Não informado</span>}
                        </span>
                      </td>
                      <td className="hidden max-w-[11rem] px-2.5 py-3 text-sm xl:table-cell">
                        <span className="block truncate" title={validators.join(", ")}>
                          {validators.length > 0 ? validators.join(", ") : <span className="text-muted-foreground">Não designado</span>}
                        </span>
                      </td>
                      <td className="hidden px-2.5 py-3 text-sm whitespace-nowrap lg:table-cell">
                        {submittedAt ? (
                          <span title={`Último envio: ${stamp(submittedAt)}`}>{shortDay(submittedAt)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="hidden max-w-[11rem] px-2.5 py-3 text-xs md:table-cell">
                        <span className={cn("block font-medium whitespace-nowrap", current === "AGUARDANDO_VALIDACAO" ? "text-status-validation-ink" : "text-muted-foreground")}>{waitingLabel}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-muted-foreground xl:hidden" title={validatorLabel}>{validatorLabel}</span>
                      </td>
                      <td className="px-2.5 py-3">
                        <ToneBadge tone={DELIVERY_STATUS[record.status].tone} title={HOMOLOGATION_STAGE[current].hint}>
                          {HOMOLOGATION_STAGE[current].badge}
                        </ToneBadge>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Abrir detalhes da ${deliveryTitle(record)} de ${record.projectName}`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    onOpen(record);
                                  }}
                                  className="text-muted-foreground hover:text-primary"
                                />
                              }
                            >
                              <Eye aria-hidden="true" />
                            </TooltipTrigger>
                            <TooltipContent side="top">Abrir detalhes</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Link
                                  href={`/projetos/${record.projectId}?entregas=1`}
                                  aria-label={`${visual.action}: ${deliveryTitle(record)} de ${record.projectName}`}
                                  onClick={(event) => event.stopPropagation()}
                                  className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "text-muted-foreground hover:text-primary")}
                                />
                              }
                            >
                              <ExternalLink aria-hidden="true" />
                            </TooltipTrigger>
                            <TooltipContent side="top">{visual.action}</TooltipContent>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {visible.length > 0 ? (
          <DeliveryPagination
            label="Paginação das homologações"
            noun={["entrega", "entregas"]}
            total={visible.length}
            shown={paged.items.length}
            current={paged.current}
            pages={paged.pages}
            pageSize={pageSize}
            onPage={setPage}
            onPageSize={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        ) : null}
      </section>
    </div>
  );
}
