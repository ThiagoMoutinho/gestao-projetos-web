# **TAREFA 126 — VALIDAÇÃO DAS DEFINIÇÕES DE GOVERNANÇA E FECHAMENTO DAS PENDÊNCIAS DA TAREFA 125**

**Status: AGUARDANDO VALIDAÇÃO — NÃO IMPLEMENTAR.**

**Natureza:** documentação de validação. Organiza o fechamento das definições que a Tarefa 125 deixou pendentes.  
**Não autoriza** alteração de código, banco, migrations, permissões, endpoints, fluxos ou regras de negócio.  
**Não substitui, não reescreve e não invalida** as Tarefas 95, 119, 121 e 125.

### **Como ler**

| Camada | Significado neste documento |
| --- | --- |
| **Decisão já definida** | Registrada como regra nas especificações de origem e não reaberta aqui |
| **Proposta pendente** | Candidata documentada; **não** aprovada |
| **Proposta do responsável pelo PMO** | Escolha operacional registrada pelo PMO; **AGUARDANDO VALIDAÇÃO INSTITUCIONAL**; **não** é VALIDADA |
| **Divergência** | Textos de origem em tensão; **sem** vencedor escolhido |
| **Sem definição** | A pergunta ainda não tem resposta institucional |
| **Dependência técnica** | Condição de implementação; não é, por si, regra de governança |

Nenhuma linha da matriz abaixo está **VALIDADA**. Células de decisão e data permanecem em branco até ato formal. Proposta do PMO **não** resolve, por si, as pendências das Tarefas 95, 119, 121 e 125.

---

## **1. Identificação e status da tarefa**

| Campo | Conteúdo |
| --- | --- |
| Identificador | Tarefa 126 |
| Título | Validação das definições de governança e fechamento das pendências da Tarefa 125 |
| Arquivo | `tasks/tarefa-126-validacao-governanca.md` |
| Status | **AGUARDANDO VALIDAÇÃO — NÃO IMPLEMENTAR** |
| Produto | Base decisória para, depois, consolidar a especificação técnica definitiva |
| O que esta tarefa não é | Autorização de implementação, nem especificação técnica fechada |

---

## **2. Objetivo**

Preparar a validação institucional e operacional das pendências de governança do portfólio, de modo que cada decisão tenha alternativa explícita, impacto, responsável, dependência e lugar para registrar o resultado. Inclui o registro das propostas do responsável pelo PMO sobre replanejamento operacional e notificações (Tarefa 127), sem tratá-las como validadas.

Depois que as decisões necessárias estiverem documentadas com justificativa, será possível consolidar a especificação técnica. A conclusão documental desta tarefa **não** autoriza implementar funcionalidades.

---

## **3. Contexto e documentos de referência**

| Documento | Papel na leitura | O que não se presume |
| --- | --- | --- |
| Tarefa 95 (`tasks/concluidas/95.md`) | Regras de aprovação, baseline, histórico, categorias propostas e etapas | Que o texto “o gestor apresenta o planejamento” tenha sido revogado |
| Tarefa 119 (`tasks/119.md`) | Especificação do fluxo; matriz D-REQ; ciclo de planejamento; cutover; recomendações de cascata | Que a organização “fornecedor apresenta” ou a matriz de quem solicita esteja aprovada |
| Tarefa 121 (`tasks/121.md`) | Adendo: PMO solicitante, concorrência C1, pré-baseline e legado sem baseline | Que as alternativas A–D ou o encaminhamento excepcional à Coordenação estejam aprovados |
| Tarefa 125 / modelo (`tasks/125.md`, `tasks/modelo-governanca-portfolio-ctin.md`) | Premissa PMO operacional × Coordenação executiva; consolidação das tensões | Que a premissa 125 tenha sido confirmada formalmente pela instituição |
| Parecer executivo (`tasks/validacao-institucional-governanca-cronograma.md`) | Linguagem de apoio à deliberação; quadro de decisões | Que o parecer feche qualquer D* |
| Tarefa 127 (`tasks/127.md`) | Instrução para registrar as propostas do PMO sobre replanejamento operacional e notificações | Que essas propostas já estejam validadas ou autorizem implementação |

**Estado do sistema observado nas especificações (não revalidado por código nesta tarefa):** a reprogramação em produção ainda é efetivação direta. O fluxo formal de solicitação, avaliação, aprovação e efetivação **não** está em produção. Esta tarefa não altera esse comportamento.

---

## **4. Premissas de governança**

Premissas a preservar na validação. Onde a origem ainda as trata como modelo proposto, isso está dito na coluna.

| Premissa | Origem da leitura | Limite |
| --- | --- | --- |
| O PMO conduz a governança **operacional** do portfólio e delibera o que estiver na competência já descrita para o não escalado, **se não for o solicitante** | 95, 119, premissa 125 | Não atribuir ao PMO competência institucional que não tenha sido formalmente conferida |
| A Coordenação acompanha resultados e recebe o que ultrapassa a esfera operacional do PMO | Premissa 125; motivos qualitativos da 95 | A Coordenação **não** é aprovadora obrigatória do rotineiro |
| Fornecedor elabora e atualiza o planejamento operacional, executa e pode apresentar solicitação formal | Intenção registrada na 119; a 95 fala em “sugestões” | Fornecedor **não** altera unilateralmente datas formalizadas |
| Identificar necessidade **≠** autorização para abrir solicitação formal **≠** deliberar **≠** efetivar | 119, 121, modelo 125 §B.5 | Ninguém delibera a própria solicitação |
| Aprovação e efetivação são conceitos distintos; no modelo técnico da 119 podem ocorrer na mesma transação, com rollback | 119 / modelo 125 §E.5 | A atomicidade não funde os conceitos |
| Linha de base, cronograma vigente e datas realizadas permanecem distintos | 95, 119 | Reprogramação aprovada não reescreve a baseline; andamento físico não é reprogramação |
| Ajuste antes da formalização da baseline não é reprogramação | 119, 121 | Formalizar a baseline continua condicionado a D-95-ALIGN e D6 |
| Ausência de baseline em projeto antigo **≠** autorização de alteração livre | 121, modelo 125 | Tratamento = D-LEGACY-BASE |
| O sistema deve automatizar monitoramento, registro, auditoria e a aplicação das regras **depois** de aprovadas | Premissa 125 | Não antecipar regra não validada no comportamento atual |

**Fora de reabertura nesta tarefa** (já registradas; sujeitas à compatibilização quando o identificador indicar): solicitante nunca aprova nem rejeita a própria solicitação; ADMIN sem alçada automática de cronograma; um único perfil ADMIN; Gestor da Área Demandante não aprova cada data; Responsável pelo Acompanhamento não vira Gerente de Projetos; 119 não revoga 95 por silêncio.

---

## **5. Matriz consolidada de pendências**

Status de validação usado: PENDENTE, EM ANÁLISE, AGUARDANDO VALIDAÇÃO, VALIDADA, REJEITADA, NECESSITA REVISÃO.

