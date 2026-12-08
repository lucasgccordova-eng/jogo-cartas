# Prompts para construir o Jogo de Cartas com o Claude

**Onde usar:** no **Claude Code** (aba "Code" do Claude Desktop no Windows), com a pasta do projeto aberta. Ele consegue criar arquivos, rodar `npm` e os testes. No chat comum ele só escreveria o código para você copiar.

**Como usar:**
1. Crie uma pasta vazia, por exemplo `C:\Projetos\jogo-cartas`.
2. Dentro dela, crie a pasta `docs` e coloque os dois arquivos:
   - `docs/design.md` → o documento de design (`2026-12-08-jogo-de-cartas-design.md`, renomeado)
   - `docs/plano.md` → o plano (`2026-12-08-jogo-de-cartas.md`, renomeado)
3. Abra a pasta no Claude Code e cole os prompts **um por vez, na ordem**. Só passe para o próximo quando o Claude disser que os testes passaram e você conferir.
4. **Comece uma conversa nova a cada prompt** (ou a cada 2 prompts). Cada um foi escrito para funcionar sozinho, e conversas curtas erram menos.

---

## Prompt 0: Preparação

```
Leia docs/design.md e docs/plano.md inteiros. Não escreva código ainda.

Depois me responda em português:
1. Um resumo de 5 linhas do que vamos construir.
2. Qualquer contradição ou ponto ambíguo que você encontrar entre o design e o plano.
3. Se tem algo no plano que não vai funcionar no Windows (comandos, caminhos), e como adaptar.

Regras para todo o projeto (vale para as próximas conversas também, então crie um arquivo CLAUDE.md na raiz com elas):
- Responda sempre em português.
- Siga o docs/plano.md tarefa por tarefa, sem pular nem adiantar tarefas.
- Testes primeiro: escreva o teste, rode e veja falhar, implemente, rode e veja passar.
- Faça um commit no fim de cada tarefa com a mensagem indicada no plano.
- Não adicione bibliotecas além das listadas no plano sem me perguntar.
- Se algo do plano estiver errado ou impossível, pare e me pergunte em vez de improvisar.
```

---

## DIA 1: Fundação e motor

### Prompt 1: Projeto, tipos e seed

```
Implemente a Tarefa 1 do docs/plano.md ("Projeto, tipos, seed e primeiro deploy").

- Crie o projeto Vite na raiz desta pasta (não em uma subpasta), mantendo a pasta docs/.
- Siga os passos 1 a 6 em ordem, com o teste do seed falhando antes de implementar.
- No passo 7 (deploy), crie só o netlify.toml e me explique passo a passo como conectar no Netlify. Eu faço essa parte.
- No fim, rode `npx vitest run` e me mostre o resultado, e faça o commit.
```

### Prompt 2: Motor de sorteio

```
Implemente a Tarefa 2 do docs/plano.md ("Utilitários de sorteio e motor de sorteio").

- Leia antes a seção 7 ("Regras do jogo") do docs/design.md.
- Escreva TODOS os testes listados no passo 1 primeiro, com um rng fixo, rode e me mostre que falham.
- Depois implemente src/lib/random.ts e src/engine/sorteio.ts com as assinaturas exatas do bloco "Interfaces".
- Atenção especial ao caso da receita pedindo mais cartas do que existem (Foco de revisão 1) e ao monte vazio (Foco 2). Nenhum dos dois pode lançar erro.
- Rode os testes, me mostre o resultado e faça o commit.
```

### Prompt 3: Motor da partida

```
Implemente a Tarefa 3 do docs/plano.md ("Motor da partida").

- Use embaralhar() de src/lib/random.ts, que já existe.
- Todas as funções devem ser puras: recebem o estado e retornam um estado novo, sem alterar o original.
- Lembre do ajuste do plano: cartasDaVez guarda a cópia da carta, e o historico só recebe as cartas em avancarVez().
- registrarResultado() precisa desfazer o resultado anterior antes de aplicar o novo (teste "trocar cumpriu→recusou").
- validarConfig() retorna mensagens em português, prontas para mostrar na tela.
- Testes primeiro, depois implementação. Rode tudo (`npx vitest run`) e faça o commit.
```

---

## DIA 2: Dados e telas

### Prompt 4: Salvamento no celular

```
Implemente a Tarefa 4 do docs/plano.md ("Stores persistidos").

- Dois stores Zustand com persist: useConteudo (chave 'conteudo') e useJogo (chave 'jogo'), ambos com version: 1.
- Os métodos do useJogo chamam as funções do motor (src/engine/partida.ts e src/engine/sorteio.ts). Não duplique regra de jogo dentro do store.
- Ao reidratar uma partida com status 'jogando', ela deve voltar como 'pausada' (Foco 3).
- Escreva os 5 testes do passo 1 primeiro (use o localStorage do jsdom), depois implemente.
- Rode todos os testes e faça o commit.
```

### Prompt 5: Visual e Minhas Cartas

```
Implemente a Tarefa 5 do docs/plano.md ("Componentes visuais e Minhas Cartas").

Antes de codar, leia a seção 9 ("Direção visual") do docs/design.md. O visual é muito importante: roxo, fofinho, com uma pitada sexy. Fundo ameixa escuro, cartas lilás/lavanda, magenta com brilho para cartas picantes, cantos bem arredondados e fonte arredondada (Fredoka). Nada com cara de app corporativo ou de template genérico. Pense em celular na vertical, segurado com uma mão, com pouca luz.

- O CartaView precisa ter animação de virar (flip 3D em CSS).
- A Home mostra "Continuar partida" só quando existir uma partida não terminada.
- Testes do passo 1 primeiro.
- No fim, rode `npm run dev -- --host` e me diga o endereço para eu abrir no celular Android e conferir o visual.
- Commit.
```

