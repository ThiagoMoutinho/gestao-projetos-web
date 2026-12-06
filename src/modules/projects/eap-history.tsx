"use client";

import {
  Ban,
  CalendarClock,
  ChevronDown,
  CircleDot,
  ClipboardList,
  FileText,
  History,
  PackageCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SkeletonList } from "@/components/ui/skeleton-list";
import { ApiError } from "@/lib/api/fetcher";
import { listEapAudit } from "@/lib/api/generated/eap/eap";
import type { ListEapAuditEntityType } from "@/lib/api/generated/model/listEapAuditEntityType";
import { cn } from "@/lib/utils";

import { formatCivilDate } from "./eap-date-field";
import {
  HISTORY_GROUP_LABELS,
  HISTORY_GROUP_ORDER,
  historyDetailsTriggerLabel,
  historyEntryHasDetails,
  presentHistory,
  type HistoryEntry,
  type HistoryGroup,
  type HistoryTone,
} from "./eap-history-entries";
import { civilDateInput } from "./eap-present";
import { DrawerNav } from "./overview-detail-drawer";
import { recordedDate, recordedStatusLabel } from "./project-records";

type HistoryState =
  | { status: "loading" }
  | { status: "ready"; entries: HistoryEntry[] }
  | { status: "error"; message: string };

/** Marcador circular (mesmo idioma visual da Linha do tempo). */
const MARK: Record<HistoryTone, string> = {
  cancel: "bg-muted text-muted-foreground ring-border",
  reactivate: "bg-primary/10 text-primary ring-primary/25",
  progress: "bg-primary/10 text-primary ring-primary/25",
  delivery: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
  accept: "bg-success/15 text-success-foreground ring-success/30",
  adjustments: "bg-status-adjust-soft text-status-adjust-ink ring-status-adjust/30",
  reject: "bg-status-critical-soft text-status-critical-ink ring-destructive/25",
  automatic: "bg-muted text-muted-foreground ring-border",
  evidence: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
  impediment: "bg-warning/20 text-warning-foreground ring-warning/35",
  reschedule: "bg-primary/10 text-primary ring-primary/25",
  dates: "bg-primary/10 text-primary ring-primary/25",
  neutral: "bg-muted text-muted-foreground ring-border",
};

const PILL: Record<HistoryTone, string> = {
  cancel: "bg-muted text-muted-foreground",
  reactivate: "bg-primary/10 text-primary",
  progress: "bg-primary/10 text-primary",
  delivery: "bg-status-validation-soft text-status-validation-ink",
  accept: "bg-success/15 text-success-foreground",
  adjustments: "bg-status-adjust-soft text-status-adjust-ink",
  reject: "bg-status-critical-soft text-status-critical-ink",
  automatic: "bg-muted text-muted-foreground",
  evidence: "bg-status-validation-soft text-status-validation-ink",
  impediment: "bg-warning/20 text-warning-foreground",
  reschedule: "bg-primary/10 text-primary",
  dates: "bg-primary/10 text-primary",
  neutral: "bg-muted text-muted-foreground",
};

const GROUP_ICON: Record<HistoryGroup, LucideIcon> = {
  schedule: CalendarClock,
  execution: ClipboardList,
  homologation: PackageCheck,
  impediment: TriangleAlert,
  evidence: FileText,
  other: CircleDot,
};

function groupCounts(entries: HistoryEntry[]) {
  const counts = new Map<HistoryGroup, number>();
  for (const entry of entries) {
    counts.set(entry.group, (counts.get(entry.group) ?? 0) + 1);
  }
  return HISTORY_GROUP_ORDER.filter((group) => counts.has(group)).map((group) => ({
    key: group,
    count: counts.get(group) ?? 0,
  }));
}

