"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { APP_PAGE_WIDTH } from "@/components/layout/app-page";
import { PageLoadError } from "@/components/page-load-error";
import { cn } from "@/lib/utils";

import type { ProjectDetail as ProjectDetailData } from "./load-project-detail";
import type { EapAccess } from "./eap-access";
import { projectUiCapabilities } from "./project-permissions";
import { ProjectCronograma } from "./project-cronograma";
import { ProjectOverview } from "./project-overview";
import { ProjectEap } from "./project-eap";

export function ProjectDetail({
  project,
  actor,
  openEap = false,
  openMilestoneId,
  openSchedule = false,
}: {
  project: ProjectDetailData;
  actor: { userId: string; globalRole: string };
  openEap?: boolean;
  /** Marco a abrir já no painel da EAP (link "Abrir na EAP" do cartão Marcos e Homologações). */
  openMilestoneId?: string;
  openSchedule?: boolean;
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
  // página (Visão Geral, EAP, Cronograma) anima; a visão inicial não, para as duas animações não se somarem.
  const view = openSchedule ? "cronograma" : openEap ? "eap" : "geral";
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

  return (
    <div className={cn(enter, APP_PAGE_WIDTH, "flex flex-col gap-5")}>
      <ProjectOverview key={project.id} project={project} access={access} onOpenEap={openEapView} />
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
