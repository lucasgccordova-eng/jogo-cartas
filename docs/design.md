# Jogo de Cartas do Casal — Documento de Design

Data: 08/12/2026 · Autor: Lucas (com Claude) · Prazo da estreia: **12/12/2026**

Legenda: itens marcados com **(proposta do Claude)** foram decisões minhas para preencher lacunas — revise e mude o que quiser.

---

## 1. Intenção e o porquê

Um jogo de cartas sorteadas (perguntas, desafios, temas de conversa, competição, surpresa) com níveis do leve ao picante, para Lucas jogar com o namorado no **primeiro aniversário de namoro (12/12)**. Depois do aniversário ele continua sendo usado: em outras datas a dois (trocando alguns temas) e futuramente **em grupo**. Por isso nada da lista original é cortado — só organizado.

Visual: **roxo, fofinho, com uma pitada sexy**.

## 2. Metas, não-metas e anti-metas

**Metas**
- Jogo completo rodando em **um único celular Android**, passado de mão em mão, pronto e bonito no dia 12/12.
- Controle total de participantes, sorteios, categorias, repetição, pontuação e configurações salvas.
- Conteúdo fácil de cadastrar, editar e trocar ao longo do tempo.
- Chacoalhar o celular para sortear/embaralhar.
- Pausar e continuar a partida — inclusive se o app for fechado.

**Não-metas (por agora)**
- Modo "cada um no seu celular" (fica para depois; a arquitetura deixa a porta aberta).
- Contas, login, servidor, nuvem.
- iPhone (funciona provavelmente, mas não é testado nem otimizado).

**Anti-metas (seria um fracasso mesmo funcionando)**
- Travar, perder a partida ou apagar as cartas no meio da noite.
- Ficar com cara de app genérico/corporativo — tem que ter clima.
- A tela revelar a carta de uma pessoa antes da hora quando o celular é passado (estraga a surpresa).
- Configuração tão complicada que trava o começo da brincadeira.

## 3. Restrições

- 4 dias de desenvolvimento, uma pessoa (Lucas).
- Android + Chrome. Sensor de movimento e vibração exigem **HTTPS** (ou localhost).
- Tudo offline e local no aparelho.

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| **PWA com React + Vite** ✅ escolhida | Teste instantâneo no celular, deploy grátis com HTTPS, instala na tela inicial, fácil ligar Firebase/Supabase depois para o modo multi-celular | Animações/vibração um pouco mais limitadas que nativo |
| App nativo com React Native/Expo | Sensores e vibração mais redondos, sensação de app "de verdade" | Ciclo de build/teste mais lento; arriscado em 4 dias |
| HTML/JS puro | Zero configuração | Estado complexo (receitas, repetição, pontos, pausa) fica difícil de manter e de crescer |

**Escolha do Lucas:** PWA. Motivo: caminho mais rápido e seguro até o dia 12, sem perder o futuro modo de grupo.

## 5. Stack (proposta do Claude, dentro da decisão "PWA")

- **Vite + React + TypeScript**
- **Zustand** com middleware `persist` (salva tudo no `localStorage` a cada mudança)
- **vite-plugin-pwa** (manifest, ícone, funcionamento offline, tela cheia)
- **Vitest** para testar o motor de sorteio (é a parte com mais regras)
- Animações com CSS (ou Framer Motion se sobrar tempo)
- Deploy no **Netlify** (HTTPS grátis)
- APIs do navegador: `DeviceMotionEvent` (chacoalhar), `navigator.vibrate` (vibração), **Wake Lock** (tela não apaga durante a partida)

## 6. Modelo de dados

