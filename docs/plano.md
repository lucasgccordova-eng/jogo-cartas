# Jogo de Cartas do Casal — Plano de Implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar tarefa por tarefa. Os passos usam checkbox (`- [ ]`) para acompanhamento.

**Objetivo:** PWA de cartas sorteadas (perguntas, desafios, temas, competição, surpresa) para um único celular Android, pronta e publicada até 12/12/2026.

**Arquitetura:** Regras do jogo em funções puras e testadas (`src/engine/`), sem React. Estado em dois stores Zustand persistidos no `localStorage` (conteúdo e partida). Telas React finas que só chamam o motor e o store. Navegação por um estado `tela` no store (sem router).

**Stack:** Vite + React + TypeScript · Zustand (`persist`) · Vitest + jsdom + Testing Library · vite-plugin-pwa · Netlify.

**Spec:** `docs/design.md`

## Restrições globais

- Plataforma alvo: Android + Chrome. Sensor de movimento e vibração exigem HTTPS (ou localhost).
- Tudo offline e local; sem servidor, sem login.
- Mínimo de 2 participantes.
- Intensidades: `'leve' | 'ousado' | 'picante'`; pontos padrão leve 1, ousado 2, picante 3.
- Categorias padrão: Perguntas, Desafios, Temas de conversa, Competição, Surpresa.
- Chacoalhar: limiar ~15 m/s², 2 picos em ~500 ms, trava de 1,5 s.
- Visual: fundo ameixa/roxo profundo, cartas lilás/lavanda, acento magenta para picante, fonte arredondada (Fredoka ou Baloo 2), cantos arredondados.
- Toda função do motor recebe `rng: Rng = Math.random` para ser testável.
- Textos da interface em português.

## Foco de revisão

1. **Receita pede mais cartas do que existem** (ex.: 3 desafios, só 1 elegível): sorteia o que há, retorna o que faltou e a tela mostra aviso. Nunca trava ou entra em loop. → Tarefa 2
2. **Nenhuma carta elegível** (categorias/intensidades desligadas, ou tudo já usado sem repetição): o assistente bloqueia "Começar" com mensagem; na partida, oferece "permitir repetição" ou "encerrar". → Tarefas 2 e 7
3. **App fechado no meio da vez** (cartas sorteadas, sem resultado): ao reabrir, as mesmas cartas voltam e a partida está pausada; nada é sorteado de novo. → Tarefas 3 e 4
4. **Carta ou categoria editada/apagada com partida salva:** a partida guarda uma cópia da carta sorteada, então a tela continua mostrando o texto original e nada quebra. → Tarefas 3 e 4
5. **Chacoalhão duplo, chacoalhar pausado ou depois de já ter sorteado:** ignorado; o mesmo vale para tocar duas vezes em "Sortear". → Tarefas 7 e 8

---

## Estrutura de arquivos

```
src/
  types.ts                 tipos do domínio (do spec, com ajustes abaixo)
  lib/random.ts            Rng, embaralhar, sortearN
  lib/shake.ts             detector de chacoalho (puro)
  lib/backup.ts            exportar/importar JSON
  engine/sorteio.ts        montarMonte, sortearVez, trocarCarta
  engine/partida.ts        iniciarPartida, aplicarSorteio, registrarResultado, trocarNaVez, avancarVez, encerrar, pausar, continuar
  engine/validacao.ts      validarConfig
  data/seed.ts             categorias padrão + ~3 cartas de exemplo por categoria
  store/conteudo.ts        categorias + cartas (CRUD), persistido
  store/jogo.ts            partida em andamento, favoritos, últimos participantes, tela atual, persistido
  hooks/useShake.ts        DeviceMotion → detector
  hooks/useWakeLock.ts
  lib/vibrar.ts
  components/CartaView.tsx carta com flip
  components/ui.tsx        Botao, Chave (toggle), Contador (+/-)
  screens/Home.tsx
  screens/MinhasCartas.tsx
  screens/NovaPartida.tsx  assistente de 5 passos
  screens/Partida.tsx
  screens/PasseCelular.tsx
  screens/Pausa.tsx
  screens/FimDeJogo.tsx
  styles/theme.css
  App.tsx
tests/ espelha src/
```

