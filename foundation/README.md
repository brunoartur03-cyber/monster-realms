# Foundation Independent — WIP, não publicar em produção

Objetivo: reconstituir a infraestrutura sem consultar o banco original e preservar a versão main. A organização Monster Realms disponibiliza um projeto Supabase distinto do configurado originalmente, mas suas consultas SQL retornaram timeout. Não aplicar em banco existente até verificar conteúdo, autorização, ambiente e backup.

## Reconstituição em ambiente vazio
1. Criar/identificar projeto isolado sob controle do proprietário. Nunca usar o host original.
2. Após auditoria, executar em ordem: foundation/00_base.sql, ligas.sql, protecao.sql, social.sql, foundation/10_compat.sql. Os arquivos *_web e social1/2/3 são variantes, não executar junto sem comparar.
3. Validar RLS, privilégios de funções, dependências, autenticação, perfis e isolamento de dois usuários. Rodar os advisors de segurança.
4. Habilitar Google OAuth com credenciais próprias, redirect URL do beta e site URL; não comitar secrets.
5. Gerar a build em origem exclusiva: python foundation/build_beta.py --url https://SEU_PROJETO.supabase.co --publishable-key sb_publishable_SUA_CHAVE --origin https://SEU_BETA.example --output dist-independent
6. Hospedar somente a pasta gerada, em domínio/origem exclusiva. Não publicar o index.html original desta branch diretamente. Não copiar sessões e saves sem consentimento; iniciar usuários beta com dados fictícios.
7. Validar rede sem tráfego ao projeto original, autenticação, salvamento/restauração, offline e celulares. Adicionar termos e privacidade próprios antes de abertura externa.

## Estado e limites
- Os scripts são uma reconstrução inferida a partir do contrato de API do index.html e dos SQL existentes, ainda não executados em Postgres.
- Chamadas de ranking, save, amigos e chat são mapeadas. Validação de propriedade real das cartas, catálogo autoritativo, saldo, transações e resultados de combate ainda pendentes.
- O save legado é um snapshot controlado pelo navegador e NÃO é fonte confiável para inventário, moedas, recompensas ou ranking.
- Resultados competitivos, resgate e APIs de início/entrada/relato PvP não são habilitados na camada de compatibilidade até implementar autoridade do servidor. Não divulgar o beta como completo.
- Auditar SQL herdado: funções SECURITY DEFINER, exposição por grants, moderação, rate limits, transações, políticas RLS, Realtime e autenticação. O arquivo de hardening restringe RPCs, mas não substitui auditoria.
- Dados históricos, contas e tokens originais não serão migrados automaticamente. Nenhum dado real foi copiado.
- O index.html de ~21,7 MB é preservado até refatoração de módulos e assets; a build substitui a configuração e recusa o host original. Testes de execução e deploy ainda pendentes.

Referências: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/auth/social-login/auth-google
