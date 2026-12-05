import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  expansionStorageKey,
  isPhaseExpanded,
  readPhaseExpansion,
  setPhaseExpanded,
  writePhaseExpansion,
} from "./eap-expansion.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
    data,
  };
}

describe("Expansão visual das fases da EAP", () => {
  it("trata fase sem preferência como expandida e respeita o valor gravado", () => {
    assert.equal(isPhaseExpanded({}, "fase-a"), true);
    assert.equal(isPhaseExpanded({ "fase-a": true }, "fase-a"), true);
    assert.equal(isPhaseExpanded({ "fase-a": false }, "fase-a"), false);
    assert.equal(isPhaseExpanded({ "fase-a": false }, "fase-b"), true);
  });

  it("atualiza só a fase pedida sem alterar as demais", () => {
    const base = { "fase-a": true, "fase-b": false };
    assert.deepEqual(setPhaseExpanded(base, "fase-b", true), { "fase-a": true, "fase-b": true });
    assert.deepEqual(setPhaseExpanded(base, "fase-a", false), { "fase-a": false, "fase-b": false });
    assert.equal(setPhaseExpanded(base, "fase-a", true), base);
  });

  it("não amarra expansão a conclusão: 100% / CONCLUIDA não entram no mapa", () => {
    const afterCollapse = setPhaseExpanded({}, "fase-concluida", false);
    assert.equal(isPhaseExpanded(afterCollapse, "fase-concluida"), false);
    // Preferência permanece mesmo imaginando progresso 100% — o mapa não conhece status.
    assert.deepEqual(afterCollapse, { "fase-concluida": false });
  });

  it("persiste e relê a preferência por projeto no armazenamento local", () => {
    const storage = memoryStorage();
    const projectId = "demo-proj-05";
    writePhaseExpansion(storage, projectId, { "fase-1": false, "fase-2": true });
    assert.equal(storage.data[expansionStorageKey(projectId)], JSON.stringify({ "fase-1": false, "fase-2": true }));
    assert.deepEqual(readPhaseExpansion(storage, projectId), { "fase-1": false, "fase-2": true });
    assert.deepEqual(readPhaseExpansion(storage, "outro-projeto"), {});
  });

  it("ignora JSON inválido ou formatos estranhos sem quebrar a tela", () => {
    const key = expansionStorageKey("p1");
    assert.deepEqual(readPhaseExpansion(memoryStorage({ [key]: "{" }), "p1"), {});
    assert.deepEqual(readPhaseExpansion(memoryStorage({ [key]: "[]" }), "p1"), {});
    assert.deepEqual(readPhaseExpansion(memoryStorage({ [key]: '{"a":1,"b":false}' }), "p1"), { b: false });
    assert.deepEqual(readPhaseExpansion(null, "p1"), {});
  });
});
