"use client";

import { PauseCircle, PlayCircle, ShieldAlert, TimerReset } from "lucide-react";
import { useState } from "react";

import { FieldError, useFieldErrors } from "@/components/field-error";
import { OptionCombobox } from "@/components/option-combobox";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EditDialogBody, EditDialogContent, EditDialogFooter, EditDialogHeader } from "@/components/ui/edit-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/fetcher";
import {
  decideProjectPause,
  escalateProjectPause,
  extendProjectPause,
  registerProjectParalysis,
  requestProjectPause,
  resolveProjectParalysis,
  restoreOrphanOperationalState,
  resumeProjectPause,
  type ListOperationalEpisodes200DataItem,
} from "@/lib/api/operational";
import { notifySuccess, reportFailure } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { useConfigurationOptions } from "@/modules/admin/use-configuration-options";

import type { ProjectMemberView } from "./eap-present";
import {
  buildResolutionOwnerOptions,
  companyNameFromPick,
  isCompanyOwnerPick,
  OWNER_NONE,
  OWNER_OTHER,
  PAUSE_REASONS,
  PARALYSIS_REASONS,
  RESOLUTION_OWNER_KINDS,
  type ResolutionOwnerKind,
} from "./operational-reasons";

const JUSTIFICATION_MIN = 10;
const JUSTIFICATION_PLACEHOLDER =
  "Descreva o motivo com clareza para manter a rastreabilidade da decisão...";
const PENDENCY_PLACEHOLDER = "Descreva objetivamente o que está impedindo a continuidade do projeto...";
const RESUME_JUSTIFICATION_PLACEHOLDER =
  "Descreva o motivo da retomada e as condições que permitem dar continuidade ao projeto...";
const RESUME_DETAILS = "Informe a justificativa para registrar a retomada do projeto.";
const RESOLVE_PARALYSIS_DETAILS = "Informe a justificativa para registrar o encerramento da paralisação.";
const PARALYSIS_DETAILS =
  "O prazo continua correndo. Após registrar, anexe evidências (e-mails, chamados, documentos) no histórico do episódio.";
const RESUME_BUTTON_CLASS =
  "border-transparent bg-status-done text-primary-foreground hover:bg-status-done dark:text-background";

