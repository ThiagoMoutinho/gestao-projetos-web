"use client";

import { CalendarClock, ChevronDown, History, PauseCircle, ShieldAlert, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { FieldError, useFieldErrors } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditDialogBody, EditDialogContent, EditDialogFooter, EditDialogHeader } from "@/components/ui/edit-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createEapEvidence } from "@/lib/api/generated/eap/eap";
import { getProjectOverview } from "@/lib/api/generated/visão-institucional/visão-institucional";
import {
  listOperationalEpisodes,
  type ListOperationalEpisodes200DataItem,
  type ListOperationalEpisodes200OperationalState,
} from "@/lib/api/operational";
import { notifySuccess, reportFailure } from "@/lib/feedback";
import { cn } from "@/lib/utils";

import { civilDateInput, type ProjectMemberView } from "./eap-present";
import { evidenceDraftChecks, evidencePayload, type EvidenceDraftField } from "./evidence-kinds";
import {
  DecidePauseDialog,
  EscalatePauseDialog,
  ExtendPauseDialog,
  RegisterParalysisDialog,
  RequestPauseDialog,
  ResolveParalysisDialog,
  RestoreOrphanOperationalDialog,
  ResumePauseDialog,
} from "./operational-dialogs";
import {
  canApprovePauseUi,
  canExtendPauseUi,
  canRegisterParalysisUi,
  canRequestPauseUi,
  canResolveParalysisUi,
  canResumePauseUi,
} from "./operational-permissions";
import { operationalReasonLabel, resolutionOwnerKindLabel } from "./operational-reasons";
import type { OperationalState } from "./operational-state";
import { DrawerCard, DrawerCount, DrawerEmpty, DrawerNav, OverviewDetailDrawer } from "./overview-detail-drawer";
import { SECTION_TONE } from "./overview-panel";
import type { ProjectPermissionContext } from "./project-permissions";

type State =
  | { status: "loading" }
  | {
      status: "ready";
      episodes: ListOperationalEpisodes200DataItem[];
      operationalState: ListOperationalEpisodes200OperationalState;
      orphanOperationalState: boolean;
    }
  | { status: "error" };

type EpisodeFilter = "all" | "PAUSA" | "PARALISACAO";

const STATUS_LABEL: Record<ListOperationalEpisodes200DataItem["status"], string> = {
  SOLICITADA: "Solicitada",
  ATIVA: "Ativa",
  AGUARDANDO_REVISAO: "Aguardando revisão",
  ENCERRADA: "Encerrada",
  REJEITADA: "Rejeitada",
  CANCELADA: "Cancelada",
};

const STATUS_TONE: Record<ListOperationalEpisodes200DataItem["status"], string> = {
  SOLICITADA: "bg-status-validation-soft text-status-validation-ink ring-status-validation/25",
  ATIVA: "bg-status-attention-soft text-status-attention-ink ring-status-attention/30",
  AGUARDANDO_REVISAO: "bg-warning/20 text-warning-foreground ring-warning/35",
  ENCERRADA: "bg-success/15 text-success-foreground ring-success/25",
  REJEITADA: "bg-muted text-muted-foreground ring-border",
  CANCELADA: "bg-muted text-muted-foreground ring-border",
};

function shortDate(value: string | null) {
  const input = civilDateInput(value);
  if (!input) return "—";
  const [year, month, day] = input.split("-");
  return `${day}/${month}/${year}`;
}

function durationLabel(episode: ListOperationalEpisodes200DataItem) {
  if (episode.frozenDurationDays != null) return `${episode.frozenDurationDays} dia(s)`;
  if (!episode.actualStartAt) return "—";
  const start = new Date(episode.actualStartAt).getTime();
  const end = episode.actualEndAt ? new Date(episode.actualEndAt).getTime() : Date.now();
  const days = Math.max(0, Math.ceil((end - start) / (24 * 60 * 60 * 1000)));
  return `${days} dia(s)`;
}

function episodeReasonLabel(episode: ListOperationalEpisodes200DataItem) {
  const snapshot = (episode as { reasonLabel?: string | null }).reasonLabel;
  return operationalReasonLabel(episode.reasonCode, snapshot);
}

function isOpenStatus(status: ListOperationalEpisodes200DataItem["status"]) {
  return status === "SOLICITADA" || status === "ATIVA" || status === "AGUARDANDO_REVISAO";
}

/**
 * Acesso a pausa e paralisação na Visão Geral via menu do cabeçalho.
 * Fluxos, histórico e permissões permanecem; sem cartão intermediário no quadro.
 */
