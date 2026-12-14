/**
 * Lógica pura da tela Entregas e Homologações (sem React), testável isoladamente. "Entrega" é a versão de entrega de um projeto
 * (a mesma da Conformidade de Entrega); aqui só se reúnem e se resumem os registros que a API já devolve, sem regras novas.
 */

import { NATURE_LABEL, type Conformity, type Nature } from "../projects/delivery-compliance.ts";

export type DeliveryStatus = "CONFORME" | "EM_HOMOLOGACAO" | "COM_PENDENCIA" | "AGUARDANDO_ENVIO";

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; tone: "success" | "info" | "danger" | "warning"; hint: string }> = {
  CONFORME: { label: "Conforme", tone: "success", hint: "Todos os documentos obrigatórios estão aprovados ou dispensados." },
  EM_HOMOLOGACAO: { label: "Em homologação", tone: "info", hint: "Há documento enviado aguardando a validação do responsável." },
  COM_PENDENCIA: { label: "Com pendência", tone: "danger", hint: "Há documento rejeitado: é preciso reenviar a versão corrigida." },
  AGUARDANDO_ENVIO: { label: "Aguardando envio", tone: "warning", hint: "Há documento obrigatório ainda não enviado." },
};

/** Situação da entrega, deduzida só da conformidade que a API calcula (nada é reclassificado aqui). Rejeição pesa mais que validação em curso. */
export function deliveryStatus(conformity: Pick<Conformity, "conforming" | "rejected" | "awaitingValidation">): DeliveryStatus {
  if (conformity.conforming) return "CONFORME";
  if (conformity.rejected > 0) return "COM_PENDENCIA";
  if (conformity.awaitingValidation > 0) return "EM_HOMOLOGACAO";
  return "AGUARDANDO_ENVIO";
}

export type DeliveryLine = {
  id: string;
  projectId: string;
  projectName: string;
  suppliers: string[];
  versionLabel: string;
  nature: Nature;
  createdAt: string;
  documents: number;
  status: DeliveryStatus;
};

export type DeliveryTotals = { total: number; conforming: number; inHomologation: number; withPendency: number };

export function deliveryTotals(lines: ReadonlyArray<Pick<DeliveryLine, "status">>): DeliveryTotals {
  return {
    total: lines.length,
    conforming: lines.filter((line) => line.status === "CONFORME").length,
    inHomologation: lines.filter((line) => line.status === "EM_HOMOLOGACAO").length,
    withPendency: lines.filter((line) => line.status === "COM_PENDENCIA").length,
  };
}

export type ChecklistCounts = { completed: number; open: number; toCorrect: number };

/**
 * Progresso documental da versão, só com as contagens que a API já devolve.
 * Concluídos: aprovados ou dispensados. Em aberto: pendentes de envio, em validação ou rejeitados.
 */
export function deliveryChecklistCounts(conformity: {
  approved: number;
  dispensed: number;
  pending: number;
  rejected: number;
  awaitingValidation: number;
}): ChecklistCounts {
  return {
    completed: conformity.approved + conformity.dispensed,
    open: conformity.pending + conformity.awaitingValidation + conformity.rejected,
    toCorrect: conformity.rejected,
  };
}

const plain = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Título exibido da entrega: a versão lógica do produto. */
export function deliveryTitle(line: Pick<DeliveryLine, "versionLabel">) {
  return `Versão ${line.versionLabel}`;
}

export type DeliverySort = "recent" | "oldest" | "pendency" | "project";

export type DeliveryFilters = {
  query: string;
  projectId: string;
  status: DeliveryStatus | "";
  supplier?: string;
  sort?: DeliverySort;
};

const PENDENCY_ORDER: Record<DeliveryStatus, number> = {
  COM_PENDENCIA: 0,
  EM_HOMOLOGACAO: 1,
  AGUARDANDO_ENVIO: 2,
  CONFORME: 3,
};

