"use client";

import {
  ChevronDown,
  ClipboardCheck,
  Flag,
  History,
  PackageCheck,
  ShieldCheck,
  SquareArrowOutUpRight,
  CalendarClock,
  UserRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnimatedHeight } from "@/components/ui/animated-height";
import { Presence } from "@/components/ui/presence";
import { Skeleton } from "@/components/ui/skeleton";
import type { ListEapMilestones200DataItemType } from "@/lib/api/generated/model/listEapMilestones200DataItemType";
import type { GetScheduleMonitoring200 } from "@/lib/api/generated/model/getScheduleMonitoring200";
import { cn } from "@/lib/utils";

import type { EapAccess } from "./eap-access";
import type { HistoryEntry, HistoryTone } from "./eap-history-entries";
import { ExpandableText } from "./institutional-shared";
import { civilDateInput, type ProjectDetail } from "./eap-present";
import { DrawerCard, DrawerCount, DrawerEmpty, DrawerNav } from "./overview-detail-drawer";
import { SectionCard, SectionEmpty } from "./overview-panel";
import { mergeAllMilestones } from "./milestone-order";
import { milestoneTypeLabel } from "./project-records";

/** Homologação só aparece com um marco aberto no painel: o módulo é baixado nesse momento (ou no hover da linha). */
const loadHomologation = () => import("./eap-milestone-homologation");
const MilestoneHomologation = dynamic(() => loadHomologation().then((module) => module.MilestoneHomologation), {
  loading: () => <Skeleton className="h-[52px] w-full rounded-[7px]" />,
});

export type MonitoringState =
  | { status: "loading" }
  | { status: "ready"; data: GetScheduleMonitoring200 }
  | { status: "error" };
export type HistoryState =
  | { status: "loading" }
  | { status: "ready"; entries: HistoryEntry[] }
  | { status: "error" };

const MONTHS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function shortDate(value: string | null) {
  const input = civilDateInput(value);
  if (!input) {
    return "Sem data";
  }
  const [, month, day] = input.split("-");
  return `${day} ${MONTHS[Number(month) - 1]}`;
}

function CardMessage({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-10 w-full" />
      ))}
    </div>
  );
}

type Tab = "pendentes" | "proximos" | "todos";

type Entry = {
  id: string;
  title: string;
  date: string | null;
  dateLabel: string;
  statusLabel: string;
  tone: "warning" | "danger" | "info" | "success" | "neutral";
  meta: string[];
  reason: string | null;
  canDecide: boolean;
  overdue: boolean;
  /** Tipo real do marco (ENTREGA, APROVACAO ou HOMOLOGACAO); define o ícone da linha. */
  type: string | null;
  /** Situação real do marco (PENDENTE, ENTREGUE, AJUSTES_SOLICITADOS, APROVADO ou REJEITADO). */
  status: string;
};

const TYPE_ICON: Record<string, typeof Flag> = {
  ENTREGA: PackageCheck,
  APROVACAO: ShieldCheck,
  HOMOLOGACAO: ClipboardCheck,
};

const TONE: Record<Entry["tone"], string> = {
  warning: "bg-status-attention-soft text-status-attention-ink",
  danger: "bg-status-critical-soft text-status-critical-ink",
  info: "bg-primary/10 text-primary",
  success: "bg-status-done-soft text-status-done-ink",
  neutral: "bg-muted text-muted-foreground",
};

const TONE_RING: Record<Entry["tone"], string> = {
  warning: "ring-status-attention/25",
  danger: "ring-status-critical/25",
  info: "ring-primary/25",
  success: "ring-status-done/25",
  neutral: "ring-border",
};

