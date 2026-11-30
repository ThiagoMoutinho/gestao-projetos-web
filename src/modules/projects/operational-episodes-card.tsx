"use client";

import { History, PauseCircle, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { FieldError, useFieldErrors } from "@/components/field-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EditDialogBody, EditDialogContent, EditDialogFooter, EditDialogHeader } from "@/components/ui/edit-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  operationalReasonLabel,
  resolutionOwnerKindLabel,
} from "./operational-reasons";
import { OPERATIONAL_STATE_LABEL, type OperationalState } from "./operational-state";
import { DrawerCard, DrawerCount, DrawerEmpty, DrawerNav } from "./overview-detail-drawer";
import { SectionCard } from "./overview-panel";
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

const STATUS_LABEL: Record<ListOperationalEpisodes200DataItem["status"], string> = {
  SOLICITADA: "Solicitada",
  ATIVA: "Ativa",
  AGUARDANDO_REVISAO: "Aguardando revisão",
  ENCERRADA: "Encerrada",
  REJEITADA: "Rejeitada",
  CANCELADA: "Cancelada",
};

const CARD_PREVIEW = 4;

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

/**
 * Cartão + drawer de pausas e paralisações na Visão Geral.
 */
export function OperationalEpisodesCard({
  projectId,
  permission,
  members = null,
  refreshKey = 0,
  onChanged,
}: {
  projectId: string;
  permission: ProjectPermissionContext;
  members?: ReadonlyArray<ProjectMemberView> | null;
  refreshKey?: number;
  onChanged?: () => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [filter, setFilter] = useState<"all" | "PAUSA" | "PARALISACAO">("all");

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
  const [responsibleCompany, setResponsibleCompany] = useState<string | null>(null);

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
    let active = true;
    getProjectOverview(projectId)
      .then((response) => {
        if (!active || response.status !== 200) return;
        const company = response.data.profile.responsibleCompany.published?.value?.trim() || null;
        setResponsibleCompany(company);
      })
      .catch(() => {
        if (active) setResponsibleCompany(null);
      });
    return () => {
      active = false;
    };
  }, [projectId, refreshKey]);

  const reload = () => {
    setState({ status: "loading" });
    setVersion((value) => value + 1);
    onChanged?.();
  };

  const episodes = state.status === "ready" ? state.episodes : [];
  const operationalState = (state.status === "ready" ? state.operationalState : "NORMAL") as OperationalState;
  const orphan = state.status === "ready" ? state.orphanOperationalState : false;
  const openEpisode = episodes.find(
    (item) => item.status === "SOLICITADA" || item.status === "ATIVA" || item.status === "AGUARDANDO_REVISAO",
  );
  const visible = episodes.filter((item) => filter === "all" || item.kind === filter);
  const preview = visible.slice(0, CARD_PREVIEW);
  const remaining = Math.max(0, visible.length - CARD_PREVIEW);

  const canRequest = canRequestPauseUi(permission) && operationalState === "NORMAL";
  const canParalyze = canRegisterParalysisUi(permission) && operationalState === "NORMAL";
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

  const actions = (
    <div className="flex flex-wrap gap-2">
      {canRequest ? (
        <Button type="button" size="sm" variant="outline" onClick={() => setRequestOpen(true)}>
          Solicitar pausa
        </Button>
      ) : null}
      {canParalyze ? (
        <Button type="button" size="sm" variant="outline" onClick={() => setParalysisOpen(true)}>
          Registrar impedimento
        </Button>
      ) : null}
      {canDecide ? (
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setTarget(openEpisode!);
            setDecideOpen(true);
          }}
        >
          Decidir pausa
        </Button>
      ) : null}
      {canExtend ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setTarget(openEpisode!);
            setExtendOpen(true);
          }}
        >
          Prorrogar
        </Button>
      ) : null}
      {canResume ? (
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setTarget(openEpisode!);
            setResumeOpen(true);
          }}
        >
          Retomar
        </Button>
      ) : null}
      {canEscalate ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setTarget(openEpisode!);
            setEscalateOpen(true);
          }}
        >
          Escalar
        </Button>
      ) : null}
      {canResolve ? (
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setTarget(openEpisode!);
            setResolveOpen(true);
          }}
        >
          Encerrar paralisação
        </Button>
      ) : null}
      {canRestoreOrphan ? (
        <Button type="button" size="sm" onClick={() => setRestoreOpen(true)}>
          {operationalState === "PAUSADO" ? "Retomar" : "Encerrar paralisação"}
        </Button>
      ) : null}
    </div>
  );

  return (
    <>
      <SectionCard
        icon={History}
        title="Pausa e paralisação"
        subtitle="Episódios operacionais com revisão, aprovações e evidências"
        tone="purple"
        expandable={visible.length > 0}
        moreLabel={remaining > 0 ? `Mostrar mais ${remaining}` : `Ver histórico (${episodes.length})`}
        action={<Badge variant="secondary">{OPERATIONAL_STATE_LABEL[operationalState]}</Badge>}
        footer={actions}
        drawer={
          episodes.length > 0
            ? {
                title: "Pausa e paralisação",
                description: "Histórico de episódios, decisões, datas de revisão e evidências.",
                content: (
                  <OperationalDrawerContent
                    episodes={episodes}
                    members={members}
                    filter={filter}
                    onFilter={setFilter}
                    onAttach={(episode) => {
                      setTarget(episode);
                      setEvidenceOpen(true);
                    }}
                  />
                ),
              }
            : undefined
        }
      >
        {state.status === "loading" ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-12 w-full" />
            ))}
          </div>
        ) : state.status === "error" ? (
          <p className="text-xs text-muted-foreground">Não foi possível carregar os episódios.</p>
        ) : preview.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {orphan
              ? operationalState === "PAUSADO"
                ? "Este projeto está pausado. Use Retomar para voltar à execução."
                : "Este projeto está paralisado. Use Encerrar paralisação para voltar à execução."
              : "Nenhuma pausa ou paralisação registrada."}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border/70 dark:divide-border">
            {preview.map((episode) => (
              <EpisodeRow key={episode.id} episode={episode} members={members} />
            ))}
          </ul>
        )}
      </SectionCard>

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
  return (
    <li className="flex gap-3 py-2.5">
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
          <p className="text-sm font-semibold text-foreground">
            {kindLabel} · {operationalReasonLabel(episode.reasonCode, (episode as { reasonLabel?: string | null }).reasonLabel)}
          </p>
          <Badge variant="outline" className="text-[10px]">
            {STATUS_LABEL[episode.status]}
          </Badge>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{episode.justification}</p>
        {owner || ownerKind ? (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Responsável{ownerKind ? ` (${ownerKind})` : ""}: {owner ?? "—"}
          </p>
        ) : null}
        <p className="mt-1 text-[11px] text-muted-foreground">
          Início {shortDate(episode.actualStartAt ?? episode.plannedStartAt)} ·{" "}
          {episode.kind === "PARALISACAO" ? "Previsão" : "Retomada"} {shortDate(episode.plannedResumeAt)} · Revisão{" "}
          {shortDate(episode.reviewAt)} · Duração {durationLabel(episode)}
          {episode.frozenDelayDaysSnapshot != null ? ` · Atraso congelado ${episode.frozenDelayDaysSnapshot}d` : ""}
          {episode.reviewDue ? " · Revisão vencida" : ""}
        </p>
      </div>
    </li>
  );
}