Nesta versão: as pendências das seções 5.1 e 5.2 permanecem **PENDENTE**; as propostas do PMO (seção 5.3) estão **AGUARDANDO VALIDAÇÃO**, sem decisão institucional registrada. Decisão e data ficam em branco de propósito. Nenhuma linha está **VALIDADA**.

### **5.1 Núcleo da Tarefa 126**

| Identificador | Assunto | Documento de origem | Situação atual | Definição necessária | Responsável pela validação | Dependências | Status da validação | Decisão registrada | Data da decisão |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **D-95-ALIGN** | Quem elabora e apresenta o planejamento inicial | 95 × 119; reforço 121 e modelo 125 | **Divergência.** 95: gestor apresenta; PMO analisa e formaliza. 119: fornecedor elabora e apresenta o operacional; gestor da área = necessidades e resultados; PMO formaliza. Nenhuma leitura foi declarada vencedora | Escolher a alternativa institucional e o instrumento (ata, adendo ou revisão controlada), sem revogação silenciosa da 95 | Coordenação da CTIN, com subsídio do PMO | Condiciona D6, D-PLAN-STATE e D-LEGACY-BASE | PENDENTE | — | — |
| **D-REQ** | Quem pode abrir solicitação formal | 119 §5.1 (proposta); 95 (“sugestões” do fornecedor; gestor/dono registra solicitação para não alterar data direta); parecer executivo §5.2 | **Proposta**, não regra. A matriz amplia solicitação a Gestor da Área Demandante e ao PMO. A linha “Coordenador não solicita” integra a proposta e não retira a competência já descrita de deliberar escaladas | Matriz fechada: quem identifica necessidade, quem abre o pedido e quem não abre | Coordenação da CTIN, com subsídio do PMO | D-REQ-PMO; D-MAP; D-HB; etapa de solicitações | PENDENTE | — | — |
| **D-REQ-PMO** | Quem delibera quando o PMO é o solicitante | 121 §2; modelo 125 §D.3 | **Proposta / sem definição do segundo deliberador.** Segregação “solicitante ≠ deliberador” está definida. O encaminhamento excepcional à Coordenação é proposta, não regra | Nomear o agente autorizado a deliberar pedido do PMO e se esse caminho exige, ou não, os motivos de escala | Coordenação da CTIN | D-REQ (se o PMO puder solicitar); D3/D4 | PENDENTE | — | — |
| **D-C1** | Integridade e concorrência no piloto | 121 §3; schema já citado (`expectedCurrentValue`, `CANCELADA_CONFLITO`) | **Recomendação técnica não aprovada.** Alternativas A–D registradas; combinação “estado esperado + revalidação na aprovação” é recomendação, não escolha fechada | Política de concorrência e mecanismo aceito para o piloto | PMO (proposta técnica) e Coordenação da CTIN (aceite da política) | D2 (só avançar a C2 depois); não depende de fechar D3/D4 | PENDENTE | — | — |
| **D6** | Formalização da linha de base | 95 §2; 119 §4 e §4.1; parecer (ato explícito do PMO ou aproveitamento de validação já existente) | **Sem definição de materialização.** Distinção baseline / vigente / real está definida. O ciclo da 119 (apresentar, devolver, reapresentar, formalizar) é modelo condicionado | Como registrar planejamento inicial, ato de aprovação e formalização da baseline, e se haverá estado próprio (D-PLAN-STATE) | Coordenação da CTIN, com subsídio do PMO | D-95-ALIGN; articula com D-LEGACY-BASE | PENDENTE | — | — |
| **D-PLAN-STATE** | Estados do planejamento inicial | 119 §4.1 | **Dependência técnica** ligada a D6. Hoje a spec descreve `PLANNING_DEFINED` na primeira gravação, sem máquina “apresentado / em revisão / devolvido” | Se o registro usará só o que existe (abordagem A) ou estado/checklist futuro (abordagem B, recomendada e não aprovada) | PMO (desenho) e Coordenação da CTIN (aceite do rito) | D6; D-95-ALIGN | PENDENTE | — | — |
| **D-LEGACY-BASE** | Projetos já existentes sem baseline formal | 121 §4.C; modelo 125 §E.6 | **Sem definição.** Princípio já registrado: ausência de baseline não autoriza alteração livre | Inventário, reconhecimento do vigente de referência ou ciclo de formalização, e regra histórica | Coordenação da CTIN, com execução operacional do PMO no inventário | D-95-ALIGN; D6; D2 | PENDENTE | — | — |
| **D3/D4** | Critérios de escalonamento à Coordenação | 95 §1; 119; premissa 125; modelo §D.2 | **Parcial.** Motivos qualitativos identificados. Limites e parâmetros objetivos **não** definidos. Proibido inventar percentual ou dias | Critérios objetivos de enquadramento, sem transformar a Coordenação em aprovadora do rotineiro | Coordenação da CTIN | Não bloqueia o princípio “rotina no PMO”; bloqueia escala homogênea. Relaciona-se a D-REQ-PMO | PENDENTE | — | — |
| **D-CASC** | Propagação de datas entre itens | 95 §5 (aplicar regras de impacto e cascata já existentes); 119 §9 (recomendação: bloquear aprovação até confirmação explícita) | **Divergência de tratamento**, não decisão fechada | Regra de propagação: o que a aprovação altera, o que exige confirmação e o que permanece intocado | PMO (proposta técnica alinhada ao comportamento já existente) e Coordenação da CTIN (aceite) | Efetivação; D-GRP; não alterar regras de atraso/fingerprint sem decisão (restrição da 95) | PENDENTE | — | — |
| **D-GRP** | Agrupamento de solicitações | 119 §9; etapa 4 da 95 | **Recomendação não aprovada** (`groupId`, lote atômico, distinto de cascata) | Quando vários itens viajam juntos e como falha parcial é tratada | PMO e Coordenação da CTIN | D-CASC; D7 se a categoria for por lote ou por item | PENDENTE | — | — |
| **D7** | Obrigatoriedade e suficiência das categorias | 95 §4 (“Proponho” nove categorias); 119 (nove textos; obrigatoriedade = D7; checklist dos textos ainda aberto) | **Proposta de catálogo + obrigação em aberto.** A justificativa **textual** é exigida na 95. A categoria como campo obrigatório não está fechada | Confirmar, ajustar ou recusar o catálogo; definir se a categoria é obrigatória e como tratar sobreposição | Coordenação da CTIN, com subsídio do PMO | D8; D3/D4 (prioridade institucional é categoria e também motivo de escala — não são o mesmo ato) | PENDENTE | — | — |
| **D8** | Evidências da reprogramação | 119 checklist D7/D8; parecer | **Sem definição** de obrigatoriedade | Quando a evidência é obrigatória, que tipo é aceito e como fica no histórico | Coordenação da CTIN, com subsídio do PMO | D7 | PENDENTE | — | — |

### **5.2 Pendências relacionadas já registradas nas specs — não fechadas e não ampliadas por esta tarefa**

Identificadas para rastreio. Não recebem alternativa nova além do que 119, 121 e o modelo 125 já dizem.

