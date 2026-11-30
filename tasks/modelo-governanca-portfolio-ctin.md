# **Modelo consolidado de governança do portfólio de projetos — CTIN / IGEPPS**

**Status: AGUARDANDO VALIDAÇÃO INSTITUCIONAL — NÃO IMPLEMENTAR.**

**Natureza:** análise e consolidação documental (Tarefa 125), com revisão crítica final.  
**Fontes:** Tarefas 95, 119 e 121; premissa operacional da Tarefa 125; estrutura observada do sistema (painel de Início / portfólio).  
**Como ler:** **confirmado** = já registrado nas especificações; **proposta** = candidata à validação; **pendente (D\*)** = bloqueia ou condiciona implementação; **lacuna** = não dá para concluir só com os documentos atuais.

**Premissa orientadora (125):** o PMO conduz a gestão operacional do portfólio; o sistema automatiza controle e transparência; a Coordenação acompanha resultados e intervém quando a situação exigir autoridade ou articulação além da esfera operacional do PMO. A Coordenação **não** é instância de aprovação de reprogramações **rotineiras**.

---

## **A. Diagnóstico do modelo atual**

### A.1 O que os documentos descrevem hoje

| Fonte | Ênfase |
| --- | --- |
| **95** | PMO analisa/aprova reprogramações no padrão; Coordenador entra em impacto institucional / prazo final significativo / prioridade; solicitante ≠ aprovador; baseline preservada; gestor apresenta planejamento (texto original); fornecedor “sugere” (texto original) |
| **119** | Fornecedor elabora EAP e **solicita formalmente**; PMO formaliza baseline (modelo proposto); Gestor da Área Demandante recebe ciência sem aprovar cada data; ADMIN fora da alçada de prazo; cutover; pendências D-REQ, D-95-ALIGN, D6 etc. |
| **121** | PMO não autoaprova (D-REQ-PMO); concorrência no piloto (D-C1); pré-baseline ≠ reprogramação; legados sem baseline (D-LEGACY-BASE) |
| **125** | PMO com autonomia operacional; Coordenação com visibilidade e intervenção excepcional |
| **Sistema atual (código)** | Reprogramação ainda **direta** (`reschedule`); painel de Início já agrega total, andamento, atenção, críticos, concluídos, fornecedores e sinais de prazo — **sem** o fluxo formal de solicitações em produção |

### A.2 Inconsistências e tensões relevantes

| Tema | Tensão | Leitura sob a premissa 125 |
| --- | --- | --- |
| Quem apresenta o planejamento | 95: Gestor · 119: Fornecedor | **D-95-ALIGN** — conflito **preservado**; **nenhuma** das duas leituras é declarada aprovada neste documento; 119 não revoga 95 |
| Linguagem do fornecedor | 95: “sugestões” · 119/121: “solicitação formal” | Na validação: pedido formal **≠** autorização para alterar vigente; ver também distinção necessidade × solicitação (§B.5) |
| Papel do Coordenador | 95/119: delibera reprogramações **escaladas** · 125: visão de portfólio + intervenção crítica/institucional | Compatível se a escala for **exceção**; Coordenação **não** aprova o rotineiro; critérios objetivos (**D3/D4**) ainda abertos — **sem** inventar percentuais ou dias |
| Autonomia do PMO | Alçada padrão de reprogramação não escalada · risco de escala excessiva ou de D-REQ-PMO | PMO decide o operacional na competência; Coordenação não é “segunda assinatura” de tudo |
| Baseline | Modelo 119 proposto; formalização bloqueada por D-95-ALIGN + D6 | Não tratar como processo já aprovado |
| Quem solicita | Proposta D-REQ | Ainda **proposta**; distinguir necessidade de reprogramação × autorização para abrir pedido formal |
| Projetos antigos | Datas existentes sem baseline formal clara | **D-LEGACY-BASE** — tratamento específico; ausência de baseline **≠** alteração livre |
| Realidade do código | Efetivação direta ainda ativa | Em tensão com a governança desejada até cutover (D2) |