```ts
type Intensidade = 'leve' | 'ousado' | 'picante';

interface Categoria {
  id: string;
  nome: string;        // "Perguntas", "Desafios", "Temas de conversa", "Competição", "Surpresa"
  emoji: string;
  cor: string;
  ativa: boolean;      // padrão ao montar partida
}

interface Carta {
  id: string;
  categoriaId: string;
  texto: string;
  intensidade: Intensidade;
  pontos: number;      // padrão: leve 1, ousado 2, picante 3 (editável)
  ativa: boolean;      // dá para "aposentar" uma carta sem apagar
}

interface Participante { id: string; nome: string; }

interface ConfigPartida {
  participantes: Participante[];      // a ordem do array É a ordem de jogo
  ordem: 'manual' | 'aleatoria';
  rodadas: number | null;             // null = sem limite
  categoriasAtivas: string[];
  intensidades: Intensidade[];        // filtro de nível
  porVez:
    | { tipo: 'aleatorio'; quantidade: number }
    | { tipo: 'receita'; receita: Record<string /*categoriaId*/, number> };
  revelacao: 'individual' | 'lote';
  repetirMesmaPessoa: boolean;        // carta pode sair de novo para quem já a recebeu?
  repetirEntrePessoas: boolean;       // carta que saiu para A pode sair para B?
  sortearNovamente: { ativo: boolean; limitePorVez: number };
  pontuacao: { ativa: boolean; aoRecusar: 'perdePontos' | 'prenda' | 'nada' };
}

interface Favorito { id: string; nome: string; config: ConfigPartida; }

interface EstadoPartida {
  config: ConfigPartida;              // cópia congelada no início
  ordemTurnos: string[];              // ids dos participantes
  rodadaAtual: number;
  vezAtual: number;                   // índice em ordemTurnos
  cartasDaVez: { cartaId: string; revelada: boolean; resultado?: 'cumpriu' | 'recusou' }[];
  sorteiosNovamenteUsados: number;
  historico: { participanteId: string; cartaId: string; resultado?: string }[];
  placar: Record<string, number>;
  status: 'jogando' | 'pausada' | 'terminada';
}
```

Lojas persistidas: `cartas`, `categorias`, `favoritos`, `ultimosParticipantes`, `partidaEmAndamento`.

## 7. Regras do jogo

### Partida, rodadas e vez
- Uma **rodada** = cada participante joga uma vez, na ordem definida.
- Fim: ao terminar o número de rodadas, ou quando o jogador tocar "Encerrar" (se sem limite).
- **Ordem manual:** arrastar nomes na configuração + botão "Embaralhar ordem". **Ordem aleatória:** embaralha automaticamente no início da partida (proposta do Claude: só no início, não a cada rodada).
- Mínimo de 2 participantes (proposta do Claude).

### Sorteio da vez
1. Monta o "monte" disponível: cartas **ativas**, de **categorias ativas**, nas **intensidades** escolhidas, menos as bloqueadas pela repetição.
2. **Modo aleatório:** sorteia N do monte inteiro. **Modo receita:** para cada categoria, sorteia a quantidade pedida (ex.: 2 desafios + 2 perguntas + 1 tema). Nunca a mesma carta duas vezes na mesma vez.
3. **Repetição:**
   - `repetirMesmaPessoa = false` → exclui cartas que já saíram para esse participante nesta partida.
   - `repetirEntrePessoas = false` → exclui cartas que já saíram para qualquer outro participante.
   - Ambas falsas = nenhuma carta repete na partida.
4. **Monte insuficiente (proposta do Claude):** sorteia o que houver e mostra um aviso fofo ("Acabaram os desafios 🙈"). Se não houver nenhuma carta, oferece reativar repetição ou encerrar.
5. **Revelação individual:** cartas aparecem viradas; toca para virar uma por uma. **Em lote:** todas viram juntas.
6. **Sortear novamente:** troca uma carta específica por outra do mesmo critério, até o limite por vez. Não custa pontos (proposta do Claude).

### Chacoalhar
- Na tela da vez, **chacoalhar = sortear** (com animação de embaralhar + vibração). Botão "Sortear" sempre disponível como alternativa.
- Na configuração, chacoalhar também **embaralha a ordem dos participantes** (proposta do Claude).
- Detecção: magnitude da aceleração acima de um limiar (~15 m/s² sem gravidade, ajustar testando) por pelo menos 2 picos em ~500 ms; trava de 1,5 s para não disparar duas vezes. Ignorado quando a partida está pausada ou as cartas já foram sorteadas na vez.