/** Linha de marco: ícone do tipo, nome, situação, data e ações — visual clean enterprise. */
function EntryRow({
  entry,
  expanded,
  onToggle,
  onOpen,
  onPrefetch,
  onDetailHeight,
  href,
  comfortable = false,
  children,
}: {
  entry: Entry;
  /** No cartão: em vez da seta que expande, um ícone que leva direto à página do projeto onde o marco é gerenciado (a EAP). */
  href?: string;
  expanded: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Pré-carrega o detalhe ao aproximar o ponteiro, focar ou tocar, para abrir sem esperar. */
  onPrefetch: () => void;
  /** Informa a altura do detalhe aberto (0 ao fechar), para o cartão abrir espaço só para ele. */
  onDetailHeight?: (height: number) => void;
  /** Lista do sheet: mais respiro e detalhe de homologação expansível. */
  comfortable?: boolean;
  children: React.ReactNode;
}) {
  const detail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = detail.current;
    if (!expanded || !element || !onDetailHeight) {
      return;
    }
    const observer = new ResizeObserver(() => onDetailHeight(element.offsetHeight + 12));
    observer.observe(element);
    return () => {
      observer.disconnect();
      onDetailHeight(0);
    };
  }, [expanded, onDetailHeight]);
  const prefetch = {
    onPointerEnter: onPrefetch,
    onFocus: onPrefetch,
    onPointerDown: onPrefetch,
  };
  const TypeIcon = (entry.type ? TYPE_ICON[entry.type] : null) ?? Flag;

  // Lista do Sheet: mesmo cartão das entregas e validações do Resumo executivo (ícone circular, título com situação
  // à direita e metadados com ícones). O cartão compacto do dashboard segue o layout abaixo.
  if (comfortable) {
    const action = href ? (
      <Link
        href={href}
        aria-label={`Abrir ${entry.title} na EAP`}
        title="Abrir na EAP"
        className={cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "text-muted-foreground hover:text-primary")}
      >
        <SquareArrowOutUpRight className="size-4" aria-hidden="true" />
      </Link>
    ) : (
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-expanded={expanded}
        aria-label={expanded ? "Ocultar detalhes" : "Ver detalhes"}
        title={expanded ? "Ocultar detalhes" : "Ver detalhes"}
        onClick={onToggle}
        className="text-muted-foreground"
        {...prefetch}
      >
        <ChevronDown className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} aria-hidden="true" />
      </Button>
    );
    return (
      <li
        data-cut-unit
        className="rounded-xl border border-border/80 bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] dark:border-border dark:shadow-none"
      >
        <div className="flex items-start gap-3">
          <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ring-1 ring-inset", TONE[entry.tone], TONE_RING[entry.tone])} aria-hidden="true">
            <TypeIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="text-sm leading-snug font-semibold break-words text-foreground">{entry.title}</p>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium", TONE[entry.tone])}>{entry.statusLabel}</span>
                {action}
              </div>
            </div>
            <p
              title={[entry.dateLabel, ...entry.meta].join(" · ")}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs",
                entry.overdue ? "font-medium text-status-critical-ink" : "text-muted-foreground",
              )}
            >
              <span className="inline-flex items-center gap-1 tabular-nums">
                <CalendarClock className="size-3 shrink-0" aria-hidden="true" />
                {entry.dateLabel}
              </span>
              {entry.meta.length > 0 ? (
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground/85">
                  <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate">{entry.meta.join(" · ")}</span>
                </span>
              ) : null}
            </p>
            {entry.reason ? <ExpandableText text={entry.reason} className="text-xs leading-relaxed text-muted-foreground" /> : null}
            {entry.canDecide ? (
              <div className="pt-0.5">
                <Button type="button" size="xs" onClick={onOpen} {...prefetch}>
                  <ClipboardCheck aria-hidden="true" />
                  Analisar entrega
                </Button>
              </div>
            ) : null}
          </div>
        </div>
        <Presence open={expanded} expansion>
          <div ref={detail} data-cut-end className="mt-3 rounded-xl bg-muted/35 p-3.5 ring-1 ring-border/60 dark:bg-muted/20 dark:ring-border">
            <AnimatedHeight>{children}</AnimatedHeight>
          </div>
        </Presence>
      </li>
    );
  }

  return (
    <li
      data-cut-unit
      data-cut-end
      className="rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 transition-colors hover:bg-muted/35 dark:border-border dark:bg-muted/15 dark:hover:bg-muted/25"
    >
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            TONE[entry.tone],
            TONE_RING[entry.tone],
          )}
          aria-hidden="true"
        >
          <TypeIcon className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 text-[13px] leading-snug font-semibold break-words text-foreground">{entry.title}</p>
            <div className="flex shrink-0 items-center gap-1">
              <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium", TONE[entry.tone])}>{entry.statusLabel}</span>
              {href ? (
                <Link
                  href={href}
                  aria-label={`Abrir ${entry.title} na EAP`}
                  title="Abrir na EAP"
                  className={cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "text-muted-foreground hover:text-primary")}
                >
                  <SquareArrowOutUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-expanded={expanded}
                  aria-label={expanded ? "Ocultar detalhes" : "Ver detalhes"}
                  title={expanded ? "Ocultar detalhes" : "Ver detalhes"}
                  onClick={onToggle}
                  className="text-muted-foreground"
                  {...prefetch}
                >
                  <ChevronDown className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          <p
            title={[entry.dateLabel, ...entry.meta].join(" · ")}
            className={cn(
              "flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs leading-relaxed",
              entry.overdue ? "font-medium text-status-critical-ink" : "text-muted-foreground",
            )}
          >
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarClock className="size-3 shrink-0" aria-hidden="true" />
              {entry.dateLabel}
            </span>
            {entry.meta.length > 0 ? <span className="truncate font-normal text-muted-foreground">{entry.meta.join(" · ")}</span> : null}
          </p>
          {entry.reason ? <ExpandableText text={entry.reason} className="text-xs leading-relaxed text-muted-foreground" /> : null}
          {entry.canDecide ? (
            <div className="pt-0.5">
              <Button type="button" size="xs" onClick={onOpen} {...prefetch}>
                <ClipboardCheck aria-hidden="true" />
                Analisar entrega
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      <Presence open={expanded} expansion>
        <div
          ref={detail}
          data-cut-end
          className="mt-2.5 rounded-xl bg-background/80 p-3 ring-1 ring-border/60 dark:bg-background/40 dark:ring-border"
        >
          <AnimatedHeight>{children}</AnimatedHeight>
        </div>
      </Presence>
    </li>
  );
}

/** Monta as listas do cartão de marcos (todos, pendentes e próximos) a partir dos dados reais da EAP e do monitoramento. */
function useMilestoneData(monitoring: MonitoringState, project: ProjectDetail) {
  const milestones = (project.phases ?? []).flatMap(
    (phase) => phase.milestones ?? [],
  );
  const names = project.members
    ? new Map(project.members.map((member) => [member.userId, member.name]))
    : null;
  const data = monitoring.status === "ready" ? monitoring.data : null;
  const byId = new Map(
    milestones.map((milestone) => [milestone.id, milestone]),
  );

  const entregues: Entry[] = (data?.homologation.milestones ?? [])
    .filter(
      (item) =>
        item.status === "ENTREGUE" || item.status === "AJUSTES_SOLICITADOS",
    )
    .map((item) => {
      const view = byId.get(item.milestoneId);
      const corrections = item.status === "AJUSTES_SOLICITADOS";
      return {
        id: item.milestoneId,
        title: item.title,
        date: item.submittedAt,
        dateLabel: item.submittedAt
          ? `Enviada em ${shortDate(item.submittedAt)}`
          : "Sem data de envio",
        statusLabel: corrections
          ? "Correções solicitadas"
          : "Aguardando validação",
        tone: (corrections ? "danger" : "warning") as Entry["tone"],
        meta: [
          milestoneTypeLabel(item.type as ListEapMilestones200DataItemType),
          item.deliveredByName ? `Entregue por ${item.deliveredByName}` : null,
          item.reviewerName
            ? `Validador: ${item.reviewerName}`
            : "Sem validador designado",
          item.attempts > 0 ? `Tentativa ${item.attempts}` : null,
        ].filter(Boolean) as string[],
        reason: corrections ? (view?.validationNote ?? null) : null,
        canDecide: item.canDecide,
        overdue: false,
        type: item.type,
        status: item.status,
      };
    })
    .sort((left, right) => (left.date ?? "").localeCompare(right.date ?? ""));
  /** Pendentes: só as entregas aguardando análise ou homologação (as com correção solicitada aparecem em Todos). */
  const pendentes = entregues.filter((entry) => entry.status === "ENTREGUE");

  const proximos: Entry[] = (data?.items ?? [])
    .filter(
      (item) =>
        item.entityType === "MILESTONE" &&
        item.status === "PENDENTE" &&
        item.plannedEndAt,
    )
    .sort((left, right) =>
      (left.plannedEndAt as string).localeCompare(right.plannedEndAt as string),
    )
    .map((item) => ({
      id: item.entityId,
      title: item.title,
      date: item.plannedEndAt,
      dateLabel: `Previsto para ${shortDate(item.plannedEndAt)}`,
      statusLabel: item.overdue ? "Atrasado" : "Planejado",
      tone: (item.overdue ? "danger" : "neutral") as Entry["tone"],
      meta: [
        item.responsibleName ? `Responsável: ${item.responsibleName}` : null,
      ].filter(Boolean) as string[],
      reason: null,
      canDecide: false,
      overdue: item.overdue,
      type: byId.get(item.entityId)?.type ?? null,
      status: "PENDENTE",
    }));

  const historico: Entry[] = milestones
    .filter(
      (milestone) =>
        milestone.status === "APROVADO" || milestone.status === "REJEITADO",
    )
    .map((milestone) => {
      const approved = milestone.status === "APROVADO";
      return {
        id: milestone.id,
        title: milestone.title,
        date: milestone.validatedAt,
        dateLabel: milestone.validatedAt
          ? `${approved ? "Aprovado" : "Rejeitado"} em ${shortDate(milestone.validatedAt)}`
          : approved
            ? "Aprovado"
            : "Rejeitado",
        statusLabel: approved ? "Aprovado" : "Rejeitado",
        tone: approved ? "success" : "danger",
        meta: [
          milestone.validatedBy ? `Por ${milestone.validatedBy}` : null,
        ].filter(Boolean) as string[],
        reason: milestone.validationNote,
        canDecide: false,
        overdue: false,
        type: milestone.type,
        status: milestone.status,
      } satisfies Entry;
    })
    .sort((left, right) => (right.date ?? "").localeCompare(left.date ?? ""));

  /** Marcos ainda não entregues e sem data prevista: não entram em Próximos, mas existem e aparecem em Todos. */
  const semData: Entry[] = milestones
    .filter((milestone) => milestone.status === "PENDENTE")
    .map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      date: null,
      dateLabel: "Sem data prevista",
      statusLabel: "Planejado",
      tone: "neutral" as Entry["tone"],
      meta: [] as string[],
      reason: null,
      canDecide: false,
      overdue: false,
      type: milestone.type,
      status: "PENDENTE",
    }));

  /** Todos: cada marco uma só vez (sem duplicar por tentativa), com a situação visível. */
  const todos: Entry[] = mergeAllMilestones(
    entregues,
    historico,
    proximos,
    semData,
  );

  const lists: Record<Tab, Entry[]> = { pendentes, proximos, todos };
  const empty: Record<Tab, { title: string; description: string }> = {
    pendentes: {
      title: "Nenhuma entrega pendente",
      description: "Não há marcos aguardando análise ou homologação neste momento.",
    },
    proximos: {
      title: "Nenhum marco previsto",
      description: "Não há marcos futuros que ainda não tenham sido entregues.",
    },
    todos: {
      title: "Nenhum marco cadastrado",
      description: "Cadastre marcos na EAP para acompanhar entregas e homologações.",
    },
  };
  const ready = monitoring.status === "ready";
  return { lists, empty, ready, byId, names };
}