### A.3 Lacunas que os documentos não fecham sozinhos

- Definição **quantitativa** de enquadramento para D3/D4 (proibido inventar percentuais/dias aqui).  
- Inventário e política fechada para projetos sem baseline formal (**D-LEGACY-BASE**).  
- Mapeamento completo das atribuições funcionais para perfis/vínculos do sistema (**D-MAP**).  
- Quem delibera quando o PMO é solicitante (**D-REQ-PMO**); encaminhamento excepcional à Coordenação permanece **apenas proposta**.  
- Desenho detalhado de produto: visão **operacional** do PMO × visão **executiva** da Coordenação (§F).

---

## **B. Modelo de governança proposto**

### B.1 Princípio

| Ator | Papel no modelo |
| --- | --- |
| **PMO** | Gestão **operacional** do portfólio: monitora, cobra, analisa, delibera na competência, registra e escala só quando necessário |
| **Coordenação (CTIN)** | Visão **executiva**: visibilidade contínua dos resultados e **intervenção excepcional** (crítico / institucional / além da competência do PMO). **Não** aprova reprogramações rotineiras |
| **Fornecedor** | Execução contratual, EAP/planejamento operacional, andamento físico; pode **identificar** necessidade de reprogramação e, se autorizado (D-REQ), **abrir solicitação formal** |
| **Gestor da Área Demandante** | Necessidades e resultados da área; acompanhamento; **ciência** das reprogramações aprovadas — sem gerir o projeto no lugar do PMO/fornecedor |
| **Responsável pelo Acompanhamento / Gerente de Projetos** | Distintos (119): acompanhamento funcional ≠ gestão integral formal |
| **ADMIN** | Plataforma; sem alçada automática de cronograma (120/119) |

### B.2 Responsabilidades do PMO (gestão operacional)

Dentro das competências formalmente estabelecidas (e das que a instituição confirmar na validação):

- Gerenciar e acompanhar o portfólio.  
- Monitorar cronogramas, fases, tarefas e marcos.  
- Acompanhar desempenho de fornecedores; cobrar e solicitar atualizações.  
- Analisar atrasos, riscos, impedimentos e pendências.  
- Conduzir o acompanhamento das entregas.  
- Deliberar questões **operacionais** na própria competência — **sem** depender da Coordenação para o rotineiro.  
- Controlar solicitações de reprogramação **não escaladas**, com segregação **solicitante ≠ deliberador**.  
- **Identificar** necessidade de reprogramação (visão operacional) **sem** confundir isso, por si, com autorização automática para abrir o pedido formal em nome próprio quando isso gerar autoaprovação — ver §B.5 e **D-REQ-PMO**.  
- Registrar decisões, justificativas, alterações e evidências.  
- Identificar e **escalar** o que extrapola a esfera operacional.

### B.3 Responsabilidades da Coordenação (visão executiva e intervenção excepcional)

- Acompanhar resultados do portfólio **pelo sistema** (visão **executiva**), sem depender de relatórios manuais recorrentes do PMO.  
- Intervir quando: projeto em situação **realmente crítica**; PMO não resolve o impedimento na competência; decisão **institucional**; necessidade de articulação/autoridade superior.  
- Deliberar **somente** reprogramações **escaladas**, conforme motivos qualitativos da 95 e critérios institucionais a fechar em **D3/D4**.  
- **Não** aprovar reprogramações **rotineiras** (não escaladas): essa alçada permanece com o PMO, respeitada a segregação solicitante ≠ deliberador.

### B.4 Fornecedores e áreas demandantes

- **Fornecedor:** elabora/atualiza informações operacionais e cronograma; progresso físico; justificativas; **não** altera datas formalizadas diretamente (119/121). Pode **identificar** necessidade de mudança de prazo; a **abertura** de solicitação formal depende da autorização consolidada em **D-REQ** (intenção documentada na 119: fornecedor pode solicitar formalmente).  
- **Gestor da Área Demandante:** acompanha necessidades e resultados; recebe ciência das mudanças aprovadas; participação ≠ responsabilidade integral de gerenciamento (125/119). Eventual autorização para abrir solicitação formal = **D-REQ** (proposta).