function OperationalDrawerContent({
  episodes,
  members,
  filter,
  onFilter,
  onAttach,
}: {
  episodes: ListOperationalEpisodes200DataItem[];
  members: ReadonlyArray<ProjectMemberView> | null;
  filter: "all" | "PAUSA" | "PARALISACAO";
  onFilter: (value: "all" | "PAUSA" | "PARALISACAO") => void;
  onAttach: (episode: ListOperationalEpisodes200DataItem) => void;
}) {
  const pauseCount = episodes.filter((item) => item.kind === "PAUSA").length;
  const paralysisCount = episodes.filter((item) => item.kind === "PARALISACAO").length;
  const visible = episodes.filter((item) => filter === "all" || item.kind === filter);

  return (
    <div className="flex flex-col gap-5">
      <DrawerNav
        label="Filtrar episódios"
        active={filter}
        onSelect={(id) => onFilter(id as "all" | "PAUSA" | "PARALISACAO")}
        items={[
          { id: "all", label: "Todos", icon: History, count: episodes.length },
          { id: "PAUSA", label: "Pausas", icon: PauseCircle, count: pauseCount },
          { id: "PARALISACAO", label: "Impedimentos", icon: ShieldAlert, count: paralysisCount },
        ]}
      />

      <DrawerCard icon={History} title="Episódios" aside={<DrawerCount value={visible.length} />} className="p-6">
        {visible.length === 0 ? (
          <DrawerEmpty>Nenhum episódio neste filtro.</DrawerEmpty>
        ) : (
          <ul className="flex flex-col divide-y divide-border/70 dark:divide-border">
            {visible.map((episode) => (
              <li key={episode.id} className="py-4">
                <EpisodeRow episode={episode} members={members} />
                <div className="mt-2 flex flex-wrap gap-2 pl-11">
                  <Button type="button" size="sm" variant="outline" onClick={() => onAttach(episode)}>
                    Anexar evidência
                  </Button>
                  {episode.decisionNote ? (
                    <span className="text-[11px] text-muted-foreground">Decisão: {episode.decisionNote}</span>
                  ) : null}
                  {episode.resolutionNote ? (
                    <span className="text-[11px] text-muted-foreground">Resolução: {episode.resolutionNote}</span>
                  ) : null}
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
          icon={History}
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