| Identificador | Assunto | Documento de origem | Situação atual | Definição necessária | Responsável pela validação | Dependências | Status da validação | Decisão registrada | Data da decisão |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **D5** | PMO cancela solicitação de terceiros? | 119 checklist; parecer §7 | Sem definição | Regra de cancelamento de pedido alheio | Coordenação da CTIN, com subsídio do PMO | Fila de solicitações; D-REQ | PENDENTE | — | — |
| **D2** | Desligamento da escrita direta na EAP | 119 §8; 121 complemento C1/C2 | Estratégia em fases proposta; não executada | Quando C2 é seguro | Coordenação da CTIN e PMO | D-C1 testado; fluxo formal em uso | PENDENTE | — | — |
| **D9** | Prazo geral do projeto | 119 §8 C4 | Fora do alvo fase/tarefa/marco | Canal do `projects.planned*` antes de desligar escrita | Coordenação da CTIN e PMO | D2 não absorve D9 | PENDENTE | — | — |
| **D-MAP** | Representar Acompanhamento, Gerente e Gestor da Área Demandante sem poder implícito | 119 §2 e §7 | Papéis funcionais confirmados como atribuição; enums dedicados não existem | Mapeamento para vínculo/capacidade | PMO e Coordenação da CTIN; sem reabrir a matriz 117/118 nesta tarefa | D-REQ; D-HB | PENDENTE | — | — |
| **D-HB** | Hard-block de perfil global FORNECEDOR/COLABORADOR | 119 §7; pendência 118 | Comportamento vigente mantido até decisão explícita | Capacidade de solicitar sem reabrir reprogramação direta | Coordenação da CTIN (política) | D-REQ; entregas 117/118 | PENDENTE | — | — |
| **D-ADM*** | Capacidades administrativas excepcionais do ADMIN | Parecer §7; tarefa 120 | Frente separada da alçada de prazo | Fora do núcleo de reprogramação | Autoridade institucional de plataforma | Não misturar com D-REQ | PENDENTE | — | — |

### **5.3 Propostas do responsável pelo PMO — replanejamento operacional e notificações**

**Status de cada linha abaixo: PROPOSTA DO RESPONSÁVEL PELO PMO — AGUARDANDO VALIDAÇÃO INSTITUCIONAL.**  
Não convertidas em regra. Não autorizam implementação. Não fecham as pendências da seção 5.1.

| Identificador | Assunto | Documento de origem | Situação atual | Definição necessária | Responsável pela validação | Dependências | Status da validação | Decisão registrada | Data da decisão |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **D-REPLAN-AUTO** | Atualização automática do cronograma vigente pelo fornecedor autorizado | Proposta do PMO (Tarefa 127); tensão com 95/119 | **Proposta do PMO.** Fornecedor replaneja tarefas, fases e marcos dos vínculos autorizados; vigente atualiza após validações técnicas; histórico preservado; PMO acompanha e intervém quando necessário. Ampliação de permissão do fornecedor **depende** de compatibilização com 95, 119, 121 e 125 | Validar se a instituição aceita vigente automático sem aprovação rotineira do PMO, e em quais alvos (fase/tarefa/marco × prazo de projeto) | Coordenação da CTIN, com dossiê do PMO | D-REQ; D-95-ALIGN; D-HB; D-CRIT; D-NOTIF; D-C1 | AGUARDANDO VALIDAÇÃO | — | — |
| **D-CRIT** | Tratamento de replanejamentos críticos | Proposta do PMO (Tarefa 127) | **Proposta do PMO.** Crítico (marco crítico, ultrapassar prazo final do projeto ou outro impacto relevante) gera **notificação prioritária** ao PMO; **não** gera bloqueio nem aprovação automática; notificação dá acesso a histórico e impactos | Validar a política “notifica e não bloqueia” e fechar critérios objetivos de criticidade (seção 5.4) | Coordenação da CTIN | D3/D4; D9; D-NOTIF; D-REPLAN-AUTO | AGUARDANDO VALIDAÇÃO | — | — |
| **D-BASE** | Preservação da linha de base sob replanejamento operacional | Proposta do PMO (Tarefa 127); alinhada a 95/119 | **Proposta do PMO**, coerente com regra já registrada nas specs: baseline formalizada preservada; operacional não sobrescreve baseline; mantém baseline × vigente × datas reais; revisão formal futura da baseline exige regra e rastreio próprios | Confirmar formalmente a leitura e articulá-la a D6 / D-LEGACY-BASE | Coordenação da CTIN | D6; D-LEGACY-BASE; D-REPLAN-AUTO | AGUARDANDO VALIDAÇÃO | — | — |
| **D-NOTIF** | Notificação informativa ao PMO em todo replanejamento operacional | Proposta do PMO (Tarefa 127) | **Proposta do PMO.** PMO recebe aviso em todo replanejamento operacional, com projeto, item, responsável, datas anteriores e novas, justificativa e impactos; **sem** aceite rotineiro | Validar destinatários (vínculo/responsabilidade, não “todo PMO genérico”) e conteúdo mínimo | Coordenação da CTIN | D-REPLAN-AUTO; D-CRIT; D-MAP | AGUARDANDO VALIDAÇÃO | — | — |
| **D-GESTOR** | Notificação informativa ao Gestor da Área Demandante | Proposta do PMO (Tarefa 127); ecoa ciência da 119 | **Proposta do PMO.** Gestor recebe quando o replanejamento afeta sua área, entregas ou compromissos sob sua responsabilidade; caráter informativo; recebimento **não** obriga aprovar ou aceitar | Validar o critério de “impacto na área” e o mapeamento do destinatário (D-MAP) | Coordenação da CTIN | D-MAP; D-NOTIF; D-REPLAN-AUTO | AGUARDANDO VALIDAÇÃO | — | — |

### **5.4 Matriz proposta de notificações**

Distribuição **proposta** pelo PMO. Não presume que todo usuário com o mesmo papel receba tudo: considerar vínculo com projeto, área e responsabilidade.

| Destinatário | Condição (proposta) | Natureza | Não implica |
| --- | --- | --- | --- |
| **PMO** | Todo replanejamento operacional | Informativa; prioritária quando D-CRIT se aplicar | Aceite ou aprovação rotineira |
| **Gestor da Área Demandante** | Quando houver impacto em sua área, entregas ou compromissos sob sua responsabilidade | Informativa | Obrigação de aprovar ou aceitar |
| **ADMIN** | Não recebe automaticamente só pelo perfil administrativo | — | Alçada de prazo |
| **Coordenação** | Quando houver necessidade de intervenção institucional | Informativa / escala | Aprovação de replanejamentos rotineiros |

### **5.5 Critérios de criticidade — ainda sem definição objetiva**

Itens a considerar na análise institucional. **Não** inventar percentual, limite de dias ou critério numérico sem ato formal.

