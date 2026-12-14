"use client";

import { AlertCircle, CalendarDays, Flag, ListChecks, Network } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getScheduleMonitoring } from "@/lib/api/generated/cronograma/cronograma";
import type { GetScheduleMonitoring200 } from "@/lib/api/generated/model/getScheduleMonitoring200";
import { cn } from "@/lib/utils";

import { canCloseProject, type EapAccess } from "./eap-access";
import { formatCivilDate } from "./eap-date-field";
import { ExecutiveSummaryCard } from "./executive-summary";
import { DeliveriesConformityOverviewCard } from "./deliveries-conformity-overview-card";
import { MilestonesCard } from "./overview-cards";
import { ProjectTimelineCard } from "./project-timeline-card";
import { OVERVIEW_CARD } from "./overview-panel";
import { projectProgress } from "./eap-progress";
import { civilDateInput, type ProjectDetail } from "./eap-present";
import { DEADLINE_TONE_CLASS, deadlineIndicator, type DeadlineIndicator } from "./deadline-situation";
import { EapStatusBadge } from "./eap-status-badge";
import { nextDeliveryFrom } from "./project-portfolio";
import { ProjectClosure } from "./project-closure";
import { baselineDeviation, consolidateSchedule } from "./planning-panel";
import { OverviewActionsSlotContext } from "./overview-widgets";
import { ProjectOverviewSections } from "./project-institutional";
import { OperationalEpisodesCard } from "./operational-episodes-card";
import { projectStatusKind, projectStatusLabel } from "./project-status";

type Monitoring = { status: "loading" } | { status: "ready"; data: GetScheduleMonitoring200 } | { status: "error" };

