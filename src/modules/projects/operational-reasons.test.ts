import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildResolutionOwnerOptions,
  companyNameFromPick,
  isCompanyOwnerPick,
  membersForOwnerKind,
  OWNER_NONE,
  OWNER_OTHER,
} from "./operational-reasons.ts";

const members = [
  { userId: "u1", name: "Ana Gestora", role: "GESTOR", globalRole: "GESTOR" },
  /** Vínculo indevido: perfil global GESTOR com papel FORNECEDOR no projeto. */
  { userId: "u1", name: "Ana Gestora", role: "FORNECEDOR", globalRole: "GESTOR" },
  { userId: "u2", name: "Norte Digital", role: "FORNECEDOR", globalRole: "FORNECEDOR" },
  { userId: "u3", name: "Observador", role: "OBSERVADOR", globalRole: "COLABORADOR" },
  { userId: "u4", name: "Patrocinador", role: "PATROCINADOR", globalRole: "GESTOR" },
  { userId: "u5", name: "RT Interno", role: "RESPONSAVEL_TECNICO", globalRole: "COLABORADOR" },
  { userId: "u6", name: "Admin Ficticio", role: "GESTOR", globalRole: "ADMIN" },
  { userId: "u7", name: "Inativo", role: "GESTOR", globalRole: "GESTOR", isActive: false },
];

describe("operational-reasons — responsáveis do impedimento", () => {
  it("fornecedor exige perfil global e vínculo FORNECEDOR; não confunde gestor com vínculo errado", () => {
    const suppliers = membersForOwnerKind("FORNECEDOR", members);
    assert.deepEqual(
      suppliers.map((item) => item.userId),
      ["u2"],
    );
  });

  it("setor interno exige perfil institucional e vínculo operacional; exclui ADMIN e inativos", () => {
    const internals = membersForOwnerKind("SETOR_IGEPPS", members);
    assert.deepEqual(
      internals.map((item) => item.userId).sort(),
      ["u1", "u5"],
    );
  });

  it("inclui empresa responsável e estado vazio quando não há fornecedores elegíveis", () => {
    const withCompany = buildResolutionOwnerOptions({
      kind: "FORNECEDOR",
      members: [{ userId: "u1", name: "Gestor", role: "FORNECEDOR", globalRole: "GESTOR" }],
      responsibleCompany: "Rio Serviços",
    });
    assert.equal(withCompany.catalogCount, 1);
    assert.ok(withCompany.options.some((option) => isCompanyOwnerPick(option.value)));
    assert.equal(companyNameFromPick(withCompany.options[1]!.value), "Rio Serviços");

    const empty = buildResolutionOwnerOptions({ kind: "FORNECEDOR", members: [], responsibleCompany: null });
    assert.equal(empty.catalogCount, 0);
    assert.equal(empty.emptyText, "Nenhum fornecedor cadastrado.");
    assert.deepEqual(
      empty.options.map((option) => option.value),
      [OWNER_NONE, OWNER_OTHER],
    );
  });
});
