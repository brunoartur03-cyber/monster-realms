# Beta 18 · Despertar dos Reinos

Acesse a [beta de convidado](https://monster-realms-beta.onrender.com/). O progresso fica neste navegador. A atualização conserva o espaço de salvamento e o preço das cartas. O jogo oficial, o banco, o login e o multiplayer ficam fora desta distribuição.

## Como testar

Na galeria de Ascensão, selecione Drakhor e abra **Treino rápido**. No seu campo, abra **Ascensão** e invoque o Ancestral. Observe a vida do Guardião inimigo cair de 20 para 18. Toque na carta para consultar a arte, o efeito e os atributos. O treino não gasta moedas nem entrega recompensas.

Em duelos comuns, invoque três monstros, lance duas magias, reserve um espaço e seis de essência. Os 11 Ancestrais têm os mesmos atributos de base (5 de ataque, 2 de defesa e 7 de vida). Cada um dispara seu poder uma vez ao entrar em campo. Escolher o turno da invocação faz diferença.

| Ancestral | Poder | Efeito |
|---|---|---|
| Nyxar | Manto astral | Véu e +1 de defesa para o outro aliado visível com menos vida, ou para si, até seu próximo turno. |
| Corvath | Augúrio | Compra uma carta com uma ou nenhuma na mão, se houver carta no baralho. |
| Drakhor | Coroa de brasas | 2 de dano ao Guardião adversário. |
| Skadi | Geada polar | O inimigo visível mais forte perde 1 de ataque no próximo turno, até o mínimo de zero. |
| Auréon | Alvorada | Cura 3 do seu Guardião. |
| Sythra | Presa de jade | 1 de dano ao inimigo visível com menos vida ou, sem alvo, ao Guardião. |
| Orun | Raízes vivas | +1 de defesa para cada outro aliado até seu próximo turno. |
| Nerys | Maré vital | Cura 1 do seu Guardião e de cada outro aliado. |
| Torg | Bastião | +2 de defesa para si até seu próximo turno. |
| Asha | Voo solar | +1 de ataque neste turno para o outro aliado pronto mais forte, em posição de ataque. Sem alvo, cura 2 do seu Guardião. |
| Voltir | Arco voltaico | 1 de dano ao Guardião adversário e cura 1 do seu. |

A arena usa as paisagens dos reinos, um piso desenhado na textura existente, acabamento dourado nos Ancestrais e efeitos de invocação e impacto ligados ao temporizador de combate. O modo de movimento reduzido desliga os novos efeitos de impacto. O HTML comprimido com gzip nível 9 passou de 352.753 para 357.593 bytes (+1,37%).

## Laboratório de equilíbrio

Na Torre difícil, a IA avalia o dano com a reação pública, o contra-ataque e o custo de Espinhos. Também pondera a renovação da mão e o uso de Pulso contra criaturas vulneráveis. A atualização não concede recursos extras à IA.

Vitórias do jogador simulado, sob a mesma política e sementes, em 6.050 duelos por dificuldade por versão. O ensaio cruza os 11 Guardiões com os 11 oponentes, 25 sementes e as duas iniciativas, sem melhorias compradas ou bônus de nível. A dificuldade é fixada no ensaio para comparar os mesmos confrontos. Durante a partida normal ela depende do andar.

| Torre | 17.1 | 18 |
|---|---:|---:|
| Fácil | 69,70% | 68,28% |
| Normal | 66,55% | 63,79% |
| Difícil | 68,94% | 53,34% |

O segundo ensaio com 50 sementes reuniu 13.200 duelos de baralhos iniciais (2.200 espelhos), 17.600 com baralhos modificados e 1.584 de campanha. Fora dos espelhos, as vitórias por baralho inicial variaram de 47,25% a 53,15%. Fogo obteve 48,45%. A amostra serve para detectar desvios. A estratégia automatizada não representa todos os jogadores e as taxas não garantem igualdade em cada confronto.

## Reproduzir na raiz do repositório

Use Node e Playwright com Chromium. MR_CHROMIUM pode indicar um executável local. O laboratório utiliza o motor da beta com renderização e gravação desativadas durante a simulação.

~~~sh
node foundation/rebuild/guest-beta.cjs
node foundation/rebuild/test_ascension_browser.cjs
MR_TOWER_LAB=1 MR_SEEDS=25 node foundation/rebuild/round_robin.cjs
MR_SEEDS=50 node foundation/rebuild/round_robin.cjs
~~~

Para comparar a versão anterior, use o mesmo arquivo round_robin.cjs desta revisão com o gerador da revisão 330bce2. A suíte de navegador também verifica os 11 poderes nos dois lados do campo, o custo, os efeitos temporários e a impossibilidade de uma segunda ativação.
