# Performance Engine 12 — beta isolado

Base: Balance Engine 11 (`e099f81859b35d8c48d568dbd42592f84897ec64`).

## Escopo
- Um agendador de frames para 3D, fundo 2D e monitor de qualidade em batalha. Encerrar/ocultar a tela cancela o frame pendente; remontar/recriar o contexto não multiplica os agendadores.
- Qualidade efetiva ajustada após 3,5 s sustentados de pressão, apenas na sessão. O valor escolhido pelo jogador em Configurações e os saves não são regravados pelo monitor.
- Qualidade mínima preserva o cenário estático e limita o 3D a 30 FPS. Efeitos de campo usam menor resolução/frequência e dispensam blur adicional no nível baixo; buffers são liberados ao sair.
- Encerramento/remontagem do duelo e sprites, guardiões, partículas e projéteis aposentados liberam recursos próprios; geometrias e materiais compartilhados ativos são preservados. Carregamentos assíncronos antigos do fundo são descartados.
- Nenhuma mudança em cards, economia, recompensas, IA, Supabase, arquivos de produção ou regras de batalha.

## Validação local
- 35 regressões de batalha + 8 novas verificações de desempenho: 43/43 aprovadas.
- Build de teste: 39 scripts analisados sintaticamente.
- Comparação determinística com 770 duelos por versão (440 espelhados, 330 contra IA): resultados e métricas de regras idênticos, excluído o tempo de execução.
- Os testes usaram a cópia de código com imagens substitutas. Não medem FPS, carregamento ou memória em um celular real.
- O teste de navegador foi escrito e a execução local tentada, mas o executável Chromium não estava instalado no ambiente. Validação gráfica e medição em aparelhos reais continuam pendentes.
- O beta não está publicado na versão oficial.

## Execução
```sh
node --test foundation/rebuild/test_battle.cjs foundation/rebuild/test_performance.cjs
node foundation/rebuild/test_performance_browser.cjs
```

O segundo comando exige Playwright e Chromium instalados. O teste bloqueia conexões externas e utiliza um endereço Supabase fictício. A homologação deve incluir várias partidas consecutivas, mudança de aba, retomada, reinício, perda de contexto, gráficos mínimos e comparação de FPS/latência de frame com a versão anterior em aparelho real.