export function EapHistory({
  projectId,
  entityType,
  entityId,
  refreshKey,
}: {
  projectId: string;
  entityType: ListEapAuditEntityType;
  entityId: string;
  refreshKey?: string;
}) {
  const [state, setState] = useState<HistoryState>({ status: "loading" });
  const [filter, setFilter] = useState<HistoryGroup | "all">("all");

  useEffect(() => {
    let active = true;
    listEapAudit(projectId, { entityType, entityId })
      .then((response) => {
        if (!active) return;
        if (response.status !== 200) {
          setState({ status: "error", message: "Não foi possível consultar o histórico." });
          return;
        }
        setState({
          status: "ready",
          entries: presentHistory(response.data.data, {
            statusLabel: recordedStatusLabel,
            date: recordedDate,
            civilDate: (value) => formatCivilDate(civilDateInput(value)),
          }),
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          message: error instanceof ApiError ? error.message : "Não foi possível consultar o histórico.",
        });
      });
    return () => {
      active = false;
    };
  }, [projectId, entityType, entityId, refreshKey]);

  if (state.status === "loading") {
    return <SkeletonList rows={3} label="Consultando histórico" rowClassName="h-10" />;
  }
  if (state.status === "error") {
    return <p role="alert" className="text-xs text-muted-foreground">{state.message}</p>;
  }
  if (state.entries.length === 0) {
    return <p className="text-xs text-muted-foreground">Nenhuma alteração registrada para este item.</p>;
  }

  const counts = groupCounts(state.entries);
  const active = filter !== "all" && counts.some((item) => item.key === filter) ? filter : "all";
  const visible = active === "all" ? state.entries : state.entries.filter((entry) => entry.group === active);

  return (
    <div className="motion-fade flex flex-col gap-5">
      {counts.length > 1 ? (
        <DrawerNav
          layout="inline"
          label="Filtrar histórico por tipo de evento"
          active={active}
          onSelect={(id) => setFilter(id as HistoryGroup | "all")}
          items={[
            { id: "all", label: "Todos", icon: History, count: state.entries.length },
            ...counts.map(({ key, count }) => ({
              id: key,
              label: HISTORY_GROUP_LABELS[key],
              icon: GROUP_ICON[key],
              count,
            })),
          ]}
        />
      ) : null}
      <ol
        key={active}
        className="motion-fade flex flex-col"
        aria-label="Histórico de alterações, do mais recente para o mais antigo"
      >
        {visible.map((entry, index) => (
          <HistoryRow key={entry.id} entry={entry} last={index === visible.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function HistoryRow({ entry, last }: { entry: HistoryEntry; last: boolean }) {
  const Icon = entry.tone === "cancel" ? Ban : GROUP_ICON[entry.group];
  const expandable = historyEntryHasDetails(entry);
  const trigger = historyDetailsTriggerLabel(entry);
  const detail = [entry.actor, entry.createdAt].filter(Boolean).join(" · ");

  return (
    <li className="relative flex items-start gap-3.5 pb-7 last:pb-0">
      {last ? null : <span className="absolute top-10 bottom-0 left-[17px] w-px bg-border/80" aria-hidden="true" />}
      <span className={cn("relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full ring-1 ring-inset", MARK[entry.tone])} aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <Collapsible className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1 pt-0.5">
            <p className="text-sm leading-snug font-semibold break-words text-foreground">{entry.title}</p>
            {detail ? <p className="text-[13px] leading-relaxed text-muted-foreground">{detail}</p> : null}
            {entry.transition ? (
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {entry.transition.from} → {entry.transition.to}
              </p>
            ) : null}
            {expandable ? (
              <>
                <CollapsibleTrigger
                  className="group mt-1 inline-flex items-center gap-0.5 rounded-[4px] text-xs font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  aria-label={`${trigger} do histórico`}
                >
                  {trigger}
                  <ChevronDown className="size-3 transition-transform group-data-[panel-open]:rotate-180" aria-hidden="true" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 flex flex-col gap-2 border-l-2 border-border pl-2.5">
                    {entry.fieldChanges.map((change) => (
                      <HistoryDetail key={change.field} label={change.label}>
                        <span className="text-muted-foreground">{change.previous}</span>
                        <span className="mx-1 text-muted-foreground" aria-hidden="true">
                          →
                        </span>
                        {change.next}
                      </HistoryDetail>
                    ))}
                    {entry.notes.map((note) => (
                      <HistoryDetail key={note.label} label={note.label}>
                        <span className="whitespace-pre-wrap">{note.text}</span>
                      </HistoryDetail>
                    ))}
                    {entry.cause ? <p className="text-xs text-muted-foreground">Motivo: {entry.cause}</p> : null}
                    {entry.related.map((related) => (
                      <p key={related.id} className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground/80">{related.kindLabel}:</span> {related.title}
                        {related.transition ? ` (${related.transition.from} → ${related.transition.to})` : null}
                      </p>
                    ))}
                  </div>
                </CollapsibleContent>
              </>
            ) : null}
          </div>
          <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium", PILL[entry.tone])}>
            {entry.kindLabel}
          </span>
        </div>
      </Collapsible>
    </li>
  );
}

function HistoryDetail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-foreground/80">{label}</p>
      <p className="text-xs leading-snug break-words text-foreground">{children}</p>
    </div>
  );
}