### B.5 Necessidade de reprogramação × autorização para solicitar

| Conceito | Significado | Não implica |
| --- | --- | --- |
| **Identificar necessidade** | Perceber que uma data formalizada precisa mudar (atraso, dependência, risco, cobrança do PMO etc.) | Direito automático de abrir o pedido formal, deliberar ou alterar a data |
| **Abrir solicitação formal** | Registrar o pedido no fluxo institucional, com justificativa e datas propostas | Direito de aprovar, rejeitar ou efetivar |
| **Deliberar** | Aceitar ou rejeitar o pedido na alçada correta | Não pode ser exercida pelo solicitante, pois nenhum agente pode aprovar ou rejeitar a própria solicitação. |

**Regra confirmada:** nenhum solicitante delibera sobre a **própria** solicitação (aprovar ou rejeitar).  
**Regra confirmada:** autorização para solicitar **≠** autorização para aprovar ou efetivar.

---

## **C. Matriz de responsabilidades e decisões**

| Situação | Identifica necessidade | Abre solicitação formal | Analisa | Delibera | Efetiva (aplicação das datas) | Acompanha / recebe informação |
| --- | --- | --- | --- | --- | --- | --- |
| Planejamento inicial (modelo 119 — **proposta**; D-95-ALIGN / D6) | Fornecedor / PMO | — (não é reprogramação) | PMO | Formalização da baseline (PMO), **após** D-95-ALIGN/D6 | — | Gestor da Área Demandante: visibilidade |
| Correção pré-baseline | PMO / fornecedor | — (não é reprogramação) | PMO | — | Fornecedor atualiza planejamento | Gestor: acompanhamento |
| Andamento físico | — | — | PMO monitora/cobra | — | Fornecedor atualiza progresso | PMO; área demandante conforme vínculo |
| Reprogramação **não escalada** | Fornecedor, PMO ou outros (conforme D-REQ) | Quem tiver autorização **D-REQ** (fornecedor na intenção 119) | PMO | **PMO** somente se **≠** solicitante | Aplicação técnica na **mesma operação atômica** da deliberação aprovada (modelo 119) — ver §E.5 | Gestor: ciência obrigatória |
| Reprogramação **escalada** | Idem | Idem (D-REQ) | PMO identifica / encaminha | **Coordenador** (somente escalada) | Idem, na deliberação do Coordenador | Gestor: ciência; PMO acompanha operacionalmente |
| PMO é o **solicitante** | PMO | PMO (se D-REQ permitir) | **Não** o mesmo agente | **D-REQ-PMO** (**pendente**). Encaminhamento excepcional à Coordenação = **proposta**, não regra aprovada | Conforme quem deliberar | Ciência ao gestor |
| Impedimento operacional | Fornecedor / PMO | — | PMO | PMO na competência | Fornecedor / PMO conforme caso | Coordenação **só** se escalado |
| Situação crítica / decisão institucional | PMO | — | PMO prepara contexto | **Coordenação** | Conforme decisão | Visão executiva no sistema |
| Consulta ao portfólio | — | — | — | — | — | **PMO:** visão operacional · **Coordenação:** visão executiva |

\* D-REQ, D-REQ-PMO, D-95-ALIGN e D6: **propostas ou pendentes**, não regras fechadas.

---

## **D. Fluxo de escalonamento**

### D.1 Ocorrência operacional (esfera do PMO) — reprogramação rotineira

Exemplos típicos (não exaustivos): atraso pontual com plano de recuperação; cobrança de atualização; reprogramação **sem** enquadramento nos motivos qualitativos de escala; impedimento solucionável na alçada do PMO e do fornecedor.

**Desfecho:** PMO analisa, delibera (se ≠ solicitante) ou cobra, registra e segue — **sem** aprovação da Coordenação.

