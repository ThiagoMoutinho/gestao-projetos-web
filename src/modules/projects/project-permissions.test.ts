import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  actsAsSupplier,
  canCreateProject,
  canListAllProjects,
  canViewProject,
  isReadOnlyProjectMember,
  projectUiCapabilities,
} from "./project-permissions.ts";

const base = {
  userId: "u-1",
  ownerId: "owner-1",
  globalRole: "COLABORADOR",
  memberRoles: [] as const,
};

describe("project-permissions", () => {
  it("portfólio completo só para ADMIN, PMO e COORDENADOR", () => {
    assert.equal(canListAllProjects("ADMIN"), true);
    assert.equal(canListAllProjects("PMO"), true);
    assert.equal(canListAllProjects("COORDENADOR"), true);
    assert.equal(canListAllProjects("GESTOR"), false);
    assert.equal(canCreateProject("PMO"), true);
    assert.equal(canCreateProject("COORDENADOR"), false);
  });

  it("patrocinador e observador são somente consulta na UI", () => {
    assert.equal(isReadOnlyProjectMember(["PATROCINADOR"]), true);
    assert.equal(isReadOnlyProjectMember(["OBSERVADOR"]), true);
    assert.equal(isReadOnlyProjectMember(["RESPONSAVEL_TECNICO"]), false);

    const sponsor = projectUiCapabilities({
      ...base,
      memberRoles: ["PATROCINADOR"],
    });
    assert.equal(sponsor.canView, true);
    assert.equal(sponsor.canEditProject, false);
    assert.equal(sponsor.canManageTeam, false);
    assert.equal(sponsor.canCreateItems, false);
    assert.equal(sponsor.canRegisterEvidence, false);
    assert.equal(sponsor.canReschedule, false);
    assert.equal(sponsor.isReadOnly, true);
  });

  it("responsável técnico cria itens sem gerir estrutura", () => {
    const rt = projectUiCapabilities({
      ...base,
      memberRoles: ["RESPONSAVEL_TECNICO"],
    });
    assert.equal(rt.canView, true);
    assert.equal(rt.canCreateItems, true);
    assert.equal(rt.canRegisterEvidence, true);
    assert.equal(rt.canManageStructure, false);
    assert.equal(rt.canReschedule, false);
  });

  it("fornecedor não gerencia equipe e é identificado como supplier", () => {
    const forn = projectUiCapabilities({
      userId: "u-1",
      ownerId: "owner-1",
      globalRole: "FORNECEDOR",
      memberRoles: ["FORNECEDOR"],
    });
    assert.equal(forn.isSupplier, true);
    assert.equal(actsAsSupplier({ globalRole: "FORNECEDOR", memberRoles: ["FORNECEDOR"] }), true);
    assert.equal(forn.canManageTeam, false);
    assert.equal(forn.canManageStructure, false);
    assert.equal(forn.canCreateItems, true);
    assert.equal(forn.canDeliverMilestone, true);
  });

  it("sem vínculo não visualiza o projeto", () => {
    assert.equal(canViewProject(base), false);
    assert.equal(
      canViewProject({ ...base, memberRoles: ["PATROCINADOR"] }),
      true,
    );
  });
});
