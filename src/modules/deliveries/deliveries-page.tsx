"use client";

import { ListChecks, CircleAlert, CircleCheck, Clock, ExternalLink, Eye, PackageCheck, PackagePlus, Plus, RotateCcw, Search, SearchX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { APP_PAGE_WIDTH } from "@/components/layout/app-page";
import { OptionCombobox } from "@/components/option-combobox";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { EditDialogBody, EditDialogContent, EditDialogFooter, EditDialogHeader } from "@/components/ui/edit-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NATURE_LABEL } from "@/modules/projects/delivery-compliance";
import { stamp } from "@/modules/projects/institutional-shared";
import { OVERVIEW_CARD, SectionEmpty } from "@/modules/projects/overview-panel";
import { paginate } from "@/modules/projects/project-portfolio";

import { DELIVERY_STATUS, deliveryLastActivity, deliverySuppliers, deliveryTitle, deliveryTotals, filterDeliveries, type DeliverySort, type DeliveryStatus } from "./deliveries-portfolio";
import { DeliveryPagination } from "./delivery-pagination";
import { DeliverySheet, ToneBadge } from "./delivery-sheet";
import { HomologationsView } from "./homologations-view";
import { TemplatesView } from "./templates-view";
import type { DeliveriesSnapshot, DeliveryRecord } from "./load-deliveries";

const STATUS_OPTIONS = [{ value: "", label: "Todos os status" }, ...(Object.keys(DELIVERY_STATUS) as DeliveryStatus[]).map((value) => ({ value, label: DELIVERY_STATUS[value].label }))];
const SORT_OPTIONS: Array<{ value: DeliverySort; label: string }> = [
  { value: "recent", label: "Mais recentes" },
  { value: "pendency", label: "Pendências primeiro" },
  { value: "project", label: "Projeto (A–Z)" },
  { value: "oldest", label: "Mais antigas" },
];

const shortDay = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const KPI_TONE = {
  primary: "bg-primary/12 text-primary ring-primary/25",
  green: "bg-success/15 text-success-foreground ring-success/30",
  purple: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
  critical: "bg-status-critical-soft text-status-critical-ink ring-status-critical/30",
} as const;

/** Mesmo padrão de indicador da Visão Geral / EAP (`Card` + `OVERVIEW_CARD`), selecionável para filtrar a lista. */
function Kpi({
  icon: Icon,
  label,
  hint,
  value,
  tone,
  selected = false,
  onClick,
}: {
  icon: typeof PackageCheck;
  label: string;
  hint: string;
  value: number;
  tone: keyof typeof KPI_TONE;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <Card
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${label}: ${value}${selected ? ", filtro ativo" : ""}`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick?.();
        }
      }}
      className={cn(
        OVERVIEW_CARD,
        "min-h-[96px] cursor-pointer flex-row items-center gap-3.5 px-4 py-3.5 outline-none transition-[border-color,background-color,box-shadow] duration-200 ease-out hover:border-primary/35 hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-primary/25 motion-reduce:transition-none",
        selected && "border-primary/45 bg-primary/[0.04] ring-1 ring-primary/25",
      )}
    >
      <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", KPI_TONE[tone])} aria-hidden="true">
        <Icon className="size-5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl leading-none font-semibold tracking-tight tabular-nums text-foreground">{value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{hint}</p>
      </div>
    </Card>
  );
}

/**
 * Tela institucional Entregas e Homologações. Etapa 1: aba Entregas (indicadores, busca, filtros, tabela e paginação) com o painel
 * de detalhes. Homologações e Modelos de checklist aparecem no menu das abas, desativadas, até as próximas etapas.
 */
export function DeliveriesPage({ snapshot, viewerRole }: { snapshot: DeliveriesSnapshot; viewerRole: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [tab, setTab] = useState<"entregas" | "homologacoes" | "modelos">("entregas");
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [status, setStatus] = useState<DeliveryStatus | "">("");
  const [sort, setSort] = useState<DeliverySort>("recent");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DeliveryRecord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProject, setNewProject] = useState("");

  const totals = useMemo(() => deliveryTotals(snapshot.rows), [snapshot.rows]);
  const homologationTotal = totals.conforming + totals.inHomologation + totals.withPendency;
  const suppliers = useMemo(() => deliverySuppliers(snapshot.rows), [snapshot.rows]);
  const visible = useMemo(
    () => filterDeliveries(snapshot.rows, { query, projectId, supplier, status, sort }),
    [snapshot.rows, query, projectId, supplier, status, sort],
  );
  const paged = paginate(visible, page, pageSize);
  const filtered = query.trim() !== "" || projectId !== "" || supplier !== "" || status !== "";
  const projectOptions = [{ value: "", label: "Todos os projetos" }, ...snapshot.projects.map((project) => ({ value: project.id, label: project.name }))];
  const supplierOptions = [{ value: "", label: "Todos os fornecedores" }, ...suppliers.map((name) => ({ value: name, label: name }))];

  function open(record: DeliveryRecord) {
    setSelected(record);
    setSheetOpen(true);
  }
  function clear() {
    setQuery("");
    setProjectId("");
    setSupplier("");
    setStatus("");
    setPage(1);
  }

  return (
    <div className={cn(APP_PAGE_WIDTH, "flex flex-col gap-6")}>
      <header className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs" aria-hidden="true">
            <PackageCheck className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl leading-[1.2] font-semibold tracking-[-0.025em] text-foreground">Entregas e Homologações</h1>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">Acompanhe as entregas dos projetos, as homologações e os modelos de checklist.</p>
          </div>
        </div>
        <Button type="button" onClick={() => setCreating(true)} disabled={snapshot.projects.length === 0}>
          <Plus aria-hidden="true" /> Nova entrega
        </Button>
      </header>

      <Tabs value={tab} onValueChange={(value) => setTab(value as "entregas" | "homologacoes" | "modelos")}>
        <TabsList aria-label="Seções de Entregas e Homologações" className="h-10 w-full justify-start gap-0.5 bg-muted p-1 sm:w-max">
          <TabsTrigger value="entregas" className="flex-1 gap-2 px-3.5 text-body sm:flex-none">
            <PackageCheck aria-hidden="true" />
            Entregas
            {totals.total > 0 ? (
              <span className="rounded-full bg-primary/10 px-1.5 py-px text-[11px] font-semibold tabular-nums text-primary">{totals.total}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="homologacoes" className="flex-1 gap-2 px-3.5 text-body sm:flex-none">
            <CircleCheck aria-hidden="true" />
            Homologações
            {homologationTotal > 0 ? (
              <span className="rounded-full bg-primary/10 px-1.5 py-px text-[11px] font-semibold tabular-nums text-primary">{homologationTotal}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="modelos" className="flex-1 gap-2 px-3.5 text-body sm:flex-none">
            <ListChecks aria-hidden="true" />
            Modelos de checklist
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {snapshot.unavailable > 0 ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-status-attention/30 bg-status-attention-soft px-3 py-2.5 text-xs text-status-attention-ink">
          <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
          {snapshot.unavailable === 1 ? "As entregas de 1 projeto não puderam ser consultadas" : `As entregas de ${snapshot.unavailable} projetos não puderam ser consultadas`}: a lista e os indicadores podem estar incompletos.
        </p>
      ) : null}

      {tab === "entregas" ? (
      <div key="entregas" className="motion-fade flex flex-col gap-5">
      <section aria-label="Indicadores das entregas" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={PackageCheck}
          label="Total de entregas"
          hint="Todas as versões"
          value={totals.total}
          tone="primary"
          selected={false}
          onClick={() => {
            setStatus("");
            setPage(1);
          }}
        />
        <Kpi
          icon={CircleCheck}
          label="Conformes"
          hint="Checklist aprovado"
          value={totals.conforming}
          tone="green"
          selected={status === "CONFORME"}
          onClick={() => {
            setStatus((current) => (current === "CONFORME" ? "" : "CONFORME"));
            setPage(1);
          }}
        />
        <Kpi
          icon={Clock}
          label="Em homologação"
          hint="Aguardando validação"
          value={totals.inHomologation}
          tone="purple"
          selected={status === "EM_HOMOLOGACAO"}
          onClick={() => {
            setStatus((current) => (current === "EM_HOMOLOGACAO" ? "" : "EM_HOMOLOGACAO"));
            setPage(1);
          }}
        />
        <Kpi
          icon={CircleAlert}
          label="Com pendência"
          hint="Exigem correção"
          value={totals.withPendency}
          tone="critical"
          selected={status === "COM_PENDENCIA"}
          onClick={() => {
            setStatus((current) => (current === "COM_PENDENCIA" ? "" : "COM_PENDENCIA"));
            setPage(1);
          }}
        />
      </section>

      <section aria-label="Lista de entregas" className={cn(OVERVIEW_CARD, "overflow-hidden")}>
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
              aria-label="Buscar entregas"
              className="h-10 pl-9"
            />
          </div>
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
          <div className="w-full sm:w-44">
            <OptionCombobox
              label="Filtrar por status"
              value={status}
              onChange={(value) => {
                setStatus(value as DeliveryStatus | "");
                setPage(1);
              }}
              options={STATUS_OPTIONS}
            />
          </div>
          {snapshot.rows.length > 1 ? (
            <div className="w-full sm:w-44">
              <OptionCombobox
                label="Ordenar entregas"
                value={sort}
                onChange={(value) => {
                  setSort(value as DeliverySort);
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

        {snapshot.rows.length === 0 ? (
          <div role="status" className="flex flex-col items-center border-t border-border px-4 pb-6 pt-2">
            <SectionEmpty
              compact
              icon={PackagePlus}
              tone="blue"
              title="Nenhuma entrega registrada nos projetos que você acompanha"
              description="As entregas (versões do produto com checklist de documentos) são criadas dentro de cada projeto, no cartão Conformidade de Entrega."
            />
            {snapshot.projects.length > 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setCreating(true)}>
                <Plus aria-hidden="true" /> Escolher projeto para criar entrega
              </Button>
            ) : null}
          </div>
        ) : visible.length === 0 ? (
          <div role="status" className="flex flex-col items-center border-t border-border px-4 pb-6 pt-2">
            <SectionEmpty
              compact
              icon={SearchX}
              tone="blue"
              title="Nenhuma entrega encontrada"
              description="Ajuste a busca ou os filtros para visualizar outros resultados."
            />
            {filtered ? (
              <Button type="button" variant="outline" size="sm" onClick={clear}>
                Limpar filtros
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="relative w-full min-w-0 overflow-x-auto border-t border-border">
            <table className="w-full text-left">
              <thead className="bg-muted/50 text-label font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                <tr className="border-b border-border">
                  <th scope="col" className="py-3 pr-2.5 pl-4">Entrega</th>
                  <th scope="col" className="hidden px-2.5 py-3 md:table-cell">Projeto</th>
                  <th scope="col" className="hidden px-2.5 py-3 lg:table-cell">Fornecedor</th>
                  <th scope="col" className="hidden px-2.5 py-3 xl:table-cell">Responsável</th>
                  <th scope="col" className="hidden px-2.5 py-3 lg:table-cell">Atualização</th>
                  <th scope="col" className="px-2.5 py-3">Situação</th>
                  <th scope="col" className="w-12 px-3 py-3"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody key={[query, projectId, supplier, status, sort, paged.current, pageSize].join("|")} className="motion-fade">
                {paged.items.map((record) => {
                  const info = DELIVERY_STATUS[record.status];
                  const updatedAt = deliveryLastActivity(record.version);
                  const responsible = record.version.createdBy?.name?.trim() || null;
                  const conformity = record.version.conformity;
                  const settled = conformity.approved + conformity.dispensed;
                  return (
                    <tr
                      key={record.id}
                      onClick={() => open(record)}
                      className={cn(
                        "cursor-pointer border-b border-border/60 transition-colors duration-150 last:border-b-0 hover:bg-muted/40 motion-reduce:transition-none dark:border-border",
                        record.status === "COM_PENDENCIA" && "bg-status-critical-soft/20",
                      )}
                    >
                      <td className="max-w-[20rem] py-3 pr-2.5 pl-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15 ring-inset" aria-hidden="true">
                            <PackageCheck className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">{deliveryTitle(record)}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {NATURE_LABEL[record.nature]} · {record.documents} {record.documents === 1 ? "documento" : "documentos"}
                            </p>
                            <p className="truncate text-xs text-muted-foreground md:hidden">{record.projectName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden max-w-[14rem] px-2.5 py-3 text-sm md:table-cell">
                        <span className="block truncate" title={record.projectName}>{record.projectName}</span>
                      </td>
                      <td className="hidden max-w-[12rem] px-2.5 py-3 text-sm lg:table-cell">
                        <span className="block truncate" title={record.suppliers.join(", ")}>
                          {record.suppliers.length > 0 ? record.suppliers.join(", ") : <span className="text-muted-foreground">Não informado</span>}
                        </span>
                      </td>
                      <td className="hidden max-w-[11rem] px-2.5 py-3 text-sm xl:table-cell">
                        <span className="block truncate" title={responsible ?? undefined}>
                          {responsible ?? <span className="text-muted-foreground">—</span>}
                        </span>
                      </td>
                      <td className="hidden px-2.5 py-3 text-xs whitespace-nowrap text-muted-foreground lg:table-cell">
                        <span className="block text-sm text-foreground" title={`Última atividade: ${stamp(updatedAt)}`}>{shortDay(updatedAt)}</span>
                        <span className="block" title={`Registrada em: ${stamp(record.createdAt)}`}>Criada em {shortDay(record.createdAt)}</span>
                      </td>
                      <td className="px-2.5 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <ToneBadge tone={info.tone} title={info.hint}>
                            {info.label}
                          </ToneBadge>
                          <span className="text-[11px] text-muted-foreground">
                            {settled}/{record.documents} {settled === 1 ? "concluído" : "concluídos"}
                            {conformity.rejected > 0 ? ` · ${conformity.rejected} ${conformity.rejected === 1 ? "rejeitado" : "rejeitados"}` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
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
                                    open(record);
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
                                  href={`/projetos/${record.projectId}`}
                                  aria-label={`Abrir projeto ${record.projectName}`}
                                  onClick={(event) => event.stopPropagation()}
                                  className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "text-muted-foreground hover:text-primary")}
                                />
                              }
                            >
                              <ExternalLink aria-hidden="true" />
                            </TooltipTrigger>
                            <TooltipContent side="top">Abrir projeto</TooltipContent>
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
            label="Paginação das entregas"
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
      ) : tab === "homologacoes" ? (
        <div key="homologacoes" className="motion-fade">
          <HomologationsView rows={snapshot.rows} projects={snapshot.projects} onOpen={open} />
        </div>
      ) : (
        <div key="modelos" className="motion-fade">
          <TemplatesView viewerRole={viewerRole} />
        </div>
      )}

      <DeliverySheet record={selected} open={sheetOpen} onOpenChange={setSheetOpen} />

      <Dialog open={creating} onOpenChange={(value) => setCreating(value)}>
        <EditDialogContent className="sm:max-w-[520px]">
          <EditDialogHeader
            icon={PackagePlus}
            title="Nova entrega"
            description="Escolha o projeto para criar a versão."
            details="A versão de entrega é criada dentro do projeto, no cartão Conformidade de Entrega, com as regras e permissões dele. Escolha o projeto para ir até lá."
            onClose={() => setCreating(false)}
          />
          <EditDialogBody>
            <div className="flex flex-col gap-1.5">
              <Label>Projeto</Label>
              <OptionCombobox label="Projeto" value={newProject} onChange={setNewProject} options={snapshot.projects.map((project) => ({ value: project.id, label: project.name }))} placeholder="Selecione o projeto…" />
            </div>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={newProject === ""} onClick={() => startTransition(() => router.push(`/projetos/${newProject}`))}>
              Ir para o projeto
            </Button>
          </EditDialogFooter>
        </EditDialogContent>
      </Dialog>
    </div>
  );
}
