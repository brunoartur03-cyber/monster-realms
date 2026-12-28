# Beta 17.1 · Ascensão dos Guardiões

Distribuição de convidado. A entrada de produção continua intacta. Os dados locais mantêm o prefixo mr_guest_beta12. O jogo não usa banco, login nem pagamento.

## Como jogar
* Abra a galeria no lobby, escolha uma das 11 artes e inicie um treino rápido. Os dois lados começam com a invocação habilitada e 8 de energia máxima. O treino não dá prêmios. A escolha da galeria não muda o Guardião equipado.
* Em duelos normais, abra Ascensão na fileira aliada. Cada lado tem três reações alternativas, um terreno e um monstro fora da lista de 30 cartas. Os custos e efeitos são iguais entre Guardiões. As reações duram até o próximo ataque do adversário a um monstro. A reação dispara uma única vez. A cura do terreno ocorre em seis inícios de turno.
* Depois de invocar três monstros e lançar duas magias, reserve um espaço e seis de essência. O Ancestral entra em posição de ataque e age no turno seguinte. Não volta ao baralho quando o cemitério é reciclado.
* A previsão mostra o golpe, a reação, o contra-ataque e a perda direta de vida por derrota em ataque. Efeitos desencadeados adicionais podem alterar o resultado final.
* A primeira marca da chefe Pyrra substitui um Pulso de 2 pontos. Defenda a criatura marcada para evitar o dano no fim do turno.
* Na loja, teste uma carta ou combine até cinco. Elas entram na mão inicial de uma cópia de treino do baralho básico. O preço estimado considera compras avulsas das cartas que faltam. A seleção é temporária.
* A forja reconhece duas unidades por fase concluída na campanha, inclusive antes da atualização. Só o total gasto é salvo. Cartas desbloqueiam o uso de cópias no editor. Não há venda ou destruição de cartas.

## Validação
Execute npm run build e npm test. Os cenários de navegador utilizam Playwright. O teste test_campaign17_browser.cjs inclui test_ascension_browser.cjs. Para repetir a simulação, execute MR_SEEDS=50 node foundation/rebuild/round_robin.cjs.

Amostra anterior ao ajuste de Julgamento, com 32.384 duelos com políticas automatizadas. São 13.200 partidas de iniciais (2.200 espelhos), 17.600 personalizadas e 1.584 de campanha. Os iniciais sem espelhos variaram de 48,85% a 51,85%. O perfil misto venceu 52,32%, o de controle 56,68%. Os confrontos com vantagem elemental no primeiro assento deram 58,21%. Comparação pareada com a versão 17.0 usando 20 sementes e 880 partidas por perfil personalizado mostra o misto caindo de 61,59% para 52,05%. Resultados de simulação não são taxas de jogadores reais.

A vantagem elemental é 1 por 20 pontos de ataque acumulados em confronto favorável. Investida compra se o alvo sobreviver e restarem no máximo duas cartas. O bônus de Convergência expira no começo do próximo turno aliado.


## Ajuste de Julgamento e acesso rápido

O menu agora abre a galeria para perfis salvos na primeira tela e oferece cinco atalhos. A barra fica fora da área de deslizar. Há um botão com o nome do destino quando o corte da arte em telas largas pode esconder a legenda.

Julgamento custa 3 de essência, causa 1 de dano a cada monstro adversário e cura 2 do próprio Guardião. Antes causava 2 por alvo. O cálculo da IA e o simulador usam o valor da carta. Os dois lados recebem a mesma mudança. Nenhum baralho salvo foi convertido.

Para reproduzir a rodada ampliada, use `MR_CONTROL_LAB=1 MR_SEEDS=50 node foundation/rebuild/round_robin.cjs` com Playwright e Chromium instalados. O laboratório usa as mesmas sementes, alterna os lados e a iniciativa, e executa 2.200 partidas por perfil contra os iniciais. Geada Eterna e Julgamento substituem um Projétil cada. Nevasca substitui uma Descarga. A linha sem trocas usa a mesma ordenação dos perfis personalizados.

| Alteração no baralho | Antes | Depois |
| --- | ---: | ---: |
| Sem trocas | 50,32% | 50,32% |
| Geada Eterna | 50,14% | 50,14% |
| Nevasca | 51,77% | 51,77% |
| Julgamento | 56,82% | 51,45% |
| Geada Eterna e Nevasca | 51,73% | 51,73% |
| Geada Eterna e Julgamento | 55,32% | 51,05% |
| Nevasca e Julgamento | 58,00% | 52,55% |
| As três magias de controle | 56,68% | 52,50% |

Com o dano antigo e custos de 4, 5 e 6, as três magias juntas venceram 56,91%, 56,32% e 55,77%, respectivamente. Por isso o ajuste preservou o custo e reduziu o alcance do dano em campos cheios.

A rodada final contou 47.784 duelos, incluindo 13.200 entre iniciais (2.200 espelhos), 33.000 com personalizações e 1.584 de campanha. Pyrra alcançou 50,35% sem espelhos. Nos confrontos entre iniciais, o primeiro a jogar venceu 51,89%. A variante com Investida atingiu 53,50% contra os iniciais. As simulações usam decisões automatizadas e as mesmas sementes em várias condições. Ainda é preciso comparar com partidas humanas.