**Ajuste ao modelo do spec (decisão do plano):** `cartasDaVez` guarda a **cópia da carta** (`carta: Carta`) em vez de só o id (resolve o Foco 4). O `historico` só recebe as cartas da vez em `avancarVez`, então uma carta trocada com "sortear novamente" não conta como usada.

```ts
cartasDaVez: { carta: Carta; revelada: boolean; resultado?: 'cumpriu' | 'recusou' }[];
type Historico = { participanteId: string; cartaId: string; resultado?: 'cumpriu' | 'recusou' };
```

---

## DIA 1 — 08/09 dez · Fundação e motor

### Tarefa 1: Projeto, tipos, seed e primeiro deploy

**Arquivos:**
- Criar: projeto Vite, `src/types.ts`, `src/data/seed.ts`, `src/styles/theme.css`, `netlify.toml`
- Teste: `tests/data/seed.test.ts`

**Interfaces:**
- Produz: todos os tipos do spec §6 (com o ajuste acima) exportados de `src/types.ts`; `type Rng = () => number`; `CATEGORIAS_PADRAO: Categoria[]`, `CARTAS_EXEMPLO: Carta[]`, `PONTOS_PADRAO: Record<Intensidade, number>` de `src/data/seed.ts`.

- [ ] **Passo 1: Criar o projeto**

```bash
npm create vite@latest jogo-cartas -- --template react-ts
cd jogo-cartas && npm i zustand && npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom vite-plugin-pwa @vitejs/plugin-basic-ssl
git init && git add -A && git commit -m "chore: projeto vite"
```
Configurar `test: { environment: 'jsdom' }` no `vite.config.ts` e o script `"test": "vitest"`.

- [ ] **Passo 2: Escrever o teste que falha**

```ts
test('seed tem as 5 categorias padrão e cartas válidas', () => {
  expect(CATEGORIAS_PADRAO.map(c => c.nome)).toEqual(
    ['Perguntas', 'Desafios', 'Temas de conversa', 'Competição', 'Surpresa']);
  for (const c of CARTAS_EXEMPLO) {
    expect(CATEGORIAS_PADRAO.some(cat => cat.id === c.categoriaId)).toBe(true);
    expect(c.pontos).toBe(PONTOS_PADRAO[c.intensidade]);
  }
  expect(PONTOS_PADRAO).toEqual({ leve: 1, ousado: 2, picante: 3 });
});
```

- [ ] **Passo 3: Rodar** `npx vitest run tests/data` → FAIL (módulo não existe).
- [ ] **Passo 4: Implementar** `types.ts` e `seed.ts` (ids fixos tipo `'cat-perguntas'`, ~3 cartas por categoria de intensidades variadas).
- [ ] **Passo 5: Rodar** → PASS.
- [ ] **Passo 6: Tema base** em `theme.css`: variáveis `--fundo`, `--carta`, `--acento`, `--picante`, `--texto`; importar a fonte do Google Fonts.
- [ ] **Passo 7: Deploy** — `netlify.toml` com `command = "npm run build"`, `publish = "dist"`. Conectar o repositório no Netlify e abrir a URL no celular. Esperado: página do Vite abre via HTTPS.
- [ ] **Passo 8: Commit** `feat: tipos, seed e deploy`

> Dica: para testar o chacoalhar em desenvolvimento, use `@vitejs/plugin-basic-ssl` + `vite --host` (HTTPS na rede local; aceite o aviso de certificado no celular), ou teste direto pelo deploy do Netlify.

### Tarefa 2: Utilitários de sorteio e motor de sorteio

**Arquivos:**
- Criar: `src/lib/random.ts`, `src/engine/sorteio.ts`
- Teste: `tests/lib/random.test.ts`, `tests/engine/sorteio.test.ts`

**Interfaces:**
- Consome: tipos da Tarefa 1.
- Produz:
  - `embaralhar<T>(itens: T[], rng?: Rng): T[]` (Fisher–Yates, não altera a entrada)
  - `sortearN<T>(itens: T[], n: number, rng?: Rng): T[]` (sem repetir; retorna `min(n, itens.length)`)
  - `montarMonte(cartas: Carta[], config: ConfigPartida, historico: Historico[], participanteId: string): Carta[]`
  - `sortearVez(cartas, config, historico, participanteId, rng?): { cartas: Carta[]; faltaram: { categoriaId: string; pedidas: number; obtidas: number }[] }`
  - `trocarCarta(cartas, config, historico, participanteId, atuais: Carta[], indice: number, rng?): Carta | null`

