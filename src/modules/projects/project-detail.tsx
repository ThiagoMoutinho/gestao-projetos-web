"use client";

import { FileCheck2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { APP_PAGE_WIDTH } from "@/components/layout/app-page";
import { PageLoadError } from "@/components/page-load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import type { EapAccess } from "./eap-access";
import type { ProjectDetail as ProjectDetailData } from "./load-project-detail";
import { OverviewDetailDrawer } from "./overview-detail-drawer";
import { EmbeddedCards, SECTION_TONE } from "./overview-panel";
import { CardSkeleton, OverviewHeaderSkeleton, OverviewSkeleton } from "./overview-skeleton";
import { projectUiCapabilities } from "./project-permissions";

/**
 * Cada visão (Visão Geral, EAP, Cronograma, Entregas) fica em chunk próprio: só a aba da URL é baixada no cliente.
 * Query efetiva: sem `aba` = Visão Geral; `?aba=eap`; `?aba=cronograma`; `?aba=entregas` (+ `marco` só na EAP).
 */
const ProjectOverview = dynamic(() => import("./project-overview").then((module) => module.ProjectOverview), {
  loading: () => <OverviewSkeleton />,
});

const ProjectEap = dynamic(() => import("./project-eap").then((module) => module.ProjectEap), {
  loading: () => <EapViewSkeleton />,
});

const ProjectCronograma = dynamic(() => import("./project-cronograma").then((module) => module.ProjectCronograma), {
  loading: () => <CronogramaViewSkeleton />,
});

const ProjectDeliveries = dynamic(() => import("@/modules/deliveries/project-deliveries").then((module) => module.ProjectDeliveries), {
  loading: () => <DeliveriesViewSkeleton />,
});

const DeliveryComplianceCard = dynamic(() => import("./delivery-compliance-card").then((module) => module.DeliveryComplianceCard), {
  loading: () => <CardSkeleton nested label="Carregando conformidade de entrega" lines={4} />,
});

function EapViewSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-busy="true">
      <span className="sr-only">Carregando a EAP do projeto…</span>
      <OverviewHeaderSkeleton />
      <CardSkeleton nested label="Carregando a estrutura da EAP" lines={8} className="min-h-64" />
    </div>
  );
}

function CronogramaViewSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-busy="true">
      <span className="sr-only">Carregando o cronograma do projeto…</span>
      <div className="flex flex-wrap items-center justify-between gap-3 py-2" aria-hidden="true">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-12 shrink-0 rounded-xl motion-reduce:animate-none" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-40 motion-reduce:animate-none" />
            <Skeleton className="h-3 w-72 max-w-full motion-reduce:animate-none" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-28 motion-reduce:animate-none" />
          <Skeleton className="h-8 w-32 motion-reduce:animate-none" />
        </div>
      </div>
      <CardSkeleton nested label="Carregando o resumo do prazo" lines={5} />
      <CardSkeleton nested label="Carregando o cronograma por fase" lines={6} />
      <div className="grid gap-4 lg:grid-cols-2">
        <CardSkeleton nested label="Carregando reprogramações" lines={4} />
        <CardSkeleton nested label="Carregando solicitações" lines={4} />
      </div>
    </div>
  );
}

function DeliveriesViewSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-busy="true">
      <span className="sr-only">Carregando entregas e homologações do projeto…</span>
      <Skeleton className="h-8 w-40 motion-reduce:animate-none" />
      <CardSkeleton nested label="Carregando indicadores de entrega" lines={3} />
      <CardSkeleton nested label="Carregando a lista de entregas" lines={6} className="min-h-64" />
    </div>
  );
}

