# Jogo de Cartas do Casal — Regras do projeto

- Responda sempre em português.
- Siga o `docs/plano.md` tarefa por tarefa, sem pular nem adiantar tarefas.
- Spec de design: `docs/design.md`.
- Os prompts de cada tarefa estão em `docs/prompts.md` (parte 2, pós-aniversário: `docs/prompts-parte-2.md`). Antes de começar, diga sempre qual prompt está fazendo (ex.: "Prompt 5: Visual e Minhas Cartas") e siga também os pedidos extras dele.
- Testes primeiro: escreva o teste, rode e veja falhar, implemente, rode e veja passar.
- Faça um commit no fim de cada tarefa com a mensagem indicada no plano.
- Não adicione bibliotecas além das listadas no plano sem perguntar.
- Se algo do plano estiver errado ou impossível, pare e pergunte em vez de improvisar.

## Decisões tomadas

- Tarefa 1: não fazer o commit intermediário `chore: projeto vite` do Passo 1; só o commit do fim da tarefa (`feat: tipos, seed e deploy`).
- Tarefa 4: a `tela` atual NÃO é persistida. Desde a abertura (08/12): o app sempre abre no 12/12 → "Jogar" → "Escolha o jogo" → "Jogo de cartas" → Home, que mostra "Continuar partida" se houver partida salva.
- Modo aleatório sem cartas suficientes: `faltaram` traz `categoriaId: '*'` (aviso "Acabaram as cartas").
- Sortear novamente desfaz os pontos do resultado da carta trocada; placar pode ficar negativo.
- Parte 2 (prompts 13 a 22): tudo no branch `novidades/parte-2`; merge na `main` e push só no fim, com aprovação do Lucas.
- Parte 2: parar antes do Prompt 20 (preparar para a Play Store) até o Lucas pedir.

## Ambiente (Windows)

- O projeto fica em `C:\dev\jogo-cartas`, fora do OneDrive, para o `node_modules` não ser sincronizado.
- Shell padrão é Windows PowerShell 5.1: não existe `&&`; use `;` com `if ($?) { ... }`, ou rode pelo Git Bash.
- A política de execução está `Restricted`: chame `npm.cmd` / `npx.cmd` em vez de `npm` / `npx` no PowerShell.
- O projeto Vite é criado direto nesta pasta (não numa subpasta `jogo-cartas/`).
