# Relatório técnico — Tarefa 130 / 131 (Pausa e Paralisação)

## Diagnóstico (auditoria)

- Existia apenas `SUSPENSO` misturado à saúde/prazo; sem PAUSADO ≠ PARALISADO.
- Congelamento real só em fase `SUSPENSA`; sem relógio de pausa nem data de revisão.
- Reprogramação em produção continua sendo efetivação direta (`SCHEDULE_CHANGE`).
- Impedimentos eram só de tarefa (`eap_impediments`).

## Modelo adotado

- **Estado operacional** (`projects.operational_state`): `NORMAL` | `PAUSADO` | `PARALISADO` — independente de CRITICO/EM_ATENCAO.
- **Episódios** (`project_operational_episodes`): histórico imutável de pausas/paralisações.
- **Pausa** exige `plannedResumeAt` + `reviewAt`. Vencida a revisão → `AGUARDANDO_REVISAO` (prorrogar, retomar ou escalar).
- **Paralisação** não congela prazo; permanece no radar do PMO.
- Legado: `status = SUSPENSO` migrado para `operational_state = PAUSADO`.
- Snapshot de atraso na efetivação: `frozenDelayDaysSnapshot` via `eapDelays` (`loadCurrentDelayDays`).

## Governança

| Ação | Quem |
| --- | --- |
| Solicitar pausa / comunicar impedimento | Fornecedor vinculado, gestor/dono, PMO, Coordenador |
| Aprovar / prorrogar / retomar pausa | PMO, Coordenador |
| Deliberar escalonamento | Coordenador |
| Registrar/encerrar paralisação | PMO, Coordenador, gestor/dono |
| ADMIN | Sem poderes de aprovação só por ser administrador |
| Autoaprovação | Bloqueada |

## API

- `GET /projects/:id/operational-episodes`
- `POST /projects/:id/pause-requests`
- `POST .../pause-requests/:episodeId/decision|extend|escalate|resume`
- `POST /projects/:id/paralysis`
- `POST .../paralysis/:episodeId/resolve`
- Evidências: `operationalEpisodeId` no create/list de evidências da EAP.

## Migrations

- `0039_project_operational_pause.sql` — aplicada.
- `0040_operational_evidence_and_review.sql` — aplicada (FK de evidência + kind `OPERATIONAL` em notificações).

## Automações

- Scheduler (`afterTick`): `promotePauseReviews` (ATIVA → AGUARDANDO_REVISAO, idempotente) + `notifyUpcomingPauseReviews`.
- Notificações `OPERATIONAL` com `dedupeKey` estável (fora do ciclo semanal PREVENTIVE/OVERDUE/ESCALATION).
- Eventos: solicitação, efetivação/rejeição, prorrogação, escalonamento, retomada, paralisação, resolução, revisão próxima/vencida.

## Frontend (Tarefa 131)

- Orval regenerado (`operação-do-projeto` + `operationalEpisodeId` em evidências; `operationalState` nos DTOs de projeto).
- Widget **Pausa e paralisação** (`operacao`) na Visão Geral, com drawer (padrão Linha do tempo).
- Diálogos: solicitar, decidir, prorrogar, retomar, escalar, paralisar, resolver + anexar evidência.
- Capacidades em `operational-permissions.ts` (espelho da API).
- Chip/rótulo Pausado e exclusão de pausados dos filtros de atraso/ação (Tarefa 130).

## Testes executados

- Domínio/autorização/use cases de operação: previstos no pacote API.
- `promote-pause-reviews.test.ts` (domínio de revisão).
- Web: layout (`operacao` em DEFAULT/NEW_WIDGETS) + suite geral após typecheck/lint.

## Pendências remanescentes

1. Fluxo completo solicitar → avaliar → aprovar → efetivar de **reprogramação** (frente institucional distinta; não misturar com pausa).
2. Alçadas formais adicionais (quando COORDENADOR entra além do PMO em outros fluxos) — já cobertas na pausa para escalonamento.
3. Canal de e-mail externo das notificações OPERATIONAL (hoje inbox interna + deliveries).
4. Evidências do episódio listadas no drawer (anexo ok; listagem filtrada por episódio pode ser refinada na UI).
