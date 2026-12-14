import { ApiError } from "@/lib/api/fetcher";
import { listDeliveryVersions } from "@/lib/api/generated/conformidade-de-entrega/conformidade-de-entrega";
import type { ListDeliveryVersions200DataItem } from "@/lib/api/generated/model/listDeliveryVersions200DataItem";
import { listProjectMembers } from "@/lib/api/generated/participantes/participantes";
import { listProjects } from "@/lib/api/generated/projetos/projetos";
import { canCreateDeliveryVersion, deliveryCreationBlockReason, type DeliveryCreationBlockReason } from "@/modules/projects/delivery-compliance";
import { hasManagementRole } from "@/modules/projects/project-permissions";

import { collectProjectDeliveries, type DeliveryLine } from "./deliveries-portfolio";

/** Entrega com o registro completo da versão (documentos, validadores e conformidade) para o painel de detalhes. */
export type DeliveryRecord = DeliveryLine & { version: ListDeliveryVersions200DataItem };

export type DeliveriesSnapshot = {
  rows: DeliveryRecord[];
  /** Projetos visíveis ao usuário (base dos filtros da tabela e de homologações). */
  projects: Array<{ id: string; name: string }>;
  /** Projetos em que o usuário pode criar uma nova versão de entrega (papel elegível, aberto e com fornecedor). */
  eligibleProjects: Array<{ id: string; name: string }>;
  /** Projetos cuja consulta de entregas falhou: a tela avisa que a lista pode estar incompleta. */
  unavailable: number;
  /**
   * Motivo que impede nova versão quando a tela está restrita a um projeto.
   * Ausente na visão consolidada, em que cada projeto tem a própria regra.
   */
  creationBlock?: DeliveryCreationBlockReason | null;
};

/** Consultas em paralelo, no máximo `limit` por vez, para não sobrecarregar a API com muitos projetos. */
async function inBatches<T, R>(items: ReadonlyArray<T>, limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += limit) {
    results.push(...(await Promise.all(items.slice(start, start + limit).map(task))));
  }
  return results;
}

/**
 * Entregas (versões de entrega) de todos os projetos que o usuário enxerga. Não há endpoint institucional: a lista de projetos e as
 * entregas de cada um vêm dos endpoints existentes, que já aplicam as permissões. Se a consulta de um projeto falhar, só ele fica
 * de fora (contado em `unavailable`); nada é inventado.
 */
export async function loadDeliveries(): Promise<DeliveriesSnapshot> {
  const listed = await listProjects();
  if (listed.status !== 200) {
    throw new ApiError(listed.status, "HTTP_ERROR", "Não foi possível consultar os projetos.");
  }

  const projects = listed.data.data.map((project) => ({ id: project.id, name: project.name })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  const perProject = await inBatches(listed.data.data, 6, async (project) => {
    const [versions, members] = await Promise.allSettled([listDeliveryVersions(project.id), listProjectMembers(project.id)]);
    const versionsOk = versions.status === "fulfilled" && versions.value.status === 200 ? versions.value.data : null;
    const membersOk = members.status === "fulfilled" && members.value.status === 200 ? members.value.data.data : null;
    const hasSupplier = versionsOk
      ? versionsOk.summary.hasSupplier
      : membersOk
        ? membersOk.some((member) => member.role === "FORNECEDOR")
        : false;
    const eligible = canCreateDeliveryVersion(
      {
        userId: "",
        globalRole: "",
        memberRoles: project.roles,
        // A lista já informa se o usuário é dono (`isOwner`); o papel de gestão usa o mesmo helper central.
        isProjectManager: project.isOwner || hasManagementRole(project.roles),
      },
      {
        closed: project.status === "CONCLUIDO",
        hasSupplier,
        classification: project.classification,
      },
    );
    const collected = collectProjectDeliveries(
      { id: project.id, name: project.name },
      versionsOk ? { status: 200, data: versionsOk.data } : null,
      membersOk ? { status: 200, data: membersOk.map((member) => ({ role: member.role, name: member.user.name })) } : null,
    );
    return { ...collected, project: { id: project.id, name: project.name }, eligible };
  });

  const eligibleProjects = perProject
    .filter((entry) => entry.eligible)
    .map((entry) => entry.project)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return {
    rows: perProject.flatMap((entry) => entry.rows),
    projects,
    eligibleProjects,
    unavailable: perProject.filter((entry) => !entry.ok).length,
  };
}

/**
 * Entregas de um único projeto (seção interna Entregas e Homologações). Mesmas regras e endpoints
 * da visão consolidada, sem misturar registros de outros projetos.
 */
export async function loadProjectDeliveries(project: {
  id: string;
  name: string;
  status: string;
  roles: Parameters<typeof hasManagementRole>[0];
  isOwner: boolean;
  classification: string | null;
}): Promise<DeliveriesSnapshot> {
  const [versions, members] = await Promise.allSettled([listDeliveryVersions(project.id), listProjectMembers(project.id)]);
  const versionsOk = versions.status === "fulfilled" && versions.value.status === 200 ? versions.value.data : null;
  const membersOk = members.status === "fulfilled" && members.value.status === 200 ? members.value.data.data : null;
  const hasSupplier = versionsOk
    ? versionsOk.summary.hasSupplier
    : membersOk
      ? membersOk.some((member) => member.role === "FORNECEDOR")
      : false;
  const access = {
    userId: "",
    globalRole: "",
    memberRoles: project.roles,
    isProjectManager: project.isOwner || hasManagementRole(project.roles),
  };
  const projectState = {
    closed: project.status === "CONCLUIDO",
    hasSupplier,
    classification: project.classification,
  };
  const creationBlock = deliveryCreationBlockReason(access, projectState);
  const eligible = canCreateDeliveryVersion(access, projectState);
  const collected = collectProjectDeliveries(
    { id: project.id, name: project.name },
    versionsOk ? { status: 200, data: versionsOk.data } : null,
    membersOk ? { status: 200, data: membersOk.map((member) => ({ role: member.role, name: member.user.name })) } : null,
  );
  const entry = { id: project.id, name: project.name };

  return {
    rows: collected.rows,
    projects: [entry],
    eligibleProjects: eligible ? [entry] : [],
    unavailable: collected.ok ? 0 : 1,
    creationBlock,
  };
}