- [ ] **Passo 1: Escrever os testes que falham** (use um `rng` fixo, ex.: `() => 0`):

```ts
test('montarMonte filtra inativas, categorias desligadas e intensidades fora do filtro')
test('repetirMesmaPessoa=false exclui cartas já recebidas por essa pessoa')
test('repetirEntrePessoas=false exclui cartas recebidas por outras pessoas')
test('as duas chaves false: nenhuma carta do histórico volta')
test('modo aleatório retorna N cartas distintas')
test('modo receita {desafios:2, perguntas:2, temas:1} retorna exatamente essas contagens')
test('receita pede 3 desafios, só existe 1: retorna 1 e faltaram=[{categoriaId:"cat-desafios",pedidas:3,obtidas:1}]')  // Foco 1
test('monte vazio: retorna cartas=[] sem lançar erro')                                                                // Foco 2
test('trocarCarta no modo receita devolve carta da mesma categoria, diferente das atuais')
test('trocarCarta sem alternativa devolve null')
```

- [ ] **Passo 2: Rodar** `npx vitest run tests/engine/sorteio tests/lib/random` → FAIL.
- [ ] **Passo 3: Implementar.** `sortearVez` no modo receita chama `sortearN` por categoria no monte filtrado; no aleatório, `sortearN` no monte inteiro. Calcular `faltaram` comparando pedidas e obtidas.
- [ ] **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Commit** `feat: motor de sorteio`

### Tarefa 3: Motor da partida (vez, rodadas, pontos, pausa)

**Arquivos:**
- Criar: `src/engine/partida.ts`, `src/engine/validacao.ts`
- Teste: `tests/engine/partida.test.ts`, `tests/engine/validacao.test.ts`

**Interfaces:**
- Consome: `embaralhar` (Tarefa 2).
- Produz (todas puras, retornam novo `EstadoPartida`):
  - `iniciarPartida(config: ConfigPartida, rng?: Rng): EstadoPartida`
  - `aplicarSorteio(estado, cartas: Carta[]): EstadoPartida` (revelada = `config.revelacao === 'lote'`)
  - `revelar(estado, indice: number): EstadoPartida`
  - `registrarResultado(estado, indice: number, resultado: 'cumpriu' | 'recusou'): EstadoPartida`
  - `trocarNaVez(estado, indice: number, nova: Carta): EstadoPartida`
  - `podeSortearNovamente(estado): boolean`
  - `avancarVez(estado): EstadoPartida`
  - `encerrar(estado)`, `pausar(estado)`, `continuar(estado)`
  - `participanteDaVez(estado): string`
  - `validarConfig(config: ConfigPartida, cartas: Carta[]): string[]` (lista de erros em português; vazia = ok)

- [ ] **Passo 1: Escrever os testes que falham:**

```ts
test('ordem manual mantém a ordem; ordem aleatória embaralha com o rng')
test('placar começa com 0 para todos')
test('aplicarSorteio em lote deixa todas reveladas; individual deixa todas viradas')
test('cumpriu soma pontos da carta; recusou com perdePontos subtrai')
test('recusou com prenda ou nada não mexe no placar')
test('trocar cumpriu→recusou recalcula o placar corretamente')
test('pontuação desligada: placar não muda')
test('trocarNaVez incrementa o contador; podeSortearNovamente false ao atingir o limite ou com sortearNovamente.ativo=false')
test('avancarVez move as cartas da vez para o histórico e limpa cartasDaVez')
test('avancarVez no último jogador passa para a próxima rodada')
test('rodadas=2: depois da última vez da rodada 2, status = terminada')
test('rodadas=null nunca termina sozinha; encerrar() termina')
test('pausar/continuar alternam o status sem mexer em cartasDaVez')   // Foco 3
test('validarConfig: <2 participantes, sem categorias, sem intensidades, quantidade 0, receita zerada e nenhuma carta elegível geram mensagens') // Foco 2
```

- [ ] **Passo 2: Rodar** → FAIL.
- [ ] **Passo 3: Implementar.** `registrarResultado` desfaz o efeito do resultado anterior antes de aplicar o novo.
- [ ] **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Commit** `feat: motor da partida`

---

## DIA 2 — 09/10 dez · Dados persistidos e telas principais

### Tarefa 4: Stores persistidos

