# Beta 21 · Duelos dos Reinos

Na beta de convidados, entre em **Duelo → Jogar com rodadas**. Para repetir o tutorial de sete etapas, use ❔ no lobby. Os exemplos são simulados e não dão recompensas. Ao pular ou concluir, a marca de leitura fica no perfil local. Não apague os dados do site para atualizar. A opção **Clássico · Beta 20**, a Torre, a campanha, o treino clássico e os desafios de Ascensão conservam as regras anteriores.

## Como jogar

- Cada lado tem 16 LP e escolhe até três cartas das cinco iniciais para trocar uma vez. As substituídas só voltam ao baralho depois da compra.
- A iniciativa alterna a cada rodada. Quem abre a preparação também abre o combate. As ações se alternam. Dois passes seguidos encerram a fase. Qualquer ação reinicia a contagem.
- Invoque e reposicione na preparação. Na defesa, a criatura ganha 2 de guarda e não inicia ataques. Magias e Pulso servem nas duas fases.
- No combate, cada lado tem dois ataques, um por criatura. Novatos podem atacar criaturas. Só veteranos podem atacar o Guardião se o campo adversário estiver vazio.
- O defensor revida mesmo sob dano letal. Só o excesso do golpe inicial passa ao Guardião. A morte, por si só, não custa LP. A partir da rodada 7 os golpes ignoram 1 de guarda. Cada 30 de ataque acumulado em vantagem elemental acrescenta 1 ao dano daquele golpe.
- A essência vai de 2 até 10. Até 2 pontos comuns não usados viram reserva para reações e magias na rodada seguinte. A reserva antiga expira. Cada uma das seis reações pode ser usada uma vez por duelo, no máximo uma reação por rodada. Consulte ☰ para ver custos, opções e histórico.
- Pulso tem duas cargas por duelo e limite de uma por rodada. Quatro alvos visíveis recebem 3 cada. Dois ou três recebem 1 cada. Um recebe 2. Sem alvos visíveis, o Guardião recebe 2.

## Laboratório

Execute na pasta foundation/rebuild com Playwright e Chromium instalados. MR_CHROMIUM aceita o caminho de um executável local.

```sh
node balance21.cjs classic 500
node balance21.cjs 2 1000
node balance21.cjs 3 500
node balance21.cjs 2 50 normal control
node test_responsive16_browser.cjs
```

[BALANCE_21.json](BALANCE_21.json) registra os resultados. São oito elementos, 64 combinações ordenadas incluindo espelhos e duas iniciativas para cada semente. A amostra de dois ataques inclui a primeira metade usada para comparar configurações. Os duelos simulados usam a estratégia normal dos dois lados. O clássico usa sua política anterior. As partidas de laboratório validam desfecho único, moedas e invariantes. Os testes rodam com perfis descartáveis. Não há telemetria de jogadores.

| Métrica | Clássico | Dois ataques | Três ataques |
| --- | ---: | ---: | ---: |
| Partidas | 64.000 | 128.000 | 64.000 |
| Vitória da iniciativa inicial | 50,77% | 50,64% | 50,51% |
| Vitória de quem primeiro ocupou quatro espaços | 49,77% | 51,37% | 52,38% |
| Virada após ficar duas criaturas atrás | 43,45% | 43,64% | 42,41% |
| Vitória com vantagem elemental | 57,84% | 54,62% | 54,73% |
| Mediana em rodadas | 12 | 15 | 13 |

A escolha de dois ataques prioriza a recuperação contra três ataques e mantém os oito espelhos entre 48% e 52% para a iniciativa. A mediana ficou uma rodada acima da meta de 8 a 14. A taxa de vitória de quem enche primeiro foi maior que no clássico. Esse indicador é condicional e não demonstra efeito causal. A IA e as demais regras também mudaram. O teste exploratório com três magias de controle alteradas teve 6.400 partidas e 51,64% de vitórias do baralho personalizado. Ele não cobre todas as combinações da loja.

### Leitura dos resultados

- firstFull considera apenas partidas com quatro espaços ocupados após uma invocação. twoBehind conta o primeiro déficit de pelo menos duas criaturas no fim de uma rodada ainda em disputa. comeback indica quantas dessas partidas o lado em desvantagem venceu, em porcentagem.
- by conta vitórias por participação. Um espelho tem duas participações e uma vitória. mirrors mede a vitória de quem começou no espelho. pairs usa a perspectiva da primeira letra e agrupa as duas ordens. early conta finais antes da quarta rodada.
- Fogo (F) → Gelo (I) → Raio (L) → Sombra (S) → Luz (H) → Terra (T) → Floresta (G) → Água (A) → Fogo. A seta indica vantagem.
