/**
 * Envelope das páginas autenticadas (Projetos, Visão Geral, EAP, Cronograma, Início, etc.).
 *
 * O conteúdo ocupa a largura do inset (viewport − menu lateral − padding do shell).
 * O teto (~1920px) evita esticar demais em ultrawide; abaixo dele o bloco cresce com a área útil.
 * Margens laterais ficam no shell (24–32px), não neste envelope.
 */
export const APP_PAGE_WIDTH = "mx-auto w-full min-w-0 max-w-[120rem]";
