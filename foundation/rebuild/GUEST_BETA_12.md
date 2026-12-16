# Monster Realms Beta 12 — laboratório de convidados

Distribuição isolada da `performance-engine-12`. Não modifica o jogo original nem utiliza credenciais, contas ou banco de dados Supabase. O progresso usa a chave de armazenamento local `mr_guest_beta12:guest:`. O login, a sincronização em nuvem, os serviços online e o multiplayer são desativados. O modo de batalha local (incluindo a IA) e os controles do jogo continuam disponíveis.

## Executar
```sh
node foundation/rebuild/guest-beta.cjs
node foundation/rebuild/guest-server.cjs
```

O servidor expõe apenas os arquivos gerados e a rota `/healthz`. O HTML é enviado em gzip quando aceito pelo navegador, e as conexões externas do jogo são bloqueadas por CSP. O servidor não aceita gravações nem serve o código-fonte ou as páginas legadas.

## Testes
```sh
node --test foundation/rebuild/test_build.cjs foundation/rebuild/test_battle.cjs foundation/rebuild/test_performance.cjs foundation/rebuild/test_guest_beta.cjs
node foundation/rebuild/test_guest_beta_browser.cjs
```
O segundo comando requer Playwright e Chromium instalados. O navegador testa a inicialização e o armazenamento do laboratório, sem acessar os ambientes de produção.