### Pontuação (opcional)
- Chave na configuração: **com pontos** ou **só diversão** (sem placar visível).
- Para cada carta revelada: botões **Cumpriu ✅ / Recusou ❌**. Cumpriu = +pontos da carta. Recusou = conforme configuração: perde os pontos da carta, "paga prenda" (só mostra um aviso, sem mexer no placar) ou nada.
- Placar sempre acessível durante a partida; tela final com ranking e vencedor(a).

### Pausar e continuar
- Botão de pausa sempre visível. Pausado = **tela de pausa cobre e esconde as cartas** (útil ao passar o celular) + timer de animação/sensor desligados.
- O estado é salvo a cada ação: se o app fechar ou o celular apagar, a Home mostra **"Continuar partida"**.

### Transição entre vezes
- Ao fim da vez, aparece uma tela de **"Passe o celular para ‹Nome› 💜"** com as cartas escondidas; a pessoa toca "Sou eu" para começar. Evita espiar a carta do outro.

## 8. Telas

1. **Home** — Novo jogo · Continuar partida (se houver) · Minhas cartas · Favoritos.
2. **Minhas cartas** — lista por categoria; criar/editar/apagar categorias e cartas; ativar/desativar; filtro por intensidade. Exportar/importar JSON (backup e troca de temas — proposta do Claude, prioridade 3).
3. **Nova partida** (assistente em passos):
   1. Participantes (nomes, ordem, embaralhar)
   2. Categorias e intensidades
   3. Sorteio (aleatório/receita, quantidade, individual/lote, sortear novamente)
   4. Regras (repetição, rodadas, pontuação)
   5. Resumo → "Começar" · "Salvar como favorito"
   — Atalho: carregar um favorito pula direto pro resumo.
4. **Partida** — topo: rodada X/Y, de quem é a vez, placar (se ativo), pausa. Centro: cartas. Rodapé: Sortear / Cumpriu-Recusou / Próxima vez.
5. **Passe o celular** — tela de transição.
6. **Pausa** — overlay.
7. **Fim de jogo** — placar, vencedor(a), "Jogar de novo com a mesma configuração".

Esboço da tela de partida:
```
┌──────────────────────────────┐
│ Rodada 2/5        ⏸   ⭐ 7×5 │
│      Vez de: LUCAS 💜         │
│                              │
│   ┌────────┐  ┌────────┐     │
│   │ 🔥     │  │ 💬     │     │
│   │Desafio │  │Pergunta│     │
│   │ ...    │  │ ...    │     │
│   │  +3    │  │  +1    │     │
│   └────────┘  └────────┘     │
│   ✅ Cumpriu   ❌ Recusou  🔄  │
│                              │
│  📳 Chacoalhe para sortear    │
│  [ Próxima vez → ]           │
└──────────────────────────────┘
```

## 9. Direção visual

- Fundo **ameixa escuro / roxo profundo** (clima de noite), cartas em **lilás/lavanda** claras, acento **magenta/rosa quente** para conteúdo picante.
- Cada intensidade tem um sinal visual: leve = 💜 lilás, ousado = rosa, picante = magenta com brilho/🔥.
- Cantos bem arredondados, fonte arredondada nos títulos (ex.: Fredoka ou Baloo 2) — o "fofinho"; brilho suave, gradientes e corações discretos — o "sexy".
- Animação de virar carta (flip 3D) e de embaralhar no chacoalhar.
- Pensado para segurar com uma mão, botões grandes, legível com luz baixa.

## 10. Conteúdo inicial

- Categorias padrão: Perguntas, Desafios, Temas de conversa, Competição, Surpresa.
- O app vem com poucas cartas de exemplo só para testar; **Lucas escreve o conteúdo real** pela tela "Minhas cartas" (ou importando um JSON).

## 11. Prioridades para o prazo