### D.2 Situação que exige a Coordenação — somente escalada / excepcional

Motivos **qualitativos** já identificados (95; premissa 125). Critérios objetivos, limites e parâmetros = **D3/D4** (pendente; **sem** inventar percentuais ou dias).

| Gatilho (qualitativo) | Origem |
| --- | --- |
| Projeto em situação realmente crítica | Premissa 125 |
| Impedimento além da competência do PMO | Premissa 125 |
| Necessidade de decisão institucional | Premissa 125 |
| Necessidade de articulação / autoridade superior | Premissa 125 |
| Reprogramação com impacto institucional relevante | 95 / 119 |
| Alteração significativa do prazo final | 95 / 119 |
| Mudança de prioridade institucional | 95 / 119 |

**Desfecho:** PMO prepara o contexto → Coordenação delibera ou orienta **nessa alçada** → registro e ciência.  
**Vedação:** Coordenação **não** aprova reprogramações rotineiras (não escaladas).

### D.3 Quando o PMO é o solicitante

- Segregação: o PMO solicitante **não** delibera o próprio pedido.  
- Deliberador = outro agente formalmente autorizado (**D-REQ-PMO**, **pendente**).  
- Encaminhamento excepcional à Coordenação: **proposta** da 121 — **mantida como pendente / não aprovada**. Não declarar essa via como regra institucional.

---

## **E. Regras de reprogramação (consolidação 95 + 119 + 121)**

### E.1 Regras já registradas nas especificações de origem — sujeitas à compatibilização e validação quando indicado.

1. Solicitante **nunca** aprova nem rejeita a própria solicitação.  
2. Fornecedor **não** altera diretamente datas **formalizadas**.  
3. PMO analisa/aprova o **padrão** (não escaladas), se ≠ solicitante.  
4. Coordenador delibera **somente escaladas** (motivos qualitativos da 95); **não** o rotineiro.  
5. Reprogramação aprovada altera **somente** o cronograma vigente; **baseline** preservada.  
6. Datas reais / andamento físico **independentes** do planejamento.  
7. Justificativa e histórico auditável; legado pré-fluxo como efetivação direta (95).  
8. Revalidar o cronograma antes de efetivar (121 / D-C1).  
9. Pré-baseline: correções de planejamento **não** são reprogramação (119/121).  
10. 119 **não** revoga automaticamente a 95; conflito de apresentação do planejamento = **D-95-ALIGN** (sem solução aprovada neste documento).  
11. ADMIN sem alçada automática de cronograma.  
12. Identificar necessidade ≠ autorização automática para abrir solicitação formal (§B.5).

### E.2 Propostas (validação)

- Matriz **D-REQ** de quem está autorizado a **abrir** solicitação formal.  
- Ciclo de planejamento inicial da 119 (fornecedor → PMO → baseline) — **proposta**, condicionada a D-95-ALIGN e D6.  
- Encaminhamento excepcional à Coordenação quando o PMO solicita e não há outro deliberador — **proposta** em **D-REQ-PMO** (pendente).  
- Política de piloto C1 (snapshot + revalidação; alternativas técnicas sem escolha fechada).

### E.3 Pendências que impedem fechar o fluxo

D-95-ALIGN, D-REQ, D-REQ-PMO, D3/D4, D5, D6 / D-PLAN-STATE, D7/D8, D-CASC/D-GRP, D-C1, **D-LEGACY-BASE**, D2/D9, D-MAP/D-HB, D-ADM\*.

### E.4 Conflitos ainda abertos (sem solução aprovada aqui)

| Conflito | Documentos | Status |
| --- | --- | --- |
| Apresentação do planejamento inicial | **95 (Gestor)** × **119 (Fornecedor)** | **D-95-ALIGN** — conflito preservado; este documento **não** escolhe o vencedor |
| “Sugestão” × “solicitação formal” | 95 × 119 | Resolver na compatibilização; sentido operacional: pedido formal sem escrita direta |
| Amplitude da escala à Coordenação | 95/119 × 125 | Escala = exceção; rotina no PMO; D3/D4 define limiar objetivo |