**Arquivos:**
- Criar: `src/store/conteudo.ts`, `src/store/jogo.ts`
- Teste: `tests/store/conteudo.test.ts`, `tests/store/jogo.test.ts`

**Interfaces:**
- Consome: seed (T1), motor (T2, T3).
- Produz:
  - `useConteudo`: `{ categorias, cartas, salvarCategoria(c), apagarCategoria(id), salvarCarta(c), apagarCarta(id), alternarCarta(id), substituirTudo(categorias, cartas) }`. Persist key `'conteudo'`, `version: 1`, estado inicial = seed. `apagarCategoria` apaga também as cartas dela (pedir confirmação na tela).
  - `useJogo`: `{ tela: Tela, ir(tela), partida: EstadoPartida | null, favoritos: Favorito[], ultimosParticipantes: Participante[], ultimaConfig: ConfigPartida | null, sortear(): Faltou[], ...ações do motor como métodos }`. Persist key `'jogo'`, `version: 1`. `type Tela = 'home' | 'cartas' | 'nova' | 'partida' | 'passe' | 'fim'`.
  - Ao reidratar com `partida.status === 'jogando'`, forçar `'pausada'` (Foco 3).

- [ ] **Passo 1: Testes que falham:**

```ts
test('estado inicial do conteúdo é o seed')
test('salvarCarta cria e edita; alternarCarta muda ativa')
test('apagarCategoria remove também as cartas da categoria')
test('partida salva no localStorage é restaurada como pausada, com as mesmas cartasDaVez') // Foco 3
test('apagar uma carta não altera a cópia dela em partida.cartasDaVez')                    // Foco 4
```

- [ ] **Passo 2: Rodar** → FAIL. **Passo 3: Implementar.** **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Commit** `feat: stores persistidos`

### Tarefa 5: Componentes visuais e Minhas Cartas

**Arquivos:**
- Criar: `src/components/ui.tsx`, `src/components/CartaView.tsx`, `src/screens/Home.tsx`, `src/screens/MinhasCartas.tsx`, `src/App.tsx`
- Teste: `tests/screens/MinhasCartas.test.tsx`

**Interfaces:**
- Consome: `useConteudo`, `useJogo` (T4).
- Produz: `<CartaView carta={Carta} categoria={Categoria} revelada={boolean} onRevelar?={() => void} />` com flip 3D em CSS; cores pela intensidade (leve lilás, ousado rosa, picante magenta com brilho). `<Botao>`, `<Chave>`, `<Contador min max>`.

- [ ] **Passo 1: Teste que falha:** `test('criar uma carta na categoria Desafios faz ela aparecer na lista dessa categoria')` e `test('desativar categoria a mostra esmaecida')`.
- [ ] **Passo 2: Rodar** → FAIL.
- [ ] **Passo 3: Implementar.** `App.tsx` renderiza a tela conforme `useJogo().tela`. Home: Novo jogo · Continuar partida (só se `partida` e não terminada) · Minhas cartas. Minhas cartas: abas por categoria; formulário com texto, intensidade e pontos (pré-preenchido por `PONTOS_PADRAO`); ativar/desativar; filtro por intensidade.
- [ ] **Passo 4: Rodar** → PASS. Abrir no celular e conferir o visual.
- [ ] **Passo 5: Commit** `feat: minhas cartas e componentes base`

### Tarefa 6: Assistente de Nova Partida

**Arquivos:**
- Criar: `src/screens/NovaPartida.tsx`
- Teste: `tests/screens/NovaPartida.test.tsx`

**Interfaces:**
- Consome: `validarConfig` (T3), `useJogo.iniciar(config)`, `ultimosParticipantes`, `ultimaConfig`.

Passos do assistente (spec §8.3): 1 Participantes (adicionar/remover nomes, setas ↑↓ para ordenar, botão "Embaralhar ordem", escolha manual/aleatória) · 2 Categorias + intensidades · 3 Sorteio (aleatório com quantidade **ou** receita com contador por categoria ativa; individual/lote; sortear novamente on/off + limite) · 4 Regras (duas chaves de repetição, rodadas com opção "sem limite", pontuação on/off + ao recusar) · 5 Resumo + "Começar". Pré-preencher com `ultimaConfig`.

- [ ] **Passo 1: Testes que falham:**

```ts
test('com 1 participante, Começar fica desabilitado e mostra a mensagem do validarConfig')
test('com todas as categorias desligadas, Começar fica desabilitado')   // Foco 2
test('receita mostra um contador por categoria ativa e o total')
test('Começar com config válida cria partida e vai para a tela passe')
```