1. **Até 10/12 — essencial:** modelo de dados + persistência, Minhas cartas, participantes e ordem, motor de sorteio (receita, repetição, revelação), tela de partida, passe o celular, pausar/continuar, visual roxo base, deploy no Netlify.
2. **11/12 — especial:** chacoalhar + vibração, animações das cartas, pontuação e placar, sortear novamente, wake lock.
3. **Depois (ou se sobrar tempo):** favoritos, exportar/importar JSON, polimento do editor.

**12/12:** só testar uma partida completa no celular de manhã. Sem features novas.

## 12. Futuro (não construir agora, mas não bloquear)

- Modo multi-celular: anfitrião cria sala com código; outros entram; anfitrião controla config e pausa; cada um vê só as próprias cartas. Pensado para Firebase/Supabase Realtime. Para facilitar, manter o **motor de sorteio como funções puras** (`sortear(estado, config) → novasCartas`), separado da interface.

## 13. Fica a critério de quem constrói

- Estrutura de pastas e componentes.
- Limiar exato do chacoalhar (calibrar no aparelho).
- Biblioteca de arrastar para ordenar (ou setas ↑↓ se for mais rápido).
- Textos de interface e microanimações.

## 14. Novidades pós-aniversário

Prompts em `docs/prompts-parte-2.md` (13 a 22). Desenvolvidas no branch `novidades/parte-2`; só vão para a `main` no fim, depois de conferidas no celular.

- **4. {outro} e {eu} nas cartas** — no sorteio, `{eu}` vira quem joga e `{outro}` outra pessoa (sempre a mesma dentro da carta); o texto fica gravado em `textoFinal` e não muda ao pausar.
- **5. Cronômetro nos desafios** — carta pode ter `tempoSegundos`; contagem pelo relógio real, pausa junto com a partida, vibra no fim.
- **6. Memórias da noite** — o histórico passa a guardar rodada, quem jogou, categoria, texto e resultado; no fim dá para compartilhar ou guardar (até 50 noites).
- **7. Editar categoria e escolher a cor** — nome, emoji e cor (10 prontas + personalizada), texto legível pelo contraste; a cor da categoria fica no selo, a do nível no brilho.
- **8. Temas prontos para importar** — Natal, Viagem e Festa com amigos (sem picante), no formato do backup; adicionar às cartas ou substituir tudo.
- **9. Sons opcionais** — desligados por padrão, gerados com Web Audio (sem arquivos), numa tela de Configurações.

### O que muda no código

- `types.ts`: `Carta.tempoSegundos?`; `CartaDaVez.textoFinal`; `Historico` ganha `rodada`, `nome`, `categoria` (nome + emoji) e `textoFinal`; tipos novos `Memoria`, `Tema` e `Preferencias`.
- Motor: `aplicarSorteio` e `trocarNaVez` preenchem `textoFinal` (`engine/marcadores.ts`); `avancarVez` grava o histórico completo. `sortearVez` e `trocarCarta` não mudam (só usam `cartaId` e `participanteId`).
- Telas: `CartaView` mostra `textoFinal`; editor de carta (dica, prévia, tempo); editor de categoria; telas novas Temas, Memórias e Configurações.
- Backup: `importarConteudo` aceita `tempoSegundos` opcional; o formato continua `versao: 1`.
- Stores novos com chaves próprias: `memorias` e `preferencias`. `conteudo` ganha `temasImportados`.

### Migração dos dados salvos

- `conteudo`: só campos opcionais ou novos com valor padrão; o merge do Zustand mantém o que está salvo e completa o resto. Não precisa de migração.
- `jogo`: passa de `version: 1` para `3` com `migrate`, sem apagar nada:
  - v2 (Prompt 14): cartas da vez sem `textoFinal` recebem o `texto` da própria cópia da carta;
  - v3 (Prompt 16): histórico antigo: `nome` vem dos participantes da config; `rodada` é recontada pela ordem dos turnos; `textoFinal` e `categoria` vêm do conteúdo atual se a carta ainda existir, senão ficam como "(carta antiga)".
  - Partidas e favoritos continuam funcionando; teste com um estado v1 salvo antes de trocar.