/** Data civil (yyyy-mm-dd) → instante ISO ao meio-dia em Belém. */
function civilToIso(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  return `${day}T12:00:00.000-03:00`;
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-foreground/80">{label}</span>
      {children}
      {hint ? <span className="text-[11px] text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function justificationInvalid(value: string) {
  return value.trim().length < JUSTIFICATION_MIN
    ? `Informe a justificativa com ao menos ${JUSTIFICATION_MIN} caracteres.`
    : false;
}

function dateRequiredInvalid(value: string, label: string) {
  return !civilToIso(value) ? `Informe a ${label}.` : false;
}

function pauseDatesOrderInvalid(plannedResumeAt: string, reviewAt: string) {
  const resumeIso = civilToIso(plannedResumeAt);
  const reviewIso = civilToIso(reviewAt);
  if (!resumeIso || !reviewIso) return false;
  return reviewIso > resumeIso ? "A data de revisão deve ser anterior ou igual à previsão de retomada." : false;
}

function throwHttpError(response: { status: number; data: unknown }, fallback: string): never {
  const data = response.data;
  throw new ApiError(
    response.status,
    data && typeof data === "object" && "code" in data ? String(data.code ?? "HTTP_ERROR") : "HTTP_ERROR",
    data && typeof data === "object" && "message" in data ? String(data.message) : fallback,
  );
}

type CommonProps = {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
};

export function RequestPauseDialog({ projectId, open, onOpenChange, onDone }: CommonProps) {
  const { options: pauseReasonOptions } = useConfigurationOptions("OPERATIONAL_PAUSE_REASON", PAUSE_REASONS);
  const [reasonCode, setReasonCode] = useState<string>(PAUSE_REASONS[0].value);
  const [justification, setJustification] = useState("");
  const [plannedResumeAt, setPlannedResumeAt] = useState("");
  const [reviewAt, setReviewAt] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification" | "plannedResumeAt" | "reviewAt">();
  const defaultPauseReason = pauseReasonOptions[0]?.value ?? PAUSE_REASONS[0].value;

  function close() {
    if (busy) return;
    setReasonCode(defaultPauseReason);
    setJustification("");
    setPlannedResumeAt("");
    setReviewAt("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (
      !validate([
        ["justification", justificationInvalid(justification)],
        ["plannedResumeAt", dateRequiredInvalid(plannedResumeAt, "previsão de retomada")],
        ["reviewAt", dateRequiredInvalid(reviewAt, "data de revisão") || pauseDatesOrderInvalid(plannedResumeAt, reviewAt)],
      ])
    ) {
      return;
    }
    const resumeIso = civilToIso(plannedResumeAt)!;
    const reviewIso = civilToIso(reviewAt)!;
    setBusy(true);
    try {
      const response = await requestProjectPause(projectId, {
        reasonCode,
        justification: justification.trim(),
        plannedResumeAt: resumeIso,
        reviewAt: reviewIso,
      });
      if (response.status !== 201) throwHttpError(response, "Não foi possível solicitar a pausa.");
      notifySuccess("Solicitação de pausa registrada.");
      setReasonCode(defaultPauseReason);
      setJustification("");
      setPlannedResumeAt("");
      setReviewAt("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível solicitar a pausa.");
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
      <EditDialogContent className="sm:max-w-[560px]">
        <EditDialogHeader
          icon={PauseCircle}
          title="Solicitar pausa"
          details="Congela o prazo após autorização do PMO ou Coordenador. Informe motivo, justificativa e datas."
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
          <Field label="Motivo">
            <OptionCombobox
              label="Motivo"
              value={reasonCode}
              onChange={setReasonCode}
              options={pauseReasonOptions}
              className="w-full"
            />
          </Field>
          <Field label="Justificativa *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "request-pause-justification-error" : undefined}
                placeholder={JUSTIFICATION_PLACEHOLDER}
                className="min-h-24 text-xs"
              />
              <FieldError id="request-pause-justification-error" message={errors.justification} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Previsão de retomada *">
                <Input
                  type="date"
                  value={plannedResumeAt}
                  onChange={(event) => {
                    setPlannedResumeAt(event.target.value);
                    clear("plannedResumeAt");
                    clear("reviewAt");
                  }}
                  aria-invalid={errors.plannedResumeAt ? true : undefined}
                  aria-describedby={errors.plannedResumeAt ? "request-pause-resume-error" : undefined}
                  className="h-10 text-xs"
                />
                <FieldError id="request-pause-resume-error" message={errors.plannedResumeAt} />
              </Field>
              <Field label="Data de revisão *" hint="Deve ser anterior ou igual à retomada.">
                <Input
                  type="date"
                  value={reviewAt}
                  onChange={(event) => {
                    setReviewAt(event.target.value);
                    clear("reviewAt");
                  }}
                  aria-invalid={errors.reviewAt ? true : undefined}
                  aria-describedby={errors.reviewAt ? "request-pause-review-error" : undefined}
                  className="h-10 text-xs"
                />
                <FieldError id="request-pause-review-error" message={errors.reviewAt} />
              </Field>
            </div>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10" loading={busy}>
              {busy ? "Enviando…" : "Solicitar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function DecidePauseDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: CommonProps & { episode: ListOperationalEpisodes200DataItem | null }) {
  const [decision, setDecision] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!episode) return null;

  function close() {
    if (busy) return;
    setDecision("APPROVE");
    setNote("");
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await decideProjectPause(projectId, episode!.id, {
        decision,
        decisionNote: note.trim() || undefined,
      });
      if (response.status !== 200) throwHttpError(response, "Não foi possível decidir a pausa.");
      notifySuccess(decision === "APPROVE" ? "Pausa efetivada." : "Solicitação rejeitada.");
      setDecision("APPROVE");
      setNote("");
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível decidir a pausa.");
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
          title="Decidir solicitação de pausa"
          details="Aprovar efetua a pausa e congela o atraso acumulado. Rejeitar mantém o projeto em execução."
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
            <Field label="Decisão">
              <OptionCombobox
                label="Decisão"
                value={decision}
                onChange={(value) => setDecision(value as "APPROVE" | "REJECT")}
                options={[
                  { value: "APPROVE", label: "Aprovar e efetivar" },
                  { value: "REJECT", label: "Rejeitar" },
                ]}
                className="w-full"
              />
            </Field>
            <Field label="Nota" hint="opcional">
              <Textarea
                value={note}
                maxLength={4000}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Observações sobre a decisão (opcional)."
                className="min-h-20 text-xs"
              />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10" loading={busy}>
              {busy ? "Confirmando…" : "Confirmar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function ExtendPauseDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: CommonProps & { episode: ListOperationalEpisodes200DataItem | null }) {
  const [plannedResumeAt, setPlannedResumeAt] = useState("");
  const [reviewAt, setReviewAt] = useState("");
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification" | "plannedResumeAt" | "reviewAt">();
  if (!episode) return null;

  function close() {
    if (busy) return;
    setPlannedResumeAt("");
    setReviewAt("");
    setJustification("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (
      !validate([
        ["plannedResumeAt", dateRequiredInvalid(plannedResumeAt, "nova previsão de retomada")],
        ["reviewAt", dateRequiredInvalid(reviewAt, "nova data de revisão") || pauseDatesOrderInvalid(plannedResumeAt, reviewAt)],
        ["justification", justificationInvalid(justification)],
      ])
    ) {
      return;
    }
    const resumeIso = civilToIso(plannedResumeAt)!;
    const reviewIso = civilToIso(reviewAt)!;
    setBusy(true);
    try {
      const response = await extendProjectPause(projectId, episode!.id, {
        plannedResumeAt: resumeIso,
        reviewAt: reviewIso,
        justification: justification.trim(),
      });
      if (response.status !== 200) throwHttpError(response, "Não foi possível prorrogar a pausa.");
      notifySuccess("Pausa prorrogada.");
      setPlannedResumeAt("");
      setReviewAt("");
      setJustification("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível prorrogar a pausa.");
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
          icon={TimerReset}
          title="Prorrogar pausa"
          details="Informe a nova previsão de retomada, a nova data de revisão e a justificativa da prorrogação."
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nova previsão de retomada *">
                <Input
                  type="date"
                  value={plannedResumeAt}
                  onChange={(event) => {
                    setPlannedResumeAt(event.target.value);
                    clear("plannedResumeAt");
                    clear("reviewAt");
                  }}
                  aria-invalid={errors.plannedResumeAt ? true : undefined}
                  aria-describedby={errors.plannedResumeAt ? "extend-pause-resume-error" : undefined}
                  className="h-10 text-xs"
                />
                <FieldError id="extend-pause-resume-error" message={errors.plannedResumeAt} />
              </Field>
              <Field label="Nova data de revisão *">
                <Input
                  type="date"
                  value={reviewAt}
                  onChange={(event) => {
                    setReviewAt(event.target.value);
                    clear("reviewAt");
                  }}
                  aria-invalid={errors.reviewAt ? true : undefined}
                  aria-describedby={errors.reviewAt ? "extend-pause-review-error" : undefined}
                  className="h-10 text-xs"
                />
                <FieldError id="extend-pause-review-error" message={errors.reviewAt} />
              </Field>
            </div>
            <Field label="Justificativa *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "extend-pause-justification-error" : undefined}
                placeholder={JUSTIFICATION_PLACEHOLDER}
                className="min-h-24 text-xs"
              />
              <FieldError id="extend-pause-justification-error" message={errors.justification} />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10" loading={busy}>
              {busy ? "Salvando…" : "Prorrogar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function ResumePauseDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: CommonProps & { episode: ListOperationalEpisodes200DataItem | null }) {
  const [justification, setJustification] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification">();
  if (!episode) return null;

  function close() {
    if (busy) return;
    setJustification("");
    setNotes("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (!validate([["justification", justificationInvalid(justification)]])) {
      return;
    }
    setBusy(true);
    try {
      const response = await resumeProjectPause(projectId, episode!.id, {
        justification: justification.trim(),
        continuityNotes: notes.trim() || undefined,
      });
      if (response.status !== 200) throwHttpError(response, "Não foi possível retomar o projeto.");
      notifySuccess("Projeto retomado.");
      setJustification("");
      setNotes("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível retomar o projeto.");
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
          icon={PlayCircle}
          title="Retomar projeto"
          details={RESUME_DETAILS}
          onClose={close}
          closeDisabled={busy}
          tone="success"
        />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EditDialogBody className="gap-4">
            <Field label="Justificativa *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "resume-pause-justification-error" : undefined}
                placeholder={RESUME_JUSTIFICATION_PLACEHOLDER}
                className="min-h-20 text-xs"
              />
              <FieldError id="resume-pause-justification-error" message={errors.justification} />
            </Field>
            <Field label="Notas de continuidade" hint="opcional">
              <Textarea
                value={notes}
                maxLength={4000}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Orientações para a continuidade da execução (opcional)."
                className="min-h-16 text-xs"
              />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className={cn("h-10", RESUME_BUTTON_CLASS)} loading={busy}>
              {busy ? "Retomando…" : "Retomar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function EscalatePauseDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: CommonProps & { episode: ListOperationalEpisodes200DataItem | null }) {
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification">();
  if (!episode) return null;

  function close() {
    if (busy) return;
    setJustification("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (!validate([["justification", justificationInvalid(justification)]])) {
      return;
    }
    setBusy(true);
    try {
      const response = await escalateProjectPause(projectId, episode!.id, {
        justification: justification.trim(),
      });
      if (response.status !== 200) throwHttpError(response, "Não foi possível escalonar a pausa.");
      notifySuccess("Pausa encaminhada ao Coordenador.");
      setJustification("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível escalonar a pausa.");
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
          icon={ShieldAlert}
          title="Escalar ao Coordenador"
          details="Encaminha a pausa para deliberação superior. Informe a justificativa do escalonamento."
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
            <Field label="Justificativa *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "escalate-pause-justification-error" : undefined}
                placeholder={JUSTIFICATION_PLACEHOLDER}
                className="min-h-24 text-xs"
              />
              <FieldError id="escalate-pause-justification-error" message={errors.justification} />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10" loading={busy}>
              {busy ? "Enviando…" : "Escalar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function RegisterParalysisDialog({
  projectId,
  open,
  onOpenChange,
  onDone,
  members = null,
  responsibleCompany = null,
}: CommonProps & {
  members?: ReadonlyArray<ProjectMemberView> | null;
  /** Empresa Responsável publicada na ficha institucional (texto, não usuário). */
  responsibleCompany?: string | null;
}) {
  const { options: paralysisReasonOptions } = useConfigurationOptions(
    "OPERATIONAL_PARALYSIS_REASON",
    PARALYSIS_REASONS,
  );
  const { options: ownerKindOptions } = useConfigurationOptions("RESOLUTION_OWNER_KIND", RESOLUTION_OWNER_KINDS);
  const defaultParalysisReason = paralysisReasonOptions[0]?.value ?? PARALYSIS_REASONS[0].value;
  const [reasonCode, setReasonCode] = useState<string>(PARALYSIS_REASONS[0].value);
  const [justification, setJustification] = useState("");
  const [ownerKind, setOwnerKind] = useState<ResolutionOwnerKind>("FORNECEDOR");
  const [ownerPick, setOwnerPick] = useState(OWNER_NONE);
  const [ownerLabel, setOwnerLabel] = useState("");
  const [plannedResumeAt, setPlannedResumeAt] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification" | "ownerPick" | "ownerLabel">();
  const { options: ownerOptions, catalogCount, emptyText } = buildResolutionOwnerOptions({
    kind: ownerKind,
    members,
    responsibleCompany,
  });
  const needsCadastro = ownerKind === "FORNECEDOR" || ownerKind === "SETOR_IGEPPS";
  const showOwnerText = !needsCadastro || ownerPick === OWNER_OTHER;

  function resetForm() {
    setReasonCode(defaultParalysisReason);
    setJustification("");
    setOwnerKind("FORNECEDOR");
    setOwnerPick(OWNER_NONE);
    setOwnerLabel("");
    setPlannedResumeAt("");
    reset();
  }

  function close() {
    if (busy) return;
    resetForm();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    const companyName = companyNameFromPick(ownerPick);
    const selectedUserId =
      needsCadastro && ownerPick !== OWNER_NONE && ownerPick !== OWNER_OTHER && !isCompanyOwnerPick(ownerPick)
        ? ownerPick
        : undefined;
    const personName = selectedUserId
      ? members?.find((person) => {
          if (person.userId !== selectedUserId) return false;
          if (ownerKind === "FORNECEDOR") {
            return person.role === "FORNECEDOR" && person.globalRole === "FORNECEDOR";
          }
          return true;
        })?.name
      : undefined;
    const labelValue = companyName || (showOwnerText ? ownerLabel.trim() : "") || personName?.trim() || "";
    if (
      !validate([
        ["justification", justificationInvalid(justification)],
        [
          "ownerPick",
          needsCadastro &&
            ownerPick === OWNER_NONE &&
            "Selecione o responsável, a empresa cadastrada ou Outro.",
        ],
        [
          "ownerLabel",
          ownerPick === OWNER_OTHER && labelValue.length < 2 && "Informe quem precisa resolver a pendência.",
        ],
        [
          "ownerLabel",
          !needsCadastro && labelValue.length < 2 && "Informe quem precisa resolver a pendência.",
        ],
      ])
    ) {
      return;
    }
    setBusy(true);
    try {
      const response = await registerProjectParalysis(projectId, {
        reasonCode,
        justification: justification.trim(),
        plannedResumeAt: civilToIso(plannedResumeAt) ?? undefined,
        resolutionOwnerKind: ownerKind,
        resolutionOwnerId: selectedUserId,
        resolutionOwnerLabel: labelValue || undefined,
      });
      if (response.status !== 201) throwHttpError(response, "Não foi possível registrar o impedimento.");
      notifySuccess("Impedimento à continuidade registrado.");
      resetForm();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível registrar o impedimento.");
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
      <EditDialogContent className="sm:max-w-[560px]">
        <EditDialogHeader
          icon={ShieldAlert}
          title="Registrar impedimento à continuidade"
          details={PARALYSIS_DETAILS}
          onClose={close}
          closeDisabled={busy}
          tone="attention"
        />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EditDialogBody className="gap-4">
            <Field label="Natureza da pendência *">
              <OptionCombobox
                label="Natureza da pendência"
                value={reasonCode}
                onChange={setReasonCode}
                options={paralysisReasonOptions}
                className="w-full"
              />
            </Field>
            <Field label="Descrição da pendência *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "register-paralysis-justification-error" : undefined}
                placeholder={PENDENCY_PLACEHOLDER}
                className="min-h-24 text-xs"
              />
              <FieldError id="register-paralysis-justification-error" message={errors.justification} />
            </Field>
            <Field label="Tipo do responsável *">
              <OptionCombobox
                label="Tipo do responsável"
                value={ownerKind}
                onChange={(value) => {
                  setOwnerKind(value as ResolutionOwnerKind);
                  setOwnerPick(OWNER_NONE);
                  setOwnerLabel("");
                  clear("ownerPick");
                  clear("ownerLabel");
                }}
                options={ownerKindOptions}
                className="w-full"
              />
            </Field>
            {needsCadastro ? (
              <Field label="Responsável pela resolução *">
                <OptionCombobox
                  label="Responsável pela resolução"
                  value={ownerPick}
                  onChange={(value) => {
                    setOwnerPick(value || OWNER_NONE);
                    clear("ownerPick");
                    clear("ownerLabel");
                    if (value && value !== OWNER_OTHER && value !== OWNER_NONE) {
                      setOwnerLabel("");
                    }
                  }}
                  options={ownerOptions}
                  emptyText={emptyText}
                  className="w-full"
                />
                {catalogCount === 0 ? (
                  <p className="text-[11px] text-muted-foreground">{emptyText} Use “Outro” para informar o responsável.</p>
                ) : null}
                <FieldError id="register-paralysis-owner-pick-error" message={errors.ownerPick} />
              </Field>
            ) : null}
            {showOwnerText ? (
              <Field label={needsCadastro ? "Nome do responsável *" : "Responsável pela resolução *"}>
                <Input
                  value={ownerLabel}
                  maxLength={200}
                  onChange={(event) => {
                    setOwnerLabel(event.target.value);
                    clear("ownerLabel");
                  }}
                  aria-invalid={errors.ownerLabel ? true : undefined}
                  aria-describedby={errors.ownerLabel ? "register-paralysis-owner-label-error" : undefined}
                  placeholder={
                    ownerKind === "FORNECEDOR"
                      ? "Nome do fornecedor ou unidade responsável"
                      : ownerKind === "SETOR_IGEPPS"
                        ? "Setor ou pessoa responsável no IGEPPS"
                        : "Nome da instituição ou unidade"
                  }
                  className="h-10 text-xs"
                />
                <FieldError id="register-paralysis-owner-label-error" message={errors.ownerLabel} />
              </Field>
            ) : null}
            <Field label="Previsão de resolução" hint="opcional">
              <Input
                type="date"
                value={plannedResumeAt}
                onChange={(event) => setPlannedResumeAt(event.target.value)}
                className="h-10 text-xs"
              />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10" loading={busy}>
              {busy ? "Registrando…" : "Registrar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

/** Retoma projeto PAUSADO/PARALISADO legado sem episódio aberto (ex.: migrado de SUSPENSO). */
export function RestoreOrphanOperationalDialog({
  projectId,
  open,
  onOpenChange,
  onDone,
  kind,
}: CommonProps & { kind: "PAUSADO" | "PARALISADO" }) {
  const [justification, setJustification] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"justification">();
  const isPause = kind === "PAUSADO";

  function close() {
    if (busy) return;
    setJustification("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (!validate([["justification", justificationInvalid(justification)]])) {
      return;
    }
    setBusy(true);
    try {
      const response = await restoreOrphanOperationalState(projectId, {
        justification: justification.trim(),
      });
      if (response.status !== 200) {
        throwHttpError(
          response,
          isPause ? "Não foi possível retomar o projeto." : "Não foi possível encerrar a paralisação.",
        );
      }
      notifySuccess(isPause ? "Projeto retomado." : "Paralisação encerrada.");
      setJustification("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, isPause ? "Não foi possível retomar o projeto." : "Não foi possível encerrar a paralisação.");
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
          icon={PlayCircle}
          title={isPause ? "Retomar projeto" : "Encerrar paralisação"}
          details={isPause ? RESUME_DETAILS : RESOLVE_PARALYSIS_DETAILS}
          onClose={close}
          closeDisabled={busy}
          tone="success"
        />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EditDialogBody className="gap-4">
            <Field label="Justificativa *">
              <Textarea
                value={justification}
                maxLength={4000}
                onChange={(event) => {
                  setJustification(event.target.value);
                  clear("justification");
                }}
                aria-invalid={errors.justification ? true : undefined}
                aria-describedby={errors.justification ? "restore-orphan-justification-error" : undefined}
                placeholder={RESUME_JUSTIFICATION_PLACEHOLDER}
                className="min-h-20 text-xs"
              />
              <FieldError id="restore-orphan-justification-error" message={errors.justification} />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className={cn("h-10", RESUME_BUTTON_CLASS)} loading={busy}>
              {busy ? (isPause ? "Retomando…" : "Encerrando…") : isPause ? "Retomar" : "Encerrar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}

export function ResolveParalysisDialog({
  projectId,
  episode,
  open,
  onOpenChange,
  onDone,
}: CommonProps & { episode: ListOperationalEpisodes200DataItem | null }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, validate, clear, reset } = useFieldErrors<"resolutionNote">();
  if (!episode) return null;

  function close() {
    if (busy) return;
    setNote("");
    reset();
    onOpenChange(false);
  }

  async function submit() {
    if (busy) return;
    if (!validate([["resolutionNote", justificationInvalid(note)]])) {
      return;
    }
    setBusy(true);
    try {
      const response = await resolveProjectParalysis(projectId, episode!.id, {
        resolutionNote: note.trim(),
      });
      if (response.status !== 200) throwHttpError(response, "Não foi possível encerrar a paralisação.");
      notifySuccess("Paralisação encerrada.");
      setNote("");
      reset();
      onOpenChange(false);
      onDone();
    } catch (error) {
      reportFailure(error, "Não foi possível encerrar a paralisação.");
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
          icon={PlayCircle}
          title="Encerrar paralisação"
          details={RESOLVE_PARALYSIS_DETAILS}
          onClose={close}
          closeDisabled={busy}
          tone="success"
        />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <EditDialogBody className="gap-4">
            <Field label="Nota de resolução *">
              <Textarea
                value={note}
                maxLength={4000}
                onChange={(event) => {
                  setNote(event.target.value);
                  clear("resolutionNote");
                }}
                aria-invalid={errors.resolutionNote ? true : undefined}
                aria-describedby={errors.resolutionNote ? "resolve-paralysis-note-error" : undefined}
                placeholder="Descreva a solução aplicada e as condições de retomada..."
                className="min-h-24 text-xs"
              />
              <FieldError id="resolve-paralysis-note-error" message={errors.resolutionNote} />
            </Field>
          </EditDialogBody>
          <EditDialogFooter>
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" className={cn("h-10", RESUME_BUTTON_CLASS)} loading={busy}>
              {busy ? "Encerrando…" : "Encerrar"}
            </Button>
          </EditDialogFooter>
        </form>
      </EditDialogContent>
    </Dialog>
  );
}
