"use client";

import { ChevronDown, Route } from "lucide-react";
import { useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { OVERVIEW_CARD } from "@/modules/projects/overview-panel";

type Phase = "prepare" | "send" | "review" | "return" | "close";

const STEPS: ReadonlyArray<{ n: number; label: string; phase: Phase; note?: string }> = [
  { n: 1, label: "Entrega planejada ou nova versão", phase: "prepare" },
  { n: 2, label: "Seleção do projeto", phase: "prepare" },
  { n: 3, label: "Criação da versão", phase: "prepare" },
  { n: 4, label: "Cópia do checklist publicado", phase: "prepare" },
  { n: 5, label: "Envio dos documentos", phase: "send", note: "Inicia a análise" },
  { n: 6, label: "Entrada na fila", phase: "review" },
  { n: 7, label: "Análise do validador", phase: "review" },
  { n: 8, label: "Devolução para correção", phase: "return", note: "Se houver pendência" },
  { n: 9, label: "Reenvio da documentação", phase: "return", note: "Se houver pendência" },
  { n: 10, label: "Homologação da entrega", phase: "close", note: "Conclusão favorável" },
  { n: 11, label: "Histórico das decisões", phase: "prepare" },
];

const PHASE_MARK: Record<Phase, string> = {
  prepare: "bg-primary/12 text-primary ring-primary/25",
  send: "bg-status-attention-soft text-status-attention-ink ring-status-attention/30",
  review: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
  return: "bg-status-critical-soft text-status-critical-ink ring-status-critical/30",
  close: "bg-success/15 text-success-foreground ring-success/30",
};

/**
 * Faixa do fluxo operacional. O envio de arquivos inicia a análise; a homologação é a conclusão favorável.
 * As etapas 8 e 9 só ocorrem quando a validação devolve a documentação.
 */
export function DeliveryFlow() {
  const [open, setOpen] = useState(true);

  return (
    <section aria-label="Fluxo operacional das entregas" className={cn(OVERVIEW_CARD, "overflow-hidden")}>
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25 ring-inset" aria-hidden="true">
            <Route className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-foreground">Fluxo operacional</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Enviar documentos inicia a análise. Homologar é a conclusão favorável, quando os critérios obrigatórios estão atendidos.
            </p>
          </div>
          <CollapsibleTrigger className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:outline-none motion-reduce:transition-none">
            {open ? "Recolher" : "Mostrar etapas"}
            <ChevronDown className={cn("size-3.5 transition-transform duration-200 ease-out motion-reduce:transition-none", open && "rotate-180")} aria-hidden="true" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <div className="border-t border-border/70 px-4 pt-3 pb-4 sm:px-5">
            <ol className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {STEPS.map((step) => (
                <li key={step.n} className="flex min-w-0 items-start gap-2">
                  <span
                    className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ring-1 ring-inset", PHASE_MARK[step.phase])}
                    aria-hidden="true"
                  >
                    {step.n}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs leading-snug font-medium text-foreground">{step.label}</span>
                    {step.note ? <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{step.note}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              O checklist copiado na criação da versão não muda quando o modelo é editado depois. Se a análise encontrar problemas, a documentação volta ao responsável e o histórico preserva cada movimento.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