| Sinal candidato | Observação |
| --- | --- |
| Ultrapassagem do prazo final do projeto | Relaciona-se a D9 e aos impactos já sinalizados no código (`PROJECT_END_EXCEEDED`) |
| Alteração de marco crítico | Relaciona-se a impactos já sinalizados (`CRITICAL_MILESTONE`); tipos “críticos” ainda precisam de confirmação institucional |
| Impacto no prazo de uma ou mais fases | Pode ser sinalização sem alteração automática de outros itens |
| Comprometimento de entregas de outras áreas | Exige critério de vínculo/área (D-MAP / D-GESTOR) |
| Replanejamentos sucessivos | Frequência ou reincidência — limiar **não** definido |
| Possível impacto institucional ou contratual | Cruza D3/D4; não confundir notificação prioritária ao PMO com deliberação da Coordenação |

**Pendência explícita:** critérios objetivos de criticidade (D-CRIT) e de escalonamento à Coordenação (D3/D4) permanecem abertos. A escolha por atualização automática **não** os fecha.

### **5.6 Conflitos e tensões com as Tarefas 95, 119, 121 e 125**

| Tema | Specs anteriores | Proposta do PMO (5.3) | Leitura desta atualização |
| --- | --- | --- | --- |
| Fornecedor e data formalizada | 95/119: fornecedor não altera data formalizada diretamente; abre solicitação / sugestão | D-REPLAN-AUTO: fornecedor atualiza o vigente automaticamente no vínculo autorizado | **Tensão aberta.** Ampliação de permissão depende de D-REQ, D-95-ALIGN e validação institucional. Não implementar como se 95/119 estivessem revogadas |
| Aprovação do PMO no rotineiro | 95/119: PMO analisa/aprova não escaladas (se ≠ solicitante) | D-REPLAN-AUTO / D-NOTIF: sem aceite rotineiro; PMO notificado e fiscaliza | **Tensão aberta.** Modelo de “governança por transparência” vs “governança por deliberação prévia” |
| Casos críticos / escala | 95: impacto institucional, prazo final significativo, prioridade → Coordenador; 125: escala excepcional | D-CRIT: crítico → notificação prioritária ao PMO, sem bloqueio; Coordenação só se intervenção institucional | Compatível **somente se** D3/D4 distinguir “aviso ao PMO” de “deliberação da Coordenação”. Critérios objetivos ainda faltam |
| Baseline | 95/119: baseline preservada | D-BASE: reforça a mesma distinção | **Alinhada** às specs; formalização continua em D6 / D-LEGACY-BASE |
| Ciência ao gestor | 119: comunicação obrigatória após aprovação | D-GESTOR: notificação informativa no impacto à área, sem aprovar | **Parcialmente alinhada**; o momento (após gravação automática vs após aprovação) muda se D-REPLAN-AUTO for aceito |
| Concorrência | 121 D-C1 | D-REPLAN-AUTO aumenta o risco se vários atores gravarem o vigente | D-C1 permanece **PENDENTE** e torna-se mais crítica sob atualização automática |
| Cutover / escrita direta | 119 D2: desligar `reschedule` direto após fluxo formal | D-REPLAN-AUTO pode **relegitimar** a escrita direta como modelo operacional, em vez de legado transitório | Conflito de direção de produto; exige decisão explícita antes de codificar |

**As nove questões da seção 5.1 / 5.2 listadas na Tarefa 127 §5 permanecem pendentes.** A proposta de atualização automática **não** as resolve.

---

## **6. Análise individual de cada decisão pendente**

### **6.1 D-95-ALIGN — Compatibilização das Tarefas 95 e 119**

**O que está definido:** o PMO analisa e formaliza. A baseline, uma vez formalizada, permanece. Reprogramação posterior não a reescreve. A 119 declara que não revoga a 95.

**O que diverge:**

| Fonte | Quem elabora / apresenta o planejamento inicial |
| --- | --- |
| 95 | “O gestor apresenta o planejamento inicial.” |
| 119 | Fornecedor elabora a EAP e o planejamento operacional e o apresenta ao PMO. Gestor da Área Demandante representa necessidades e resultados, com visibilidade do que for formalizado |

**O que falta validar:** qual enunciado prevalece, ou qual combinação, e por qual instrumento escrito. Esta tarefa não escolhe.

**Impacto se permanecer aberto:** a etapa de baseline formal continua bloqueada. Tratar o ciclo da 119 como processo já aprovado seria converter proposta em regra.

### **6.2 D-REQ — Abertura de solicitações**

**O que está definido:** identificar necessidade não abre, por si, o pedido formal. Abrir pedido não autoriza aprovar, rejeitar ou efetivar. Fornecedor não grava data formalizada por conta própria. Justificativa textual é exigida (95).

**O que é proposta (119 §5.1):** fornecedor, gestor da área demandante e PMO (por necessidade de governança) podem solicitar; gerente de projetos só com designação formal e capacidade explícita; acompanhamento, RT, PO e desenvolvedor não no MVP; coordenador e ADMIN não solicitam, na proposta.

**Tensão com a 95:** a 95 fala em sugestão do fornecedor e em solicitação do gestor ou dono para não alterar data já estabelecida. A 119 transforma o pedido do fornecedor em solicitação formal e amplia quem abre. Isso exige validação explícita. A proposta de o coordenador não solicitar não mexe na deliberação de casos escalados.

**O que falta validar:** a matriz completa de quem identifica, quem abre e quem fica de fora.

### **6.3 D-REQ-PMO — Solicitação aberta pelo próprio PMO**

**O que está definido:** se o PMO abrir o pedido, o mesmo agente não delibera. Não se inventa papel novo no adendo 121.

**O que é proposta, não regra:** na falta de outro deliberador já definido, encaminhamento excepcional ao Coordenador, com justificativa auditável, mesmo sem os critérios ordinários de escala. A 121 deixa em aberto se esse visto excepcional dispensa D3/D4.

**O que falta validar:** quem é o outro agente (outro membro do PMO, papel já existente, ou Coordenação só no excepcional). Não presumir que a Coordenação assume isso automaticamente.

### **6.4 D-C1 — Integridade e concorrência**

**O que a 121 pede como política, ainda não aprovada:** na abertura, guardar o estado do cronograma; na aprovação, revalidar; se mudou, bloquear a efetivação e devolver à análise; não sobrescrever em silêncio; conservar o histórico do fluxo legado.

**Alternativas já escritas (sem escolha):**

| Alternativa | Ideia | Limite registrado |
| --- | --- | --- |
| A | Valor esperado do cronograma (`expectedCurrentValue`, já citado no schema) | Pode não ver mudança que não altere aquele valor |
| B | Versão ou data de atualização do item | Pode acusar escrita que não é de prazo |
| C | Fingerprint/hash do conjunto de datas planejadas e impactos | Exige definição canônica; a 95 manda não alterar regras de fingerprint existentes sem necessidade |
| D | Bloquear alteração legada no item que já tem solicitação pendente | Reduz corrida; muda o legado durante o piloto |

**Recomendação registrada e não aprovada:** no piloto, A mais revalidação na aprovação e bloqueio sem sobrescrita; B ou C se A falhar em teste; D se a instituição aceitar restringir o legado enquanto houver pedido aberto.

### **6.5 D6 — Formalização da linha de base**

Três momentos, que não se confundem:

