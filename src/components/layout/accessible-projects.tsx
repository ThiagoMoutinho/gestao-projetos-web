"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { listProjects } from "@/lib/api/generated/projetos/projetos";
import type { ListProjects200DataItemStatus } from "@/lib/api/generated/model/listProjects200DataItemStatus";

export type AccessibleProject = { id: string; name: string; glpiTicketId: string | null; status: ListProjects200DataItemStatus };

type State = { projects: AccessibleProject[] | null; status: "loading" | "ready" | "error"; reload: () => void };

const AccessibleProjectsContext = createContext<State>({
  projects: null,
  status: "loading",
  reload: () => undefined,
});

/**
 * Projetos que o usuário pode acessar (a API aplica as permissões), compartilhados entre o menu lateral e a busca.
 * `projects` é null enquanto carrega ou se a consulta falhar; em erro, tenta de novo automaticamente uma vez.
 */
export function AccessibleProjectsProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<AccessibleProject[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    listProjects()
      .then((response) => {
        if (!active) {
          return;
        }
        if (response.status === 200) {
          setProjects(
            response.data.data
              .map((project) => ({ id: project.id, name: project.name, glpiTicketId: project.glpiTicketId, status: project.status }))
              .sort((left, right) => left.name.localeCompare(right.name, "pt-BR")),
          );
          setStatus("ready");
        } else {
          setProjects(null);
          setStatus("error");
        }
      })
      .catch(() => {
        if (active) {
          setProjects(null);
          setStatus("error");
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Após falha (ex.: migration pendente que já foi corrigida), tenta de novo sem exigir F5.
  useEffect(() => {
    if (status !== "error" || attempt > 0) {
      return;
    }
    const timer = window.setTimeout(() => setAttempt(1), 1500);
    return () => window.clearTimeout(timer);
  }, [status, attempt]);

  const value = useMemo(() => ({ projects, status, reload }), [projects, status, reload]);
  return <AccessibleProjectsContext.Provider value={value}>{children}</AccessibleProjectsContext.Provider>;
}

export function useAccessibleProjects() {
  return useContext(AccessibleProjectsContext);
}
