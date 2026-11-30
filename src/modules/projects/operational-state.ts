/**
 * Estado operacional do projeto — independente da saúde/prazo.
 * Espelha a API: NORMAL | PAUSADO | PARALISADO.
 */

export type OperationalState = "NORMAL" | "PAUSADO" | "PARALISADO";

export const OPERATIONAL_STATE_LABEL: Record<OperationalState, string> = {
  NORMAL: "Em execução",
  PAUSADO: "Pausado",
  PARALISADO: "Paralisado",
};

export function operationalStateLabel(state: OperationalState | null | undefined) {
  if (!state) return null;
  return OPERATIONAL_STATE_LABEL[state];
}

/** Situação da coluna: prioriza operacional quando pausado/paralisado. */
export function displayOperationalOrHealth(input: {
  operationalState?: OperationalState | null;
  healthLabel: string;
}): string {
  if (input.operationalState === "PAUSADO") return "Pausado";
  if (input.operationalState === "PARALISADO") return "Paralisado";
  return input.healthLabel;
}