### Prompt 6: Assistente de Nova Partida

```
Implemente a Tarefa 6 do docs/plano.md ("Assistente de Nova Partida").

- São 5 passos com botões Voltar/Avançar: Participantes, Categorias e intensidades, Sorteio, Regras e Resumo.
- No passo Sorteio, o modo "receita" mostra um contador (+/-) para cada categoria ativa e o total de cartas por vez.
- O botão "Começar" fica desabilitado enquanto validarConfig() retornar erros, e as mensagens aparecem logo acima dele.
- Pré-preencha com a última configuração usada (ultimaConfig) e os últimos participantes.
- Use os componentes que já existem em src/components/ui.tsx, mantendo o mesmo visual.
- Testes primeiro. Rode tudo e faça o commit.
```

### Prompt 7: Partida, Passe, Pausa e Fim

```
Implemente a Tarefa 7 do docs/plano.md ("Partida, Passe o Celular, Pausa e Fim").

Pontos que não podem falhar:
- A tela "Passe o celular para ‹Nome› 💜" NUNCA mostra cartas.
- Tocar "Sortear" duas vezes rápido sorteia uma vez só.
- A pausa cobre a tela inteira e esconde as cartas.
- Quando faltam cartas, aparece um aviso fofo. Quando não há nenhuma carta, aparecem as opções "Permitir repetição" e "Encerrar".
- Placar e pontos ainda NÃO entram aqui (são da Tarefa 9).

Testes do passo 1 primeiro. Depois rode `npm run dev -- --host` e me passe um roteiro curto para eu testar uma partida completa no celular, incluindo fechar o app no meio e reabrir. Commit no fim.
```

---

## DIA 3: Deixando especial

### Prompt 8: Chacoalhar, vibração e tela acesa

```
Implemente a Tarefa 8 do docs/plano.md ("Chacoalhar, vibração e tela sempre acesa").

- criarDetectorChacoalho() em src/lib/shake.ts é uma função pura, testada com amostras falsas: os 4 testes do passo 1 vêm primeiro.
- useShake usa event.acceleration. Se vier null, usa accelerationIncludingGravity menos 9,81.
- Na partida, chacoalhar só sorteia quando a partida está rodando e ainda não há cartas na vez. Coloque uma animação de embaralhar e vibração [60,40,60].
- No passo Participantes da Nova Partida, chacoalhar embaralha a ordem.
- Wake Lock ligado durante a partida.
- O sensor só funciona em HTTPS. Configure o @vitejs/plugin-basic-ssl para o `npm run dev -- --host` e me explique como aceitar o certificado no Chrome do Android.
- Commit.
```

### Prompt 9: Pontuação e sortear novamente

```
Implemente a Tarefa 9 do docs/plano.md ("Pontuação e sortear novamente na interface").

- O motor de pontos já existe em src/engine/partida.ts. Aqui é só a interface.
- Placar compacto no topo da partida. Tocar nele abre a lista completa.
- Recusar com "prenda" mostra "Paga prenda! 😈" com uma animação, sem mudar o placar.
- O botão 🔄 de sortear novamente some ao atingir o limite.
- Fim de jogo: ranking, destaque para o vencedor (empate mostra os dois) e um clima de comemoração.
- Testes primeiro. Rode tudo e faça o commit.
```

### Prompt 10: Virar app instalável

```
Implemente a Tarefa 10 do docs/plano.md ("PWA instalável e polimento final").

- Configure o vite-plugin-pwa com o manifest do plano.
- Crie os ícones 192 e 512 como SVG convertido para PNG, ou me diga exatamente como gerar. O tema é um coração/carta roxo e lilás.
- Rode `npm run build` e `npx vite preview` e confira se o manifest e o service worker estão sem erros.
- Rode TODOS os testes (`npx vitest run`) e me mostre o resultado.
- Me passe o checklist final para eu instalar no Android ("Adicionar à tela inicial") e testar com o modo avião ligado.
- Commit e me lembre de fazer o push para o Netlify publicar.
```

---

## Prompt de revisão (rode no dia 11 à noite)

```
Faça uma revisão completa do projeto antes de eu usar amanhã.

1. Rode todos os testes.
2. Confira cada item da seção "Foco de revisão" do docs/plano.md e me diga, para cada um, se está coberto e onde.
3. Confira o docs/design.md seção por seção e liste o que ficou faltando ou diferente.
4. Procure qualquer coisa que possa travar, perder a partida ou apagar as cartas.

Me dê a lista em ordem de gravidade. NÃO corrija nada ainda: espere eu escolher o que corrigir.
```

## Se algo der errado

```
Está acontecendo isto: [descreva o que você fez, o que esperava e o que aconteceu].
Mensagem de erro (se houver): [cole aqui]

Descubra a causa antes de mudar qualquer código: reproduza o problema, de preferência com um teste que falha, e só depois corrija. Me explique a causa em 2 linhas.
```

---

## Depois do aniversário

### Prompt 11: Favoritos

```
Implemente a Tarefa 11 do docs/plano.md ("Configurações favoritas"). Testes primeiro, commit no fim.
```

### Prompt 12: Backup e troca de temas

```
Implemente a Tarefa 12 do docs/plano.md ("Backup e troca de temas"). Testes primeiro.
Antes de substituir as cartas na importação, mostre uma confirmação clara. Commit no fim.
```

### Futuro: modo cada um no seu celular

```
Leia docs/design.md, seção 12 ("Futuro"). Quero planejar o modo multi-celular: o anfitrião cria uma sala com código, os outros entram, e cada um vê só as próprias cartas. Use o brainstorming antes de codar qualquer coisa.
```
