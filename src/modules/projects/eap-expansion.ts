/**
 * Preferência visual de expansão das fases na EAP.
 * Não altera status, percentual, prazos nem histórico — só o estado aberto/fechado da árvore.
 */

export const EAP_EXPANSION_PREFIX = "igepps:eap-phase-expanded:";

export function expansionStorageKey(projectId: string) {
  return `${EAP_EXPANSION_PREFIX}${projectId}`;
}

/** `true` = expandida. Chave ausente = expandida (padrão histórico da tela). */
export type PhaseExpansionMap = Record<string, boolean>;

export function isPhaseExpanded(map: PhaseExpansionMap, phaseId: string) {
  return map[phaseId] !== false;
}

export function setPhaseExpanded(map: PhaseExpansionMap, phaseId: string, open: boolean): PhaseExpansionMap {
  if (map[phaseId] === open) {
    return map;
  }
  return { ...map, [phaseId]: open };
}

export function readPhaseExpansion(
  storage: Pick<Storage, "getItem"> | null | undefined,
  projectId: string,
): PhaseExpansionMap {
  if (!storage) {
    return {};
  }
  try {
    const raw = storage.getItem(expansionStorageKey(projectId));
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const map: PhaseExpansionMap = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof id === "string" && id.length > 0 && typeof value === "boolean") {
        map[id] = value;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export function writePhaseExpansion(
  storage: Pick<Storage, "setItem"> | null | undefined,
  projectId: string,
  map: PhaseExpansionMap,
) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(expansionStorageKey(projectId), JSON.stringify(map));
  } catch {
    // Sem armazenamento local: a preferência vale só enquanto a tela estiver montada.
  }
}
