# Tarefa 135 — Resultado da auditoria de parametrização

**Escopo:** diagnóstico apenas (sem alterações de código, migrations, seeds, endpoints ou formulários).  
**Contexto:** pós-tarefa 134 (Administração e catálogo genérico).  
**Artifact visual:** canvas `auditoria-parametrizacao-135` no Cursor.

---

## 1. Resumo executivo

A tarefa 134 entregou a **base certa** (catálogo genérico + grants nominais + shell Admin). Os **cinco grupos** do catálogo já alimentam formulários via `useConfigurationOptions`, porém **todo picker de negócio desses grupos é B**: o hook mantém **fallback estático permanente** (seed local se a API falha ou devolve vazio). Não há picker puro **A** nos fluxos operacionais.

- **A** de fato: manutenção no `AdminCatalogPanel`, funções de membro, templates de entrega e calendário (APIs dedicadas, sem esse fallback de seed).
- **B** nos cinco grupos 134 (pausa, paralisação, arquivamento, evidência EAP, tipo de responsável), com agravantes: arquivamento ainda `z.enum` na API; evidência/owner com códigos estruturais; helpers de rótulo histórico (`operationalReasonLabel`, `archiveReasonLabel`, `EVIDENCE_FILTERS`) **ainda não leem o catálogo**.

A maior parte do sistema (status, papéis, matriz, homologação, kinds de notificação) é **estrutural (D)** e **não deve** ser genericizada. Não há necessidade de um segundo modelo de catálogo paralelo às `configuration_*` / `project_member_functions`.

---

## 2. Quantidade e distribuição

| Classe | Significado | Qtde (inventário priorizado) |
| --- | --- | ---: |
| **A** | Administrável sem fallback de seed / API dedicada | 4 |
| **B** | Catálogo + fallback, enum API ou código estrutural | 10 |
| **C** | Estático no código | 5 |
| **D** | Estrutural — preservar | 22 |
| **Total** | | **41** |

> Critério: picker com `useConfigurationOptions` + seed de fallback = **B**, mesmo quando a API já aceita texto livre. Contagem priorizada (domínios da §4); não inclui cada literal Orval.

---

## 3. Estado da Administração (134)

| Item | Situação |
| --- | --- |
| Shell `/administracao` | Existe; nav com `VIEW_ADMIN_AREA` |
| `admin_capability_grants` | Existe; bootstrap ADMIN; sem UI de concessão |
| Grupos seed | `OPERATIONAL_PAUSE_REASON`, `OPERATIONAL_PARALYSIS_REASON`, `PROJECT_ARCHIVE_REASON`, `EAP_EVIDENCE_KIND`, `RESOLUTION_OWNER_KIND` |
| Soft-deactivate + `configuration_option_changes` | Sim |
| Criação de código em evidência/owner | Bloqueada (grupo estrutural) |
| `GLPI_TICKET` | `metadata.protected` — não desativa |
| Fallback estático | `useConfigurationOptions` + constantes em `operational-reasons` / `archive-reasons` / `evidence-kinds` |

---

## 4. Campos que já consomem a API de catálogos

| Consumidor | Grupo |
| --- | --- |
| `RequestPauseDialog` | `OPERATIONAL_PAUSE_REASON` |
| `RegisterParalysisDialog` | `OPERATIONAL_PARALYSIS_REASON`, `RESOLUTION_OWNER_KIND` |
| `ArchiveProjectDialog` | `PROJECT_ARCHIVE_REASON` |
| `EvidenceFormFields` | `EAP_EVIDENCE_KIND` |
| `AdminCatalogPanel` | todos (manutenção) |

---

## 5. Inventário completo (matriz)