const TAB_LABELS: ReadonlyArray<readonly [Tab, string]> = [
  ["todos", "Todos"],
  ["pendentes", "Pendentes"],
  ["proximos", "Próximos"],
];

const TAB_CAPTIONS: Record<Tab, string> = {
  todos: "Todos os marcos cadastrados na EAP do projeto.",
  pendentes: "Marcos aguardando homologação ou em correção.",
  proximos: "Marcos planejados para as próximas etapas do cronograma.",
};

/** Linha compacta do dashboard: ícone do tipo, nome, data, situação e a ação que abre o painel com o detalhe. */
/**
 * Marcos e Homologações no dashboard: abas Todos, Pendentes e Próximos; as linhas aparecem direto (o que pede ação vem
 * primeiro) e o cartão cresce até o limite de altura. Os botões de cada linha abrem o painel lateral com o detalhe da
 * homologação e, passando do limite, "Ver todos" abre a lista completa. Sem decisões automáticas e sem dados inventados.
 */
export function MilestonesCard({
  monitoring,
  project,
  access,
  onChanged,
}: {
  monitoring: MonitoringState;
  project: ProjectDetail;
  access: EapAccess;
  onChanged: () => void;
}) {
  const data = useMilestoneData(monitoring, project);
  const { lists, empty, ready, byId } = data;
  const [tab, setTab] = useState<Tab>("todos");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const prefetch = (id: string) => {
    const milestone = byId.get(id);
    if (milestone) {
      void loadHomologation().then((module) => module.prefetchMilestoneHomologation(project.id, milestone, true));
    }
  };
  /** Quantos marcos a prévia do cartão lista; o restante abre no painel. */
  const CARD_PREVIEW = 7;

  /** No cartão compacto, abrir o detalhe de um marco abre o painel lateral já nele. */
  const openInDrawer = (id: string) => {
    setOpenId(id);
    setDrawerOpen(true);
  };

  const rows = (key: Tab, inDrawer: boolean) => {
    const list = lists[key];
    if (list.length === 0) {
      if (!ready) return null;
      return inDrawer ? (
        <DrawerEmpty>{empty[key].description}</DrawerEmpty>
      ) : (
        <SectionEmpty compact icon={Flag} tone="green" title={empty[key].title} description={empty[key].description} />
      );
    }
    return (
      <ul className={cn("flex flex-col", inDrawer ? "gap-3" : "gap-2")}>
        {(inDrawer ? list : list.slice(0, CARD_PREVIEW)).map((entry) => {
          const milestone = byId.get(entry.id);
          return (
            <EntryRow
              key={entry.id}
              entry={entry}
              comfortable={inDrawer}
              expanded={inDrawer && openId === entry.id}
              onToggle={() => (inDrawer ? setOpenId(openId === entry.id ? null : entry.id) : openInDrawer(entry.id))}
              onOpen={() => (inDrawer ? setOpenId(entry.id) : openInDrawer(entry.id))}
              onPrefetch={() => prefetch(entry.id)}
              href={inDrawer ? undefined : `/projetos/${project.id}?aba=eap&marco=${entry.id}`}
            >
              {inDrawer && milestone ? (
                <MilestoneHomologation projectId={project.id} milestone={milestone} access={access} names={data.names} showEvidence onMilestone={() => undefined} onChanged={onChanged} />
              ) : null}
            </EntryRow>
          );
        })}
      </ul>
    );
  };

  const summary = [
    { label: "Pendentes", value: lists.pendentes.length, tone: "warning" as const, icon: ClipboardCheck },
    { label: "Próximos", value: lists.proximos.length, tone: "neutral" as const, icon: CalendarClock },
    { label: "Total", value: lists.todos.length, tone: "info" as const, icon: Flag },
  ];
  const tabLabel = TAB_LABELS.find(([value]) => value === tab)?.[1] ?? "Marcos";
  const tabCount = lists[tab].length;

  return (
    <SectionCard
      title="Marcos e Homologações"
      subtitle="Entregas pendentes, próximas e já decididas"
      icon={Flag}
      tone="green"
      moreLabel={`Ver todos (${tabCount})`}
      expandable={ready && lists.todos.length > 0}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={(next) => {
        setDrawerOpen(next);
        if (!next) setOpenId(null);
      }}
      drawer={{
        title: "Marcos e Homologações",
        description: "Entregas pendentes, próximas e já decididas, com o detalhe da homologação.",
        content: (
          <div className="flex flex-col gap-2.5">
            <DrawerNav
              label="Partes do painel"
              active={tab}
              onSelect={(id) => {
                setTab(id as Tab);
                setOpenId(null);
              }}
              items={TAB_LABELS.map(([value, label]) => ({ id: value, label, icon: Flag, count: lists[value].length }))}
            />
            <div key={tab} role="group" aria-label={tabLabel} className="motion-fade">
              <DrawerCard icon={Flag} title={tabLabel} caption={TAB_CAPTIONS[tab]} aside={<DrawerCount value={lists[tab].length} />}>
                {rows(tab, true)}
              </DrawerCard>
            </div>
          </div>
        ),
      }}
    >
      {monitoring.status === "loading" ? (
        <ListSkeleton />
      ) : monitoring.status === "error" ? (
        <CardMessage>Não foi possível consultar os marcos do projeto.</CardMessage>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3.5">
          {ready ? (
            <ul aria-label="Resumo de marcos" className="grid shrink-0 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-muted/25 dark:border-border dark:bg-muted/20">
              {summary.map((item, index) => {
                const SummaryIcon = item.icon;
                const hot = item.value > 0 && item.tone === "warning";
                return (
                  <li
                    key={item.label}
                    className={cn("flex flex-col gap-1 px-3 py-2.5", index > 0 && "border-l border-border/50 dark:border-border")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("text-lg leading-none font-semibold tabular-nums", hot ? "text-status-attention-ink" : "text-foreground")}>
                        {item.value}
                      </span>
                      <SummaryIcon className={cn("size-3.5 shrink-0", hot ? "text-status-attention-ink" : "text-muted-foreground")} aria-hidden="true" />
                    </div>
                    <span className="text-[11px] text-muted-foreground">{item.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="min-h-0 flex-1">
            <TabsList variant="line" className="w-full justify-start">
              {TAB_LABELS.map(([value, label]) => (
                <TabsTrigger key={value} value={value} className="flex-none gap-1.5 px-2 text-xs">
                  {label}
                  <span className="rounded-full bg-muted px-1.5 py-px text-label font-semibold text-foreground/80">{lists[value].length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            {TAB_LABELS.map(([key]) => (
              <TabsContent key={key} value={key} className="mt-3.5">
                {rows(key, false)}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}
    </SectionCard>
  );
}

const HISTORY_DOT: Record<HistoryTone, string> = {
  accept: "bg-success",
  reject: "bg-destructive",
  adjustments: "bg-warning",
  impediment: "bg-warning",
  cancel: "bg-muted-foreground",
  automatic: "bg-muted-foreground",
  reactivate: "bg-primary",
  progress: "bg-primary",
  delivery: "bg-primary",
  evidence: "bg-primary",
  reschedule: "bg-primary",
  dates: "bg-primary",
  neutral: "bg-primary",
};

/** Linha do tempo discreta de eventos reais do projeto; `clamp` limita a descrição na prévia (o painel mostra tudo). */
function HistoryTimeline({
  entries,
  clamp,
}: {
  entries: HistoryEntry[];
  clamp: boolean;
}) {
  return (
    <ul className="flex flex-col">
      {entries.map((entry) => {
        const description = entry.notes[0]?.text ?? entry.cause;
        return (
          <li
            key={entry.id}
            className="relative pb-4 pl-6 last:pb-0 before:absolute before:top-3 before:bottom-0 before:left-[4px] before:w-px before:bg-border last:before:hidden"
          >
            <span
              className={cn(
                "absolute top-1 left-0 size-2.5 rounded-full ring-4 ring-card",
                HISTORY_DOT[entry.tone],
              )}
              aria-hidden="true"
            />
            <p className="text-xs font-semibold break-words">{entry.title}</p>
            <p className="text-xs text-muted-foreground">
              <span className="font-medium">{entry.kindLabel}</span> ·{" "}
              {entry.actor} · {entry.createdAt}
            </p>
            {description ? (
              <p
                className={cn(
                  "mt-0.5 text-xs break-words whitespace-pre-wrap text-muted-foreground/90",
                  clamp && "line-clamp-2",
                )}
              >
                {description}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Histórico executivo recente: eventos da auditoria do projeto direto no cartão (até o limite de altura); "Ver todos" abre o histórico completo. */
export function ExecutiveHistoryCard({ history }: { history: HistoryState }) {
  const entries = history.status === "ready" ? history.entries : [];
  return (
    <SectionCard
      title="Linha do tempo do projeto"
      subtitle="Decisões e atualizações registradas no projeto"
      icon={History}
      tone="purple"
      moreLabel={`Ver histórico completo (${entries.length})`}
    >
      {history.status === "loading" ? (
        <ListSkeleton />
      ) : history.status === "error" ? (
        <CardMessage>Não foi possível consultar o histórico.</CardMessage>
      ) : entries.length === 0 ? (
        <SectionEmpty
          icon={History}
          tone="purple"
          title="Nenhum evento registrado"
          description="Decisões e atualizações do projeto passam a aparecer aqui assim que forem registradas."
        />
      ) : (
        <HistoryTimeline entries={entries} clamp={false} />
      )}
    </SectionCard>
  );
}