function shortDate(value: string | null) {
  const input = civilDateInput(value);
  if (!input) {
    return "Sem data";
  }
  const [year, month, day] = input.split("-");
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${day} ${months[Number(month) - 1]} ${year}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "P";
  }
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts[parts.length - 1][0]}`).toUpperCase();
}

/** Visão Geral do projeto: indicadores e painéis montados com os dados reais da API (sem valores de exemplo). */
export function ProjectOverview({
  project,
  access,
  onOpenEap,
}: {
  project: ProjectDetail;
  access: EapAccess;
  onOpenEap: () => void;
}) {
  const [monitoring, setMonitoring] = useState<Monitoring>({ status: "loading" });
  const router = useRouter();
  /** Muda depois de uma decisão de homologação para recarregar prazos, entregas e histórico. */
  const [refresh, setRefresh] = useState(0);
  // Ponto do cabeçalho onde o botão Personalizar layout (da grade de cartões) é exibido, ao lado de Acessar EAP.
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);
  // Menu "Operação" (pausa / impedimento / histórico), preenchido pelo painel contextual.
  const [operationalSlot, setOperationalSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    getScheduleMonitoring(project.id)
      .then((response) => {
        if (active) {
          setMonitoring(response.status === 200 ? { status: "ready", data: response.data } : { status: "error" });
        }
      })
      .catch(() => active && setMonitoring({ status: "error" }));
    return () => {
      active = false;
    };
  }, [project.id, refresh]);

  const data = monitoring.status === "ready" ? monitoring.data : null;
  const closed = project.status === "CONCLUIDO";
  // Saúde operacional calculada pela API. O status do ciclo de vida do projeto NÃO substitui essa classificação: sem os dados, não há situação.
  const status = data?.situation.status ?? null;
  const progress = project.phases ? projectProgress(project.phases) : ({ kind: "unavailable" } as const);
  const progressPercent = progress.kind === "value" ? Math.round(progress.basisPoints / 100) : null;
  const managers =
    project.managers === null ? "Indisponível" : project.managers.length === 0 ? "Não informado" : project.managers.join(", ");
  const suppliers = project.members
    ? [...new Set(project.members.filter((member) => member.role === "FORNECEDOR").map((member) => member.name))]
    : null;
  const impediments = (project.phases ?? []).reduce((total, phase) => total + (phase.tasks?.filter((task) => task.hasImpediment).length ?? 0), 0);
  // Situação do prazo: somente o que a API calculou (`deadlineSituation`), a mesma do selo do Planejamento.
  const deadline = deadlineIndicator(monitoring);
  // Mesma referência do Planejamento: prazo consolidado da EAP quando as datas do projeto não foram gravadas.
  const consolidated = consolidateSchedule(data?.items ?? []);
  const currentEnd = consolidated.current.end ?? civilDateInput(project.schedule.plannedEndAt);
  const baselineEnd = consolidated.baseline.end ?? civilDateInput(project.schedule.baselineEndAt);
  const deviationDays = consolidated.baseline.end && consolidated.current.end ? baselineDeviation(consolidated) : null;
  const nextDelivery = data ? nextDeliveryFrom(data.items) : null;
  const reference = project.glpiTicketId ? `GLPI ${project.glpiTicketId}` : null;

  return (
    <OverviewActionsSlotContext.Provider value={actionsSlot}>
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
            aria-hidden="true"
          >
            {initials(project.name)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl leading-[1.25] font-semibold tracking-[-0.025em] text-foreground">{project.name}</h1>
            <p className="mt-1 truncate text-[11.5px] text-muted-foreground">
              {[reference, `Responsável: ${project.ownerName}`, project.managers && project.managers.length > 0 ? `Gestor: ${managers}` : null].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status ? (
            <EapStatusBadge kind={projectStatusKind(status)} label={projectStatusLabel(status)} />
          ) : monitoring.status === "loading" ? (
            <Skeleton className="h-6 w-24 rounded-full motion-reduce:animate-none" role="status" aria-label="Carregando a situação do projeto" />
          ) : (
            <Badge variant="outline">Situação indisponível</Badge>
          )}
          <ProjectClosure
            projectId={project.id}
            closed={closed}
            canClose={canCloseProject(access)}
            readyForClosure={data?.situation.readyForClosure ?? false}
          />
          <Button type="button" size="sm" className="gap-1.5" onClick={onOpenEap}>
            <Network aria-hidden="true" />
            Acessar EAP
          </Button>
          <span ref={setOperationalSlot} className="contents" />
          <span ref={setActionsSlot} className="contents" />
        </div>
      </header>

      <ProjectOverviewSections
        indicators={
          // Container query: as 4 colunas dependem da largura útil (viewport menos sidebar), não da janela.
          <div className="@container">
          <div className="grid gap-3 sm:grid-cols-2 @[66rem]:grid-cols-4">
            <Indicator icon={ListChecks} tone="primary" label="Situação e progresso">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-bold text-foreground dark:text-foreground">{progressPercent === null ? "Indisponível" : `${progressPercent}%`}</p>
                {status ? <EapStatusBadge kind={projectStatusKind(status)} label={projectStatusLabel(status)} /> : null}
              </div>
              <Progress
                value={progressPercent ?? 0}
                aria-label="Progresso consolidado do projeto"
                className="mt-1 **:data-[slot=progress-track]:h-1.5"
              />
              {data && data.situation.delayDays > 0 ? (
                <p className="text-xs text-muted-foreground">Maior atraso: {data.situation.delayDays} {data.situation.delayDays === 1 ? "dia" : "dias"}</p>
              ) : null}
            </Indicator>
            <Indicator icon={CalendarDays} tone="amber" label="Prazo vigente">
              {currentEnd ? (
                <>
                  <p className="text-[15px] font-bold text-foreground dark:text-foreground">{formatCivilDate(currentEnd)}</p>
                  <DeadlineStatus indicator={deadline} />
                  {baselineEnd ? (
                    <p className="text-xs text-muted-foreground">
                      Linha de base {formatCivilDate(baselineEnd)}
                      {deviationDays !== null ? ` · ${deviationDays === 0 ? "sem desvio" : `${deviationDays > 0 ? "+" : "−"}${Math.abs(deviationDays)} ${Math.abs(deviationDays) === 1 ? "dia" : "dias"}`}` : ""}
                    </p>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="text-[15px] font-bold text-foreground dark:text-foreground text-muted-foreground">Prazo não definido</p>
                  <DeadlineStatus indicator={deadline} />
                </>
              )}
            </Indicator>
            <Indicator icon={AlertCircle} tone="purple" label="Pendências">
              {data ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <PendingChip count={data.situation.delayedItems} one="item em atraso" many="itens em atraso" alert />
                    <PendingChip count={data.homologation.awaiting} one="homologação" many="homologações" />
                    <PendingChip count={impediments} one="impedimento" many="impedimentos" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {data.reschedules.total} {data.reschedules.total === 1 ? "reprogramação registrada" : "reprogramações registradas"}
                  </p>
                </>
              ) : monitoring.status === "loading" ? (
                <Skeleton className="h-4 w-32" />
              ) : (
                <p className="text-[15px] font-bold text-muted-foreground">Indisponível</p>
              )}
            </Indicator>
            <Indicator icon={Flag} tone="green" label="Próxima entrega">
              {monitoring.status === "loading" ? (
                <Skeleton className="h-4 w-32" />
              ) : nextDelivery ? (
                <>
                  <p className="truncate text-[15px] font-bold text-foreground dark:text-foreground">{nextDelivery.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {shortDate(nextDelivery.plannedAt)}
                    {nextDelivery.overdue ? " · atrasada" : ""}
                  </p>
                </>
              ) : (
                <p className="text-[15px] font-bold text-foreground dark:text-foreground text-muted-foreground">
                  {monitoring.status === "error" ? "Indisponível" : "Nenhuma pendente"}
                </p>
              )}
            </Indicator>
          </div>
          </div>
        }
        projectId={project.id}
        userId={access.userId}
        canRegisterEvidence={access.canRegisterEvidence}
        evidenceOrigins={evidenceOrigins(project)}
        milestones={(project.phases ?? []).flatMap((phase) =>
          (phase.milestones ?? []).map((milestone) => ({ value: milestone.id, label: `${milestone.title} · ${phase.name}` })),
        )}
        status={status}
        monitoring={monitoring}
        impediments={impediments}
        onOpenEap={onOpenEap}
        planning={{
          schedule: project.schedule,
          members: project.members,
          access,
          closed,
          onScheduleSaved: () => setRefresh((value) => value + 1),
        }}
        cards={{
          marcos: (
            <MilestonesCard
              monitoring={monitoring}
              project={project}
              access={access}
              onChanged={() => {
                setRefresh((value) => value + 1);
                router.refresh();
              }}
            />
          ),
          historico: <ProjectTimelineCard project={project} refreshKey={refresh} />,
          operacao: (
            <OperationalEpisodesCard
              projectId={project.id}
              permission={{
                userId: access.userId,
                globalRole: access.globalRole,
                ownerId: project.ownerId,
                memberRoles: project.memberRoles,
              }}
              members={project.members}
              refreshKey={refresh}
              headerSlot={operationalSlot}
              onChanged={() => {
                setRefresh((value) => value + 1);
                router.refresh();
              }}
            />
          ),
          resumo: <ExecutiveSummaryCard projectId={project.id} ownerName={project.ownerName} suppliers={suppliers} updatedAt={project.updatedAt} refreshKey={project.updatedAt} />,
          conformidade: <DeliveriesConformityOverviewCard projectId={project.id} />,
        }}
      />
    </div>
    </OverviewActionsSlotContext.Provider>
  );
}

/** Linha de situação do prazo do indicador "Prazo vigente": carregando, indisponível ou o selo calculado pela API. */
function DeadlineStatus({ indicator }: { indicator: DeadlineIndicator }) {
  if (indicator.kind === "hidden") {
    return null;
  }
  if (indicator.kind === "loading") {
    return <Skeleton role="status" aria-label="Carregando a situação do prazo" className="mt-0.5 h-4 w-28 rounded-full motion-reduce:animate-none" />;
  }
  if (indicator.kind === "unavailable") {
    return <span className={cn("w-fit rounded-full px-2 py-0.5 text-[10px] font-medium", DEADLINE_TONE_CLASS.neutral)}>Situação do prazo indisponível</span>;
  }
  return (
    <span title={indicator.badge.hint} className={cn("w-fit rounded-full px-2 py-0.5 text-[10px] font-medium", DEADLINE_TONE_CLASS[indicator.badge.tone])}>
      {indicator.badge.label}
    </span>
  );
}

const INDICATOR_TONE = {
  primary: "bg-primary/12 text-primary ring-primary/25",
  purple: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
  amber: "bg-warning/20 text-warning-foreground ring-warning/35",
  green: "bg-success/15 text-success-foreground ring-success/30",
} as const;

function Indicator({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: typeof Flag;
  tone: keyof typeof INDICATOR_TONE;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn(OVERVIEW_CARD, "min-h-[104px] flex-row items-center gap-3.5 px-4 py-4")}>
      <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", INDICATOR_TONE[tone])} aria-hidden="true">
        <Icon className="size-5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        {children}
      </div>
    </Card>
  );
}

/** Nome do item da EAP por id (fase, tarefa e marco), para a evidência indicar a que item está vinculada. */
function evidenceOrigins(project: ProjectDetail): Record<string, string> {
  const origins: Record<string, string> = {};
  for (const phase of project.phases ?? []) {
    origins[phase.id] = `Fase: ${phase.name}`;
    for (const task of phase.tasks ?? []) {
      origins[task.id] = `Tarefa: ${task.title} (${phase.name})`;
    }
    for (const milestone of phase.milestones ?? []) {
      origins[milestone.id] = `Marco: ${milestone.title} (${phase.name})`;
    }
  }
  return origins;
}

function PendingChip({ count, one, many, alert = false }: { count: number; one: string; many: string; alert?: boolean }) {
  if (count === 0) return null;
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", alert ? "bg-status-critical-soft text-status-critical-ink" : "bg-warning/20 text-warning-foreground")}>
      {count} {count === 1 ? one : many}
    </span>
  );
}
