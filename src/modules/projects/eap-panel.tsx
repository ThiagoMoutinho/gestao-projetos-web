"use client";

import { AlertTriangle, Ban, CalendarIcon, Check, ChevronRight, Clock, Info, Lock, Plus, RotateCcw } from "lucide-react";
import { Suspense, use, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";

import { FieldError, useFieldErrors } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { controlTransitionClassName } from "@/components/ui/control-motion";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { OptionCombobox, OptionMultiCombobox } from "@/components/option-combobox";
import { ApiError } from "@/lib/api/fetcher";
import { notifySuccess, reportFailure, showAlert } from "@/lib/feedback";
import {
  cancelEapTask,
  createEapEvidence,
  reactivateEapTask,
  registerEapTaskImpediment,
  resolveEapTaskImpediment,
  updateEapMilestone,
  updateEapPhase,
  updateEapTask,
  updateEapTaskImpediment,
  updateEapTaskProgress,
} from "@/lib/api/generated/eap/eap";

import {
  canEditItem,
  canRegisterEvidenceOn,
  canUpdateTaskProgress,
  type EapAccess,
} from "./eap-access";
import { DateField, dateControlClass as editControlClass } from "./eap-date-field";
import { actualDatesProblem, correctsActualDate } from "./eap-deadline";
import { MilestoneDecisionFeedback } from "./eap-decision-feedback";
import { evidenceRequest, forgetEvidences, type EvidenceParent, type EvidenceState } from "./eap-evidence-cache";
import { EvidenceFormFields, EvidenceKindIcon, type EvidenceFieldUi } from "./evidence-form";
import {
  EMPTY_EVIDENCE_DRAFT,
  evidenceActionLabel,
  evidenceDisplayTitle,
  evidenceDraftChecks,
  evidenceKindLabel,
  evidencePayload,
  type EvidenceDraft,
  type EvidenceDraftField,
  type EvidenceKind,
} from "./evidence-kinds";
import { EapHistory } from "./eap-history";
import { MilestoneFlow } from "./eap-milestone-flow";
import { MilestoneHomologation } from "./eap-milestone-homologation";
import { forgetImpediment, impedimentRequest, type ImpedimentState } from "./eap-impediment-cache";
import { cancelTone, impedimentTone } from "./eap-tones";
import { basisToPercent, formatBasis, phaseProgress, progressLabel } from "./eap-progress";
import { Reveal } from "./eap-reveal";
import { EapStatusBadge, milestoneStatusKind, phaseStatusKind, taskStatusKind, type EapStatusKind } from "./eap-status-badge";
import { EapContextStrip, EapSection } from "./eap-ui";
import {
  civilDateInput,
  civilDateToIso,
  presentMilestone,
  presentPhase,
  presentTask,
  type ProjectMilestoneView,
  type ProjectPhaseView,
  type ProjectTaskView,
} from "./eap-present";
import { DEFAULT_PRIORITY, PRIORITY_OPTIONS, priorityLabel, type TaskPriority } from "./eap-priority";
import type { EapSelection } from "./eap-selection";
import { deriveTaskStatus } from "./eap-status";
import { taskStatusLabel } from "./project-records";

export type EapPerson = {
  userId: string;
  name: string;
  /** Participa do projeto sem a função de fornecedor; a API confere também o perfil global. */
  homologator: boolean;
};

export type EapSaveController = {
  save: () => void;
  saving: boolean;
  locked: boolean;
};

export function EapPanel({
  projectId,
  phases,
  selection,
  access,
  people,
  names,
  code,
  onController,
  dirtyRef,
  onPhase,
  onTask,
  onMilestone,
}: {
  projectId: string;
  phases: ProjectPhaseView[];
  selection: EapSelection;
  access: EapAccess;
  people: EapPerson[] | null;
  names: Map<string, string> | null;
  code: string;
  onController?: (controller: EapSaveController) => void;
  dirtyRef: RefObject<boolean>;
  onPhase: (phase: ProjectPhaseView) => void;
  onTask: (task: ProjectTaskView) => void;
  onMilestone: (milestone: ProjectMilestoneView) => void;
}) {
  const phase = phases.find((item) => item.id === selection.phaseId) ?? null;
  const task =
    selection.kind === "task"
      ? (phase?.tasks?.find((item) => item.id === selection.taskId) ?? null)
      : null;
  const milestone =
    selection.kind === "milestone"
      ? (phase?.milestones?.find((item) => item.id === selection.milestoneId) ?? null)
      : null;

  if (!phase || (selection.kind === "task" && !task) || (selection.kind === "milestone" && !milestone)) {
    return <p className="text-sm text-muted-foreground">Este item não está mais na EAP carregada.</p>;
  }

  return (
    <div className="motion-enter flex flex-col">
      {selection.kind === "phase" ? (
        <PhaseEditor
          projectId={projectId}
          phase={phase}
          access={access}
          code={code}
          people={people}
          names={names}
          dirtyRef={dirtyRef}
          onController={onController}
          onPhase={onPhase}
        />
      ) : null}
      {task ? (
        <TaskEditor
          projectId={projectId}
          phase={phase}
          task={task}
          access={access}
          people={people}
          names={names}
          code={code}
          dirtyRef={dirtyRef}
          onController={onController}
          onTask={onTask}
        />
      ) : null}
      {milestone ? (
        <MilestoneEditor
          projectId={projectId}
          phase={phase}
          milestone={milestone}
          access={access}
          people={people}
          names={names}
          code={code}
          dirtyRef={dirtyRef}
          onController={onController}
          onMilestone={onMilestone}
        />
      ) : null}
    </div>
  );
}

function PhaseEditor({
  projectId,
  phase,
  access,
  code,
  people,
  names,
  dirtyRef,
  onController,
  onPhase,
}: {
  projectId: string;
  phase: ProjectPhaseView;
  access: EapAccess;
  code: string;
  people: EapPerson[] | null;
  names: Map<string, string> | null;
  dirtyRef: RefObject<boolean>;
  onController?: (controller: EapSaveController) => void;
  onPhase: (phase: ProjectPhaseView) => void;
}) {
  // Fase concluída fica somente leitura até algum item voltar para andamento.
  const concluded = phase.calculatedStatus === "CONCLUIDA";
  const canEdit = canEditItem(access, phase.createdBy) && !concluded;
  const [name, setName] = useState(phase.name);
  const [description, setDescription] = useState(phase.description ?? "");
  const [responsibleId, setResponsibleId] = useState(phase.responsibleId ?? "");
  const [priority, setPriority] = useState<TaskPriority>(phase.priority);
  const [suspending, setSuspending] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendText, setSuspendText] = useState("");
  const [criteria, setCriteria] = useState(phase.completionCriteria ?? "");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceRevision, setEvidenceRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const { errors, validate, clear } = useFieldErrors<"name" | "suspend">();
  const [feedback, setFeedback] = useState<string | null>(null);
  const dirty =
    canEdit &&
    (name.trim() !== phase.name ||
      emptyToNull(description) !== phase.description ||
      emptyToNull(responsibleId) !== phase.responsibleId ||
      priority !== phase.priority ||
      emptyToNull(criteria) !== phase.completionCriteria);

  function publish(next: {
    name: string;
    description: string;
    responsibleId: string;
    priority: TaskPriority;
    criteria: string;
    evidenceTitle: string;
    evidenceUrl: string;
  }) {
    dirtyRef.current =
      (canEdit &&
        (next.name.trim() !== phase.name ||
          emptyToNull(next.description) !== phase.description ||
          emptyToNull(next.responsibleId) !== phase.responsibleId ||
          next.priority !== phase.priority ||
          emptyToNull(next.criteria) !== phase.completionCriteria)) ||
      next.evidenceTitle.trim() !== "" ||
      next.evidenceUrl.trim() !== "";
  }

  function draft() {
    return { name, description, responsibleId, priority, criteria, evidenceTitle, evidenceUrl };
  }

  async function save() {
    if (!dirty) {
      setFeedback("Nada para salvar.");
      return;
    }

    if (!validate([["name", !name.trim() && "Informe o nome da fase."]])) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const response = await updateEapPhase(projectId, phase.id, {
        ...(name.trim() !== phase.name ? { name: name.trim() } : {}),
        ...(emptyToNull(description) !== phase.description ? { description: emptyToNull(description) } : {}),
        ...(emptyToNull(responsibleId) !== phase.responsibleId ? { responsibleId: emptyToNull(responsibleId) } : {}),
        ...(priority !== phase.priority ? { priority } : {}),
        ...(emptyToNull(criteria) !== phase.completionCriteria ? { completionCriteria: emptyToNull(criteria) } : {}),
      });
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível atualizar a fase.");
      }
      onPhase(presentPhase(response.data, { tasks: phase.tasks, milestones: phase.milestones }, names));
      dirtyRef.current = false;
      notifySuccess("Fase atualizada.");
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggleSuspension() {
    const suspended = phase.status !== "SUSPENSA";
    if (!validate([["suspend", suspended && suspendText.trim().length < 10 && "Informe a justificativa da suspensão com ao menos 10 caracteres."]])) {
      return;
    }
    setSuspending(true);
    setFeedback(null);
    try {
      const response = await updateEapPhase(projectId, phase.id, {
        suspended,
        ...(suspended ? { justification: suspendText.trim() } : {}),
      });
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível alterar a suspensão da fase.");
      }
      onPhase(presentPhase(response.data, { tasks: phase.tasks, milestones: phase.milestones }, names));
      setSuspendOpen(false);
      setSuspendText("");
      notifySuccess(suspended ? "Fase suspensa." : "Fase retomada.");
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSuspending(false);
    }
  }

  useSaveController(onController, () => void save(), saving, concluded);
  const progress = phaseProgress(phase);
  const progressShown = progress.kind === "value" ? `${formatBasis(progress.basisPoints)}%` : progressLabel(progress);

  return (
    <div className="flex flex-col pb-4">
      <EditContext kind="phase" code={code} status={phase.statusLabel} statusKind={phaseStatusKind(phase.calculatedStatus)} />
      <EditSection
        title="Dados da fase"
        subtitle="Identificação e andamento calculado pelos itens subordinados"
        aside={<strong className="text-xs text-primary tabular-nums">{progressShown}</strong>}
      >
        <div className="mb-4">
          {progress.kind === "value" ? (
            <Progress
              value={basisToPercent(progress.basisPoints)}
              aria-label="Andamento consolidado da fase"
              className="[&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-muted"
            />
          ) : (
            <p className="text-xs text-muted-foreground">
              {progress.kind === "empty" ? "Ainda sem tarefas ou marcos para consolidar o andamento." : "Percentual indisponível para esta fase."}
            </p>
          )}
        </div>

        {canEdit ? (
          <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
            <EditText label="Nome *" value={name} onChange={(value) => { setName(value); clear("name"); publish({ ...draft(), name: value }); }} error={errors.name} full />
            <EditArea label="Descrição" value={description} onChange={(value) => { setDescription(value); publish({ ...draft(), description: value }); }} full />
            <AssigneeField people={people} value={responsibleId} onChange={(value) => { setResponsibleId(value); publish({ ...draft(), responsibleId: value }); }} />
            <PriorityField value={priority} onChange={(value) => { setPriority(value); publish({ ...draft(), priority: value }); }} />
            <EditArea
              label="Critério de conclusão"
              value={criteria}
              placeholder="O que precisa estar pronto para concluir a fase."
              onChange={(value) => { setCriteria(value); publish({ ...draft(), criteria: value }); }}
              full
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
            <EditLocked label="Nome" value={phase.name} />
            <EditLocked label="Responsável" value={phase.responsibleName ?? "Não informado"} />
            <EditLocked label="Prioridade" value={priorityLabel(phase.priority)} />
            <EditArea label="Critério de conclusão" value={phase.completionCriteria ?? "Nenhum critério registrado."} onChange={() => undefined} disabled full />
            <div className="sm:col-span-2">
              <EditNotice
                text={
                  concluded
                    ? "Fase concluída: os campos ficam bloqueados e voltam a ser editáveis quando algum item retornar para andamento."
                    : "Os dados da fase podem ser alterados por quem estrutura a EAP ou por quem cadastrou a fase."
                }
              />
            </div>
          </div>
        )}

        {access.canManageStructure && !concluded ? (
          <div className="mt-4 border-t border-border/60 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0 flex-1 text-xs leading-normal text-muted-foreground">
                {phase.status === "SUSPENSA"
                  ? "Fase suspensa. Ao retomar, a situação volta a ser calculada pelos itens."
                  : "Suspender pausa o cálculo automático da situação até a retomada."}
              </span>
              {phase.status === "SUSPENSA" ? (
                <Button type="button" variant="outline" className="h-9 shrink-0 px-3" loading={suspending} onClick={() => void toggleSuspension()}>
                  {suspending ? "Salvando…" : "Retomar"}
                </Button>
              ) : suspendOpen ? null : (
                <Button type="button" variant="outline" className="h-9 shrink-0 px-3" onClick={() => setSuspendOpen(true)}>
                  Suspender
                </Button>
              )}
            </div>
            <Reveal open={suspendOpen && phase.status !== "SUSPENSA"}>
              <div className="mt-2.5 flex flex-col gap-2.5">
                <EditArea
                  label="Justificativa da suspensão"
                  hint="obrigatória"
                  value={suspendText}
                  placeholder="Explique por que a fase será suspensa."
                  onChange={(value) => { setSuspendText(value); clear("suspend"); }}
                  error={errors.suspend}
                  full
                />
                <div className="flex flex-wrap justify-end gap-[7px]">
                  <Button type="button" variant="outline" className="h-9 px-3" disabled={suspending} onClick={() => { setSuspendOpen(false); setSuspendText(""); }}>
                    Cancelar
                  </Button>
                  <Button type="button" className="h-9 bg-status-adjust px-3 hover:bg-status-adjust" loading={suspending} onClick={() => void toggleSuspension()}>
                    {suspending ? "Suspendendo…" : "Confirmar suspensão"}
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        ) : null}
      </EditSection>
      <EvidenceSection
        projectId={projectId}
        parent={{ phaseId: phase.id }}
        canRegister={canRegisterEvidenceOn(access, { assigneeId: phase.responsibleId, createdBy: phase.createdBy })}
        revision={evidenceRevision}
        title={evidenceTitle}
        url={evidenceUrl}
        onTitle={(value) => { setEvidenceTitle(value); publish({ ...draft(), evidenceTitle: value }); }}
        onUrl={(value) => { setEvidenceUrl(value); publish({ ...draft(), evidenceUrl: value }); }}
        onCreated={() => {
          setEvidenceTitle("");
          setEvidenceUrl("");
          publish({ ...draft(), evidenceTitle: "", evidenceUrl: "" });
          setEvidenceRevision((value) => value + 1);
        }}
      />
      <HistoryNote projectId={projectId} entityType="PHASE" entityId={phase.id} refreshKey={historyKey(phase, evidenceRevision)} />
      <EditStatus feedback={feedback} />
    </div>
  );
}