| Momento | Conteúdo |
| --- | --- |
| Planejamento inicial | Elaboração e ajustes da estrutura e das datas propostas. Não é reprogramação |
| Aprovação | Ato de governança que aceita aquele planejamento |
| Formalização | Registro da linha de base como referência preservada |

**Três camadas de data, já distinguidas nas specs:** linha de base (original aprovado), cronograma vigente (o que a reprogramação pode alterar) e datas realizadas (andamento, independentes).

**Alternativas de registro já descritas, sem escolha:**

| Alternativa | Conteúdo | Limite |
| --- | --- | --- |
| A — 119 §4.1 | Usar `PLANNING_DEFINED` e o que já existe | Não cobre devolução e reapresentação com rigor |
| B — 119 §4.1 | Estado ou checklist do planejamento e marcas de tempo da formalização | Recomendada para fidelidade ao ciclo; não aprovada; puxa D-PLAN-STATE |
| Ato explícito ou validação já existente | Formulação do parecer executivo para D6 | Não detalha o ato; continua em aberto |

### **6.6 D-LEGACY-BASE — Projetos antigos sem linha de base**

**Definido como princípio:** falta de baseline formal não é licença para alterar prazo à vontade, nem equivale ao regime pré-baseline “livre”, nem ao regime pós-baseline da 119.

**Ainda sem definição:** inventário dos projetos; reconhecimento de um vigente de referência para a transição, ou abertura do ciclo de formalização depois de D-95-ALIGN e D6; como o histórico anterior permanece (a 95 já exige não inventar solicitante, aprovador ou justificativa inexistente e não reescrever o histórico).

### **6.7 D3/D4 — Critérios de escalonamento**

**Já identificado, em linguagem qualitativa, sem número:**

| Origem | Gatilho |
| --- | --- |
| 95 / 119 | Impacto institucional relevante; alteração significativa do prazo final; mudança de prioridade institucional |
| Premissa 125 | Situação realmente crítica; impedimento além da competência do PMO; decisão institucional; articulação ou autoridade superior |

A leitura do modelo 125 é que esses gatilhos são exceção. O rotineiro permanece no PMO, com solicitante diferente do deliberador.

**Ainda sem definição:** o critério objetivo que torna “relevante” ou “significativo” verificável. Esta tarefa não cria percentual, quantidade de dias ou limiar.

### **6.8 D-CASC / D-GRP — Propagação e agrupamento**

**D-CASC.** A 95 diz que, só depois da aprovação, aplicam-se as regras de impacto e cascata já existentes, e que a pendência não muda baseline, vigente nem atraso. A 119 recomenda não aprovar enquanto a propagação não estiver confirmada de forma explícita, sem alteração silenciosa de outros itens. As duas formulações convivem sem decisão de qual prevalece na especificação definitiva.

**D-GRP.** Recomendação da 119: identificador de grupo, várias solicitações, efetivação do lote na mesma transação, e agrupamento diferente de cascata. Não aprovada. Falta dizer se um item do lote pode ser recusado sem derrubar os demais, e se a justificativa é do lote ou de cada item.

### **6.9 Categorias e justificativas (D7 / D8)**

Lista **proposta** na 95 (o texto diz “Proponho”), depois referida pela 119 como os nove textos, com a obrigatoriedade ainda em D7 e o checklist dos textos ainda aberto:

1. Alteração de escopo.  
2. Dependência externa.  
3. Atraso do fornecedor.  
4. Pendência da área demandante.  
5. Indisponibilidade de infraestrutura.  
6. Impedimento técnico.  
7. Mudança de prioridade institucional.  
8. Ajuste de estimativa.  
9. Outros.

**Sobreposição a examinar na validação, sem fundir categorias aqui:**

| Tensão | Por que importa |
| --- | --- |
| Atraso do fornecedor, impedimento técnico e dependência externa | O mesmo fato pode caber em mais de uma |
| Pendência da área demandante e dependência externa | A espera pode ser interna ou externa |
| Mudança de prioridade institucional | É categoria de justificativa e, na 95, também motivo qualitativo de escala. Classificar não escala sozinho; escalar não dispensa justificativa |
| Outros | Residual; se for a maioria dos casos, o catálogo não discrimina |

**Definido:** a justificativa textual permanece obrigatória (95).  
**Em aberto:** se a categoria é obrigatória (D7); se evidência é obrigatória e em que casos (D8); se o catálogo de nove itens é suficiente ou se algum item deve ser desdobrado. Não converter a lista proposta em catálogo fechado antes dessa validação.

### **6.10 Propostas do PMO (D-REPLAN-AUTO, D-CRIT, D-BASE, D-NOTIF, D-GESTOR)**

**Natureza:** escolhas operacionais apresentadas pelo responsável pelo PMO (Tarefa 127). Status único: **PROPOSTA DO RESPONSÁVEL PELO PMO — AGUARDANDO VALIDAÇÃO INSTITUCIONAL.**

| Identificador | Conteúdo proposto | O que permanece pendente |
| --- | --- | --- |
| **D-REPLAN-AUTO** | Fornecedor autorizado replaneja tarefa/fase/marco do vínculo; vigente atualiza após validação técnica; histórico completo; PMO acompanha sem aprovar cada caso rotineiro | Compatibilização com 95/119 (D-95-ALIGN, D-REQ, D-HB); se o prazo do projeto entra ou fica de fora; se escopo/contrato/prazo institucional têm fluxo distinto |
| **D-CRIT** | Crítico → notificação prioritária ao PMO; sem bloqueio e sem aprovação automática; acesso a histórico e impactos | Critérios objetivos (seção 5.5); fronteira com D3/D4 (Coordenação) |
| **D-BASE** | Baseline formalizada preservada; operacional não a sobrescreve; baseline ≠ vigente ≠ datas reais; revisão formal futura com regra própria | D6 (ato de formalização); D-LEGACY-BASE (projetos sem baseline) |
| **D-NOTIF** | PMO notificado em todo replanejamento operacional, com payload mínimo; sem aceite rotineiro | Destinatários por vínculo; deduplicação; canal (sistema de notificações atual não cobre esse evento) |
| **D-GESTOR** | Gestor da área notificado no impacto à sua responsabilidade; informativo; não aprova | Critério de “impacto na área”; D-MAP |

**Não confundir com replanejamento operacional** (permanece pendente de fluxo específico, sem inventar aprovação da Coordenação): mudança de escopo; mudança de prioridade institucional; alteração de compromisso contratual; alteração de prazo institucional formalizado; decisões além da competência operacional do PMO.

---

## **7. Alternativas disponíveis e respectivos impactos**

Nenhuma alternativa desta seção está escolhida.

### **7.1 D-95-ALIGN**

| Alternativa | Efeito operacional | Efeito sobre os documentos |
| --- | --- | --- |
| Prevalece o texto da 95: o gestor apresenta; o PMO formaliza | O fornecedor pode elaborar material, mas a apresentação formal é do gestor | A 119 precisaria de adendo; a 95 permanece |
| Prevalece a organização da 119: o fornecedor apresenta o operacional; o gestor da área fica em necessidades, resultados e ciência | O rito diário de planejamento nasce no fornecedor | Exige ata, adendo ou revisão controlada da 95. Sem isso, a 95 não está revogada |
| Combinação explícita (quem elabora, quem apresenta, quem formaliza), escrita nos dois papéis | Pode acomodar execução no fornecedor e responsabilidade institucional no gestor | Só vale se o instrumento nomear os dois atos. Combinação implícita não fecha D-95-ALIGN |