export function OperationalEpisodesCard({
  projectId,
  permission,
  members = null,
  refreshKey = 0,
  onChanged,
  headerSlot = null,
}: {
  projectId: string;
  permission: ProjectPermissionContext;
  members?: ReadonlyArray<ProjectMemberView> | null;
  refreshKey?: number;
  onChanged?: () => void;
  /** Slot do cabeçalho do projeto para o menu de ações operacionais. */
  headerSlot?: HTMLElement | null;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [paralysisOpen, setParalysisOpen] = useState(false);
  const [decideOpen, setDecideOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [target, setTarget] = useState<ListOperationalEpisodes200DataItem | null>(null);
  /** Só necessário no diálogo de paralisação; carregado sob demanda para não duplicar `getProjectOverview` na montagem. */
  const [responsibleCompany, setResponsibleCompany] = useState<string | null>(null);
  const [companyStatus, setCompanyStatus] = useState<"idle" | "loading" | "ready">("idle");

  useEffect(() => {
    let active = true;
    listOperationalEpisodes(projectId)
      .then((response) => {
        if (!active) return;
        if (response.status === 200) {
          setState({
            status: "ready",
            episodes: response.data.data,
            operationalState: response.data.operationalState,
            orphanOperationalState: response.data.orphanOperationalState,
          });
        } else {
          setState({ status: "error" });
        }
      })
      .catch(() => active && setState({ status: "error" }));
    return () => {
      active = false;
    };
  }, [projectId, version, refreshKey]);

  useEffect(() => {
    setCompanyStatus("idle");
    setResponsibleCompany(null);
  }, [projectId, refreshKey]);

  useEffect(() => {
    if (!paralysisOpen || companyStatus !== "idle") {
      return;
    }
    let active = true;
    setCompanyStatus("loading");
    getProjectOverview(projectId)
      .then((response) => {
        if (!active) return;
        const company =
          response.status === 200 ? response.data.profile.responsibleCompany.published?.value?.trim() || null : null;
        setResponsibleCompany(company);
        setCompanyStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setResponsibleCompany(null);
        setCompanyStatus("ready");
      });
    return () => {
      active = false;
    };
  }, [paralysisOpen, companyStatus, projectId]);

  const reload = () => {
    setState({ status: "loading" });
    setVersion((value) => value + 1);
    onChanged?.();
  };

  const episodes = state.status === "ready" ? state.episodes : [];
  const operationalState = (state.status === "ready" ? state.operationalState : "NORMAL") as OperationalState;
  const orphan = state.status === "ready" ? state.orphanOperationalState : false;
  const openEpisode = episodes.find((item) => isOpenStatus(item.status)) ?? null;
  const hasHistory = episodes.length > 0;

  const canRequest = canRequestPauseUi(permission) && operationalState === "NORMAL" && !openEpisode;
  const canParalyze = canRegisterParalysisUi(permission) && operationalState === "NORMAL" && !openEpisode;
  const canDecide =
    openEpisode?.kind === "PAUSA" &&
    openEpisode.status === "SOLICITADA" &&
    canApprovePauseUi(permission) &&
    openEpisode.requestedBy !== permission.userId;
  const canExtend =
    openEpisode?.kind === "PAUSA" &&
    (openEpisode.status === "ATIVA" || openEpisode.status === "AGUARDANDO_REVISAO") &&
    canExtendPauseUi(permission);
  const canResume =
    openEpisode?.kind === "PAUSA" &&
    (openEpisode.status === "ATIVA" || openEpisode.status === "AGUARDANDO_REVISAO") &&
    canResumePauseUi(permission);
  const canEscalate =
    openEpisode?.kind === "PAUSA" &&
    (openEpisode.status === "ATIVA" || openEpisode.status === "AGUARDANDO_REVISAO") &&
    canApprovePauseUi(permission);
  const canResolve =
    openEpisode?.kind === "PARALISACAO" && openEpisode.status === "ATIVA" && canResolveParalysisUi(permission);
  const canRestoreOrphan =
    orphan &&
    ((operationalState === "PAUSADO" && canResumePauseUi(permission)) ||
      (operationalState === "PARALISADO" && canResolveParalysisUi(permission)));
  const canAttach = Boolean(openEpisode);

  const hasMenuActions =
    canRequest ||
    canParalyze ||
    canDecide ||
    canExtend ||
    canResume ||
    canEscalate ||
    canResolve ||
    canRestoreOrphan ||
    canAttach ||
    hasHistory;

  const menu = (
    <OperationalActionsMenu
      canRequest={canRequest}
      canParalyze={canParalyze}
      canDecide={canDecide}
      canExtend={canExtend}
      canResume={canResume}
      canEscalate={canEscalate}
      canResolve={canResolve}
      canRestoreOrphan={canRestoreOrphan}
      restoreLabel={operationalState === "PAUSADO" ? "Retomar" : "Encerrar paralisação"}
      canAttach={canAttach}
      hasHistory={hasHistory}
      onRequest={() => setRequestOpen(true)}
      onParalyze={() => setParalysisOpen(true)}
      onDecide={() => {
        setTarget(openEpisode);
        setDecideOpen(true);
      }}
      onExtend={() => {
        setTarget(openEpisode);
        setExtendOpen(true);
      }}
      onResume={() => {
        setTarget(openEpisode);
        setResumeOpen(true);
      }}
      onEscalate={() => {
        setTarget(openEpisode);
        setEscalateOpen(true);
      }}
      onResolve={() => {
        setTarget(openEpisode);
        setResolveOpen(true);
      }}
      onRestore={() => setRestoreOpen(true)}
      onAttach={() => {
        if (!openEpisode) return;
        setTarget(openEpisode);
        setEvidenceOpen(true);
      }}
      onHistory={() => setHistoryOpen(true)}
    />
  );

  const headerMenu = headerSlot && state.status === "ready" && hasMenuActions ? createPortal(menu, headerSlot) : null;

  return (
    <>
      {headerMenu}

      {hasHistory ? (
        <OverviewDetailDrawer
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          title="Histórico operacional"
          description="Episódios de pausa e paralisação, decisões, revisões e evidências."
          icon={PauseCircle}
          iconClassName={SECTION_TONE.purple}
        >
          <OperationalDrawerContent
            episodes={episodes}
            members={members}
            onAttach={(episode) => {
              setTarget(episode);
              setEvidenceOpen(true);
            }}
          />
        </OverviewDetailDrawer>
      ) : null}

      <RequestPauseDialog projectId={projectId} open={requestOpen} onOpenChange={setRequestOpen} onDone={reload} />
      <RegisterParalysisDialog
        projectId={projectId}
        open={paralysisOpen}
        onOpenChange={setParalysisOpen}
        onDone={reload}
        members={members}
        responsibleCompany={responsibleCompany}
      />
      <DecidePauseDialog projectId={projectId} episode={target} open={decideOpen} onOpenChange={setDecideOpen} onDone={reload} />
      <ExtendPauseDialog projectId={projectId} episode={target} open={extendOpen} onOpenChange={setExtendOpen} onDone={reload} />
      <ResumePauseDialog projectId={projectId} episode={target} open={resumeOpen} onOpenChange={setResumeOpen} onDone={reload} />
      <EscalatePauseDialog projectId={projectId} episode={target} open={escalateOpen} onOpenChange={setEscalateOpen} onDone={reload} />
      <ResolveParalysisDialog projectId={projectId} episode={target} open={resolveOpen} onOpenChange={setResolveOpen} onDone={reload} />
      {operationalState === "PAUSADO" || operationalState === "PARALISADO" ? (
        <RestoreOrphanOperationalDialog
          projectId={projectId}
          open={restoreOpen}
          onOpenChange={setRestoreOpen}
          onDone={reload}
          kind={operationalState}
        />
      ) : null}
      <EpisodeEvidenceDialog
        projectId={projectId}
        episode={target}
        open={evidenceOpen}
        onOpenChange={setEvidenceOpen}
        onDone={reload}
      />
    </>
  );
}

function OperationalActionsMenu({
  canRequest,
  canParalyze,
  canDecide,
  canExtend,
  canResume,
  canEscalate,
  canResolve,
  canRestoreOrphan,
  restoreLabel,
  canAttach,
  hasHistory,
  onRequest,
  onParalyze,
  onDecide,
  onExtend,
  onResume,
  onEscalate,
  onResolve,
  onRestore,
  onAttach,
  onHistory,
}: {
  canRequest: boolean;
  canParalyze: boolean;
  canDecide: boolean;
  canExtend: boolean;
  canResume: boolean;
  canEscalate: boolean;
  canResolve: boolean;
  canRestoreOrphan: boolean;
  restoreLabel: string;
  canAttach: boolean;
  hasHistory: boolean;
  onRequest: () => void;
  onParalyze: () => void;
  onDecide: () => void;
  onExtend: () => void;
  onResume: () => void;
  onEscalate: () => void;
  onResolve: () => void;
  onRestore: () => void;
  onAttach: () => void;
  onHistory: () => void;
}) {
  const episodeActions = canDecide || canExtend || canResume || canEscalate || canResolve || canRestoreOrphan || canAttach;
  const createActions = canRequest || canParalyze;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" size="sm" variant="secondary" className="gap-1.5" aria-label="Ações de pausa e paralisação" />}
      >
        <PauseCircle aria-hidden="true" className="size-3.5" />
        Operação
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-xl p-1.5 shadow-lg">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 pt-1.5 pb-2 text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
            Pausa e paralisação
          </DropdownMenuLabel>
          {canRequest ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onRequest}>
              <PauseCircle className="size-4 text-primary" aria-hidden="true" />
              Solicitar pausa
            </DropdownMenuItem>
          ) : null}
          {canParalyze ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onParalyze}>
              <ShieldAlert className="size-4 text-status-attention-ink" aria-hidden="true" />
              Registrar impedimento
            </DropdownMenuItem>
          ) : null}
          {canDecide ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onDecide}>
              Decidir pausa
            </DropdownMenuItem>
          ) : null}
          {canResume ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onResume}>
              Retomar
            </DropdownMenuItem>
          ) : null}
          {canResolve ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onResolve}>
              Encerrar paralisação
            </DropdownMenuItem>
          ) : null}
          {canRestoreOrphan ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onRestore}>
              {restoreLabel}
            </DropdownMenuItem>
          ) : null}
          {canExtend ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onExtend}>
              Prorrogar
            </DropdownMenuItem>
          ) : null}
          {canEscalate ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onEscalate}>
              Escalar
            </DropdownMenuItem>
          ) : null}
          {canAttach ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onAttach}>
              Anexar evidência
            </DropdownMenuItem>
          ) : null}
          {(createActions || episodeActions) && hasHistory ? <DropdownMenuSeparator className="my-1.5" /> : null}
          {hasHistory ? (
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium" onClick={onHistory}>
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              Consultar histórico
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function episodeOwnerLabel(episode: ListOperationalEpisodes200DataItem, members: ReadonlyArray<ProjectMemberView> | null) {
  if (episode.resolutionOwnerLabel?.trim()) return episode.resolutionOwnerLabel.trim();
  if (episode.resolutionOwnerId && members) {
    const person = members.find((member) => member.userId === episode.resolutionOwnerId);
    if (person) return person.name;
  }
  return null;
}

function EpisodeRow({
  episode,
  members = null,
}: {
  episode: ListOperationalEpisodes200DataItem;
  members?: ReadonlyArray<ProjectMemberView> | null;
}) {
  const Icon = episode.kind === "PAUSA" ? PauseCircle : ShieldAlert;
  const kindLabel = episode.kind === "PAUSA" ? "Pausa" : "Impedimento";
  const owner = episodeOwnerLabel(episode, members);
  const ownerKind = resolutionOwnerKindLabel(episode.resolutionOwnerKind);
  const reason = episodeReasonLabel(episode);
  const startAt = episode.actualStartAt ?? episode.plannedStartAt;
  const resumeLabel = episode.kind === "PARALISACAO" ? "Previsão" : "Retomada";
  const duration = durationLabel(episode);
  const chips = [
    startAt ? { key: "start", icon: CalendarClock, label: `Início ${shortDate(startAt)}` } : null,
    episode.plannedResumeAt
      ? { key: "resume", icon: Timer, label: `${resumeLabel} ${shortDate(episode.plannedResumeAt)}` }
      : null,
    episode.reviewAt || episode.reviewDue
      ? {
          key: "review",
          icon: History,
          label: `Revisão ${shortDate(episode.reviewAt)}`,
          warn: episode.reviewDue,
        }
      : null,
    duration !== "—" ? { key: "duration", icon: Timer, label: `Duração ${duration}` } : null,
    episode.frozenDelayDaysSnapshot != null
      ? {
          key: "frozen",
          icon: PauseCircle,
          label: `Atraso congelado ${episode.frozenDelayDaysSnapshot}d`,
        }
      : null,
  ].filter((chip): chip is { key: string; icon: typeof CalendarClock; label: string; warn?: boolean } => chip != null);

  return (
    <li className="flex gap-3 py-4">
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset",
          episode.kind === "PAUSA"
            ? "bg-primary/10 text-primary ring-primary/20"
            : "bg-status-attention-soft text-status-attention-ink ring-status-attention/30",
        )}
        aria-hidden="true"
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{kindLabel}</p>
            <p className="text-sm font-semibold text-foreground">{reason}</p>
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset",
              STATUS_TONE[episode.status],
            )}
          >
            {STATUS_LABEL[episode.status]}
          </span>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">{episode.justification}</p>
        {owner || ownerKind ? (
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Responsável{ownerKind ? ` (${ownerKind})` : ""}: <span className="font-medium text-foreground/80">{owner ?? "—"}</span>
          </p>
        ) : null}
        {chips.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                  chip.warn
                    ? "border-status-attention/40 bg-status-attention-soft text-status-attention-ink"
                    : "border-border/70 bg-card/80 text-muted-foreground dark:border-border",
                )}
              >
                <chip.icon className="size-3" aria-hidden="true" />
                {chip.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </li>
  );
}

