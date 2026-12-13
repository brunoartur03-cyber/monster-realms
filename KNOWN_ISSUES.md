# Problemas conhecidos — triagem Foundation

| ID | Prioridade | Situação | Evidência e próximo passo |
|---|---|---|---|
| F-001 | P0 | Confirmado como bloqueio | Projeto Supabase acessível não corresponde ao identificador observado anteriormente no jogo. Projeto do jogo recusou acesso. Identificar fonte de produção e autorizar leitura. |
| F-002 | P0 | Confirmado | Consulta de tabelas ao projeto conectado falhou por timeout, embora status administrativo esteja saudável. Diagnosticar conectividade antes de novas consultas. |
| F-003 | P0 | Não verificado | Backup e restauração do progresso. Inventariar dados e testar recuperação isolada. |
| F-004 | P0 | Risco, não vulnerabilidade comprovada | Salvamento local/nuvem pode conflitar. Testar revisões, sessões simultâneas, offline e falhas antes de corrigir. |
| F-005 | P0 | Não verificado | RLS, grants e isolamento entre contas. Validar com contas de teste distintas; não usar dados reais. |
| F-006 | P1 | Risco, não vulnerabilidade comprovada | Economia e ranking podem depender de valores do cliente. Auditar autoridade do servidor e validar recompensas. |
| F-007 | P1 | Observação da auditoria anterior | HTML monolítico de ~21,7 MB. Separar assets e scripts de forma incremental, com testes de regressão. |
| F-008 | P0 | Não verificado | Branch beta existe, mas hospedagem, OAuth e banco isolados ainda não confirmados. Não abrir beta ao público antes da validação. |

P0: impede promoção. P1: importante, planejar conforme impacto. Não registrar segredos, tokens ou dados de jogadores neste arquivo.
