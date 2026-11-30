/** Classificações institucionais de pausa e paralisação (códigos livres no banco). */

export const PAUSE_REASONS = [
  { value: "DEPENDENCIA_EXTERNA", label: "Dependência externa" },
  { value: "AGUARDANDO_ENTREGA_FORNECEDOR", label: "Aguardando entrega do fornecedor" },
  { value: "AGUARDANDO_VALIDACAO_AREA", label: "Aguardando validação da área responsável" },
  { value: "AGUARDANDO_DECISAO_INSTITUCIONAL", label: "Aguardando decisão institucional" },
  { value: "INDISPONIBILIDADE_INFRAESTRUTURA", label: "Indisponibilidade de infraestrutura" },
  { value: "AJUSTE_PLANEJAMENTO", label: "Ajuste de planejamento" },
  { value: "OUTRO", label: "Outro" },
] as const;

export const PARALYSIS_REASONS = [
  { value: "DEPENDENCIA_EXTERNA", label: "Dependência externa" },
  { value: "AGUARDANDO_ENTREGA_FORNECEDOR", label: "Aguardando entrega do fornecedor" },
  { value: "AGUARDANDO_INTEGRACAO_API", label: "Aguardando integração/API" },
  { value: "AGUARDANDO_VALIDACAO_AREA", label: "Aguardando validação da área responsável" },
  { value: "AGUARDANDO_DECISAO_INSTITUCIONAL", label: "Aguardando decisão institucional" },
  { value: "INDISPONIBILIDADE_INFRAESTRUTURA", label: "Indisponibilidade de infraestrutura" },
  { value: "IMPEDIMENTO_TECNICO", label: "Impedimento técnico" },
  { value: "OUTRO", label: "Outro" },
] as const;

/** Legado (pré-tarefa 132) + opções atuais. */
const LEGACY_REASON_LABELS: Record<string, string> = {
  RECURSO_INDISPONIVEL: "Recurso indisponível",
  DECISAO_INSTITUCIONAL: "Decisão institucional",
  AJUSTE_CONTRATUAL: "Ajuste contratual",
  IMPEDIMENTO_CRITICO: "Impedimento crítico",
  FALHA_FORNECEDOR: "Falha do fornecedor",
  BLOQUEIO_TECNICO: "Bloqueio técnico",
  BLOQUEIO_INSTITUCIONAL: "Bloqueio institucional",
  INFRA: "Indisponibilidade de infraestrutura",
  IMPEDIMENTO: "Impedimento",
};

const CURRENT_REASON_LABELS = Object.fromEntries(
  [...PAUSE_REASONS, ...PARALYSIS_REASONS].map((item) => [item.value, item.label]),
) as Record<string, string>;

/**
 * Rótulo para exibição: snapshot do episódio → mapas atuais/legado → código.
 * Preferir `reasonLabel` da API quando disponível (histórico independente do catálogo).
 */
export function operationalReasonLabel(code: string, snapshotLabel?: string | null) {
  const snapshot = snapshotLabel?.trim();
  if (snapshot) return snapshot;
  return CURRENT_REASON_LABELS[code] ?? LEGACY_REASON_LABELS[code] ?? code;
}

export const RESOLUTION_OWNER_KINDS = [
  { value: "FORNECEDOR", label: "Fornecedor" },
  { value: "SETOR_IGEPPS", label: "Setor interno do IGEPPS" },
  { value: "INSTITUICAO_EXTERNA", label: "Instituição externa" },
  { value: "UNIDADE_EXTERNA", label: "Unidade externa" },
] as const;

export type ResolutionOwnerKind = (typeof RESOLUTION_OWNER_KINDS)[number]["value"];

export function resolutionOwnerKindLabel(kind: string | null | undefined) {
  if (!kind) return null;
  return RESOLUTION_OWNER_KINDS.find((item) => item.value === kind)?.label ?? kind;
}

/** Valor sintético: Empresa Responsável da ficha (persiste só como texto, sem userId). */
export const OWNER_COMPANY_PREFIX = "__COMPANY__:";

export const OWNER_NONE = "__NONE__";
export const OWNER_OTHER = "__OTHER__";

