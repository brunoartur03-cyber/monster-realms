# Monster Realms — estado do projeto

Atualizado em 2026-12-13. Etapa v0.3 — Foundation (em andamento).

## Ambientes
- `main`: versão oficial; não modificar durante Foundation.
- `beta`: desenvolvimento e testes; não promover automaticamente para main.
- Não considerar a branch beta um ambiente de execução isolado até confirmar hospedagem, URL, OAuth e banco independentes.

## Verificações
- Branch beta existente e inicialmente 2 commits à frente de main, sem divergência para trás.
- Teste de fumaça e workflow de CI presentes na beta; verificam sintaxe, manifesto, ícones e service worker sem rede.
- Auditoria anterior apontou HTML monolítico de aproximadamente 21,7 MB com imagens incorporadas; refatoração depende de baseline e testes.
- Projeto Supabase disponível na integração aparece ACTIVE_HEALTHY, mas a consulta de tabelas retornou timeout. O identificador observado anteriormente no cliente do jogo diverge do projeto acessível; consulta ao projeto referenciado pelo jogo retornou falta de permissão.
- Banco efetivo, esquema, RLS, backup restaurável, login e sincronização em beta ainda NÃO validados.

## Critérios de conclusão
1. Confirmar o projeto utilizado pela versão oficial e obter acesso autorizado de leitura.
2. Inventariar esquema, RLS, grants, funções, autenticação e armazenamento.
3. Realizar backup autorizado e validar restauração em ambiente separado; nunca publicar dados pessoais ou credenciais no Git.
4. Configurar beta isolada sem credenciais nem dados reais de produção.
5. Testar login, reconexão, falhas de rede, conflitos de salvamento, isolamento entre contas e retorno de versão.
6. Registrar resultados e aprovar promoção explicitamente.

Nenhuma alteração no banco de produção ou no código oficial nesta etapa de documentação.
