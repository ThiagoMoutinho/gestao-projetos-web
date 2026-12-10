"use client";

import { X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ComponentType } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { EapPanelHeader, EapSection } from "./eap-ui";

/**
 * Peças visuais compartilhadas pelos Sheets da Visão Geral e correlatos.
 * Casco do painel: mesmo da EAP (`EapPanelHeader`, corpo `bg-muted/50`).
 * Cartões internos: mesma linguagem das seções da EAP (`EapSection`) — faixa de título + corpo.
 * Referência de composição: Linha do tempo (`DrawerNav` + `DrawerCard`).
 */
export function DrawerChip({
  icon: Icon,
  children,
  className,
  strong = false,
}: {
  icon?: ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
  /** Destaque do chip principal (ex.: total). */
  strong?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-label font-medium whitespace-nowrap",
        strong ? "border-primary/25 bg-primary/10 text-primary" : "border-border/70 bg-card/70 text-muted-foreground dark:border-border",
        className,
      )}
    >
      {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/**
 * Cartão de conteúdo do Sheet: o mesmo casco das seções da EAP (`EapSection`) — faixa de título + corpo, sem ícone na faixa
 * (o ícone do sheet fica só no `EapPanelHeader`). A prop `icon` permanece opcional por compatibilidade com os usos atuais.
 */
export function DrawerCard({
  icon: _Icon,
  title,
  caption,
  aside,
  children,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  caption?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("[&>section]:mt-0", className)}>
      <EapSection title={title} subtitle={caption} aside={aside}>
        {children}
      </EapSection>
    </div>
  );
}

/**
 * Cabeçalho de seção em superfície única (Sobre o projeto / Resumo): tipografia alinhada à EAP.
 */
export function DrawerSectionHead({
  icon: Icon,
  title,
  caption,
  aside,
  id,
  divided = true,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  caption?: string;
  aside?: React.ReactNode;
  id?: string;
  /** Linha sob o cabeçalho; desligar quando a superfície já separa as seções por espaço. */
  divided?: boolean;
}) {
  return (
    <header className={cn("mb-4 flex items-start gap-3", divided && "border-b border-border/60 pb-3.5 dark:border-border")}>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 ring-inset" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 id={id} className="text-[13.5px] leading-snug font-semibold text-foreground">
          {title}
        </h3>
        {caption ? <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{caption}</p> : null}
      </div>
      {aside}
    </header>
  );
}

/** Contador discreto do cabeçalho de um `DrawerCard`. */
export function DrawerCount({ value }: { value: number }) {
  return <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2 py-0.5 text-label font-semibold tabular-nums text-foreground">{value}</span>;
}

/** Estado vazio discreto ("Não informado", "Não definido"…). */
export function DrawerEmpty({ children = "Não informado" }: { children?: React.ReactNode }) {
  return <p className="w-fit rounded-full border border-dashed px-3 py-1 text-xs text-muted-foreground">{children}</p>;
}

export type DrawerNavItem = { id: string; label: string; icon: ComponentType<{ className?: string }>; count?: number };

/**
 * Barra de navegação fixa no topo da área rolável do painel: pílulas com ícone, rótulo e, se houver, a quantidade.
 * Fundo opaco e z-index acima do conteúdo (ícones da timeline, cartões) para o scroll não atravessar o filtro.
 * No Sobre o projeto leva a cada seção; na Linha do tempo filtra os eventos por tipo.
 *
 * Em `inline`, os nomes ficam ao lado dos ícones enquanto couberem; se a faixa ficar apertada, os inativos
 * passam a ícone + contagem (o ativo mantém o rótulo) para evitar scroll horizontal.
 */
