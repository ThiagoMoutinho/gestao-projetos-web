"use client";

import { AlertTriangle, ArrowLeft, ArrowRight, Check, Download, FileSpreadsheet, Flag, Folder, ListTodo, Upload, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/fetcher";
import { importEap } from "@/lib/api/generated/eap/eap";
import type { ImportEap200 } from "@/lib/api/generated/model/importEap200";
import { notifySuccess, reportFailure, showAlert } from "@/lib/feedback";
import { cn } from "@/lib/utils";

import { formatCivilDate } from "./eap-date-field";
import { IMPORT_RULES, rowsFromTable, type ImportRow } from "./eap-import";
import { downloadImportTemplate, readImportTable } from "./eap-import-file";
import { civilDateInput } from "./eap-present";
import { EapPanelHeader, EapSection } from "./eap-ui";

type Step = "upload" | "preview" | "confirm";

const STEPS: ReadonlyArray<{ id: Step; label: string }> = [
  { id: "upload", label: "Upload" },
  { id: "preview", label: "Pré-visualização" },
  { id: "confirm", label: "Confirmação" },
];

const KIND_LABEL = { PHASE: "Fase", TASK: "Tarefa", MILESTONE: "Marco" } as const;

/**
 * Importação inicial da EAP (projeto sem itens) por planilha em três etapas: o arquivo é lido no navegador, a API valida e
 * devolve a pré-visualização com os erros por linha, e só a confirmação grava (numa transação).
 */
export function EapImportSheet({
  projectId,
  open,
  onClose,
  onImported,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}) {
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<ImportEap200 | null>(null);
  const [busy, setBusy] = useState<"reading" | "importing" | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function reset() {
    setStep("upload");
    setFileName(null);
    setRows([]);
    setResult(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function close() {
    if (busy === "importing") {
      return;
    }
    reset();
    onClose();
  }

  async function handleFile(file: File | undefined) {
    if (!file || busy) {
      return;
    }
    setBusy("reading");
    setFileName(file.name);
    try {
      const parsed = rowsFromTable(await readImportTable(file));
      if (parsed.problem) {
        showAlert(parsed.problem);
        return;
      }
      const response = await importEap(projectId, { fileName: file.name, rows: parsed.rows, confirm: false });
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível validar a planilha.");
      }
      setRows(parsed.rows);
      setResult(response.data);
      setStep("preview");
    } catch (caught) {
      showAlert(caught instanceof ApiError ? reportFailure(caught, "Não foi possível validar a planilha.") : caught instanceof Error ? caught.message : "Não foi possível ler o arquivo.");
    } finally {
      setBusy(null);
    }
  }

  async function confirmImport() {
    if (busy || !result?.valid) {
      return;
    }
    setBusy("importing");
    try {
      const response = await importEap(projectId, { fileName, rows, confirm: true });
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível importar a EAP.");
      }
      if (!response.data.committed) {
        // A EAP mudou desde a validação: volta para a pré-visualização com os novos erros.
        setResult(response.data);
        setStep("preview");
        showAlert("A EAP mudou desde a validação. Revise os erros antes de importar.");
        return;
      }
      const { summary } = response.data;
      notifySuccess(`EAP importada: ${summary.phases} fase(s), ${summary.tasks} tarefa(s) e ${summary.milestones} marco(s).`);
      await onImported();
      reset();
      onClose();
    } catch (caught) {
      reportFailure(caught, "Não foi possível importar a EAP. Nenhum item foi gravado.");
    } finally {
      setBusy(null);
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  const errorLines = new Set(result?.errors.map((error) => error.line) ?? []);

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <SheetContent
        showCloseButton={false}
        overlayClassName="bg-[rgba(13,25,42,0.2)] supports-backdrop-filter:backdrop-blur-[1px]"
        className="w-full gap-0 overflow-hidden bg-card p-0 shadow-[0_18px_48px_rgba(16,24,40,0.16)] ease-out motion-reduce:transition-none data-[side=right]:w-full data-[side=right]:sm:max-w-[min(920px,94vw)]"
      >
        <div className="flex h-full min-h-0 flex-col">
          <EapPanelHeader
            icon={FileSpreadsheet}
            tone="bg-primary/12 text-primary ring-primary/25"
            eyebrow="Importação da EAP"
            title={<SheetTitle className="max-w-[520px] truncate text-[19px] leading-[1.35] font-semibold text-foreground">Importar EAP por planilha</SheetTitle>}
            hint={
              <>
                <SheetDescription className="sr-only">Importação da EAP por planilha em três etapas.</SheetDescription>
                <ol className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold" aria-label="Etapas da importação">
                  {STEPS.map((item, index) => {
                    const current = STEPS.findIndex((entry) => entry.id === step);
                    return (
                      <li key={item.id} className="flex items-center gap-2" aria-current={item.id === step ? "step" : undefined}>
                        <span
                          className={cn(
                            "flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors duration-300 motion-reduce:transition-none",
                            index === current ? "bg-primary text-primary-foreground" : index < current ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {index < current ? <Check className="size-3" aria-hidden="true" /> : <span>{index + 1}</span>}
                          {item.label}
                        </span>
                        {index < STEPS.length - 1 ? <ArrowRight className="size-3 text-input" aria-hidden="true" /> : null}
                      </li>
                    );
                  })}
                </ol>
              </>
            }
            actions={
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Fechar painel" disabled={busy === "importing"} onClick={close}>
                <X />
              </Button>
            }
          />

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/50 px-6 py-5">

            {step === "upload" ? (
              <div key="upload" className="motion-fade flex flex-col gap-2.5 [&>section]:mt-0">
                {busy === "reading" ? (
                  <EapSection title="Lendo planilha" subtitle={fileName ? `Validando ${fileName}` : "Validando arquivo"}>
                    <div className="flex flex-col gap-3" role="status">
                      <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <Spinner className="size-4" /> Lendo e validando…
                      </span>
                      <Skeleton className="h-8 w-full rounded-[7px]" />
                      <Skeleton className="h-8 w-full rounded-[7px]" />
                      <Skeleton className="h-8 w-2/3 rounded-[7px]" />
                    </div>
                  </EapSection>
                ) : (
                  <EapSection title="Enviar planilha" subtitle="Arquivos .xlsx ou .csv, até 5 MB e 500 linhas">
                    <label
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={onDrop}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-200",
                        dragging ? "border-primary bg-primary/5" : "border-input hover:border-primary/50",
                      )}
                    >
                      <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Upload className="size-5" aria-hidden="true" />
                      </span>
                      <strong className="text-xs text-foreground">Arraste a planilha ou clique para escolher</strong>
                      <span className="text-xs text-muted-foreground">.xlsx ou .csv</span>
                      <input
                        ref={inputRef}
                        type="file"
                        accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                        className="sr-only"
                        onChange={(event) => void handleFile(event.target.files?.[0])}
                      />
                    </label>
                  </EapSection>
                )}
                <EapSection title="Modelo padrão" subtitle="Uma linha por item: fase 1, 2…; tarefas e marcos 1.1, 1.2…">
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-[11.5px] leading-relaxed text-foreground/80">
                    {IMPORT_RULES.slice(0, 4).map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" className="h-8 gap-1.5" onClick={() => void downloadImportTemplate("xlsx").catch((caught) => reportFailure(caught, "Não foi possível gerar o modelo."))}>
                      <Download className="size-3.5" aria-hidden="true" /> Modelo .xlsx
                    </Button>
                    <Button type="button" variant="outline" className="h-8 gap-1.5" onClick={() => void downloadImportTemplate("csv")}>
                      <Download className="size-3.5" aria-hidden="true" /> Modelo .csv
                    </Button>
                  </div>
                </EapSection>
              </div>
            ) : null}

            {step === "preview" && result ? (
              <div key="preview" className="motion-fade flex flex-col gap-2.5 [&>section]:mt-0">
                <Summary result={result} fileName={fileName} />
                {result.errors.length > 0 ? (
                  <section role="alert" className="rounded-[10px] border border-status-critical/40 bg-status-critical-soft p-4">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-status-critical-ink">
                      <AlertTriangle className="size-4" aria-hidden="true" />
                      {result.errors.length} erro(s) encontrados. Corrija a planilha e envie novamente; nada será gravado.
                    </h3>
                    <ul className="mt-2 flex max-h-[220px] flex-col gap-1 overflow-y-auto text-xs leading-snug text-status-critical-ink">
                      {result.errors.map((error, index) => (
                        <li key={`${error.line}-${index}`}>
                          <strong>Linha {error.line}</strong>
                          {error.field ? ` · ${error.field}` : ""}: {error.message}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : (
                  <p className="flex items-center gap-2 rounded-[10px] border border-status-done/40 bg-status-done-soft px-4 py-3 text-xs text-status-done-ink">
                    <Check className="size-4" aria-hidden="true" /> Nenhum erro encontrado. Revise os itens e continue para confirmar.
                  </p>
                )}
                {result.warnings.length > 0 ? (
                  <section role="status" className="rounded-[10px] border border-status-attention/40 bg-status-attention-soft p-4">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-status-attention-ink">
                      <AlertTriangle className="size-4" aria-hidden="true" />
                      {result.warnings.length} aviso(s): não impedem a importação.
                    </h3>
                    <ul className="mt-2 flex flex-col gap-1 text-xs leading-snug text-status-attention-ink">
                      {result.warnings.map((warning, index) => (
                        <li key={`${warning.line}-${index}`}>
                          <strong>Linha {warning.line}</strong>: {warning.message}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                <PreviewTable result={result} errorLines={errorLines} />
              </div>
            ) : null}

            {step === "confirm" && result ? (
              <div key="confirm" className="motion-fade flex flex-col gap-2.5 [&>section]:mt-0">
                <Summary result={result} fileName={fileName} />
                <EapSection title="Confirme a importação" subtitle="Revise o resumo antes de gravar na EAP.">
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-[11.5px] leading-relaxed text-foreground/80">
                    <li>
                      Serão criadas {result.summary.phases} fase(s), {result.summary.tasks} tarefa(s) e {result.summary.milestones} marco(s) nesta EAP, que está vazia.
                    </li>
                    <li>Cada fase recebe o planejamento informado na planilha, que também passa a ser a linha de base.</li>
                    {result.warnings.length > 0 ? <li>Há {result.warnings.length} aviso(s) de itens fora do período da fase; a divergência ficará sinalizada na EAP.</li> : null}
                    <li>Todos os itens são gravados de uma vez; se algo falhar, nada é gravado. A importação fica registrada no histórico do projeto.</li>
                  </ul>
                </EapSection>
              </div>
            ) : null}
          </div>

          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border/80 bg-card px-6 py-3 dark:border-border sm:min-h-[66px]">
            {step === "upload" ? (
              <Button type="button" variant="outline" className={secondaryButton} disabled={busy !== null} onClick={close}>
                Cancelar
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className={secondaryButton}
                disabled={busy !== null}
                onClick={() => (step === "confirm" ? setStep("preview") : reset())}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                {step === "confirm" ? "Voltar" : "Escolher outro arquivo"}
              </Button>
            )}
            {step === "preview" ? (
              <Button type="button" className={primaryButton} disabled={!result?.valid} onClick={() => setStep("confirm")}>
                Continuar <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            ) : null}
            {step === "confirm" ? (
              <Button type="button" className={primaryButton} loading={busy === "importing"} onClick={() => void confirmImport()}>
                <Check className="size-[15px]" aria-hidden="true" />
                {busy === "importing" ? "Importando…" : "Importar EAP"}
              </Button>
            ) : null}
          </footer>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Summary({ result, fileName }: { result: ImportEap200; fileName: string | null }) {
  const cards = [
    { label: "Fases", value: result.summary.phases, icon: <Folder className="size-4" aria-hidden="true" />, tone: "bg-primary/10 text-primary" },
    { label: "Tarefas", value: result.summary.tasks, icon: <ListTodo className="size-4" aria-hidden="true" />, tone: "bg-muted text-muted-foreground" },
    { label: "Marcos", value: result.summary.milestones, icon: <Flag className="size-4" aria-hidden="true" />, tone: "bg-status-validation-soft text-status-validation-ink" },
  ];
  return (
    <EapSection title="Resumo da planilha" subtitle={fileName ? `Arquivo: ${fileName}` : undefined}>
      <div className="grid grid-cols-3 gap-2.5">
        {cards.map((card) => (
          <div key={card.label} className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/20 p-3 dark:border-border dark:bg-muted/10">
            <span className={cn("flex size-8 items-center justify-center rounded-xl ring-1 ring-inset ring-black/5", card.tone)}>{card.icon}</span>
            <span>
              <strong className="block text-[15px] leading-none text-foreground">{card.value}</strong>
              <span className="text-xs text-muted-foreground">{card.label}</span>
            </span>
          </div>
        ))}
      </div>
    </EapSection>
  );
}

function PreviewTable({ result, errorLines }: { result: ImportEap200; errorLines: Set<number> }) {
  const date = (value: string | null) => (value ? formatCivilDate(civilDateInput(value)) : "—");
  return (
    <EapSection title="Itens reconhecidos" subtitle={`${result.items.length} linha(s) na pré-visualização`}>
      <div className="relative -mx-5 -mb-5 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-y border-border/60 bg-muted/40 text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase dark:border-border">
            <tr>
              <th className="px-5 py-2.5">Linha</th>
              <th className="px-3 py-2.5">Código</th>
              <th className="px-3 py-2.5">Tipo</th>
              <th className="px-3 py-2.5">Nome</th>
              <th className="px-3 py-2.5">Responsável</th>
              <th className="px-3 py-2.5">Início</th>
              <th className="px-5 py-2.5">Término</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((item) => (
              <tr key={`${item.line}-${item.code}`} className={cn("border-t border-border/60", errorLines.has(item.line) ? "bg-status-critical-soft" : item.kind === "PHASE" ? "bg-muted/40" : "")}>
                <td className="px-5 py-2 text-muted-foreground">{item.line}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <span className="font-semibold text-foreground">{item.finalCode}</span>
                  {item.finalCode !== item.code ? <span className="ml-1 text-muted-foreground">(planilha {item.code})</span> : null}
                </td>
                <td className="px-3 py-2">{KIND_LABEL[item.kind]}</td>
                <td className={cn("px-3 py-2 text-foreground", item.kind === "PHASE" ? "font-semibold" : "pl-6")}>{item.name}</td>
                <td className="px-3 py-2 text-foreground/80">
                  {item.responsibleName ?? "—"}
                  {item.reviewerName ? <span className="block text-xs text-muted-foreground">Valida: {item.reviewerName}</span> : null}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{date(item.plannedStartAt)}</td>
                <td className="px-5 py-2 whitespace-nowrap">
                  {date(item.plannedEndAt)}
                  {item.kind === "PHASE" && (item.consolidatedStartAt || item.consolidatedEndAt) ? (
                    <span className="block text-xs text-muted-foreground">
                      Itens: {date(item.consolidatedStartAt)} a {date(item.consolidatedEndAt)}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.items.length === 0 ? <p className="px-5 py-4 text-xs text-muted-foreground">Nenhum item reconhecido na planilha.</p> : null}
      </div>
    </EapSection>
  );
}

const secondaryButton = "h-9 gap-1.5 rounded-[9px] px-3.5 text-[13px]";
const primaryButton = "h-9 gap-1.5 rounded-[7px] bg-primary px-[13px] text-xs font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(16,24,40,0.12)] hover:bg-primary";