| Campo | Domínio | Localização | Origem atual | Classificação | Recomendação |
| --- | --- | --- | --- | --- | --- |
| Motivo de pausa | Pausas | `operational-dialogs.tsx`; `OPERATIONAL_PAUSE_REASON`; API `z.string` | Catálogo + fallback permanente `PAUSE_REASONS` | **B** | **P3** retirar fallback após estabilidade; API já ok |
| Motivo de paralisação | Impedimentos | idem + `OPERATIONAL_PARALYSIS_REASON` | Catálogo + fallback `PARALYSIS_REASONS` | **B** | Idem; rótulos históricos via catálogo (**P1**) |
| Motivo de arquivamento | Arquivamento | `archive-project-dialog.tsx`; `projectArchiveReasonSchema` z.enum | UI catálogo + fallback; API enum fixo | **B** | **P1** alinhar API ao catálogo |
| Tipo evidência EAP | Evidências | `evidence-form.tsx`; CHECK/`EVIDENCE_KINDS`; `EAP_EVIDENCE_KIND` | Catálogo + fallback; códigos travados; GLPI **D** | **B** | **P2** só rótulos/ordem |
| Tipo responsável resolução | Responsáveis | `RESOLUTION_OWNER_KIND`; Zod enum | Catálogo + fallback; elegibilidade **D** | **B** | Rótulos ok; não genericizar elegibilidade |
| Manutenção do catálogo (Admin) | Administração | `admin-catalog-panel.tsx` | CRUD direto na API de configuração | **A** | Estruturais: sem criar código |
| Funções de participante | Equipe | `project_member_functions`; member-functions API | Dinâmico pré-134 (sem seed-fallback 134) | **A** | Não duplicar no catálogo 134 |
| Templates checklist | Homologações | delivery templates API | Dinâmico | **A** | Manter |
| Calendário institucional | Administração | `admin-calendar-panel`; business-calendar | Admin dedicado | **A** | Manter módulo |
| Ativação notificações | Notificações | `admin-notifications-panel`; settings | Parâmetro + auditoria | **B** | **P3** offsets/scheduler |
| Regras destinatário | Notificações | `/notifications/rules` | CRUD admin; kinds D | **B** | **P2** UI Admin |
| Grants nominais | Administração | `admin_capability_grants` | Nominais; códigos enum | **B** | **P2** UI grants |
| Papel no projeto | Equipe | `project_member_role` pgEnum; `ROLE_OPTIONS` | Enum + matriz | **D** | Não parametrizar |
| Perfil global | Governança | `user_role`; `GLOBAL_ROLES` | Enum + matriz | **D** | Não parametrizar |
| Matriz autorização | Governança | `permission-matrix.ts`; `*authorization` | Código | **D** | Não parametrizar |
| Elegibilidade responsável | Responsáveis | `membersForOwnerKind` | Papel+perfil+ativo | **D** | Não parametrizar |
| Status projeto | Projetos | `project_status`; `project-status.ts` | Enum + cálculo | **D** | Não parametrizar |
| Estado operacional | Pausas | `project_operational_state` | Máquina de estados | **D** | Não parametrizar |
| Kind/status episódio | Pausas | episode enums; APPROVE/REJECT | Fluxo | **D** | Não parametrizar |
| Status fase/tarefa/marco | EAP | pgEnums `eap_*_status` | Transições/rollup | **D** | Não parametrizar |
| Tipo de marco | Marcos | `eap_milestone_type`; `MILESTONE_TYPE_OPTIONS` | Enum | **D** | Não parametrizar |
| Decisão homologação marco | Homologações | `eapMilestoneDecisionSchema` | Fluxo | **D** | Não parametrizar |
| Prioridade tarefa | EAP | `eap-priority.tsx`; `eap_task_priority` | Enum | **C** | **P3** rótulos opcionais |
| Natureza entrega | Homologações | `NATURES` / `DELIVERY_NATURES` | Enum | **C** | **P3** cauteloso |
| Status item entrega | Homologações | `ITEM_STATUS` | Máquina | **D** | Não parametrizar |
| Evidência conformidade | Evidências | SHAREPOINT/GITLAB_*/OUTRO + validators | Estático | **C** | **P2** catálogo + metadata |
| Kind notificação | Notificações | `notificationKindSchema` | Enum | **D** | Não parametrizar |
| Filtro pendência notif. | Notificações | `notification-filters.tsx` | UI | **C** | **P3** |
| Tipo resultado | Resultados | `project_result_type` | Enum | **D** | Não parametrizar |
| Campos perfil projeto | Projetos | `project_profile_field` | Estrutura ficha | **D** | Não parametrizar |
| Ações auditoria EAP | EAP | `eap_audit_action` | Trilha | **D** | Não parametrizar |
| Status reprogramação | EAP | `eap_schedule_request_status` | Fluxo | **D** | Não parametrizar |
| Comportamento GLPI | Evidências | `protected` + validators | Estrutural | **D** | Manter proteção |
| Códigos de grupo config | Administração | `CONFIGURATION_GROUP_CODES` | Whitelist | **D** | Novos grupos = release |
| Filtros status lista | Projetos | `project-list.tsx` | Espelha enum | **D** | Derivado |
| Filtros board EAP | EAP | `eap-board.tsx` | Estático | **C** | **P3** |
| Filtros evidência EAP | Evidências | `EVIDENCE_FILTERS` | Estático + UNCLASSIFIED | **B** | **P2** derivar do catálogo |
| Rótulos legados operacionais | Impedimentos | `LEGACY_REASON_LABELS` | Mapa estático | **B** | **P1** preferir catálogo |
| Validador documento | Homologações | `delivery-item-oversight.tsx` | Usuários elegíveis | **D** | Regra de alçada |
| Widgets visão geral | Projetos | `OVERVIEW_WIDGET_IDS` | IDs layout | **D** | Não parametrizar |
| Issue kinds notificação | Notificações | schema issues | Diagnóstico scheduler | **D** | Não parametrizar |

---

## 6. Oportunidades (B e C)

