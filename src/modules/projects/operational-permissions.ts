/**
 * Capacidades de UI para pausa/paralisação — espelho da API
 * (`gestao-projetos-api/.../operational.authorization.ts`).
 */

import type { ProjectPermissionContext } from "./project-permissions";
import { isProjectManager } from "./project-permissions";

export function canRequestPauseUi(ctx: ProjectPermissionContext): boolean {
  if (ctx.globalRole === "PMO" || ctx.globalRole === "COORDENADOR") return true;
  if (ctx.globalRole === "ADMIN") return false;
  if (isProjectManager(ctx)) return true;
  if (ctx.globalRole === "FORNECEDOR") return ctx.memberRoles.includes("FORNECEDOR");
  return ctx.memberRoles.includes("FORNECEDOR");
}

export function canApprovePauseUi(ctx: ProjectPermissionContext): boolean {
  return ctx.globalRole === "PMO" || ctx.globalRole === "COORDENADOR";
}

export function canDecideEscalatedPauseUi(ctx: ProjectPermissionContext): boolean {
  return ctx.globalRole === "COORDENADOR";
}

export function canRegisterParalysisUi(ctx: ProjectPermissionContext): boolean {
  if (ctx.globalRole === "PMO" || ctx.globalRole === "COORDENADOR") return true;
  if (ctx.globalRole === "ADMIN") return false;
  return isProjectManager(ctx);
}

export function canResumePauseUi(ctx: ProjectPermissionContext): boolean {
  return canApprovePauseUi(ctx);
}

export function canExtendPauseUi(ctx: ProjectPermissionContext): boolean {
  return canApprovePauseUi(ctx);
}

export function canResolveParalysisUi(ctx: ProjectPermissionContext): boolean {
  return canRegisterParalysisUi(ctx);
}
