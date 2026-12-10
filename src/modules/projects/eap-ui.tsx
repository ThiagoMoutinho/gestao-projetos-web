import type { ComponentType, ReactNode } from "react";
import { Check, Flag, Folder } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Peças visuais compartilhadas pelos painéis de criação, edição e detalhes de fase, tarefa e marco da EAP. Elas definem
 * o padrão visual desses painéis: mudou aqui, muda nos três. Os campos e as regras de negócio ficam em cada painel.
 */

export type EapItemKind = "phase" | "task" | "milestone";

const KIND_LABEL: Record<EapItemKind, string> = { phase: "Fase", task: "Tarefa", milestone: "Marco" };
const KIND_ICON = { phase: Folder, task: Check, milestone: Flag } as const;

/** Cor de cada tipo (mesmos tons do menu "Novo item"): fase na cor primária, tarefa em azul de execução, marco em violeta. */
const KIND_TONE: Record<EapItemKind, string> = {
  phase: "bg-primary/12 text-primary ring-primary/25",
  task: "bg-status-running-soft text-status-running-ink ring-status-running/30",
  milestone: "bg-status-validation-soft text-status-validation-ink ring-status-validation/30",
};

const KIND_EYEBROW: Record<EapItemKind, string> = {
  phase: "text-primary",
  task: "text-status-running-ink",
  milestone: "text-status-validation-ink",
};

/** Estilo do quadradinho de ícone de cada tipo (usado também nas linhas e cartões da EAP). */
export function eapKindTile(kind: EapItemKind) {
  return KIND_TONE[kind];
}

export function eapKindLabel(kind: EapItemKind) {
  return KIND_LABEL[kind];
}

export function eapKindIcon(kind: EapItemKind) {
  return KIND_ICON[kind];
}

/** Cabeçalho fixo do painel: ícone do tipo, chamada (eyebrow), título e uma linha de aviso opcional. */
export function EapPanelHeader({
  kind,
  icon,
  tone,
  eyebrow,
  title,
  hint,
  actions,
}: {
  /** Tipo do item da EAP (define ícone e cor). Os painéis fora da EAP (ex.: detalhes da Visão Geral) informam `icon` e `tone`. */
  kind?: EapItemKind;
  icon?: ComponentType<{ className?: string }>;
  /** Cores do quadradinho do ícone (classes), quando não há `kind`. */
  tone?: string;
  eyebrow: string;
  /** Elemento do título (o `SheetTitle` do painel de criação ou um `h2`), com as classes de tamanho já aplicadas. */
  title: ReactNode;
  hint?: ReactNode;
  actions: ReactNode;
}) {
  const Icon = icon ?? (kind ? KIND_ICON[kind] : Folder);
  const toneClass = tone ?? (kind ? KIND_TONE[kind] : KIND_TONE.phase);
  const eyebrowClass = kind ? KIND_EYEBROW[kind] : "text-primary";
  return (
    <header className="flex min-h-[104px] shrink-0 items-start justify-between gap-4 border-b border-border/80 bg-muted/30 px-6 pt-5 pb-4 dark:border-border">
      <div className="flex min-w-0 items-start gap-3.5">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset", toneClass)} aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 pt-0.5">
          <span className={cn("mb-1.5 block text-[11px] leading-none font-bold tracking-[0.12em] uppercase", eyebrowClass)}>{eyebrow}</span>
          {title}
          {hint}
        </div>
      </div>
      {actions}
    </header>
  );
}

/** Faixa logo abaixo do cabeçalho: código/tipo do item e a situação (sem repetir o ícone do cabeçalho). */
export function EapContextStrip({ kind, code, badge, className }: { kind: EapItemKind; code: string; badge: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "-mx-6 mb-4 flex items-center justify-between gap-3 border-b border-border/80 bg-card px-6 py-3 dark:border-border",
        className,
      )}
    >
      <span className="min-w-0 truncate text-xs text-muted-foreground">
        Item da EAP · <strong className="font-semibold text-foreground">{code} · {KIND_LABEL[kind]}</strong>
      </span>
      {badge}
    </div>
  );
}

/** Cartão de seção do formulário: faixa de título com fundo suave e o conteúdo abaixo. */
export function EapSection({
  title,
  subtitle,
  aside,
  tone = "plain",
  children,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  tone?: "plain" | "accent";
  children: ReactNode;
}) {
  const accent = tone === "accent";
  return (
    <section
      className={cn(
        "mt-3 overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:shadow-none",
        accent ? "border-primary/30" : "border-border/80 dark:border-border",
      )}
    >
      <div
        className={cn(
          "flex justify-between gap-3 border-b px-5 py-3.5",
          subtitle ? "items-start" : "items-center",
          accent ? "border-primary/15 bg-primary/5" : "border-border/60 bg-muted/35 dark:border-border dark:bg-muted/20",
        )}
      >
        <div className="min-w-0 flex-1">
          <strong className="block text-[13.5px] leading-snug font-semibold text-foreground">{title}</strong>
          {subtitle ? <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{subtitle}</span> : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
