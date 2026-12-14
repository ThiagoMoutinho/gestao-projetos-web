/**
 * Matriz de permissões do frontend — espelho da governança da API
 * (`gestao-projetos-api/src/modules/governance`).
 *
 * Use estas funções (e `eap-access.ts`) para ocultar/desabilitar ações na UI.
 * A autorização efetiva continua no backend; a interface só reflete o que a API já aplica.
 */

import type { GetProject200RolesItem } from "@/lib/api/generated/model/getProject200RolesItem";

import {
  buildEapAccess,
  canAuthorizeResubmission,
  canCloseProject,
  canHomologateMilestone,
  canReschedule,
  type EapAccess,
} from "./eap-access.ts";

const PORTFOLIO_GLOBALS = new Set(["ADMIN", "PMO", "COORDENADOR"]);
const READ_ONLY_MEMBER_ROLES = new Set<GetProject200RolesItem>(["PATROCINADOR", "OBSERVADOR"]);
const MANAGEMENT_ROLES = new Set<GetProject200RolesItem>(["DONO_PROJETO", "GESTOR"]);

export type ProjectPermissionContext = {
  userId: string;
  globalRole: string;
  ownerId: string;
  memberRoles: readonly GetProject200RolesItem[];
};

/** Papéis de projeto que só consultam (sem edição/gestão). */
export function isReadOnlyProjectMember(memberRoles: readonly GetProject200RolesItem[]): boolean {
  if (memberRoles.length === 0) return false;
  return memberRoles.every((role) => READ_ONLY_MEMBER_ROLES.has(role));
}

export function actsAsSupplier(ctx: Pick<ProjectPermissionContext, "globalRole" | "memberRoles">): boolean {
  return ctx.globalRole === "FORNECEDOR" || ctx.memberRoles.includes("FORNECEDOR");
}

export function canListAllProjects(globalRole: string): boolean {
  return PORTFOLIO_GLOBALS.has(globalRole);
}

export function canCreateProject(globalRole: string): boolean {
  return globalRole === "ADMIN" || globalRole === "PMO";
}

/** Acesso de consulta ao projeto (perfil institucional amplo ou vínculo/dono). */
export function canViewProject(ctx: ProjectPermissionContext): boolean {
  if (canListAllProjects(ctx.globalRole)) return true;
  return ctx.userId === ctx.ownerId || ctx.memberRoles.length > 0;
}

/** Gestão do projeto pelo papel de vínculo (DONO_PROJETO ou GESTOR), sem considerar o dono. */
export function hasManagementRole(memberRoles: readonly GetProject200RolesItem[]): boolean {
  return memberRoles.some((role) => MANAGEMENT_ROLES.has(role));
}

export function isProjectManager(ctx: ProjectPermissionContext): boolean {
  return ctx.userId === ctx.ownerId || hasManagementRole(ctx.memberRoles);
}

/**
 * Capacidades de UI derivadas do contexto. Preferir este helper a repetir checagens
 * de papel em botões e menus.
 */
export function projectUiCapabilities(ctx: ProjectPermissionContext) {
  const access = buildEapAccess(ctx);
  const readOnlyMember = isReadOnlyProjectMember(ctx.memberRoles);
  const supplier = actsAsSupplier(ctx);

  return {
    access,
    canView: canViewProject(ctx),
    canListPortfolio: canListAllProjects(ctx.globalRole),
    canCreateProject: canCreateProject(ctx.globalRole),
    canEditProject: access.canManageStructure,
    canManageTeam: access.canManageStructure && !supplier,
    canManageStructure: access.canManageStructure,
    canCreateItems: access.canCreateItems && !readOnlyMember,
    canRegisterEvidence: access.canRegisterEvidence && !readOnlyMember,
    canDeliverMilestone: access.canDeliverMilestone && !readOnlyMember,
    canReschedule: canReschedule(access),
    canCloseProject: canCloseProject(access),
    canAuthorizeResubmission: canAuthorizeResubmission(access),
    canValidateExecutiveSummary: ctx.globalRole === "PMO",
    isReadOnly: readOnlyMember || (!access.canManageStructure && !access.canCreateItems && !access.canRegisterEvidence),
    isSupplier: supplier,
    isProjectManager: access.isProjectManager,
  };
}

/**
 * Espelho de `canManageProjectMembers` da API (mesma regra de `canManageStructure`). Diferente de
 * `canManageTeam`, não bloqueia quem acumula vínculo FORNECEDOR com papel de gestão.
 */
export function canManageProjectMembers(access: EapAccess): boolean {
  return access.canManageStructure;
}

export function canHomologateMilestoneUi(
  access: EapAccess,
  milestone: { reviewerId: string | null; deliveredById: string | null },
) {
  return canHomologateMilestone(access, milestone);
}