export function ProjectDetail({
  project,
  actor,
  openEap = false,
  openMilestoneId,
  openSchedule = false,
  openDeliveriesSection = false,
  openDeliveries = false,
}: {
  project: ProjectDetailData;
  actor: { userId: string; globalRole: string };
  openEap?: boolean;
  /** Marco a abrir já no painel da EAP (link "Abrir na EAP" do cartão Marcos e Homologações). */
  openMilestoneId?: string;
  openSchedule?: boolean;
  /** Seção completa Entregas e Homologações do projeto (`?aba=entregas`). */
  openDeliveriesSection?: boolean;
  /** Abre o painel contextual de Conformidade de Entrega (ex.: Ver conformidade na Visão Geral). */
  openDeliveries?: boolean;
}) {
  // Capacidades centralizadas (espelho da matriz da API); `access` alimenta EAP/cronograma sem if role nas telas.
  const access: EapAccess = projectUiCapabilities({
    userId: actor.userId,
    globalRole: actor.globalRole,
    ownerId: project.ownerId,
    memberRoles: project.memberRoles,
  }).access;
  const members = project.members;
  const people = members
    ? [...new Map(members.map((member) => [member.userId, member.name])).entries()]
        .map(([userId, name]) => ({
          userId,
          name,
          homologator: !members.some((member) => member.userId === userId && member.role === "FORNECEDOR"),
        }))
        .sort((left, right) => left.name.localeCompare(right.name, "pt-BR"))
    : null;
  const router = useRouter();

  // A entrada de uma página nova já é animada pelo PageTransition (template). Aqui só a TROCA de visão dentro da mesma
  // página (Visão Geral, EAP, Cronograma, Entregas) anima; a visão inicial não, para as duas animações não se somarem.
  const view = openDeliveriesSection ? "entregas" : openSchedule ? "cronograma" : openEap ? "eap" : "geral";
  const [lastView, setLastView] = useState(view);
  const [switched, setSwitched] = useState(false);
  if (view !== lastView) {
    setLastView(view);
    setSwitched(true);
  }
  const enter = switched ? "motion-enter" : "";

  function openEapView() {
    router.push(`/projetos/${project.id}?aba=eap`);
  }

  function openOverview() {
    router.push(`/projetos/${project.id}`);
  }

  if (openDeliveriesSection) {
    return (
      <div className={cn(enter, APP_PAGE_WIDTH, "flex flex-col gap-5")}>
        <ProjectDeliveries
          key={project.id}
          project={{
            id: project.id,
            name: project.name,
            status: project.status,
            ownerId: project.ownerId,
            memberRoles: project.memberRoles,
            classification: project.classification,
          }}
          actor={actor}
          onBack={openOverview}
        />
      </div>
    );
  }

  if (openSchedule) {
    return (
      <div className={cn(enter, APP_PAGE_WIDTH, "flex flex-col gap-5")}>
        <ProjectCronograma key={project.id} project={project} access={access} onBack={openOverview} onOpenEap={openEapView} onSaved={() => router.refresh()} />
      </div>
    );
  }

  if (openEap) {
    return (
      <div className={cn(enter, APP_PAGE_WIDTH, "flex flex-col gap-5")}>
        <ProjectEap
          key={project.id}
          projectId={project.id}
          projectName={project.name}
          phases={project.phases}
          initialMilestoneId={openMilestoneId}
          access={access}
          people={people}
          onBack={openOverview}
        />
      </div>
    );
  }

  const closed = project.status === "CONCLUIDO";

  return (
    <div className={cn(enter, APP_PAGE_WIDTH, "flex flex-col gap-5")}>
      <ProjectOverview key={project.id} project={project} access={access} onOpenEap={openEapView} />
      <OverviewDetailDrawer
        open={openDeliveries}
        onOpenChange={(next) => {
          if (!next) {
            router.replace(`/projetos/${project.id}`, { scroll: false });
          }
        }}
        title="Conformidade de Entrega"
        description="Documentos exigidos por versão para homologar o marco final e encerrar o projeto."
        eyebrow={project.name}
        icon={FileCheck2}
        iconClassName={SECTION_TONE.blue}
      >
        <EmbeddedCards.Provider value={{ slot: null }}>
          <DeliveryComplianceCard
            projectId={project.id}
            access={{
              userId: actor.userId,
              globalRole: actor.globalRole,
              memberRoles: project.memberRoles,
              isProjectManager: access.isProjectManager,
            }}
            closed={closed}
            classification={project.classification}
            members={(project.members ?? []).map((member) => ({
              userId: member.userId,
              name: member.name,
              role: member.role,
            }))}
            owner={{ id: project.ownerId, name: project.ownerName }}
          />
        </EmbeddedCards.Provider>
      </OverviewDetailDrawer>
    </div>
  );
}

export function ProjectAccessDenied({ message }: { message: string }) {
  return (
    <div className={cn(APP_PAGE_WIDTH, "flex flex-col gap-5")}>
      <PageLoadError title="Acesso negado" description={message} />
    </div>
  );
}

export function ProjectDetailError({ message }: { message: string }) {
  return (
    <div className={cn(APP_PAGE_WIDTH, "flex flex-col gap-5")}>
      <PageLoadError title="Não foi possível carregar o projeto" message={message} />
    </div>
  );
}