### **7.2 D-REQ**

| Alternativa | Impacto |
| --- | --- |
| Adotar a matriz proposta na 119 §5.1 | Fornecedor, gestor da área e PMO (governança) abrem pedido; vários papéis ficam de fora no MVP; coordenador não solicita, na proposta, e continua podendo deliberar escalada |
| Restringir a abertura ao fornecedor e ao gestor/dono, mais perto da redação da 95 | Menos atores; o caso “PMO precisa abrir” continua sem canal até nova decisão |
| Aceitar a matriz com exclusões pontuais (por exemplo, gestor só ciência, sem abrir) | Exige linha a linha. Não se infere exclusão pelo silêncio |

Em todas: abrir ≠ aprovar ≠ efetivar.

### **7.3 D-REQ-PMO**

| Alternativa | Impacto |
| --- | --- |
| Outro agente do PMO, formalmente autorizado e diferente do solicitante | Segregação interna; a Coordenação não entra no pedido ordinário do PMO |
| Outro papel já existente, nomeado no ato | Não cria papel novo; depende de D-MAP se o papel ainda não tiver capacidade |
| Coordenação somente quando não houver outro deliberador, com justificativa | Proposta da 121. Passa a ser regra só se o ato disser isso. Não é escala ordinária D3/D4, salvo se a decisão os vincular |
| PMO não pode solicitar | Elimina o conflito de autoaprovação e também o canal de pedido de governança. É escolha, não o default da 119 |

### **7.4 D-C1**

| Alternativa | Impacto |
| --- | --- |
| A + revalidação na aprovação + bloqueio sem sobrescrita | Recomendação de piloto. Mais simples. Pode deixar passar mudança não refletida no valor esperado |
| B ou C no lugar de A, ou além de A | Mais sensível. C precisa de canônico e convive com a restrição da 95 sobre fingerprints |
| D além da revalidação | Menos corrida no piloto; o legado deixa de gravar o item com pedido pendente |
| Piloto sem essa política | 121 trata C1 como inseguro e C2 como bloqueado |

### **7.5 D6 e D-PLAN-STATE**

| Alternativa | Impacto |
| --- | --- |
| Formalizar com o mecanismo já descrito (`PLANNING_DEFINED`) | Menos mudança de modelo. Devolução e reapresentação ficam frágeis |
| Estado de planejamento e marca de tempo da formalização | Alinha o rito da 119. Depende de D-95-ALIGN e de desenho posterior; não se cria nesta tarefa |
| Aproveitar validação institucional já existente, se houver ato identificável | Evita rito duplicado. O parecer não identifica qual ato é esse; a validação precisa nomeá-lo |

### **7.6 D-LEGACY-BASE**

| Alternativa | Impacto |
| --- | --- |
| Inventário e reconhecimento, pelo PMO, de um vigente de referência, sem fingir que sempre houve baseline formal | Destrava a transição. Não reescreve histórico. Não autoriza alteração livre antes da política |
| Inventário e, depois, o mesmo ciclo de formalização dos projetos novos | Depende de D-95-ALIGN e D6. Mais lento. Mais homogêneo |
| Tratar legado como pré-baseline editável | **Vedado** pelas specs enquanto não houver regra aprovada em sentido contrário. Não é alternativa disponível para implementação |

### **7.7 D3/D4**

| Alternativa | Impacto |
| --- | --- |
| Manter só a lista qualitativa e exigir registro do motivo de escala no caso concreto | Operável com discrição. Risco de escala desigual, já anotado no parecer |
| Acrescentar critérios objetivos verificáveis (sem que este documento invente o número) | Escala mais homogênea. A Coordenação continua fora do rotineiro |
| Escalar toda reprogramação | Contradiz a premissa 125 e o modelo consolidado. Não está proposta como regra |

### **7.8 D-CASC e D-GRP**

| Alternativa | Impacto |
| --- | --- |
| Confirmar a recomendação da 119: a aprovação não segue sem confirmação explícita do que mais muda | Rastreável. Pode travar a fila se a tela de confirmação não existir depois |
| Aplicar, na efetivação, somente as regras de cascata já existentes, como diz a 95 | Continuidade com o sistema atual. O conflito com a recomendação da 119 precisa ser escrito, não ignorado |
| Lote atômico (D-GRP) separado da cascata | Um pedido com vários alvos tem uma decisão. Falha no lote desfaz a transação, no modelo da 119 |
| Sem agrupamento no primeiro ciclo | Cada item é um pedido. Menos ambiguidade. Mais volume na fila |

### **7.9 D7 e D8**

| Alternativa | Impacto |
| --- | --- |
| Confirmar as nove categorias como catálogo fechado e obrigatório, com texto livre sempre | Comparabilidade. Sobreposições continuam se o preenchimento não tiver regra de desempate |
| Confirmar o catálogo como opcional; texto livre obrigatório | Mais simples. Pior para indicador por motivo |
| Ajustar o catálogo (fundir ou desdobrar) antes de torná-lo obrigatório | Reduz sobreposição. Atrasa o uso analítico até o texto novo |
| Evidência obrigatória só em categorias nomeadas, ou sempre, ou nunca no MVP | D8. “Nunca” enfraquece auditoria de alguns motivos; “sempre” pode travar pedido sem anexo |

### **7.10 D-REPLAN-AUTO e notificações (propostas do PMO)**

| Alternativa | Impacto |
| --- | --- |
| Aceitar D-REPLAN-AUTO após compatibilizar 95/119 | Fornecedor grava vigente no vínculo; PMO governa por notificação e histórico; exige D-NOTIF, D-CRIT, D-BASE e D-C1 |
| Aceitar só com recorte (ex.: tarefa/marco do vínculo; fora prazo de projeto e casos institucionais) | Reduz tensão com D9 e D3/D4; ainda exige ato que diga o recorte |
| Rejeitar D-REPLAN-AUTO e manter solicitação → deliberação (119) | Preserva segregação da 95/119; PMO continua aprovando o não escalado |
| Adotar D-NOTIF / D-GESTOR sem liberar o fornecedor | Melhora transparência do fluxo atual (quem já pode `reschedule`); não resolve autonomia do fornecedor |

Nenhuma dessas alternativas está escolhida institucionalmente. A proposta do PMO é a primeira linha, ainda **AGUARDANDO VALIDAÇÃO**.

---

## **8. Responsável pela validação de cada decisão**

