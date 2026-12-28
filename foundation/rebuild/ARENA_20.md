# Monster Realms · Beta 20 — Arena Imersiva

[Abrir o jogo](https://monster-realms-beta.onrender.com/) no navegador que contém o progresso. O modo convidado continua com a mesma chave local da Beta 19.1. O treino usa um baralho emprestado e não altera o saldo.

## Como jogar

- No campo 3D, a placa de cada criatura mostra vida atual, ataque e guarda. Toque ou clique no monstro para consultar vida máxima, efeitos, habilidades e ações disponíveis.
- Uma seta verde indica quem pode atacar. Arraste até um rival. A linha dourada confirma o alvo e a mensagem abaixo da arena estima o dano. Solte fora do alvo para cancelar. A previsão inclui contra-ataque e reação defensiva. Habilidades disparadas pelo golpe podem alterar o resultado.
- Para atacar sem arrastar, abra um aliado, escolha **Selecionar monstro**, abra o inimigo e escolha **Atacar este monstro**. Com o campo rival vazio, use o botão **Atacar Guardião** ou o retrato adversário.
- Escolha **Tático** para jogar com as cartas de campo, **3D** para retornar à arena. O modo tático é automático sem WebGL. O tutorial guiado preserva seus controles.
- Para desistir, abra a pausa, escolha **Desistir do duelo** e confirme a derrota. **Continuar** cancela a desistência.
- No computador, a mão aparece à direita. No celular em pé, use as setas ou deslize pelas cartas abaixo da arena.

## Verificação

A montagem da arena é exclusiva do pacote de convidado. O cenário, as placas e os efeitos usam as coordenadas da mesma câmera. Os ataques passam pelas ações de seleção e de alvo do jogo. As regras de dano, custo, coleção e recompensa permanecem as mesmas.

Execute `node foundation/rebuild/test_responsive16_browser.cjs` com Playwright e os três motores instalados. O teste inclui `test_arena20_browser.cjs` no Chromium para exercitar o arraste por toque e mouse, o cancelamento, a proteção do Guardião, o modo tático e a confirmação de desistência.
