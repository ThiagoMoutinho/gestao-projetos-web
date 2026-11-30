/** Categorias padronizadas do motivo de arquivamento (espelham a API). */
export const ARCHIVE_REASONS = [
  "CONCLUIDO_ADMINISTRATIVAMENTE",
  "CANCELADO_DECISAO_INSTITUCIONAL",
  "DESCONTINUADO",
  "SUBSTITUIDO_POR_OUTRA_INICIATIVA",
  "OUTRO",
] as const;

export type ArchiveReason = (typeof ARCHIVE_REASONS)[number];

export const ARCHIVE_REASON_LABEL: Record<ArchiveReason, string> = {
  CONCLUIDO_ADMINISTRATIVAMENTE: "Concluído administrativamente",
  CANCELADO_DECISAO_INSTITUCIONAL: "Cancelado por decisão institucional",
  DESCONTINUADO: "Descontinuado",
  SUBSTITUIDO_POR_OUTRA_INICIATIVA: "Substituído por outra iniciativa",
  OUTRO: "Outro motivo",
};

export const ARCHIVE_REASON_OPTIONS = ARCHIVE_REASONS.map((value) => ({
  value,
  label: ARCHIVE_REASON_LABEL[value],
}));

/**
 * Rótulo para exibição: snapshot do arquivamento → mapa estático (seed/legado) → código.
 * O snapshot (`archiveReasonLabel` da API) preserva o texto histórico se o catálogo mudar.
 */
export function archiveReasonLabel(
  reason: string | null | undefined,
  snapshotLabel?: string | null,
) {
  if (!reason) {
    return null;
  }
  const snapshot = snapshotLabel?.trim();
  if (snapshot) return snapshot;
  return ARCHIVE_REASON_LABEL[reason as ArchiveReason] ?? reason;
}