export function DrawerNav({
  items,
  active,
  onSelect,
  label,
  wrapperRef,
  layout = "sheet",
}: {
  items: DrawerNavItem[];
  active: string;
  onSelect: (id: string) => void;
  label: string;
  wrapperRef?: React.Ref<HTMLDivElement>;
  /**
   * `sheet`: sticky no topo da área rolável do OverviewDetailDrawer (Linha do tempo).
   * `inline`: mesmo visual das pílulas, sem sticky/bleed — uso embutido (Cronograma, histórico da EAP).
   */
  layout?: "sheet" | "inline";
}) {
  const navRef = useRef<HTMLElement>(null);
  const compactRef = useRef(false);
  const widthRef = useRef(0);
  const [compact, setCompact] = useState(false);
  const inline = layout === "inline";

  useLayoutEffect(() => {
    compactRef.current = compact;
  }, [compact]);

  useLayoutEffect(() => {
    if (!inline) {
      setCompact(false);
      return;
    }
    const el = navRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.clientWidth;
      if (!compactRef.current) {
        if (el.scrollWidth > width + 1) setCompact(true);
      } else if (width > widthRef.current) {
        // Largura cresceu: tenta de novo com todos os rótulos; o efeito abaixo recolhe se ainda não couber.
        setCompact(false);
      }
      widthRef.current = width;
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [inline, items, active]);

  useLayoutEffect(() => {
    if (!inline || compact) return;
    const el = navRef.current;
    if (el && el.scrollWidth > el.clientWidth + 1) setCompact(true);
  }, [inline, compact, items, active]);

  return (
    <div
      ref={wrapperRef}
      className={cn(
        layout === "sheet"
          ? "sticky -top-5 z-20 -mx-6 -mt-5 border-b border-border/80 bg-card px-6 py-2.5 dark:border-border"
          : "border-b border-border/80 py-2 dark:border-border",
      )}
    >
      <nav
        ref={navRef}
        aria-label={label}
        className={cn("flex gap-1", inline ? "flex-nowrap overflow-hidden" : "flex-wrap")}
      >
        {items.map(({ id, label: text, icon: Icon, count }) => {
          const selected = active === id;
          const showLabel = layout === "sheet" || selected || !compact;
          const buttonProps = {
            type: "button" as const,
            "aria-label": count !== undefined ? `${text} (${count})` : text,
            "aria-current": selected ? ("true" as const) : undefined,
            onClick: () => onSelect(id),
            className: cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs font-medium transition-[color,background-color,border-color] duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              selected
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            ),
          };
          const content = (
            <>
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {showLabel ? text : <span className="sr-only">{text}</span>}
              {count !== undefined ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-label font-semibold transition-colors duration-200 ease-out motion-reduce:transition-none",
                    selected ? "bg-primary/15" : "bg-muted text-foreground/80",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </>
          );

          if (showLabel) {
            return (
              <button key={id} {...buttonProps}>
                {content}
              </button>
            );
          }

          return (
            <Tooltip key={id}>
              <TooltipTrigger render={<button {...buttonProps} />}>{content}</TooltipTrigger>
              <TooltipContent side="top">{text}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </div>
  );
}

/** Seção em cartão do painel: a mesma do formulário e dos detalhes da EAP (faixa de título suave e conteúdo abaixo). */
export function DrawerSection({ title, subtitle, id, className, children }: { title: string; subtitle: string; id?: string; className?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={cn("scroll-mt-2 [&>section]:mt-0", className)}>
      <EapSection title={title} subtitle={subtitle}>
        {children}
      </EapSection>
    </div>
  );
}

/**
 * Painel lateral de detalhes dos cartões da Visão Geral (Sobre o projeto, Equipe, Resumo executivo, Linha do tempo, Marcos e
 * Evidências). Abre pela direita (~620 px / ~38,75 rem no desktop, quase a tela toda no celular), com cabeçalho fixo (ícone,
 * título, descrição, fechar e faixa de contexto opcional), uma única área central com rolagem independente e rodapé fixo
 * apenas quando `footer` é informado. Usa o `Sheet` existente: a animação de entrada e saída é a dele (desligada com
 * movimento reduzido) e o foco volta ao botão que abriu o painel. O conteúdo só é montado enquanto o painel está aberto.
 */
export function OverviewDetailDrawer({
  open,
  onOpenChange,
  title,
  description,
  icon,
  iconClassName,
  eyebrow = "Visão geral do projeto",
  meta,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  /** Cores do quadradinho do ícone (as mesmas do cabeçalho do cartão). */
  iconClassName: string;
  /** Chamada acima do título (padrão: "Visão geral do projeto"). */
  eyebrow?: string;
  /** Faixa de contexto fixa sob o cabeçalho (contadores, indicadores): use `DrawerChip`. */
  meta?: React.ReactNode;
  /** Rodapé fixo: só para ações relevantes. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        showCloseButton={false}
        // Esc num campo de seleção (combobox) com a lista fechada não fecha o painel por padrão: aqui ele fecha, como nos demais campos.
        onKeyDownCapture={(event) => {
          const target = event.target as HTMLElement;
          if (event.key === "Escape" && target.getAttribute("role") === "combobox" && target.getAttribute("aria-expanded") !== "true") {
            event.preventDefault();
            onOpenChange(false);
          }
        }}
        overlayClassName="bg-[rgba(13,25,42,0.2)] supports-backdrop-filter:backdrop-blur-[1px]"
        className="w-full gap-0 overflow-hidden bg-card p-0 shadow-[0_18px_48px_rgba(16,24,40,0.16)] ease-out motion-reduce:transition-none data-[side=right]:w-full data-[side=right]:sm:max-w-[min(620px,94vw)]"
      >
        <div className="flex h-full min-h-0 flex-col">
          <EapPanelHeader
            icon={icon}
            tone={iconClassName}
            eyebrow={eyebrow}
            title={<SheetTitle className="max-w-[460px] truncate text-[19px] leading-[1.35] font-semibold text-foreground">{title}</SheetTitle>}
            hint={<SheetDescription className="mt-[7px] block text-xs text-muted-foreground">{description}</SheetDescription>}
            actions={
              <SheetClose render={<Button type="button" variant="ghost" size="icon-sm" aria-label={`Fechar: ${title}`} />}>
                <X aria-hidden="true" />
              </SheetClose>
            }
          />
          {meta ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/80 bg-card px-6 py-3 dark:border-border">{meta}</div>
          ) : null}
          <div
            tabIndex={0}
            role="region"
            aria-label={`Detalhes: ${title}`}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/50 px-6 py-5 outline-none [scrollbar-gutter:stable] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            {/* Contrato do painel: conteúdo (listas, DrawerNav, layout reads) só enquanto aberto. */}
            {open ? children : null}
          </div>
          {open && footer ? <footer className="shrink-0 border-t border-border/80 bg-card px-6 py-3 dark:border-border">{footer}</footer> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