| Campo | Administrável? | Usa catálogo 134? | Dependência código | Migration? | Histórico | Auth |
| --- | --- | --- | --- | --- | --- | --- |
| Arquivamento | Sim (códigos) | Já (UI) | Zod enum **e** CHECK DB | Sim se relaxar CHECK; ou só Zod↔catálogo | Preservar códigos | Não |
| Pausa/paralisação (membership) | Já (rótulos/códigos) | Já | Use case **não** consulta catálogo | Não | Códigos órfãos possíveis | Não |
| Rótulos legados operacionais | N/A (leitura) | Sim | Fallback local | Não | Sim | Não |
| Evidência entrega | Sim c/ metadata | Novo grupo | Validators C | Opcional CHECK | text ok | Não |
| Filtros evidência EAP | Derivado | Sim | UNCLASSIFIED fixo | Não | — | Não |
| Natureza / prioridade | Só rótulos | Possível | Enum valores | Se novos valores | Sim | Não |
| Offsets notificação | Parâmetro B | Não (settings) | Bounds | Possível | — | Cap admin |

---

## 7. Campos que não devem ser parametrizados (D)

Justificativa comum: autorização, máquina de estados, integridade EAP, auditoria imutável ou identificadores técnicos.

- Perfis globais e papéis de projeto  
- Matriz centralizada de autorização  
- Elegibilidade de responsáveis operacionais  
- Status de projeto / EAP / entrega / episódio e decisões  
- Tipos de marco  
- Kinds de notificação e issue kinds  
- `GLPI_TICKET` e validadores estruturais  
- Códigos de `configuration_groups` e de capabilities  
- Ações de auditoria  

A classificação “administrável” de um rótulo **não** autoriza alterar validação ou permissão associada.

---

## 8. Riscos e dependências

1. **Arquivamento dual-locked:** create no catálogo **não** atualiza `projectArchiveReasonSchema` nem CHECK de `archive_reason` → opção nova falha no archive.  
2. **Pausa/paralisação sem membership:** API usa `z.string()` e **não** chama `findOptionByGroupAndCode` → códigos fora do catálogo (órfãos) são aceitos.  
3. **Quádrupla fonte (evidência EAP):** catálogo + Zod DTO + CHECK SQL + helpers web — rótulos admin-editáveis, códigos estruturais.  
4. **Fallback silencioso:** `useConfigurationOptions` mascara falha da API.  
5. **Helpers de rótulo/filtro:** `operationalReasonLabel`, `archiveReasonLabel`, `EVIDENCE_FILTERS` não leem o catálogo.  
6. **Dois mundos de evidência:** EAP (`DOCUMENT`…) ≠ entrega (`SHAREPOINT`…).  
7. **Grants sem UI / enforcement parcial:** VIEW_ADMIN_AREA / MANAGE_CALENDAR / MANAGE_NOTIFICATIONS declaradas; uso uneven vs MANAGE_USERS/CONFIGURATION.  
8. **Catálogo paralelo maduro:** `project_member_functions` fora de `configuration_groups` — não unificar à força.

**Fonte API:** inspeção pós-134 — use cases de projects/eap/operational **não** validam contra o catálogo em runtime.

---

## 9. Recomendações priorizadas

### P1 — Consistência e governança
1. Arquivamento: validar contra catálogo ativo **e** alinhar/remover CHECK+Zod duplicados (histórico preservado).  
2. Pausa/paralisação: validar `reasonCode` contra opção ativa (ou ativa+inativa para legado), **ou** documentar string livre como regra consciente.  
3. Rótulos: `operationalReasonLabel` / `archiveReasonLabel` preferem catálogo; legacy só rede de segurança.  
4. `EVIDENCE_FILTERS` derivados do catálogo (+ `UNCLASSIFIED` estrutural).

### P2 — Autonomia administrativa
5. Catálogo para evidências de conformidade de entrega (+ metadata de validador).  
6. UI de grants e de regras de notificação; enforcement uniforme das capabilities.  
7. Reduzir fontes espelhadas (DTO/CHECK) onde o catálogo já for soberano para rótulos.

### P3 — Evolução
8. Parâmetros B (offsets/scheduler).  
9. Rótulos de natureza/prioridade sob decisão de produto.  
10. Remover fallbacks estáticos após estabilidade.

---

## 10. Etapas futuras de implementação (proposta)

1. **Consistência P1** (arquivamento Zod/CHECK↔catálogo; membership pausa/paralisação; labels).  
2. **Catálogo evidências de entrega** + filtros EAP.  
3. **Admin UX** (grants, rules) + enforcement de capabilities.  
4. **Parâmetros B** de notificação.  
5. **Revisão PMO** dos grupos críticos e export de auditoria de configuração.

---

## 11. Critério de conclusão

Inventário rastreável com classificação A/B/C/D, evidências de arquivo/schema/endpoint, oportunidades B/C, lista D justificada e recomendações P1–P3 — adequado para decisão PMO/técnica **sem** alterar a plataforma nesta entrega.
