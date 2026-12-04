"use client";

import { BookOpen, Briefcase, Building2, CircleAlert, Compass, FileText, Info, Layers, Target, Users, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";

import { RichText } from "@/components/ui/rich-text";

import { meaningfulText } from "./field-display";
import { CONTEXT_KEYS, fieldOf, LABELS } from "./institutional-about";
import { parseSectors } from "./institutional-sectors";
import type { Overview } from "./institutional-shared";
import { DrawerCard, DrawerCount as Count, DrawerEmpty, DrawerNav } from "./overview-detail-drawer";

type TabId = "ficha" | "sistema" | "contexto" | "resultados";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "ficha", label: "Ficha", icon: Building2 },
  { id: "sistema", label: "Sistema", icon: Info },
  { id: "contexto", label: "Contexto", icon: BookOpen },
  { id: "resultados", label: "Resultados", icon: Target },
];

const CONTEXT_CAPTION: Record<string, string> = { PROBLEM: "A dor que o projeto resolve.", PURPOSE: "Para que o projeto existe.", SCOPE: "O que está dentro (e fora) da entrega." };
const CONTEXT_ICON: Record<string, LucideIcon> = { PROBLEM: CircleAlert, PURPOSE: Compass, SCOPE: Layers };

const NOT_INFORMED = <DrawerEmpty />;

/** Fato da ficha: rótulo e valor, no mesmo espírito dos fatos da EAP. */
function Fact({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-border/80 bg-muted/20 p-3.5 dark:border-border dark:bg-muted/10">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 ring-inset" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="mb-1 block text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
        <span className="block text-[13px] leading-snug font-semibold break-words text-foreground">{children}</span>
      </span>
    </div>
  );
}

/** Texto longo em markdown; campo vazio vira aviso discreto. */
function Prose({ text }: { text: string | null }) {
  if (!text) return NOT_INFORMED;
  return (
    <div className="max-w-prose text-[11.5px] leading-[1.65] text-foreground/80 [&_p]:mb-3 [&_p:last-child]:mb-0 [&_strong]:text-foreground">
      <RichText markdown={text} />
    </div>
  );
}

/**
 * Painel de detalhes do card "Sobre o projeto". Mesmo casco visual dos detalhes da EAP: seções com faixa de título
 * (`DrawerCard` / `EapSection`) e navegação por abas no topo.
 */
export function AboutDrawerContent({ data, description, summary, expected }: { data: Overview; description: string | null; summary: string | null; expected: string[] }) {
  const nav = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TabId>("ficha");

  function choose(id: string) {
    setTab(id as TabId);
    nav.current?.closest<HTMLElement>("[role=region]")?.scrollTo({ top: 0 });
  }

  const sectors = parseSectors(fieldOf(data, "BENEFITED_SECTORS").published?.value ?? "");
  const area = meaningfulText(fieldOf(data, "REQUESTING_AREA").published?.value);
  const company = meaningfulText(fieldOf(data, "RESPONSIBLE_COMPANY").published?.value);

  return (
    <div className="flex flex-col gap-2.5">
      <DrawerNav wrapperRef={nav} label="Partes do painel" active={tab} onSelect={choose} items={TABS.map(({ id, label, icon }) => ({ id, label, icon }))} />

      <div key={tab} role="group" aria-label={TABS.find((item) => item.id === tab)?.label} className="motion-fade flex flex-col gap-2.5">
        {tab === "ficha" ? (
          <>
            <DrawerCard icon={Building2} title="Ficha institucional" caption="Quem solicitou e quem entrega.">
              <div className="grid gap-3 sm:grid-cols-2">
                <Fact icon={Building2} label={LABELS.REQUESTING_AREA}>
                  {area ?? NOT_INFORMED}
                </Fact>
                <Fact icon={Briefcase} label={LABELS.RESPONSIBLE_COMPANY}>
                  {company ?? NOT_INFORMED}
                </Fact>
              </div>
            </DrawerCard>
            <DrawerCard
              icon={Users}
              title={LABELS.BENEFITED_SECTORS}
              caption="Áreas que usam o sistema."
              aside={sectors.length > 0 ? <Count value={sectors.length} /> : null}
            >
              {sectors.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {sectors.map((sector) => (
                    <li key={sector} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-foreground">
                      {sector}
                    </li>
                  ))}
                </ul>
              ) : (
                NOT_INFORMED
              )}
            </DrawerCard>
          </>
        ) : null}

        {tab === "sistema" ? (
          <DrawerCard icon={Info} title={LABELS.SYSTEM_DESCRIPTION} caption="O que é o sistema e como funciona.">
            <Prose text={description} />
          </DrawerCard>
        ) : null}

        {tab === "contexto" ? (
          CONTEXT_KEYS.map((key) => (
            <DrawerCard key={key} icon={CONTEXT_ICON[key] ?? FileText} title={LABELS[key]} caption={CONTEXT_CAPTION[key]}>
              <Prose text={meaningfulText(fieldOf(data, key).published?.value)} />
            </DrawerCard>
          ))
        ) : null}

        {tab === "resultados" ? (
          <>
            {summary ? (
              <DrawerCard icon={FileText} title={LABELS.RESULTS_SUMMARY} caption="O que foi alcançado até agora.">
                <Prose text={summary} />
              </DrawerCard>
            ) : null}
            <DrawerCard
              icon={Target}
              title="Principais resultados esperados"
              caption="Metas a acompanhar."
              aside={expected.length > 0 ? <Count value={expected.length} /> : null}
            >
              {expected.length > 0 ? (
                <ol className="flex flex-col gap-3">
                  {expected.map((text, index) => (
                    <li key={`${index}-${text}`} className="flex items-start gap-3.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-status-done-soft text-xs font-semibold text-status-done-ink ring-1 ring-status-done/20 ring-inset" aria-hidden="true">
                        {index + 1}
                      </span>
                      <p className="min-w-0 pt-0.5 text-[11.5px] leading-relaxed break-words text-foreground/80">{text}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                NOT_INFORMED
              )}
            </DrawerCard>
          </>
        ) : null}
      </div>
    </div>
  );
}