| Tipo de decisão | Quem valida | O que o PMO faz | O que esta tarefa não faz |
| --- | --- | --- | --- |
| D-95-ALIGN, D-REQ, D-REQ-PMO, D6, D3/D4, D-LEGACY-BASE (política), D7, D8 | Coordenação da CTIN | Prepara o dossiê, o inventário e o impacto operacional | Não delibera no lugar da Coordenação |
| D-REPLAN-AUTO, D-CRIT, D-BASE, D-NOTIF, D-GESTOR | Coordenação da CTIN | Apresentou a proposta operacional (Tarefa 127); prepara critérios e impactos | Não trata a própria proposta como VALIDADA; não implementa |
| D-C1, D-CASC, D-GRP, D-PLAN-STATE | PMO propõe o mecanismo; Coordenação da CTIN aceita a política | Não escolhe sozinho a regra de governança | Não implementa o mecanismo |
| D5, D2, D9, D-MAP, D-HB | Coordenação da CTIN e PMO, conforme a linha da matriz | Não reabre 117/118 nesta tarefa | Não altera permissão vigente |
| D-ADM* | Autoridade institucional de plataforma | Não mistura com alçada de prazo | Fora do núcleo desta validação |

Registro posterior, por pendência, quando houver ato:

| Campo | Preenchimento |
| --- | --- |
| Decisão tomada | Texto do ato, ou REJEITADA, com a alternativa recusada |
| Responsável pela decisão | Cargo e nome constantes do ato |
| Data | Data do ato |
| Justificativa | Por que esta alternativa |
| Impactos sobre as tarefas anteriores | 95, 119, 121 e/ou modelo 125: o que precisará de adendo |
| Atualização da especificação técnica | Sim/não, e qual seção, sem editar essas tarefas dentro da 126 |

Enquanto o ato não existir, o status permanece PENDENTE. Proposta reiterada não muda o status para VALIDADA.

---

## **9. Registro da decisão e respectiva justificativa**

Modelo vazio, uma ficha por identificador. Copiar no histórico quando a decisão ocorrer. Não preencher por inferência.

### **Ficha — (identificador)**

| Campo | Registro |
| --- | --- |
| Identificador | |
| Status | PENDENTE |
| Decisão tomada | |
| Alternativa recusada | |
| Responsável pela decisão | |
| Data | |
| Justificativa | |
| Impacto na Tarefa 95 | |
| Impacto na Tarefa 119 | |
| Impacto na Tarefa 121 | |
| Impacto no modelo da Tarefa 125 | |
| A especificação técnica precisa ser atualizada? | |
| Observação | |

Nenhuma ficha foi preenchida nesta versão. As propostas do PMO (seção 5.3) **não** preenchem ficha de decisão institucional: permanecem AGUARDANDO VALIDAÇÃO, sem data de ato.

---

## **10. Dependências entre decisões**

```text
D-95-ALIGN ──► D6 ──► D-PLAN-STATE
     │          │
     │          └──► D-LEGACY-BASE ◄── também depende de D2 para o cutover dos antigos
     │
     └── condiciona D-REPLAN-AUTO (permissão do fornecedor)

D-REQ ──► D-REQ-PMO
  │           │
  │           └── relaciona-se com D3/D4 se o excepcional da Coordenação usar, ou não, a escala ordinária
  ├──► D-MAP / D-HB
  ├──► D-REPLAN-AUTO (quem pode gravar / solicitar)
  └──► etapa “solicitar / aprovar” (ainda não implementável)

D-REPLAN-AUTO ──► D-NOTIF ──► D-CRIT (prioridade no aviso)
       │              └──► D-GESTOR (ciência à área)
       ├──► D-BASE (baseline intacta)
       ├──► D-C1 (concorrência mais crítica se vários gravam o vigente)
       └──► tensão com D2 (escrita direta como modelo vs legado a desligar)

D-CRIT ──► relaciona-se a D3/D4 e D9
         aviso prioritário ao PMO ≠ deliberação da Coordenação

D3/D4 ──► escala homogênea
         não transforma a Coordenação em aprovadora do rotineiro
         não é pré-requisito do princípio “PMO delibera o não escalado se ≠ solicitante”

D-C1 ──► piloto C1 seguro ──► D2 (C2)
D9 permanece fora de D2

D-CASC ──► efetivação com outros itens
D-GRP  ──► lote; distinto de D-CASC
D7 ──► D8
D7 (prioridade institucional) não substitui D3/D4
```

| Se esta decisão não fechar | O que continua bloqueado |
| --- | --- |
| D-95-ALIGN | Formalização da baseline como processo aprovado; texto único 95/119; **ampliação de permissão do fornecedor (D-REPLAN-AUTO)** |
| D-REQ | Quem pode abrir pedido; implementação do fluxo de solicitação; **e o recorte de quem grava o vigente em D-REPLAN-AUTO** |
| D-REQ-PMO | Pedido aberto pelo PMO (autoaprovação ou pedido parado) |
| D6 + D-PLAN-STATE | Materialização da baseline e dos estados de planejamento |
| D-LEGACY-BASE | Entrada segura dos projetos antigos no regime de baseline |
| D3/D4 | Critério objetivo de escala (a lista qualitativa permanece identificação, não métrica) |
| D-C1 | Piloto com fluxo novo e escrita direta ao mesmo tempo; **e integridade sob D-REPLAN-AUTO** |
| D-CASC / D-GRP | Comportamento de itens vizinhos e de lote na aprovação |
| D7 / D8 | Categoria e evidência como obrigação |
| D2 | Desligamento da escrita direta |
| D9 | Prazo do projeto no cutover; **e se ultrapassar prazo final é só D-CRIT ou também D9** |
| D-MAP / D-HB | Capacidades novas sem poder implícito; **destinatários de D-NOTIF / D-GESTOR** |
| D-REPLAN-AUTO | Modelo de vigente automático com fornecedor (proposta do PMO; sem validação institucional) |
| D-CRIT / D-NOTIF / D-GESTOR / D-BASE | Política de notificação e preservação de baseline sob o modelo proposto |

---

## **11. Critérios para considerar a validação concluída**

A Tarefa 126 só se considera concluída quando todos os itens abaixo forem verdadeiros:

1. Todas as pendências das seções 5.1, 5.2 e 5.3 estão na matriz, com origem e status.  
2. As divergências 95 × 119 (apresentação do planejamento; sugestão × solicitação formal; cascata existente × confirmação explícita) e as tensões da seção 5.6 (D-REPLAN-AUTO × specs) estão escritas sem vencedor implícito.  
3. Cada linha tem responsável pela validação.  
4. O que for aprovado estará na ficha da seção 9, com justificativa, responsável e data, e o status terá passado a VALIDADA só com esse ato.  
5. O que não for aprovado permanece PENDENTE ou AGUARDANDO VALIDAÇÃO, ou passa a REJEITADA / NECESSITA REVISÃO / EM ANÁLISE, sem ser tratado como regra. Proposta do PMO **não** conta como VALIDADA.  
6. As dependências da seção 10 continuam explícitas para o que ainda bloquear implementação.  
7. Existe condição documental para um passo posterior consolidar a especificação técnica (o que foi decidido, o que ficou de fora e qual texto de origem deve receber adendo).