function TaskEditor({
  projectId,
  phase,
  task,
  access,
  people,
  names,
  code,
  dirtyRef,
  onController,
  onTask,
}: {
  projectId: string;
  phase: ProjectPhaseView;
  task: ProjectTaskView;
  access: EapAccess;
  people: EapPerson[] | null;
  names: Map<string, string> | null;
  code: string;
  dirtyRef: RefObject<boolean>;
  onController?: (controller: EapSaveController) => void;
  onTask: (task: ProjectTaskView) => void;
}) {
  const canEdit = canEditItem(access, task.createdBy);
  const canProgress = canUpdateTaskProgress(access, task);
  // O andamento da tarefa superior é calculado pelas subtarefas e não é informado à mão.
  const fromSubtasks = (phase.tasks ?? []).some((item) => item.parentTaskId === task.id);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  // Até duas pessoas: a primeira é o responsável principal e a segunda, o segundo responsável (apoio).
  const [assignees, setAssignees] = useState<string[]>(() => [task.assigneeId, task.secondaryAssigneeId].filter((id): id is string => Boolean(id)));
  const [weight, setWeight] = useState(String(task.weight));
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [percent, setPercent] = useState(String(task.progressPercent));
  const [actualStart, setActualStart] = useState(civilDateInput(task.actualStartAt));
  const [actualEnd, setActualEnd] = useState(civilDateInput(task.actualEndAt));
  const [dateJustification, setDateJustification] = useState("");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const { errors, validate, clear } = useFieldErrors<"title" | "assignee" | "weight" | "percent" | "actualStart" | "actualEnd" | "correction" | "reopen">();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [evidenceRevision, setEvidenceRevision] = useState(0);
  const [impedimentRevision, setImpedimentRevision] = useState(0);
  const cancelled = task.calculatedStatus === "CANCELADA";
  // Concluída: estrutura bloqueada; só o andamento segue disponível para reabrir a tarefa com justificativa.
  const concluded = task.calculatedStatus === "CONCLUIDA";
  const editable = canEdit && !cancelled && !concluded;
  const structureDirty =
    editable &&
    (title.trim() !== task.title ||
      emptyToNull(description) !== task.description ||
      (assignees[0] ?? null) !== task.assigneeId ||
      (assignees[1] ?? null) !== task.secondaryAssigneeId ||
      priority !== task.priority ||
      weight !== String(task.weight));
  const progressDirty =
    canProgress &&
    !cancelled &&
    (percent !== String(task.progressPercent) ||
      actualStart !== civilDateInput(task.actualStartAt) ||
      actualEnd !== civilDateInput(task.actualEndAt));
  const correctingDates =
    correctsActualDate(civilDateInput(task.actualStartAt), actualStart) ||
    correctsActualDate(civilDateInput(task.actualEndAt), actualEnd);
  const completing = percent === "100" && task.progressPercent < 100;
  const reopeningTask = task.progressPercent === 100 && Number(percent) < 100;

  function publish(next: {
    title: string;
    description: string;
    assignees: string[];
    weight: string;
    priority: TaskPriority;
    percent: string;
    actualStart: string;
    actualEnd: string;
    evidenceTitle: string;
    evidenceUrl: string;
    dateJustification: string;
  }) {
    const nextStructure =
      editable &&
      (next.title.trim() !== task.title ||
        emptyToNull(next.description) !== task.description ||
        (next.assignees[0] ?? null) !== task.assigneeId ||
        (next.assignees[1] ?? null) !== task.secondaryAssigneeId ||
        next.priority !== task.priority ||
        next.weight !== String(task.weight));
    const nextProgress =
      canProgress &&
      !cancelled &&
      (next.percent !== String(task.progressPercent) ||
        next.actualStart !== civilDateInput(task.actualStartAt) ||
        next.actualEnd !== civilDateInput(task.actualEndAt));
    dirtyRef.current =
      nextStructure ||
      nextProgress ||
      next.evidenceTitle.trim() !== "" ||
      next.evidenceUrl.trim() !== "" ||
      next.dateJustification.trim() !== "";
  }

  function draft() {
    return { title, description, assignees, weight, priority, percent, actualStart, actualEnd, evidenceTitle, evidenceUrl, dateJustification };
  }

  function choosePercent(value: string) {
    setPercent(value);
    publish({ ...draft(), percent: value });
  }

  async function save() {
    const progress = Number(percent);
    const parsedWeight = Number(weight);

    if (!structureDirty && !progressDirty) {
      setFeedback("Nada para salvar.");
      return;
    }

    // Concluir pelo andamento usa as mesmas regras de "Concluir tarefa": datas reais confirmadas.
    const today = belemToday();
    const datesProblem = canProgress
      ? actualDatesProblem({ start: actualStart, end: actualEnd, today, requireBoth: progress === 100 })
      : null;
    // O problema de datas aparece no campo que precisa ser corrigido: início ausente ou futuro, senão o fim.
    const dateField = !actualStart || actualStart > today ? "actualStart" : "actualEnd";
    const valid = validate([
      ["title", editable && !title.trim() && "Informe o título da tarefa."],
      // Responsável é obrigatório: não se deixa a tarefa sem ninguém. Tarefa antiga que nunca teve responsável continua editável.
      ["assignee", editable && assignees.length === 0 && Boolean(task.assigneeId) && "Informe ao menos um responsável (até dois)."],
      ["weight", editable && (!Number.isInteger(parsedWeight) || parsedWeight < 1) && "O peso precisa ser um número inteiro maior que zero."],
      ["percent", canProgress && (!Number.isInteger(progress) || progress < 0 || progress > 100) && "O percentual precisa ser um inteiro de 0 a 100."],
      [dateField, datesProblem],
      ["correction", canProgress && correctingDates && dateJustification.trim().length < 10 && "Informe a justificativa da correção com ao menos 10 caracteres."],
      ["reopen", canProgress && reopeningTask && dateJustification.trim().length < 10 && "Informe a justificativa da reabertura com ao menos 10 caracteres."],
    ]);
    if (!valid) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      let current = task;

      if (structureDirty) {
        const response = await updateEapTask(projectId, phase.id, task.id, {
          ...(title.trim() !== task.title ? { title: title.trim() } : {}),
          ...(emptyToNull(description) !== task.description ? { description: emptyToNull(description) } : {}),
          ...((assignees[0] ?? null) !== task.assigneeId ? { assigneeId: assignees[0] ?? null } : {}),
          ...((assignees[1] ?? null) !== task.secondaryAssigneeId ? { secondaryAssigneeId: assignees[1] ?? null } : {}),
          ...(weight !== String(task.weight) ? { weight: parsedWeight } : {}),
          ...(priority !== task.priority ? { priority } : {}),
        });
        if (response.status !== 200) {
          throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível atualizar a tarefa.");
        }
        current = presentTask(response.data, names);
      }

      if (progressDirty) {
        const response = await updateEapTaskProgress(projectId, phase.id, task.id, {
          ...(progress !== current.progressPercent ? { progressPercent: progress } : {}),
          ...(actualStart !== civilDateInput(current.actualStartAt)
            ? { actualStartAt: civilDateToIso(actualStart) }
            : {}),
          ...(actualEnd !== civilDateInput(current.actualEndAt)
            ? { actualEndAt: civilDateToIso(actualEnd) }
            : {}),
          ...((correctingDates || reopeningTask) && dateJustification.trim() ? { justification: dateJustification.trim() } : {}),
        });
        if (response.status !== 200) {
          throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível atualizar o andamento.");
        }
        current = presentTask(response.data, names);
      }

      onTask(current);
      setDateJustification("");
      dirtyRef.current = evidenceTitle.trim() !== "" || evidenceUrl.trim() !== "";
      notifySuccess(progressDirty && progress === 100 && task.progressPercent < 100 ? "Tarefa concluída." : "Tarefa atualizada.");
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  useSaveController(onController, () => void save(), saving, cancelled);
  const progressValue = Number(percent);
  const progressShown = Number.isFinite(progressValue) ? Math.min(100, Math.max(0, progressValue)) : 0;
  const statusPreview = cancelled ? task.calculatedStatus : deriveTaskStatus(progressShown);
  const statusShown = taskStatusLabel(statusPreview);
  const actualFields = (
    <>
      <DateField label="Início realizado" hint={completing ? "obrigatório para concluir" : undefined} value={actualStart} onChange={(value) => { setActualStart(value); clear("actualStart"); publish({ ...draft(), actualStart: value }); }} error={errors.actualStart} />
      <DateField label="Fim realizado" hint={completing ? "obrigatório para concluir" : undefined} value={actualEnd} onChange={(value) => { setActualEnd(value); clear("actualEnd"); publish({ ...draft(), actualEnd: value }); }} error={errors.actualEnd} />
      {correctingDates ? (
        <EditArea
          label="Justificativa da correção"
          hint="obrigatória · o valor anterior fica no histórico"
          value={dateJustification}
          placeholder="Explique por que a data real registrada está sendo corrigida."
          onChange={(value) => { setDateJustification(value); clear("correction"); publish({ ...draft(), dateJustification: value }); }}
          error={errors.correction}
          full
        />
      ) : null}
    </>
  );
  const decision = access.canManageStructure ? (
    <TaskStatusDecision projectId={projectId} phaseId={phase.id} task={task} names={names} onTask={onTask} />
  ) : null;

  return (
    <div className="flex flex-col pb-4">
      <EditContext kind="task" code={code} status={statusShown} statusKind={taskStatusKind(statusPreview)} />
      <EditSection title="Informações básicas" subtitle="Identificação e organização do item">
        <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
          {editable ? (
            <EditText label="Nome do item *" value={title} onChange={(value) => { setTitle(value); clear("title"); publish({ ...draft(), title: value }); }} error={errors.title} full />
          ) : (
            <EditLocked label="Nome do item" value={task.title} />
          )}
          {editable ? (
            <EditArea label="Descrição" value={description} onChange={(value) => { setDescription(value); publish({ ...draft(), description: value }); }} full />
          ) : (
            <EditLocked label="Descrição" value={task.description?.trim() || "Nenhuma descrição registrada."} />
          )}
          <EditLocked label="Situação" hint={cancelled ? "decisão da gestão" : "pelo andamento"} value={statusShown} />
          <EditLocked label="Item superior" value={phase.name} />
          {editable ? (
            <AssigneesField
              people={people}
              values={assignees}
              known={[
                { value: task.assigneeId ?? "", label: task.assigneeName },
                { value: task.secondaryAssigneeId ?? "", label: task.secondaryAssigneeName ?? "" },
              ]}
              error={errors.assignee}
              onChange={(values) => { setAssignees(values); clear("assignee"); publish({ ...draft(), assignees: values }); }}
            />
          ) : (
            <EditLocked
              label="Responsável"
              value={[task.assigneeName, task.secondaryAssigneeName].filter(Boolean).join(" e ") || "Não informado"}
            />
          )}
          {editable ? (
            <PriorityField value={priority} onChange={(value) => { setPriority(value); publish({ ...draft(), priority: value }); }} />
          ) : (
            <EditLocked label="Prioridade" value={priorityLabel(task.priority)} />
          )}
        </div>
      </EditSection>
      <EditSection
        title="Andamento da tarefa"
        subtitle="Atualização rápida do progresso registrado"
        tone="accent"
        aside={
          <span className="flex items-center gap-2">
            {concluded && canProgress && !cancelled ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Como editar uma tarefa concluída"
                      className="grid size-7 shrink-0 place-items-center rounded-[9px] border border-primary/35 bg-primary/10 text-primary transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                    />
                  }
                >
                  <Info className="size-3.5" aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent side="bottom" align="end" className="max-w-72 whitespace-normal text-left text-xs leading-relaxed">
                  Campos de identificação bloqueados. Para reabrir a edição, reduza o andamento abaixo de 100% e informe a justificativa.
                </TooltipContent>
              </Tooltip>
            ) : null}
            <strong className="text-xs text-primary tabular-nums">{progressShown}%</strong>
          </span>
        }
      >
        {fromSubtasks ? (
          <>
            <Progress value={task.progressPercent} aria-label="Andamento da tarefa" className="mb-3 [&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-muted" />
            <p className="text-xs leading-[1.45] text-muted-foreground">
              Calculado pelas subtarefas (média ponderada pelo peso, sem as canceladas). Para mudar o andamento, atualize as subtarefas.
            </p>
          </>
        ) : canProgress && !cancelled ? (
          <>
            <Progress value={progressShown} aria-label="Andamento da tarefa" className="mb-3 [&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-muted" />
            <div className="mt-[11px] mb-3.5 grid grid-cols-6 gap-1.5">
              {[0, 25, 50, 75, 90, 100].map((value) => (
                <button key={value} type="button" aria-pressed={progressShown === value} className={`h-8 min-w-0 rounded-[6px] border text-xs font-semibold ${progressShown === value ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground"}`} onClick={() => choosePercent(String(value))}>
                  {value}%
                </button>
              ))}
            </div>
            <div className="mb-3.5 grid grid-cols-[140px_auto_1fr] items-end gap-2">
              <EditText label="Percentual exato de andamento" value={percent} onChange={(value) => { choosePercent(value); clear("percent"); }} error={errors.percent} />
              <span className="flex h-9 items-center text-xs text-muted-foreground">% concluído</span>
              <Button type="button" variant="outline" className="h-9 justify-self-end gap-1.5 px-3.5" disabled={progressShown === 100} onClick={() => choosePercent("100")}>
                <Check className="size-3.5" aria-hidden="true" />
                Concluir
              </Button>
            </div>
            <Reveal open={completing}>
              <div className="mb-3.5 rounded-[9px] border border-status-done/40 bg-status-done-soft p-3">
                <span className="mb-1 block text-xs font-semibold tracking-[0.04em] text-status-done-ink uppercase">Concluir tarefa</span>
                <p className="mb-2.5 text-xs leading-[1.45] text-foreground/80">Para concluir, confirme o início e o término reais. A conclusão é gravada ao salvar.</p>
                <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">{completing ? actualFields : null}</div>
              </div>
            </Reveal>
            <Reveal open={reopeningTask}>
              <div className="mb-3.5 rounded-[9px] border border-status-adjust/40 bg-status-adjust-soft p-3">
                <span className="mb-1 block text-xs font-semibold tracking-[0.04em] text-status-adjust-ink uppercase">Reabrir tarefa concluída</span>
                <p className="mb-2.5 text-xs leading-[1.45] text-foreground/80">O término real registrado é retirado e fica preservado no histórico. A reabertura é gravada ao salvar.</p>
                {reopeningTask ? (
                  <EditArea
                    label="Justificativa da reabertura"
                    hint="obrigatória"
                    value={dateJustification}
                    placeholder="Explique por que a tarefa concluída precisa voltar a ser executada."
                    onChange={(value) => { setDateJustification(value); clear("reopen"); publish({ ...draft(), dateJustification: value }); }}
                    error={errors.reopen}
                    full
                  />
                ) : null}
              </div>
            </Reveal>
            <p className="mb-3.5 text-xs leading-normal text-muted-foreground">
              A situação acompanha o percentual: 0% não iniciada, de 1% a 99% em andamento e 100% concluída. O início real é registrado ao iniciar o andamento; para concluir, confirme as datas reais. Corrigir uma data já registrada exige justificativa.
            </p>
            {editable ? (
              <EditText label="Peso" value={weight} onChange={(value) => { setWeight(value); clear("weight"); publish({ ...draft(), weight: value }); }} error={errors.weight} />
            ) : null}
            <Suspense fallback={<Skeleton className="mt-3.5 h-[54px] w-full rounded-[7px]" />}>
              <TaskImpediment
                projectId={projectId}
                phaseId={phase.id}
                task={task}
                names={names}
                request={impedimentRequest(projectId, phase.id, task)}
                onChanged={(next) => {
                  forgetImpediment(projectId, task.id);
                  setImpedimentRevision((value) => value + 1);
                  onTask(next);
                }}
              />
            </Suspense>
            {decision}
          </>
        ) : cancelled ? (
          <>
            <EditNotice text="Esta tarefa está cancelada e não entra no andamento da fase. Somente a gestão do projeto pode reativá-la." />
            {decision}
          </>
        ) : (
          <EditNotice text="O andamento desta tarefa pode ser atualizado por quem estrutura a EAP ou pelo responsável, quando ele é fornecedor ou desenvolvedor do projeto." />
        )}
      </EditSection>
      <EvidenceSection
        projectId={projectId}
        parent={{ taskId: task.id }}
        canRegister={!cancelled && canRegisterEvidenceOn(access, task)}
        unavailableText={cancelled ? "Tarefas canceladas não recebem novas evidências." : undefined}
        revision={evidenceRevision}
        title={evidenceTitle}
        url={evidenceUrl}
        onTitle={(value) => { setEvidenceTitle(value); publish({ ...draft(), evidenceTitle: value }); }}
        onUrl={(value) => { setEvidenceUrl(value); publish({ ...draft(), evidenceUrl: value }); }}
        onCreated={() => {
          setEvidenceTitle("");
          setEvidenceUrl("");
          publish({ ...draft(), evidenceTitle: "", evidenceUrl: "" });
          setEvidenceRevision((value) => value + 1);
        }}
        emptyWarning={progressShown === 100 ? "A tarefa está concluída, mas ainda não possui as evidências exigidas." : null}
      />
      <HistoryNote projectId={projectId} entityType="TASK" entityId={task.id} refreshKey={historyKey(task, `${evidenceRevision}:${impedimentRevision}`)} />
      <EditStatus feedback={feedback} />
    </div>
  );
}

