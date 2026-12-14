"use client";

import { ArrowLeft, PackageCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { PageLoadError } from "@/components/page-load-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { GetProject200RolesItem } from "@/lib/api/generated/model/getProject200RolesItem";
import type { ProjectClassification } from "@/lib/api/generated/model/projectClassification";

import { DeliveriesPage } from "./deliveries-page";
import { loadProjectDeliveries, type DeliveriesSnapshot } from "./load-deliveries";

type State =
  | { status: "loading" }
  | { status: "ready"; snapshot: DeliveriesSnapshot }
  | { status: "error"; message: string };

/**
 * Seção Entregas e Homologações do projeto: mesma experiência da tela consolidada,
 * restrita às versões e à fila deste projeto.
 */
export function ProjectDeliveries({
  project,
  actor,
  onBack,
}: {
  project: {
    id: string;
    name: string;
    status: string;
    ownerId: string;
    memberRoles: readonly GetProject200RolesItem[];
    classification: ProjectClassification | null;
  };
  actor: { userId: string; globalRole: string };
  onBack: () => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    loadProjectDeliveries({
      id: project.id,
      name: project.name,
      status: project.status,
      roles: project.memberRoles,
      isOwner: project.ownerId === actor.userId,
      classification: project.classification,
    })
      .then((snapshot) => {
        if (active) setState({ status: "ready", snapshot });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "A consulta das entregas deste projeto falhou.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [project.id, project.name, project.status, project.memberRoles, project.ownerId, project.classification, actor.userId, attempt]);

  if (state.status === "loading") {
    return (
      <div className="flex flex-col gap-5" role="status" aria-label="Carregando entregas e homologações">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-10 w-full max-w-md rounded-lg" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col gap-4">
        <Button type="button" variant="ghost" size="sm" className="w-fit gap-1.5 text-muted-foreground" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> Visão Geral
        </Button>
        <PageLoadError
          title="Não foi possível carregar as entregas"
          description={state.message}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" size="sm" className="w-fit gap-1.5 text-muted-foreground" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> Visão Geral
        </Button>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PackageCheck className="size-3.5" aria-hidden="true" />
          Escopo deste projeto
        </p>
      </div>
      <DeliveriesPage snapshot={state.snapshot} viewerRole={actor.globalRole} scopedProjectId={project.id} />
    </div>
  );
}