Concluir este documento **não** autoriza implementar o conjunto das funcionalidades. A escolha por atualização automática **não** fecha D-95-ALIGN, D-REQ, D-REQ-PMO, D-C1, D3/D4, D-LEGACY-BASE, D7/D8 nem o tratamento de escopo/contrato/prazo institucional.

---

## **12. Etapas posteriores à validação**

Ordem segura, herdada do plano do modelo 125 e do plano por etapas da 95/119. Cada linha só começa depois da condição.

| Ordem | Etapa | Condição documental |
| --- | --- | --- |
| 1 | Registrar os atos na seção 9 e atualizar a matriz (status, decisão, data) | Ato identificável por pendência |
| 2 | Consolidar a especificação técnica definitiva, por adendo controlado em 119/121 e, se o ato mandar, na 95 | D-95-ALIGN fechado antes de reescrever quem apresenta o planejamento. Sem revogação silenciosa |
| 3 | Fechar o núcleo que desbloqueia pedido e baseline: D-REQ, D-REQ-PMO, D6, direção de D3/D4 | Fichas VALIDADA ou recusa explícita do que não entra |
| 4 | Desenho de permissões, filas e visão executiva | D-MAP / D-HB; sem editar 117/118 até autorização própria |
| 5 | Histórico unificado e fluxo solicitar/aprovar | D-REQ e segregação; D-C1 antes do piloto |
| 6 | Piloto e só então desligamento da escrita direta; prazo de projeto à parte | D-C1; D2; D9 |
| 7 | Baseline formal e regularização dos antigos | D-95-ALIGN, D6, D-LEGACY-BASE |
| 8 | Categorias, evidências, cascata, agrupamento e notificações | D7, D8, D-CASC, D-GRP |

---

## **13. Restrições e condições para início da implementação**

**Não executar no âmbito desta tarefa:**

- alteração de código-fonte, banco, migrations ou permissões;
- endpoint, fluxo de aprovação ou regra de negócio;
- mudança de comportamento do sistema;
- edição das Tarefas 95, 119, 121 ou 125;
- conversão de proposta em regra definitiva;
- invenção de percentual, prazo em dias ou limiar de escala.

**Antes de qualquer implementação do fluxo formal ou do modelo D-REPLAN-AUTO**, a especificação consolidada precisa ter, no mínimo:

1. Status de validação diferente de “proposta” para quem abre solicitação (D-REQ) e para quem delibera o pedido do PMO (D-REQ-PMO).  
2. D-95-ALIGN resolvido por instrumento, antes da etapa de baseline **e** antes de ampliar permissão do fornecedor.  
3. D6 definido quanto ao ato de formalização, com baseline, vigente e real ainda separados (D-BASE só reforça; não substitui D6).  
4. D-LEGACY-BASE com inventário e regra, antes de tratar projeto antigo como baseline já formal ou como edição livre.  
5. D-C1 aceito antes de piloto com escrita direta ainda ligada; D2 só depois desse piloto — ou decisão explícita se D-REPLAN-AUTO substitui a direção de cutover da 119.  
6. D3/D4 com critério que a Coordenação reconheça, sem colocar o rotineiro na fila dela; e fronteira clara com D-CRIT (aviso ao PMO × deliberação institucional).  
7. D-CASC e D-GRP explícitos antes de a aprovação mudar item que não era o alvo, ou lote.  
8. D7/D8 explícitos antes de tornar categoria ou evidência obrigatórias no fluxo.  
9. Se D-REPLAN-AUTO for aceito: D-NOTIF, D-GESTOR, D-CRIT e D-BASE com ato; recorte do que **não** é operacional automático (escopo, contrato, prazo institucional).  
10. Autorização expressa de implementação, distinta da conclusão desta tarefa e distinta da proposta do PMO.

---

## **14. Histórico de revisões**

| Data | Versão | Alteração |
| --- | --- | --- |
| 2026-11-29 | 0.1 | Criação da Tarefa 126. Matriz das pendências do modelo 125 e das specs 95, 119 e 121. Nenhuma decisão marcada como VALIDADA. Nenhum arquivo anterior alterado. Nenhuma implementação. |
| 2026-11-29 | 0.2 | Tarefa 127: inclusão das propostas do PMO (D-REPLAN-AUTO, D-CRIT, D-BASE, D-NOTIF, D-GESTOR), matriz de notificações, critérios de criticidade pendentes, vínculos e conflitos com 95/119/121/125. Status das novas linhas: AGUARDANDO VALIDAÇÃO. Nenhuma VALIDADA. Sem implementação. |

---

## **Lista objetiva das validações necessárias**

1. **D-95-ALIGN** — Quem elabora e quem apresenta o planejamento inicial, e qual instrumento compatibiliza 95 e 119.  
2. **D-REQ** — Quem identifica necessidade e quem pode abrir a solicitação formal (autonomia formal do fornecedor).  
3. **D-REQ-PMO** — Quem delibera o pedido do PMO, sem autoaprovação e sem presumir a Coordenação.  
4. **D-C1** — Qual proteção contra alteração simultânea vale no piloto, diante das alternativas A–D.  
5. **D6 / D-PLAN-STATE** — Como se formaliza a baseline e se haverá estados de planejamento.  
6. **D-LEGACY-BASE** — Inventário e tratamento dos projetos sem baseline formal.  
7. **D3/D4** — Critérios objetivos de escala, além da lista qualitativa.  
8. **D-CASC / D-GRP** — Propagação entre itens e agrupamento de pedidos.  
9. **D7 / D8** — Catálogo de categorias, obrigatoriedade e evidências, sem dispensar o texto livre.  
10. **D-REPLAN-AUTO** — Se o vigente pode ser atualizado automaticamente pelo fornecedor autorizado (proposta do PMO).  
11. **D-CRIT** — Criticidade: notificação prioritária sem bloqueio; critérios objetivos ainda faltam.  
12. **D-BASE** — Confirmar preservação da baseline sob o modelo operacional proposto.  
13. **D-NOTIF / D-GESTOR** — Destinatários e condições das notificações informativas.  
14. **Escopo / contrato / prazo institucional** — Fluxo distinto do replanejamento operacional automático.  
15. **Relacionadas, para não sumirem do rastreio:** D5, D2, D9, D-MAP, D-HB, D-ADM*.

## **Condições antes da implementação**

- Esta tarefa permanece **AGUARDANDO VALIDAÇÃO — NÃO IMPLEMENTAR**.  
- Há fichas da seção 9 para o que for decidido, com responsável, data e justificativa.  
- Proposta — inclusive **proposta do responsável pelo PMO** — não vira regra pelo fato de estar na matriz.  
- Divergência sem ato continua divergência.  
- A especificação técnica definitiva é etapa posterior, por adendo controlado, e ainda assim depende de autorização explícita para codificar.  
- O comportamento atual do sistema permanece o da efetivação direta até essa autorização e o cutover definido (D2), que esta tarefa não executa.  
- D-REPLAN-AUTO, D-CRIT, D-BASE, D-NOTIF e D-GESTOR estão **AGUARDANDO VALIDAÇÃO INSTITUCIONAL** e **não** autorizam alteração de código, permissões ou notificações.