/** Fornecedores únicos presentes na lista de entregas, em ordem alfabética. */
export function deliverySuppliers(lines: ReadonlyArray<Pick<DeliveryLine, "suppliers">>): string[] {
  const names = new Set<string>();
  for (const line of lines) {
    for (const supplier of line.suppliers) {
      const trimmed = supplier.trim();
      if (trimmed) names.add(trimmed);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Busca por título, projeto, fornecedor e natureza (sem acento nem caixa) e filtros por projeto, fornecedor e situação. */
export function filterDeliveries<T extends DeliveryLine>(lines: ReadonlyArray<T>, filters: DeliveryFilters): T[] {
  const needle = plain(filters.query.trim());
  const supplier = filters.supplier ?? "";
  const sort = filters.sort ?? "recent";
  return lines
    .filter(
      (line) =>
        (filters.projectId === "" || line.projectId === filters.projectId) &&
        (filters.status === "" || line.status === filters.status) &&
        (supplier === "" || line.suppliers.includes(supplier)),
    )
    .filter(
      (line) =>
        needle === "" || plain([deliveryTitle(line), line.projectName, line.suppliers.join(" "), NATURE_LABEL[line.nature]].join(" ")).includes(needle),
    )
    .sort((left, right) => {
      if (sort === "oldest") {
        return left.createdAt.localeCompare(right.createdAt) || left.projectName.localeCompare(right.projectName, "pt-BR");
      }
      if (sort === "project") {
        return left.projectName.localeCompare(right.projectName, "pt-BR") || right.createdAt.localeCompare(left.createdAt);
      }
      if (sort === "pendency") {
        return (
          PENDENCY_ORDER[left.status] - PENDENCY_ORDER[right.status] ||
          right.createdAt.localeCompare(left.createdAt) ||
          left.projectName.localeCompare(right.projectName, "pt-BR")
        );
      }
      return right.createdAt.localeCompare(left.createdAt) || left.projectName.localeCompare(right.projectName, "pt-BR");
    });
}

type VersionLike = {
  id: string;
  versionLabel: string;
  nature: Nature;
  createdAt: string;
  items: ReadonlyArray<unknown>;
  conformity: Pick<Conformity, "conforming" | "rejected" | "awaitingValidation">;
};
type Reply<T> = { status: number; data: T } | null;

/**
 * Monta as entregas de UM projeto a partir das respostas das consultas (`null` = a chamada falhou). Se as versões não vieram (falha ou
 * status diferente de 200), o projeto fica de fora e `ok` é falso, para a tela avisar que a lista está incompleta. Se só os participantes
 * falharem, as entregas aparecem sem fornecedor (nada é inventado).
 */
export function collectProjectDeliveries<V extends VersionLike>(
  project: { id: string; name: string },
  versions: Reply<ReadonlyArray<V>>,
  members: Reply<ReadonlyArray<{ role: string; name: string }>>,
): { ok: boolean; rows: Array<DeliveryLine & { version: V }> } {
  if (!versions || versions.status !== 200) return { ok: false, rows: [] };
  const suppliers =
    members && members.status === 200
      ? [...new Set(members.data.filter((member) => member.role === "FORNECEDOR").map((member) => member.name.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"))
      : [];
  return {
    ok: true,
    rows: versions.data.map((version) => ({
      id: version.id,
      projectId: project.id,
      projectName: project.name,
      suppliers,
      versionLabel: version.versionLabel,
      nature: version.nature,
      createdAt: version.createdAt,
      documents: version.items.length,
      status: deliveryStatus(version.conformity),
      version,
    })),
  };
}

// ---------- Homologações ----------

/**
 * Etapas da homologação, derivadas da MESMA situação da entrega (nenhuma regra nova): documento enviado aguarda validação; documento
 * rejeitado devolve a entrega para correção; tudo aprovado/dispensado é homologada. Não existe estado "em análise" na API.
 */
export type HomologationStage = "AGUARDANDO_VALIDACAO" | "DEVOLVIDA" | "HOMOLOGADA";

export const HOMOLOGATION_STAGES: HomologationStage[] = ["AGUARDANDO_VALIDACAO", "DEVOLVIDA", "HOMOLOGADA"];

export const HOMOLOGATION_STAGE: Record<HomologationStage, { label: string; badge: string; status: DeliveryStatus; hint: string }> = {
  AGUARDANDO_VALIDACAO: { label: "Aguardando validação", badge: "Aguardando validação", status: "EM_HOMOLOGACAO", hint: "Documentos enviados que aguardam a decisão do responsável." },
  DEVOLVIDA: { label: "Devolvidas para correção", badge: "Devolvida para correção", status: "COM_PENDENCIA", hint: "Há documento rejeitado: o fornecedor precisa reenviar a versão corrigida." },
  HOMOLOGADA: { label: "Homologadas", badge: "Homologada", status: "CONFORME", hint: "Todos os documentos obrigatórios estão aprovados ou dispensados." },
};

/** Etapa da entrega; entregas que ainda não enviaram documento algum (aguardando envio) não entram na homologação. */
export function homologationStage(status: DeliveryStatus): HomologationStage | null {
  return HOMOLOGATION_STAGES.find((stage) => HOMOLOGATION_STAGE[stage].status === status) ?? null;
}

export function homologationCounts(lines: ReadonlyArray<Pick<DeliveryLine, "status">>): Record<HomologationStage, number> {
  const counts: Record<HomologationStage, number> = { AGUARDANDO_VALIDACAO: 0, DEVOLVIDA: 0, HOMOLOGADA: 0 };
  for (const line of lines) {
    const stage = homologationStage(line.status);
    if (stage) counts[stage] += 1;
  }
  return counts;
}

export type HomologationSort = "priority" | "recent" | "oldest" | "project";

const HOMOLOGATION_PRIORITY: Record<HomologationStage, number> = {
  AGUARDANDO_VALIDACAO: 0,
  DEVOLVIDA: 1,
  HOMOLOGADA: 2,
};

/** Entregas em homologação (qualquer etapa), com busca, filtros por projeto, fornecedor e etapa, e ordenação operacional. */
export function filterHomologations<T extends DeliveryLine>(
  lines: ReadonlyArray<T>,
  filters: { query: string; projectId: string; supplier?: string; stage: HomologationStage | ""; sort?: HomologationSort },
): T[] {
  const sort = filters.sort ?? "recent";
  const base = filterDeliveries(
    lines.filter((line) => homologationStage(line.status) !== null),
    {
      query: filters.query,
      projectId: filters.projectId,
      supplier: filters.supplier,
      status: filters.stage ? HOMOLOGATION_STAGE[filters.stage].status : "",
      sort: sort === "priority" ? "recent" : sort,
    },
  );
  if (sort !== "priority") return base;
  return [...base].sort((left, right) => {
    const leftStage = homologationStage(left.status) ?? "HOMOLOGADA";
    const rightStage = homologationStage(right.status) ?? "HOMOLOGADA";
    return (
      HOMOLOGATION_PRIORITY[leftStage] - HOMOLOGATION_PRIORITY[rightStage] ||
      right.createdAt.localeCompare(left.createdAt) ||
      left.projectName.localeCompare(right.projectName, "pt-BR")
    );
  });
}

/** Data do envio mais recente de documento na versão (null quando nenhum documento tem `submittedAt`). */
export function homologationLastSubmittedAt(items: ReadonlyArray<{ submittedAt: string | null }>): string | null {
  let latest: string | null = null;
  for (const item of items) {
    if (item.submittedAt && (!latest || item.submittedAt > latest)) latest = item.submittedAt;
  }
  return latest;
}

type VersionActivityLike = {
  createdAt: string;
  items: ReadonlyArray<{ submittedAt: string | null; decidedAt: string | null }>;
};

/** Data da atividade mais recente na versão (criação, envio ou decisão de documento). */
export function deliveryLastActivity(version: VersionActivityLike): string {
  let latest = version.createdAt;
  for (const item of version.items) {
    if (item.submittedAt && item.submittedAt > latest) latest = item.submittedAt;
    if (item.decidedAt && item.decidedAt > latest) latest = item.decidedAt;
  }
  return latest;
}

type VersionValidatorsLike = {
  defaultValidators: ReadonlyArray<{ name: string | null }>;
  items: ReadonlyArray<{ status: string; validator: { name: string | null } | null }>;
};

/** Nomes únicos dos responsáveis pela validação (validadores designados nos itens ou responsáveis padrão do marco). */
export function homologationValidators(version: VersionValidatorsLike): string[] {
  const names = new Set<string>();
  for (const item of version.items) {
    const name = item.validator?.name?.trim();
    if (name) names.add(name);
  }
  if (names.size === 0) {
    for (const validator of version.defaultValidators) {
      const name = validator.name?.trim();
      if (name) names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Dias aguardando validação a partir do envio mais antigo ainda sem decisão (`status === "ENVIADO"`). */
export function homologationWaitingDays(
  items: ReadonlyArray<{ status: string; submittedAt: string | null }>,
  now = new Date(),
): number | null {
  let oldest: number | null = null;
  for (const item of items) {
    if (item.status !== "ENVIADO" || !item.submittedAt) continue;
    const ts = Date.parse(item.submittedAt);
    if (Number.isNaN(ts)) continue;
    if (oldest === null || ts < oldest) oldest = ts;
  }
  if (oldest === null) return null;
  return Math.max(0, Math.floor((now.getTime() - oldest) / 86_400_000));
}
