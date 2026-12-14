"use client";

import { CalendarClock, ExternalLink, FileCheck2, PackageCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { listDeliveryVersions } from "@/lib/api/generated/conformidade-de-entrega/conformidade-de-entrega";
import type { ListDeliveryVersions200DataItem } from "@/lib/api/generated/model/listDeliveryVersions200DataItem";
import { cn } from "@/lib/utils";
import {
  DELIVERY_STATUS,
  deliveryChecklistCounts,
  deliveryStatus,
  homologationLastSubmittedAt,
  type DeliveryStatus,
} from "@/modules/deliveries/deliveries-portfolio";

import { complianceSummary, NATURE_LABEL } from "./delivery-compliance";
import { stamp } from "./institutional-shared";
import { SectionCard, SectionEmpty } from "./overview-panel";

type Version = ListDeliveryVersions200DataItem;
type State =
  | { status: "loading" }
  | { status: "ready"; versions: Version[] }
  | { status: "error" };

const STATUS_BADGE: Record<DeliveryStatus, string> = {
  CONFORME: "border-success/40 bg-success/10 text-success-foreground",
  EM_HOMOLOGACAO: "border-primary/30 bg-primary/10 text-primary",
  COM_PENDENCIA: "border-destructive/40 bg-status-critical-soft text-status-critical-ink",
  AGUARDANDO_ENVIO: "border-warning/50 bg-warning/10 text-warning-foreground",
};

/**
 * Prévia executiva de entregas e conformidade na Visão Geral. Indicadores documentais e a situação da
 * homologação; o fluxo operacional continua no painel `?entregas=1` e na seção `?aba=entregas`.
 */
export function DeliveriesConformityOverviewCard({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let active = true;
    listDeliveryVersions(projectId)
      .then((response) => {
        if (!active) return;
        setState(
          response.status === 200 ? { status: "ready", versions: response.data.data } : { status: "error" },
        );
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  const versions = state.status === "ready" ? state.versions : [];
  const summary = complianceSummary(versions.map((version) => version.conformity));
  const latest =
    versions.length === 0
      ? null
      : [...versions].sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  const latestStatus = latest ? deliveryStatus(latest.conformity) : null;
  const checklist = latest ? deliveryChecklistCounts(latest.conformity) : null;
  const requiredTotal = latest ? latest.conformity.required : 0;
  const lastSubmit = latest ? homologationLastSubmittedAt(latest.items) : null;

  function openConformity() {
    router.push(`/projetos/${projectId}?entregas=1`);
  }

  return (
    <SectionCard
      title="Entregas e conformidade"
      subtitle="Versões documentais e situação de homologação do projeto"
      icon={FileCheck2}
      tone="blue"
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={openConformity}>
            <FileCheck2 aria-hidden="true" /> Ver conformidade
          </Button>
          <Link
            href={`/projetos/${projectId}?aba=entregas`}
            className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "gap-1.5")}
          >
            Abrir entregas
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      }
    >
      {state.status === "loading" ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Carregando entregas e conformidade">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : state.status === "error" ? (
        <SectionEmpty
          icon={FileCheck2}
          tone="blue"
          title="Não foi possível carregar as entregas"
          description="A consulta das versões de entrega falhou neste momento. Tente de novo pelo painel de conformidade."
        />
      ) : versions.length === 0 ? (
        <SectionEmpty
          icon={PackageCheck}
          tone="blue"
          title="Nenhuma versão de entrega registrada"
          description="Os indicadores de documentos e a situação da homologação aparecem quando houver versões. Use Ver conformidade para iniciar a entrega."
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3.5">
          <ul
            data-cut-unit
            aria-label="Resumo de entregas e conformidade"
            className="grid shrink-0 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-muted/25 dark:border-border dark:bg-muted/20"
          >
            {(
              [
                { label: "Versões entregues", value: String(summary.versions), emphasize: false },
                { label: "Documentos exigidos", value: String(summary.required), emphasize: false },
                { label: "Aprovados", value: String(summary.approved), emphasize: false },
                { label: "Pendentes", value: String(summary.pending), emphasize: summary.pending > 0 },
                { label: "Em análise", value: String(summary.awaitingValidation), emphasize: false },
                { label: "Homologação", value: latestStatus ? DELIVERY_STATUS[latestStatus].label : "—", emphasize: latestStatus === "COM_PENDENCIA" },
              ] as const
            ).map((item, index) => (
              <li
                key={item.label}
                className={cn(
                  "flex min-w-0 flex-col gap-1 px-3 py-2.5",
                  index % 3 !== 0 && "border-l border-border/50 dark:border-border",
                  index >= 3 && "border-t border-border/50 dark:border-border",
                  item.emphasize && "bg-status-critical-soft/40 dark:bg-status-critical-soft/20",
                )}
              >
                <span
                  className={cn(
                    "truncate leading-none font-semibold",
                    /^\d+$/.test(item.value) ? "text-lg tabular-nums" : "text-[13px]",
                    item.emphasize ? "text-status-critical-ink" : "text-foreground",
                  )}
                  title={item.value}
                >
                  {item.value}
                </span>
                <span className="text-[11px] leading-tight text-muted-foreground">{item.label}</span>
              </li>
            ))}
          </ul>

          {latest && latestStatus && checklist ? (
            <div
              data-cut-unit
              data-cut-end
              className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] dark:border-border"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-label font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Entrega mais recente
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-foreground">{latest.versionLabel}</p>
                  <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{NATURE_LABEL[latest.nature]}</p>
                </div>
                <Badge
                  variant="outline"
                  title={DELIVERY_STATUS[latestStatus].hint}
                  className={cn("h-5 shrink-0 px-1.5 text-xs font-medium", STATUS_BADGE[latestStatus])}
                >
                  {DELIVERY_STATUS[latestStatus].label}
                </Badge>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-muted-foreground">Progresso documental</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {checklist.completed}/{requiredTotal} exigidos
                  </span>
                </div>
                <Progress
                  value={requiredTotal === 0 ? 100 : Math.round((checklist.completed / requiredTotal) * 100)}
                  className="h-1.5"
                  aria-label={`Documentos concluídos: ${checklist.completed} de ${requiredTotal}`}
                />
                <p className="text-[12px] text-muted-foreground">
                  {checklist.open === 0
                    ? "Nenhum documento pendente neste checklist."
                    : `${checklist.open} ${checklist.open === 1 ? "documento pendente" : "documentos pendentes"}${
                        checklist.toCorrect > 0
                          ? ` · ${checklist.toCorrect} ${checklist.toCorrect === 1 ? "a corrigir" : "a corrigir"}`
                          : ""
                      }`}
                </p>
              </div>

              <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
                {lastSubmit ? `Último envio em ${stamp(lastSubmit)}` : "Nenhum envio registrado nesta versão"}
              </p>
            </div>
          ) : null}
        </div>
      )}
    </SectionCard>
  );
}