/** Papéis de projeto que podem responder por setor interno. */
const INTERNAL_PROJECT_ROLES = new Set([
  "DONO_PROJETO",
  "GESTOR",
  "PO",
  "DESENVOLVEDOR",
  "RESPONSAVEL_TECNICO",
]);

/**
 * Perfis globais institucionais elegíveis à resolução operacional.
 * ADMIN é perfil técnico da plataforma; FORNECEDOR não é setor interno.
 */
const INTERNAL_GLOBAL_ROLES = new Set(["PMO", "COORDENADOR", "GESTOR", "COLABORADOR"]);

export type OwnerMemberRef = {
  userId: string;
  name: string;
  /** Papel no projeto (project_members.role). */
  role: string;
  /** Perfil global do usuário (user.role). */
  globalRole: string;
  /** Ausente = considerado ativo (contratos antigos). */
  isActive?: boolean;
};

function isEligibleSupplier(member: OwnerMemberRef) {
  return (
    member.role === "FORNECEDOR" &&
    member.globalRole === "FORNECEDOR" &&
    member.isActive !== false
  );
}

function isEligibleInternal(member: OwnerMemberRef) {
  return (
    INTERNAL_PROJECT_ROLES.has(member.role) &&
    INTERNAL_GLOBAL_ROLES.has(member.globalRole) &&
    member.isActive !== false
  );
}

/**
 * Elegibilidade estrutural: papel no projeto + perfil global + ativo.
 * Não usa nome/prefixo. Um GESTOR com vínculo FORNECEDOR no projeto não é fornecedor;
 * um ADMIN com GESTOR no projeto não é setor interno operacional.
 */
export function membersForOwnerKind(
  kind: ResolutionOwnerKind,
  members: ReadonlyArray<OwnerMemberRef> | null | undefined,
): OwnerMemberRef[] {
  if (!members?.length) return [];
  const filtered =
    kind === "FORNECEDOR"
      ? members.filter(isEligibleSupplier)
      : kind === "SETOR_IGEPPS"
        ? members.filter(isEligibleInternal)
        : [];
  const byUser = new Map<string, OwnerMemberRef>();
  for (const member of filtered) {
    if (!byUser.has(member.userId)) byUser.set(member.userId, member);
  }
  return [...byUser.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function isCompanyOwnerPick(value: string) {
  return value.startsWith(OWNER_COMPANY_PREFIX);
}

export function companyOwnerPickValue(companyName: string) {
  return `${OWNER_COMPANY_PREFIX}${companyName}`;
}

export function companyNameFromPick(value: string) {
  return isCompanyOwnerPick(value) ? value.slice(OWNER_COMPANY_PREFIX.length) : null;
}

export function buildResolutionOwnerOptions(input: {
  kind: ResolutionOwnerKind;
  members: ReadonlyArray<OwnerMemberRef> | null | undefined;
  responsibleCompany?: string | null;
}): { options: Array<{ value: string; label: string }>; catalogCount: number; emptyText: string } {
  const people = membersForOwnerKind(input.kind, input.members);
  const options: Array<{ value: string; label: string }> = [{ value: OWNER_NONE, label: "Selecione…" }];
  const company = input.responsibleCompany?.trim() || "";

  if (input.kind === "FORNECEDOR" && company) {
    const alreadyListed = people.some((person) => person.name.trim().toLocaleLowerCase("pt-BR") === company.toLocaleLowerCase("pt-BR"));
    if (!alreadyListed) {
      options.push({ value: companyOwnerPickValue(company), label: `${company} (empresa responsável)` });
    }
  }

  for (const person of people) {
    options.push({ value: person.userId, label: person.name });
  }

  options.push({ value: OWNER_OTHER, label: "Outro (informar texto)" });

  const catalogCount = options.length - 2; // sem Selecione e Outro
  const emptyText =
    input.kind === "FORNECEDOR"
      ? "Nenhum fornecedor cadastrado."
      : input.kind === "SETOR_IGEPPS"
        ? "Nenhum usuário interno elegível neste projeto."
        : "Nenhuma opção encontrada.";

  return { options, catalogCount, emptyText };
}