function OperationalDrawerContent({
  episodes,
  members,
  onAttach,
}: {
  episodes: ListOperationalEpisodes200DataItem[];
  members: ReadonlyArray<ProjectMemberView> | null;
  onAttach: (episode: ListOperationalEpisodes200DataItem) => void;
}) {
  const [filter, setFilter] = useState<EpisodeFilter>("all");
  const pauseCount = episodes.filter((item) => item.kind === "PAUSA").length;
  const paralysisCount = episodes.filter((item) => item.kind === "PARALISACAO").length;
  const visible = episodes.filter((item) => filter === "all" || item.kind === filter);

  return (
    <div className="flex flex-col gap-2.5">
      <DrawerNav
        label="Filtrar episódios"
        active={filter}
        onSelect={(id) => setFilter(id as EpisodeFilter)}
        items={[
          { id: "all", label: "Todos", icon: History, count: episodes.length },
          { id: "PAUSA", label: "Pausas", icon: PauseCircle, count: pauseCount },
          { id: "PARALISACAO", label: "Impedimentos", icon: ShieldAlert, count: paralysisCount },
        ]}
      />

      <DrawerCard icon={PauseCircle} title="Episódios" aside={<DrawerCount value={visible.length} />}>
        {visible.length === 0 ? (
          <DrawerEmpty>Nenhum episódio neste filtro.</DrawerEmpty>
        ) : (
          <ul className="flex flex-col divide-y divide-border/70 dark:divide-border">
            {visible.map((episode) => (
              <li key={episode.id} className="py-1">
                <EpisodeRow episode={episode} members={members} />
                <div className="mt-1 mb-3 flex flex-col gap-2 pl-11">
                  {episode.decisionNote ? (
                    <p className="rounded-lg bg-muted/40 px-2.5 py-1.5 text-[12px] text-muted-foreground">
                      <span className="font-semibold text-foreground/80">Decisão: </span>
                      {episode.decisionNote}
                    </p>
                  ) : null}
                  {episode.resolutionNote ? (
                    <p className="rounded-lg bg-muted/40 px-2.5 py-1.5 text-[12px] text-muted-foreground">
                      <span className="font-semibold text-foreground/80">Resolução: </span>
                      {episode.resolutionNote}
                    </p>
                  ) : null}
                  <div>
                    <Button type="button" size="sm" variant="outline" onClick={() => onAttach(episode)}>
                      Anexar evidência
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DrawerCard>
    </div>
  );
}

function EpisodeEvidenceDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: {
  projectId: string;
  episode: ListOperationalEpisodes200DataItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<EvidenceDraftField>();
  if (!episode) return null;

  function close() {
    if (busy) return;
    setTitle("");
    setUrl("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (!validate(evidenceDraftChecks({ kind: "DOCUMENT", title, url, ticketNumber: "" }))) {
      return;
    }
    setBusy(true);
    try {
      const payload = evidencePayload({ kind: "DOCUMENT", title, url, ticketNumber: "" });
      const response = await createEapEvidence(projectId, {
        ...payload,
        operationalEpisodeId: episode!.id,
      });
      if (response.status !== 201) throw new Error("Falha ao anexar.");
      notifySuccess("Evidência anexada ao episódio.");
      setTitle("");
      setUrl("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível anexar a evidência.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
        else onOpenChange(true);
      }}
    >
      <EditDialogContent className="sm:max-w-[520px]">
        <EditDialogHeader
          icon={PauseCircle}
          title="Anexar evidência"
          details="Informe título e link do documento vinculado ao episódio de pausa ou paralisação."
          onClose={close}
          closeDisabled={busy}
        />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EditDialogBody className="gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-foreground/80">Título *</span>
              <Input
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clear("title");
                }}
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={errors.title ? "episode-evidence-title-error" : undefined}
                className="h-10 text-xs"
              />
              <FieldError id="episode-evidence-title-error" message={errors.title} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-foreground/80">Link *</span>
              <Textarea
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  clear("url");
                }}
                aria-invalid={errors.url ? true : undefined}
                aria-describedby={errors.url ? "episode-evidence-url-error" : undefined}
                className="min-h-16 text-xs"
              />
              <FieldError id="episode-evidence-url-error" message={errors.url} />
            </label>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Anexando…" : "Anexar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}