function TaskStatusDecision({
  projectId,
  phaseId,
  task,
  names,
  onTask,
}: {
  projectId: string;
  phaseId: string;
  task: ProjectTaskView;
  names: Map<string, string> | null;
  onTask: (task: ProjectTaskView) => void;
}) {
  const cancelled = task.calculatedStatus === "CANCELADA";
  const concluded = task.calculatedStatus === "CONCLUIDA";
  const [opened, setOpened] = useState(false);
  const [justification, setJustification] = useState("");
  const [saving, setSaving] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification">();

  function toggle() {
    if (!opened) {
      setJustification("");
    }
    setOpened(!opened);
    reset();
  }

  async function decide() {
    if (!validate([["justification", justification.trim().length < 10 && "Informe a justificativa com ao menos 10 caracteres."]])) {
      return;
    }
    setSaving(true);
    try {
      const body = { justification: justification.trim() };
      const response = cancelled
        ? await reactivateEapTask(projectId, phaseId, task.id, body)
        : await cancelEapTask(projectId, phaseId, task.id, body);
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível alterar a situação da tarefa.");
      }
      setJustification("");
      setOpened(false);
      onTask(presentTask(response.data, names));
      notifySuccess(cancelled ? "Tarefa reativada." : "Tarefa cancelada.");
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  if (concluded) {
    return null;
  }

  return (
    <div className="mt-3.5">
      <DecisionCard
        icon={cancelled ? <RotateCcw className="size-4" aria-hidden="true" /> : <Ban className="size-4" aria-hidden="true" />}
        title={cancelled ? "Reativar esta tarefa" : "Cancelar esta tarefa"}
        note={cancelled ? "A situação volta a acompanhar o percentual registrado." : "Decisão da gestão, registrada no histórico."}
        active={opened}
        tone={cancelTone}
        onClick={toggle}
      />
      <Reveal open={opened}>
        <div className="pt-3">
          <EditArea
            label="Justificativa"
            value={justification}
            placeholder={cancelled ? "Explique por que a tarefa volta ao escopo." : "Explique por que a tarefa não será executada."}
            onChange={(value) => { setJustification(value); clear("justification"); }}
            error={errors.justification}
            full
          />
          <div className="mt-3 flex items-center justify-end gap-[7px]">
            <Button type="button" variant="outline" className={compactButtonClass} disabled={saving} onClick={toggle}>
              Voltar
            </Button>
            <Button
              type="button"
              variant={cancelled ? "default" : "destructive"}
              className="h-9 px-3.5"
              loading={saving}
              onClick={() => void decide()}
            >
              {saving ? "Salvando…" : cancelled ? "Reativar tarefa" : "Cancelar tarefa"}
            </Button>
          </div>
        </div>
      </Reveal>
    </div>
  );
}

/** Cartão no formato do cadastro: ao clicar, revela o campo e as ações logo abaixo. */
function DecisionCard({
  icon,
  title,
  note,
  active,
  tone,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  active: boolean;
  tone: { surface: string; icon: string };
  onClick?: () => void;
}) {
  const className = `grid w-full grid-cols-[34px_minmax(0,1fr)] items-center gap-[9px] rounded-[7px] border px-2.5 py-2.5 text-left ${controlTransitionClassName} ${active ? tone.surface : "border-border bg-card"}`;
  const content = (
    <>
      <span className={`grid size-8 place-items-center rounded-[6px] transition-colors duration-200 ease-out motion-reduce:transition-none ${active ? tone.icon : "bg-muted text-muted-foreground"}`}>{icon}</span>
      <span className="min-w-0">
        <strong className="block text-xs text-foreground">{title}</strong>
        <small className="mt-[3px] block text-xs text-muted-foreground">{note}</small>
      </span>
    </>
  );
  return onClick ? (
    <button type="button" aria-expanded={active} className={className} onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

type ImpedimentAction = "register" | "update" | "resolve";

const IMPEDIMENT_ACTIONS: Record<ImpedimentAction, { label: string; field: string; placeholder: string; done: string }> = {
  register: {
    label: "Registrar impedimento",
    field: "Motivo do impedimento",
    placeholder: "Descreva o impedimento e a ação necessária...",
    done: "Impedimento registrado.",
  },
  update: {
    label: "Atualizar motivo",
    field: "Motivo do impedimento",
    placeholder: "Descreva o impedimento e a ação necessária...",
    done: "Motivo do impedimento atualizado.",
  },
  resolve: {
    label: "Resolver impedimento",
    field: "Como foi resolvido",
    placeholder: "Explique o que foi feito para retirar o impedimento.",
    done: "Impedimento resolvido.",
  },
};

function TaskImpediment({
  projectId,
  phaseId,
  task,
  names,
  request,
  onChanged,
}: {
  projectId: string;
  phaseId: string;
  task: ProjectTaskView;
  names: Map<string, string> | null;
  request: Promise<ImpedimentState>;
  onChanged: (task: ProjectTaskView) => void;
}) {
  const state = use(request);
  const [action, setAction] = useState<ImpedimentAction | null>(null);
  const [form, setForm] = useState<ImpedimentAction>("register");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"text">();

  if (state.status === "error") {
    return <p className={`mt-3.5 ${emptyInlineClass}`}>{state.message}</p>;
  }

  const open = state.open;
  const active = open !== null || task.hasImpediment;
  const concluded = task.calculatedStatus === "CONCLUIDA";
  const note = open
    ? `Registrado por ${open.author} em ${open.openedAt}.`
    : active
      ? "Sinalizado antes do registro de motivos; o motivo não foi gravado."
      : concluded
        ? "Tarefas concluídas não recebem novos impedimentos."
        : "Destaque o item na EAP e informe o motivo.";

  function start(next: ImpedimentAction) {
    setAction(next);
    setForm(next);
    setText(next === "update" && open ? open.description : "");
    reset();
  }

  function cancel() {
    setAction(null);
    reset();
  }

  async function submit(current: ImpedimentAction) {
    const value = text.trim();
    if (!validate([["text", value.length < 10 && (current === "resolve" ? "Descreva a resolução com ao menos 10 caracteres." : "Informe o motivo com ao menos 10 caracteres.")]])) {
      return;
    }
    setSaving(true);
    try {
      const response =
        current === "resolve"
          ? await resolveEapTaskImpediment(projectId, phaseId, task.id, { resolutionNote: value })
          : current === "update" && open
            ? await updateEapTaskImpediment(projectId, phaseId, task.id, open.id, { description: value })
            : await registerEapTaskImpediment(projectId, phaseId, task.id, { description: value });
      if (response.status !== 200 && response.status !== 201) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível atualizar o impedimento.");
      }
      setAction(null);
      setText("");
      notifySuccess(IMPEDIMENT_ACTIONS[current].done);
      onChanged(presentTask(response.data.task, names));
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3.5">
      <DecisionCard
        icon={<AlertTriangle className="size-4" aria-hidden="true" />}
        title={active && !open ? "Impedimento ativo sem motivo registrado" : "Esta tarefa está impedida"}
        note={note}
        active={active || action === "register"}
        tone={impedimentTone}
        onClick={active || concluded ? undefined : () => (action === "register" ? cancel() : start("register"))}
      />
      {open ? (
        <Reveal open={action !== "update"}>
          <div className="pt-3">
            <EditLabel label="Motivo registrado" />
            <p className="mt-1.5 rounded-[7px] border border-border bg-muted/50 px-2.5 py-2 text-xs leading-[1.5] whitespace-pre-wrap text-foreground/80">{open.description}</p>
          </div>
        </Reveal>
      ) : null}
      <Reveal open={action !== null}>
        <div className="pt-3">
          <EditArea label={IMPEDIMENT_ACTIONS[form].field} value={text} placeholder={IMPEDIMENT_ACTIONS[form].placeholder} onChange={(value) => { setText(value); clear("text"); }} error={errors.text} full />
          <div className="mt-3 flex items-center justify-end gap-[7px]">
            <Button type="button" variant="outline" className={compactButtonClass} disabled={saving} onClick={cancel}>
              Voltar
            </Button>
            <Button
              type="button"
              className="h-9 px-3.5"
              loading={saving}
              onClick={() => void submit(form)}
            >
              {saving ? "Salvando…" : IMPEDIMENT_ACTIONS[form].label}
            </Button>
          </div>
        </div>
      </Reveal>
      {active ? (
        <Reveal open={action === null}>
          <div className="flex justify-end gap-[7px] pt-2.5">
            {open ? (
              <Button type="button" variant="outline" className={compactButtonClass} onClick={() => start("update")}>
                {IMPEDIMENT_ACTIONS.update.label}
              </Button>
            ) : null}
            <Button type="button" variant="outline" className={compactButtonClass} onClick={() => start("resolve")}>
              {IMPEDIMENT_ACTIONS.resolve.label}
            </Button>
          </div>
        </Reveal>
      ) : null}
    </div>
  );
}

function belemToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Belem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function MilestoneEditor({
  projectId,
  phase,
  milestone,
  access,
  people,
  names,
  code,
  dirtyRef,
  onController,
  onMilestone,
}: {
  projectId: string;
  phase: ProjectPhaseView;
  milestone: ProjectMilestoneView;
  access: EapAccess;
  people: EapPerson[] | null;
  names: Map<string, string> | null;
  code: string;
  dirtyRef: RefObject<boolean>;
  onController?: (controller: EapSaveController) => void;
  onMilestone: (milestone: ProjectMilestoneView) => void;
}) {
  // Marco aceito é definitivo: todos os campos ficam bloqueados.
  const accepted = milestone.status === "APROVADO";
  const canEdit = canEditItem(access, milestone.createdBy) && !accepted;
  const canDesignate = access.canManageStructure && !accepted;
  const [title, setTitle] = useState(milestone.title);
  const [description, setDescription] = useState(milestone.description ?? "");
  const [reviewerId, setReviewerId] = useState(milestone.reviewerId ?? "");
  const [presenterId, setPresenterId] = useState(milestone.presenterId ?? "");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const { errors, validate, clear } = useFieldErrors<"title" | "reviewer">();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [evidenceRevision, setEvidenceRevision] = useState(0);
  const reviewerChanged = canDesignate && (reviewerId || null) !== milestone.reviewerId;
  // O apresentador pode ser trocado, mas não removido.
  const presenterChanged = canDesignate && presenterId !== "" && presenterId !== (milestone.presenterId ?? "");
  const structureDirty =
    reviewerChanged ||
    presenterChanged ||
    (canEdit && (title.trim() !== milestone.title || emptyToNull(description) !== milestone.description));

  function publish(next: {
    title: string;
    description: string;
    reviewerId: string;
    presenterId: string;
    evidenceTitle: string;
    evidenceUrl: string;
  }) {
    const nextStructure =
      (canDesignate && (next.reviewerId || null) !== milestone.reviewerId) ||
      (canDesignate && next.presenterId !== "" && next.presenterId !== (milestone.presenterId ?? "")) ||
      (canEdit && (next.title.trim() !== milestone.title || emptyToNull(next.description) !== milestone.description));
    dirtyRef.current = nextStructure || next.evidenceTitle.trim() !== "" || next.evidenceUrl.trim() !== "";
  }

  function draft() {
    return { title, description, reviewerId, presenterId, evidenceTitle, evidenceUrl };
  }

  async function saveDetails() {
    if (!structureDirty) {
      setFeedback("Nada para salvar.");
      return;
    }

    const valid = validate([
      ["title", canEdit && !title.trim() && "Informe o título do marco."],
      ["reviewer", presenterId !== "" && presenterId === reviewerId && "Quem apresenta o marco não pode ser o gestor que vai validá-lo."],
    ]);
    if (!valid) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      if (structureDirty) {
        const response = await updateEapMilestone(projectId, phase.id, milestone.id, {
          ...(canEdit && title.trim() !== milestone.title ? { title: title.trim() } : {}),
          ...(canEdit && emptyToNull(description) !== milestone.description
            ? { description: emptyToNull(description) }
            : {}),
          ...(reviewerChanged ? { reviewerId: reviewerId || null } : {}),
          ...(presenterChanged ? { presenterId } : {}),
        });
        if (response.status !== 200) {
          throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível atualizar o marco.");
        }
        onMilestone(presentMilestone(response.data, names));
      }
      dirtyRef.current = evidenceTitle.trim() !== "" || evidenceUrl.trim() !== "";
      if (structureDirty) {
        notifySuccess("Marco atualizado.");
      }
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  useSaveController(onController, () => void saveDetails(), saving, accepted);

  return (
    <div className="flex flex-col pb-4">
      <EditContext kind="milestone" code={code} status={milestone.statusLabel} statusKind={milestoneStatusKind(milestone.status)} />
      <MilestoneDecisionFeedback milestone={milestone} className="mt-3 mb-0" />
      <EditSection title="Informações básicas" subtitle="Identificação e organização do item">
        <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
          {canEdit ? (
            <EditText label="Nome do item *" value={title} onChange={(value) => { setTitle(value); clear("title"); publish({ ...draft(), title: value }); }} error={errors.title} full />
          ) : (
            <EditLocked label="Nome do item" value={milestone.title} />
          )}
          {canEdit ? (
            <EditArea label="Descrição" value={description} onChange={(value) => { setDescription(value); publish({ ...draft(), description: value }); }} full />
          ) : (
            <EditLocked label="Descrição" value={milestone.description?.trim() || "Nenhuma descrição registrada."} />
          )}
          {accepted ? (
            <div className="sm:col-span-2">
              <EditNotice text="Marco aceito: os campos ficam bloqueados. A decisão e o histórico são definitivos." />
            </div>
          ) : null}
          <EditLocked label="Item superior" value={phase.name} />
          {canDesignate ? (
            <AssigneeField
              people={people}
              value={presenterId}
              label="Apresentador do marco"
              emptyLabel="Não designado"
              onChange={(value) => { setPresenterId(value); clear("reviewer"); publish({ ...draft(), presenterId: value }); }}
            />
          ) : (
            <EditLocked label="Apresentador do marco" value={milestone.presenterName ?? "Não designado"} />
          )}
          <EditLocked label="Tipo do marco" value={milestone.typeLabel} />
        </div>
      </EditSection>
      <EditSection title="Fluxo de entrega e aceite" subtitle="Pendente, entregue e aceito pelo gestor" tone="accent">
        <div className="mb-[13px]">
          <MilestoneFlow status={milestone.status} />
        </div>
        <div className="mb-[13px] grid grid-cols-1 gap-[13px] sm:grid-cols-2">
          <EditLocked label="Entrega registrada por" value={milestone.deliveredBy ?? "Ainda não registrada"} />
          {canDesignate ? (
            <AssigneeField
              people={people?.filter((person) => person.homologator) ?? null}
              value={reviewerId}
              label="Gestor validador"
              emptyLabel="Gestão do projeto (padrão)"
              onChange={(value) => { setReviewerId(value); clear("reviewer"); publish({ ...draft(), reviewerId: value }); }}
              error={errors.reviewer}
            />
          ) : (
            <EditLocked label="Gestor validador" value={milestone.reviewerName ?? "Gestão do projeto (padrão)"} />
          )}
        </div>
        <MilestoneHomologation
          projectId={projectId}
          milestone={milestone}
          access={access}
          names={names}
          showEvidence={false}
          onMilestone={onMilestone}
          onChanged={() => setEvidenceRevision((value) => value + 1)}
        />
      </EditSection>
      <EvidenceSection
        projectId={projectId}
        parent={{ milestoneId: milestone.id }}
        canRegister={canRegisterEvidenceOn(access, { assigneeId: null, createdBy: milestone.createdBy })}
        revision={evidenceRevision}
        title={evidenceTitle}
        url={evidenceUrl}
        onTitle={(value) => { setEvidenceTitle(value); publish({ ...draft(), evidenceTitle: value }); }}
        onUrl={(value) => { setEvidenceUrl(value); publish({ ...draft(), evidenceUrl: value }); }}
        onCreated={() => {
          setEvidenceTitle("");
          setEvidenceUrl("");
          publish({ ...draft(), evidenceTitle: "", evidenceUrl: "" });
          setEvidenceRevision((value) => value + 1);
        }}
      />
      <HistoryNote projectId={projectId} entityType="MILESTONE" entityId={milestone.id} refreshKey={historyKey(milestone, evidenceRevision)} />
      <EditStatus feedback={feedback} />
    </div>
  );
}

/** Campos de evidência desenhados com os componentes de formulário da EAP (padrão do "Editar tarefa"). */
const eapEvidenceUi: EvidenceFieldUi = {
  Text: ({ label, value, onChange, error, placeholder }) => (
    <EditText label={label} value={value} onChange={onChange} error={error} placeholder={placeholder} />
  ),
  Kind: ({ value, onChange, options }) => (
    <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
      <EditLabel label="Tipo de evidência" />
      <OptionCombobox
        label="Tipo de evidência"
        value={value}
        onChange={(next) => onChange((next || "DOCUMENT") as EvidenceKind)}
        options={options}
      />
    </div>
  ),
};

function EvidenceSection({
  projectId,
  parent,
  canRegister,
  revision,
  title,
  url,
  onTitle,
  onUrl,
  onCreated,
  emptyWarning = null,
  unavailableText = "O registro de evidências não está disponível para este acesso.",
}: {
  projectId: string;
  parent: EvidenceParent;
  canRegister: boolean;
  revision: number;
  title: string;
  url: string;
  onTitle: (value: string) => void;
  onUrl: (value: string) => void;
  onCreated: () => void;
  emptyWarning?: string | null;
  unavailableText?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  // Título e link ficam no rascunho da tela (para avisar de alterações não salvas); tipo e número do chamado são locais.
  const [kind, setKind] = useState<EvidenceKind>(EMPTY_EVIDENCE_DRAFT.kind);
  const [ticketNumber, setTicketNumber] = useState("");
  const { errors, validate, clear, reset } = useFieldErrors<EvidenceDraftField>();
  const request = evidenceRequest(projectId, parent, revision);
  const formOpen = adding || title !== "" || url !== "";
  const draft: EvidenceDraft = { kind, title, url, ticketNumber };

  function change(patch: Partial<EvidenceDraft>) {
    if (patch.kind !== undefined) {
      setKind(patch.kind);
      clear("ticketNumber");
    }
    if (patch.ticketNumber !== undefined) {
      setTicketNumber(patch.ticketNumber);
      clear("ticketNumber");
    }
    if (patch.title !== undefined) {
      onTitle(patch.title);
      clear("title");
    }
    if (patch.url !== undefined) {
      onUrl(patch.url);
      clear("url");
    }
  }

  async function create() {
    const valid = validate(evidenceDraftChecks(draft));
    if (!valid) {
      return;
    }

    setSaving(true);
    try {
      const response = await createEapEvidence(projectId, {
        ...evidencePayload(draft),
        ...parent,
      });
      if (response.status !== 201) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível registrar a evidência.");
      }
      forgetEvidences(projectId, parent);
      notifySuccess("Evidência registrada.");
      onTitle("");
      onUrl("");
      setKind(EMPTY_EVIDENCE_DRAFT.kind);
      setTicketNumber("");
      setAdding(false);
      onCreated();
    } catch (caught) {
      showAlert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    onTitle("");
    onUrl("");
    setKind(EMPTY_EVIDENCE_DRAFT.kind);
    setTicketNumber("");
    reset();
    setAdding(false);
  }

  return (
    <EditSection
      title="Evidências vinculadas"
      subtitle="Documentos e registros associados ao item"
      aside={
        canRegister ? (
          <Button type="button" variant="secondary" className={compactButtonClass} disabled={formOpen} onClick={() => setAdding(true)}>
            <Plus className="size-3.5" aria-hidden="true" />
            Adicionar
          </Button>
        ) : null
      }
    >
      <Suspense fallback={<Skeleton className="h-[39px] w-full rounded-[7px]" />}>
        <EvidenceList request={request} emptyWarning={emptyWarning} />
      </Suspense>
      {canRegister ? (
        <Reveal open={formOpen}>
        <div className="mt-3 rounded-[7px] border border-border bg-muted/50 p-3">
          <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
            <EvidenceFormFields draft={draft} onChange={change} errors={errors} ui={eapEvidenceUi} />
          </div>
          <div className="mt-3 flex justify-end gap-[7px]">
            <Button type="button" variant="outline" className={compactButtonClass} disabled={saving} onClick={cancel}>
              Cancelar
            </Button>
            <Button type="button" className={`${compactButtonClass} border-transparent bg-primary text-primary-foreground hover:bg-primary`} loading={saving} onClick={() => void create()}>
              <Check className="size-3.5" aria-hidden="true" />
              {saving ? "Registrando…" : "Vincular evidência"}
            </Button>
          </div>
        </div>
        </Reveal>
      ) : null}
      {!canRegister ? (
        <p className="mt-2.5 text-xs text-muted-foreground">{unavailableText}</p>
      ) : null}
    </EditSection>
  );
}

function EvidenceList({ request, emptyWarning }: { request: Promise<EvidenceState>; emptyWarning: string | null }) {
  const state = use(request);

  if (state.status === "error") {
    return <p className={emptyInlineClass}>{state.message}</p>;
  }

  if (state.items.length === 0) {
    return (
      <>
        {emptyWarning ? (
          <div className="mb-2.5 flex items-start gap-2 rounded-[7px] border border-status-attention/40 bg-status-attention-soft p-2.5 text-xs leading-[1.45] text-status-attention-ink">
            <AlertTriangle className="size-[15px] shrink-0" aria-hidden="true" />
            <span>{emptyWarning}</span>
          </div>
        ) : null}
        <p className={emptyInlineClass}>Nenhuma evidência vinculada.</p>
      </>
    );
  }

  return (
    <ul className="flex flex-col gap-[7px]">
      {state.items.map((item) => (
        <li key={item.id} className="grid min-h-[45px] grid-cols-[29px_minmax(0,1fr)_26px] items-center gap-[9px] rounded-[7px] border border-border px-[7px] py-1.5">
          <span className="grid size-[29px] place-items-center rounded-[6px] bg-muted text-muted-foreground">
            <EvidenceKindIcon kind={item.kind} className="size-[15px]" />
          </span>
          <span className="min-w-0">
            <strong className="mb-[3px] block truncate text-xs font-semibold text-foreground">{evidenceDisplayTitle(item)}</strong>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {item.deliveryId ? <Lock className="size-2.5" aria-hidden="true" /> : null}
              {evidenceKindLabel(item.kind)} · Registrada em {item.createdAt}
              {item.deliveryId ? " · enviada para homologação" : ""}
            </span>
          </span>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${evidenceActionLabel(item.kind)}: ${evidenceDisplayTitle(item)}`}
            className="grid size-[25px] place-items-center rounded-[6px] text-muted-foreground hover:bg-muted"
          >
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

const compactButtonClass = "h-9 gap-1.5 rounded-[9px] px-3 text-[13px]";
const emptyInlineClass = "flex min-h-11 items-center rounded-[7px] border border-dashed border-input bg-muted/50 px-2.5 text-xs text-muted-foreground";

function FoldBlock({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof CalendarIcon;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  return (
    <section className="mt-3 shrink-0 rounded-[9px] border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-12 w-full items-center justify-between px-[15px] text-xs font-semibold text-foreground"
        onClick={() => {
          setSeen(true);
          setOpen(!open);
        }}
      >
        <span className="flex items-center gap-2">
          <Icon className="size-4" aria-hidden="true" />
          {title}
        </span>
        <ChevronRight className={`size-[15px] text-muted-foreground transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`} aria-hidden="true" />
      </button>
      <Reveal open={open} bleed={false}>
        {seen ? <div className="border-t border-border/60 px-[15px] pt-[15px] pb-[15px]">{children}</div> : null}
      </Reveal>
    </section>
  );
}

function HistoryNote({
  projectId,
  entityType,
  entityId,
  refreshKey,
}: {
  projectId: string;
  entityType: "PHASE" | "TASK" | "MILESTONE";
  entityId: string;
  refreshKey: string;
}) {
  return (
    <FoldBlock title="Histórico de alterações" icon={Clock}>
      <EapHistory projectId={projectId} entityType={entityType} entityId={entityId} refreshKey={refreshKey} />
    </FoldBlock>
  );
}

function PriorityField({ value, onChange }: { value: TaskPriority; onChange: (value: TaskPriority) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <EditLabel label="Prioridade" />
      <OptionCombobox
        label="Prioridade"
        value={value}
        onChange={(next) => onChange((next || DEFAULT_PRIORITY) as TaskPriority)}
        options={PRIORITY_OPTIONS}
        placeholder="Normal"
      />
    </div>
  );
}

/** Responsáveis da tarefa: até duas pessoas, com checkboxes (a primeira escolhida é a principal). */
function AssigneesField({
  people,
  values,
  known,
  onChange,
  error,
}: {
  people: EapPerson[] | null;
  values: string[];
  /** Responsáveis já gravados (valor e nome): se saíram da lista de participantes, continuam aparecendo pelo nome. */
  known: ReadonlyArray<{ value: string; label: string }>;
  onChange: (values: string[]) => void;
  error?: string | null;
}) {
  const errorId = useId();
  if (!people) {
    return <EditNotice text="A lista de participantes não pôde ser consultada." />;
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <EditLabel label="Responsável *" hint="até 2 pessoas" />
      <OptionMultiCombobox
        label="Responsável"
        values={values}
        onChange={onChange}
        options={[
          ...people.map((person) => ({ value: person.userId, label: person.name })),
          ...known.filter((item) => item.value && item.label && !people.some((person) => person.userId === item.value)),
        ]}
        max={2}
        placeholder="Selecione os responsáveis..."
        invalid={Boolean(error)}
        describedBy={errorId}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function AssigneeField({
  people,
  value,
  onChange,
  label = "Responsável",
  emptyLabel = "Não informado",
  error,
}: {
  people: EapPerson[] | null;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  emptyLabel?: string;
  error?: string | null;
}) {
  const errorId = useId();
  if (!people) {
    return <EditNotice text="A lista de participantes não pôde ser consultada." />;
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <EditLabel label={label} />
      <OptionCombobox
        label={label}
        value={value}
        onChange={onChange}
        options={[{ value: "", label: emptyLabel }, ...people.map((person) => ({ value: person.userId, label: person.name }))]}
        placeholder={emptyLabel}
        invalid={Boolean(error)}
        describedBy={errorId}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function EditStatus({ feedback }: { feedback: string | null }) {
  if (!feedback) {
    return null;
  }
  return (
    <p role="status" className="mt-3 text-xs text-muted-foreground">
      {feedback}
    </p>
  );
}

function EditNotice({ text }: { text: string }) {
  return <p className="text-xs leading-[1.5] text-muted-foreground">{text}</p>;
}

function historyKey(item: object, revision: number | string) {
  return `${revision}:${JSON.stringify({ ...item, tasks: undefined, milestones: undefined })}`;
}

function emptyToNull(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function errorMessage(error: unknown) {
  return reportFailure(error, "Não foi possível concluir a atualização.");
}

function useSaveController(
  onController: ((controller: EapSaveController) => void) | undefined,
  save: () => void,
  saving: boolean,
  locked = false,
) {
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    onController?.({ save: () => saveRef.current(), saving, locked });
  }, [onController, saving, locked]);
}

function EditContext({ kind, code, status, statusKind }: { kind: "phase" | "task" | "milestone"; code: string; status: string; statusKind: EapStatusKind }) {
  return <EapContextStrip kind={kind} code={code} badge={<EapStatusBadge kind={statusKind} label={status} />} />;
}

const EditSection = EapSection;

function EditLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <span className="flex items-baseline justify-between text-xs font-semibold text-foreground/80">
      {label}
      {hint ? <small className="text-xs font-normal text-muted-foreground">{hint}</small> : null}
    </span>
  );
}

function EditText({
  label,
  value,
  onChange,
  full = false,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  full?: boolean;
  error?: string | null;
  placeholder?: string;
}) {
  const errorId = useId();
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <EditLabel label={label} />
      <input
        className={editControlClass}
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldError id={errorId} message={error} />
    </label>
  );
}

function EditArea({
  label,
  value,
  onChange,
  hint,
  placeholder,
  disabled = false,
  full = false,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  full?: boolean;
  error?: string | null;
}) {
  const errorId = useId();
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <EditLabel label={label} hint={hint} />
      <textarea
        className={`${editControlClass} min-h-[66px] py-2`}
        rows={3}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldError id={errorId} message={error} />
    </label>
  );
}

function EditLocked({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <EditLabel label={label} hint={hint} />
      <input className={editControlClass} value={value} disabled readOnly />
    </label>
  );
}