- [ ] **Passo 2: Rodar** → FAIL. **Passo 3: Implementar.** **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Commit** `feat: assistente de nova partida`

### Tarefa 7: Partida, Passe o Celular, Pausa e Fim

**Arquivos:**
- Criar: `src/screens/Partida.tsx`, `src/screens/PasseCelular.tsx`, `src/screens/Pausa.tsx`, `src/screens/FimDeJogo.tsx`
- Teste: `tests/screens/Partida.test.tsx`

**Interfaces:**
- Consome: `useJogo` (T4), `CartaView` (T5), `podeSortearNovamente` (T3).

Comportamento:
- **Passe:** "Passe o celular para ‹Nome› 💜" + botão "Sou eu" → tela partida. Cartas nunca aparecem aqui.
- **Partida:** topo com "Rodada X/Y" (ou "Rodada X"), nome da vez, botão ⏸. Sem cartas → botão "Sortear" (desabilitado após o primeiro toque até o resultado chegar). Com `faltaram` não vazio → aviso fofo ("Acabaram os desafios 🙈"). Sem nenhuma carta → opções "Permitir repetição" (liga as duas chaves na config da partida) ou "Encerrar". Depois de sortear: cartas; no modo individual, toque vira uma a uma. "Próxima vez →" chama `avancarVez` e vai para passe (ou fim).
- **Pausa:** overlay de tela cheia que esconde tudo, com "Continuar" e "Sair para o início" (a partida fica salva).
- **Fim:** "Jogar de novo com a mesma configuração" e "Início". Placar entra na Tarefa 10.

- [ ] **Passo 1: Testes que falham:**

```ts
test('tocar Sortear duas vezes rápido sorteia uma vez só')          // Foco 5
test('modo individual: cartas aparecem viradas e viram ao tocar')
test('pausar esconde as cartas; continuar mostra as mesmas')         // Foco 3
test('monte vazio mostra Permitir repetição e Encerrar')             // Foco 2
test('última vez da última rodada leva para a tela de fim')
```

- [ ] **Passo 2: Rodar** → FAIL. **Passo 3: Implementar.** **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Jogar uma partida completa no celular** (2 nomes, 2 rodadas, receita). Esperado: sem erros; fechar o app no meio e reabrir mostra "Continuar partida".
- [ ] **Passo 6: Commit e deploy** `feat: fluxo da partida`

> **Marco do dia 10:** o jogo já é jogável de ponta a ponta. Tudo daqui em diante é extra.

---

## DIA 3 — 11 dez · O que deixa especial

### Tarefa 8: Chacoalhar, vibração e tela sempre acesa

**Arquivos:**
- Criar: `src/lib/shake.ts`, `src/hooks/useShake.ts`, `src/lib/vibrar.ts`, `src/hooks/useWakeLock.ts`
- Modificar: `src/screens/Partida.tsx`, `src/screens/NovaPartida.tsx`
- Teste: `tests/lib/shake.test.ts`

**Interfaces:**
- Produz:
  - `criarDetectorChacoalho(opts?: { limiar?: number; picos?: number; janelaMs?: number; travaMs?: number }): (a: { x: number; y: number; z: number; t: number }) => boolean` — padrão `15, 2, 500, 1500`. Retorna `true` uma vez quando há `picos` amostras com magnitude ≥ `limiar` dentro de `janelaMs`; depois ignora tudo por `travaMs`.
  - `useShake(onShake: () => void, ativo: boolean): void` — usa `event.acceleration`; se for `null`, usa `accelerationIncludingGravity` com magnitude − 9,81.
  - `vibrar(padrao: number | number[]): void` (no-op se não existir `navigator.vibrate`).
  - `useWakeLock(ativo: boolean): void` (ignora erro silenciosamente; repete o pedido em `visibilitychange`).

- [ ] **Passo 1: Testes que falham:**

```ts
test('um pico isolado não dispara')
test('dois picos dentro de 500 ms disparam uma vez')
test('dois picos separados por 800 ms não disparam')
test('novo chacoalhão dentro de 1500 ms após disparo é ignorado; depois disso dispara de novo') // Foco 5
```