### E.5 Aprovação administrativa × efetivação técnica (sem contradição com a TX atômica)

| Conceito | Significado institucional | Persistência (modelo 119) |
| --- | --- | --- |
| **Aprovação** | Deliberação de governança: aceitar ou rejeitar o pedido na alçada correta | Registro da decisão (ex.: status aprovada, responsável, momento) |
| **Efetivação** | Aplicação técnica das novas datas vigentes (e cascata confirmada, se houver), **sem** alterar a baseline | Atualização do cronograma vigente + histórico/auditoria |

**Modelo técnico da 119:** na operação de aprovação bem-sucedida, aprovação e efetivação ocorrem na **mesma transação atômica**, com rollback integral se a aplicação falhar.  
Isso **não** funde os conceitos: a instituição continua distinguindo **quem deliberou** do **efeito no cronograma**; a atomicidade evita “aprovado sem datas aplicadas” ou o inverso.

### E.6 Projetos antigos sem linha de base formalizada (**D-LEGACY-BASE**)

| Princípio | Conteúdo |
| --- | --- |
| Não presumir | Ausência de baseline formal **≠** autorização para alteração livre de prazos |
| Tratamento específico | Inventário dos projetos; procedimento de **regularização** ou **reconhecimento** do planejamento vigente de referência — **pendente** institucional/técnica |
| Relação com reprogramação | Até haver regra aprovada, não tratar esses casos como se já estivessem no regime pós-baseline da 119, nem como “pré-baseline livre” sem política |
| Dependência | Articular com **D-95-ALIGN** e **D6** quando houver formalização; não inventar limiar quantitativo aqui |

---

## **F. Impactos no sistema — duas visões distintas**

Fundamentado no que já existe e no que as especificações pedem — **sem implementação nesta etapa**.

### F.1 Visão operacional do PMO

Filas e trabalho do dia a dia: pendências, atrasos, cobranças a fornecedores, análise de reprogramações **não escaladas**, registro de decisões, preparação de escalas, acompanhamento de entregas e impedimentos na competência.

### F.2 Visão executiva da Coordenação

Portfólio consolidado e confiável: totais e situações (andamento, atenção, críticos, concluídos, suspensos); evolução física; distribuição por fornecedor/área; riscos e pendências relevantes; últimas atualizações; entregas/homologações pendentes; síntese de reprogramações; histórico das principais decisões; **destaque do que está escalado ou crítico** — para acompanhar resultados **sem** absorver a condução cotidiana.

| Área | Situação / impacto |
| --- | --- |
| **Indicadores / Início** | Base atual (totais, atenção, críticos, fornecedores, sinais de prazo). Evoluir com clareza de **público**: operação (PMO) × executivo (Coordenação) |
| **Permissões** | Separar capacidades de **identificar/cobrar**, **abrir solicitação**, **aprovar** e **efetivar**; D-MAP / D-HB |
| **Fluxo de reprogramação** | Solicitação/aprovação; bloqueio de escrita direta pós-cutover (D2); ciência ao Gestor da Área Demandante; revalidação (D-C1) |
| **Planejamento / baseline** | Só após D-95-ALIGN + D6; trilho específico para **D-LEGACY-BASE** |
| **Notificações** | Cobranças (PMO); ciência de reprogramação; alerta de **escala** à Coordenação |

---

## **G. Pendências e decisões necessárias**

### G.1 Pode ser conduzido pelo PMO na competência operacional (após regras mínimas validadas)

- Rotinas de monitoramento, cobrança e acompanhamento de entregas.  
- Análise e deliberação de reprogramações **não escaladas** (quando ≠ solicitante).  
- Registro de decisões, justificativas e evidências no dia a dia.  
- Identificação de necessidade de reprogramação e encaminhamento de casos escalados.  
- Uso do painel operacional para priorizar críticos e atenção.

