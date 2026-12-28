# Beta 19 · Ecos dos Titãs

[Abrir o jogo](https://monster-realms-beta.onrender.com/) no navegador que já contém seu progresso. A atualização é exclusiva da beta de convidado e mantém a chave de salvamento da Beta 18. O banco oficial, as contas e o multiplayer não participam dos testes.

## Beta 19.1 · Duelo no celular

Na vertical, a mão exibe até quatro cartas por vez. Deslize sobre as cartas ou use as setas ao lado do seu retrato. O indicador **1–4/6** significa que você vê as quatro primeiras de seis cartas. Toque em uma carta para inspecioná-la antes de jogar. Na horizontal, deslize a mão para percorrer as cartas.

A arena usa o espaço entre a barra superior e o indicador de início. Para testar, entre em **Enfrentar Pyrra · Fase II**, confira os atributos na base das cartas, avance até a sexta carta, volte e gire o aparelho. Recarregue a página no mesmo navegador, sem limpar os dados locais.

## Treino em um minuto

1. Abra **Ascensão dos Guardiões**, selecione **Drakhor** e escolha **Enfrentar Pyrra · Fase II**.
2. O Dragão de Basalto tem 5 de vida. Use Projétil (2 de dano) e Descarga (3) nele antes de terminar o turno. Se o portador da marca cair, a Fúria vulcânica será interrompida.
3. Experimente outra abertura com a Raposa das Brasas e o Dragão de Basalto. O treino empresta as cartas e não altera o baralho, as moedas, a campanha nem a sequência.
4. Para ver uma invocação lendária, escolha **Treino rápido**, depois **Ascensão** no seu campo e invoque o Ancestral.

## Duplas

A primeira combinação válida por turno acontece automaticamente. Funciona para os dois lados, com criaturas vivas de qualquer elemento, inclusive Ancestrais. Se houver vários parceiros, a primeira criatura elegível na fileira participa. Cartas de custo 3 não ativam duplas.

| Aliado no campo | Nova invocação | Efeito |
|---|---|---|
| Custo 1 ou 2 | Custo 4 ou superior | Baluarte concede +1 de defesa aos dois até o início do próximo turno aliado. |
| Custo 4 ou superior | Custo 1 ou 2 | Sopro vital cura 1 do Guardião, respeitando o limite de vida. |

O contorno verde indica uma combinação disponível. Toque na carta para consultar a regra. A IA considera combinações no normal e no difícil.

## Segunda fase

Cada chefe da campanha se transforma uma vez ao chegar a 20 de vida ou menos, se sobreviver. No início do próximo turno completo do jogador, a criatura visível mais forte do chefe recebe a marca dourada. Sem alvo ou se o portador for eliminado antes do turno do chefe, o poder é interrompido. Não há recuperação automática da barra de vida na mudança de fase.

| Reino | Poder se a marca sobreviver |
|---|---|
| Fogo | 2 de dano ao Guardião do jogador |
| Gelo | Congela a criatura visível mais forte do jogador por um turno |
| Raio | 1 de dano a até duas criaturas visíveis do jogador |
| Sombra | Drena 1 de vida do Guardião do jogador |
| Luz | Recupera 3 de vida do chefe |
| Terra | +2 de defesa ao portador até o próximo turno do chefe |
| Floresta | Recupera 1 de vida do chefe e de cada aliado dele |
| Água | Compra uma carta se houver espaço e baralho |

Os 16 modelos elementais recebem detalhes em relevo. Os 11 Ancestrais têm coroas e entradas com arte do reino e efeitos de luz. A arena alterna a intensidade do clima conforme os turnos, os terrenos e as transformações. O clima é visual. Desligar efeitos ou usar movimento reduzido suprime partículas climáticas e entradas cinematográficas. O aviso da marca continua visível inclusive sem WebGL.

## Recompensas

A cada três vitórias consecutivas elegíveis, o jogador recebe mais um fragmento para a forja. Valem duelos solo, partidas da Torre e primeiras vitórias de campanha. Vitórias em fases repetidas e treinos não avançam a série. Uma derrota fora do treino reinicia a contagem e preserva o saldo. O fragmento não aumenta atributos diretamente.

## Verificação

No laboratório, a política simulada venceu 68,05%, 63,50% e 53,52% das 6.050 partidas por dificuldade na Torre (fácil, normal e difícil). No ensaio de 50 sementes foram 13.200 duelos com baralhos iniciais, 17.600 com baralhos modificados e 1.584 de campanha. Dos 13.200 iniciais, 2.200 foram espelhos. Excluídos os espelhos, os baralhos iniciais ficaram entre 46,55% e 52,70%. Fogo ficou em 47,80%. As taxas medem políticas automatizadas e podem diferir das obtidas por pessoas.

Na raiz, com Node e Playwright instalados, execute os comandos abaixo. O teste de Ascensão inclui os testes da Beta 19.

~~~sh
node foundation/rebuild/guest-beta.cjs
node foundation/rebuild/test_ascension_browser.cjs
node foundation/rebuild/test_visual161_browser.cjs
MR_SEEDS=50 node foundation/rebuild/round_robin.cjs
MR_SEEDS=25 MR_TOWER_LAB=1 node foundation/rebuild/round_robin.cjs
~~~