- [ ] **Passo 2: Rodar** → FAIL. **Passo 3: Implementar.** **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Ligar na interface.** Na partida: `useShake(sortear, ativo = status==='jogando' && cartasDaVez.length===0)` + animação de embaralhar + `vibrar([60,40,60])`. Na Nova Partida (passo 1): chacoalhar = "Embaralhar ordem". Texto "📳 Chacoalhe para sortear". `useWakeLock(true)` durante a partida.
- [ ] **Passo 6: Testar no celular pelo HTTPS** e ajustar `limiar` se estiver sensível demais ou de menos.
- [ ] **Passo 7: Commit** `feat: chacoalhar, vibração e wake lock`

### Tarefa 9: Pontuação e sortear novamente na interface

**Arquivos:**
- Modificar: `src/screens/Partida.tsx`, `src/screens/FimDeJogo.tsx`
- Teste: `tests/screens/Pontuacao.test.tsx`

- [ ] **Passo 1: Testes que falham:**

```ts
test('com pontuação ativa, cada carta revelada mostra +pontos e botões Cumpriu/Recusou')
test('com pontuação desligada, não aparece placar nem pontos')
test('recusar com prenda mostra aviso "Paga prenda! 😈" sem mudar o placar')
test('botão 🔄 troca a carta e some ao atingir o limite')
test('fim de jogo mostra ranking em ordem decrescente e o vencedor; empate mostra os dois')
```

- [ ] **Passo 2: Rodar** → FAIL. **Passo 3: Implementar** (placar compacto no topo, tocar abre a lista completa). **Passo 4: Rodar** → PASS.
- [ ] **Passo 5: Commit** `feat: pontuação e sortear novamente`

### Tarefa 10: PWA instalável e polimento final

**Arquivos:**
- Modificar: `vite.config.ts`, `index.html`
- Criar: `public/icon-192.png`, `public/icon-512.png`

- [ ] **Passo 1:** Configurar `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Jogo de Cartas', short_name: 'Cartas', display: 'standalone', orientation: 'portrait', background_color, theme_color: roxo do tema, icons } })`.
- [ ] **Passo 2:** `npm run build && npx vite preview`; no Chrome DevTools > Application, conferir manifest e service worker sem erros.
- [ ] **Passo 3:** Deploy; no Android, "Adicionar à tela inicial". Esperado: abre em tela cheia, funciona com o modo avião ligado.
- [ ] **Passo 4:** Rodar todos os testes (`npx vitest run`). Esperado: tudo PASS.
- [ ] **Passo 5:** Cadastrar as cartas de verdade no celular que será usado.
- [ ] **Passo 6: Commit** `feat: pwa instalável`

---

## 12/12 — Dia do aniversário

- [ ] De manhã: uma partida completa de teste no celular. Sem features novas.
- [ ] Bateria carregada 💜

---

## DEPOIS (ou se sobrar tempo)

### Tarefa 11: Configurações favoritas

**Arquivos:** modificar `src/store/jogo.ts`, `src/screens/NovaPartida.tsx`, `src/screens/Home.tsx`; teste `tests/store/favoritos.test.ts`.
**Interfaces:** `salvarFavorito(nome: string, config: ConfigPartida)`, `apagarFavorito(id)`, `carregarFavorito(id): ConfigPartida`.

- [ ] Testes: `salvar e carregar devolve a mesma config`; `favorito com participante removido ainda carrega e só pede revisão`.
- [ ] Implementar: "Salvar como favorito" no resumo; lista de favoritos na Home que abre direto no resumo.
- [ ] Commit `feat: favoritos`

### Tarefa 12: Backup e troca de temas (exportar/importar JSON)

**Arquivos:** criar `src/lib/backup.ts`; modificar `src/screens/MinhasCartas.tsx`; teste `tests/lib/backup.test.ts`.
**Interfaces:** `exportarConteudo(categorias, cartas): string` (JSON com `versao: 1`); `importarConteudo(json: string): { categorias: Categoria[]; cartas: Carta[] }`, que lança `Error` com mensagem em português se for inválido.

- [ ] Testes: `exportar → importar devolve o mesmo conteúdo`; `JSON quebrado lança "Arquivo inválido"`; `carta apontando para categoria inexistente lança erro`.
- [ ] Implementar: botão "Baixar backup" (download de `.json`) e "Importar" (input file + confirmação "isso substitui suas cartas") usando `substituirTudo`.
- [ ] Commit `feat: backup json`