*(Não inclui fechar sozinho D-95-ALIGN, D3/D4, D-REQ, D-REQ-PMO ou cutover.)*

### G.2 Questões técnicas antes da implementação

- D-C1 (concorrência piloto).  
- D-MAP / D-HB.  
- D6 / D-PLAN-STATE.  
- D2 / D9.  
- D-CASC / D-GRP; D7/D8 (se requisitos de produto).  
- Separação de produto: visão operacional PMO × visão executiva Coordenação.  
- Procedimento técnico de apoio a **D-LEGACY-BASE** (inventário).

### G.3 Questões de validação / autoridade institucional

- **D-95-ALIGN** (conflito 95 × 119 sobre quem apresenta o planejamento — **sem solução aprovada aqui**).  
- **D-REQ** (quem está autorizado a **abrir** solicitação formal).  
- **D-REQ-PMO** (quem delibera se o PMO solicita; via excepcional à Coordenação = **proposta pendente**).  
- **D3/D4** (critérios objetivos de escala — sem inventar números).  
- **D5**, **D-LEGACY-BASE**, premissa 125 confirmada formalmente, D-ADM\*.

---

## **H. Plano de evolução (sequência segura)**

| Ordem | Atividade | Condição |
| --- | --- | --- |
| 1 | Validação institucional deste modelo + parecer executivo | Premissa 125 e alçadas alinhadas |
| 2 | Fechar núcleo: D-95-ALIGN, D-REQ, D-REQ-PMO, D3/D4 (direção), D6 | Baseline e solicitações desbloqueadas |
| 3 | Consolidar texto nas specs 119/121 (e compatibilização controlada da 95, se aprovada) | Sem reabrir o deliberado; conflito 95×119 só some com D-95-ALIGN |
| 4 | Desenho técnico: permissões; filas PMO; visão executiva Coordenação; D-LEGACY-BASE | D-MAP/D-HB |
| 5 | Histórico unificado + fluxo solicitar/aprovar (etapas 1–3 da 95) | D-REQ; segregação; D-C1 no piloto |
| 6 | Piloto C1; cutover C2 (D2); prazo de projeto (D9) | Alternativa testada antes de desligar legado |
| 7 | Baseline formal + regularização de legados | D-95-ALIGN + D6 + D-LEGACY-BASE |
| 8 | Notificações e refinamentos das duas visões (PMO / Coordenação) | Ciência ao gestor; fila de escalados |

**Não iniciar implementação** até autorização explícita pós-validação.

---

## **Conclusão**

**PMO** conduz o operacional, identifica necessidades, delibera o rotineiro na competência (sem autoaprovação) e escala o excepcional.  
**Fornecedores** executam e, se autorizados, abrem solicitação formal — sem alterar datas formalizadas.  
**Áreas demandantes** acompanham com ciência.  
**Coordenação** exerce visão **executiva** e intervém **somente** no escalado/crítico/institucional — **sem** aprovar reprogramações rotineiras.  
**Aprovação** e **efetivação** são conceitos distintos, reunidos na mesma transação atômica no modelo técnico da 119.  
O conflito **95 × 119** sobre a apresentação do planejamento e o regime dos **projetos sem baseline formal** permanecem **pendentes**, sem solução aprovada neste documento.

**AGUARDANDO VALIDAÇÃO INSTITUCIONAL — NÃO IMPLEMENTAR.**

---

## **Referências**

- Tarefa 95 — Governança de cronograma e reprogramações  
- Tarefa 119 — Especificação técnica de reprogramação  
- Tarefa 121 — Adendo de integridade (PMO solicitante, C1, pré-baseline, D-LEGACY-BASE)  
- Tarefa 125 — Premissa PMO operacional × Coordenação estratégica (esta consolidação)  
- Parecer executivo — `tasks/validacao-institucional-governanca-cronograma.md`  
- Entregas 117/118/120 — autorização e ADMIN (contexto, sem reabrir refatoração)
