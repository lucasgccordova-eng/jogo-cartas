# Revisão de design: Jogo de Cartas do Casal

Data: 08/12/2026. Análise sem alteração de código, com as skills design-critique, frontend-design, design-system, ux-copy e accessibility-review. Inclui prints em 1440px e 390px, teste pelo teclado e contraste calculado.

Prioridades: **crítico**, **importante**, **detalhe**.

## Resumo

1. O visual tem identidade: noite ameixa, cartas lavanda e brilho magenta combinam com o objetivo. A carta (verso de coraçõezinhos, giro 3D, brilho no picante) é o ponto alto.
2. A forma ainda tem cara de kit: tudo é pílula, ícones são emojis, o brilho magenta aparece em quase tudo e o CSS tem 17 tamanhos de fonte diferentes.
3. Na acessibilidade, o mais urgente é o contraste das etiquetas Ousado e Picante na carta e o foco do teclado, que se perde a cada troca de tela.

## 1. O projeto

- **Stack:** React 19, Vite e TypeScript, com Zustand guardando os dados no celular (localStorage). É um PWA para um Android. O CSS é puro, num arquivo só (`src/styles/theme.css`), com fonte Fredoka do Google Fonts.
- **Telas:** 12/12 → Escolha o jogo → Home → Minhas cartas / Nova partida (5 passos) → Passe o celular → Partida (Pausa, Placar) → Fim de jogo.
- **Desktop:** o app é uma coluna de 480px centralizada. Funciona, mas sobra um vazio dos lados. Como o alvo é o celular, isso é só detalhe.

## 2. Crítica de design (hierarquia, consistência, usabilidade)

| Prioridade | Problema | Onde | Por que importa | Como corrigir |
|---|---|---|---|---|
| Importante | O título da tela (26px) é menor que o subtítulo (30px) | `theme.css:60` e `:297` | Na Nova partida, "Quem joga" chama mais atenção que o título, e o olho não sabe onde começar | O título da barra fica pequeno, como navegação (17–20px), e o passo vira o título da tela |
| Importante | Não há volta da Home para o 12/12 | `Home.tsx` | Depois de "Jogo de cartas", só recarregando o app | Pôr um "‹ Jogos" no topo da Home |
| Importante | "Encerrar partida" acaba o jogo sem confirmação | `Pausa.tsx:18` | Um toque errado termina a partida do aniversário | Pedir confirmação na própria tela ("Encerrar e ver o resultado?") |
| Importante | Toque duplo em "Avançar" pula o Resumo | `NovaPartida.tsx:343-345` | "Avançar" e "Começar" são o mesmo botão na tela; é o mesmo problema já corrigido no "Próxima vez" | Chaves diferentes nos dois botões e trava de ~800ms |
| Importante | A partida tem um vazio no meio antes do sorteio | Tela Partida | É a tela mais importante e está vazia | Mostrar o monte de cartas no centro, tocável, e as cartas saindo dele |
| Importante | Abas de categoria e filtro de intensidade parecem iguais | Minhas cartas | Não dá para ver que uma navega e a outra filtra | Abas com sublinhado ou fundo de "pasta"; filtro em chips menores e com contorno |
| Importante | "Apagar categoria" fica no topo, ao lado da chave | `MinhasCartas.tsx:299` | A ação destrutiva está no lugar mais visível | Mover para o fim do painel ou para um menu "⋯" |
| Detalhe | O fim de jogo comemora até 0 × 0 ("0 cartas jogadas") | `FimDeJogo.tsx` | Festa sem motivo | Se ninguém jogou, mostrar "Fim de jogo" sem troféu nem festa |
| Detalhe | O botão principal do fim quebra em 2 linhas no celular | `FimDeJogo.tsx:62` | Botão pesado | Encurtar o texto (ver UX copy) |
| Detalhe | Os corações da festa passam por cima dos botões | Fim de jogo, 390px | Ruído em cima das ações | Pôr os botões numa camada acima ou limitar os corações à área de cima |
| Detalhe | A dica "Chacoalhe o celular" aparece no desktop | Nova partida e Partida | Não faz sentido sem acelerômetro | Só mostrar quando o celular tiver o sensor de movimento |

**O que funciona bem:** a carta e o giro; o leque da Home; a tela "Passe o celular", clara e segura; o progresso em 5 segmentos; o resumo antes de começar; os toques de vibração e de chacoalhar.

## 3. Frontend-design: tem cara de template?

**Em parte.** A paleta não é das óbvias e combina com uma noite a dois. A **forma**, porém, é de kit de app:

- **Tudo é pílula:** botões, abas, filtros, chips, placar e confirmação usam `--raio-p: 999px`. Nada tem cara de baralho, a não ser a própria carta.
- **Emojis como ícones da interface:** ⏸ 🔄 ✕ ↑ ↓ ⭐ 📳 ✅ ❌ aparecem cada um num tamanho e num estilo.
- **Brilho magenta em todo lugar:** o tile do jogo, o leque, o toast, a pílula Picante, o confirmar e o 12/12. Quando tudo brilha, o brilho deixa de significar "picante" ou "momento especial".
- **Todas as telas no mesmo molde:** coluna centralizada com o botão lavanda largo embaixo.

**Direção proposta: "baralho de vocês sobre a mesa, à luz de vela".** A carta é o protagonista e o resto fica quieto.

- **Formas de carta:** botões e painéis com cantos de carta (raio 14–18px). A pílula fica só para chips de filtro.
- **Um momento de brilho por tela:** o magenta fica só para o Picante, o 12/12 e o vencedor. O resto usa sombras de "mesa".
- **Tipografia com papel definido:** Fredoka continua na interface. A mensagem especial e a frase do 12/12 ganham uma fonte manuscrita, como um bilhete. É uma fonte a mais do Google Fonts e precisa de aprovação.
- **Ícones de verdade:** um conjunto único de SVGs desenhados no próprio código, sem biblioteca nova. O emoji fica só no conteúdo (categorias) e na festa.
- **O monte como centro da Partida:** a pilha de versos no meio, com as cartas "saindo" dela no sorteio.
- **Desktop:** a coluna vira uma "mesa" com textura de feltro ameixa.

## 4. Design system: valores soltos

| Categoria | Tokens hoje | Valores soltos encontrados |
|---|---|---|
| Cores | 9 | 16 hex soltos usados 22 vezes (`#ff9db8` ×3, `#fff` ×4, `#7be0b0` ×2, `#7b4fa8` ×2, `#4a2558` e `#34183f` repetindo tokens) |
| Transparências | 0 | ~30 `rgba`; o magenta `255,46,154` aparece com 9 opacidades diferentes |
| Fonte (tamanho) | 0 | 17 tamanhos: 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 30, 32, 34, 38, 44 e 72px |
| Espaçamento | 0 | 11 valores de gap: 4, 6, 8, 10, 12, 14, 16, 18, 20, 24 e 32 |
| Raio | 3 | `9px` e `22px` (×3) fora dos tokens |
| Sombra | 0 | `0 18px 40px rgba(0,0,0,.45)` repetida 6 vezes |

| Prioridade | Problema | Onde | Como corrigir |
|---|---|---|---|
| Importante | Faltam tokens | `theme.css` | **Cores:** `--sucesso #7be0b0`, `--perigo #ff9db8`, `--ousado-forte #a8285f`, `--picante-forte #a30e66`, `--borda-sutil`, `--borda-controle #8a5ca8`. **Brilhos e sombras:** `--brilho-picante`, `--brilho-suave`, `--sombra-carta`. **Fonte:** `--t-xs 13`, `--t-s 15`, `--t-m 17`, `--t-l 20`, `--t-xl 26`, `--t-2xl 34`, `--t-3xl 44`, mais o display com `clamp`. **Espaço:** `--e-1 4` até `--e-8 32`. **Raio:** `--raio-carta 22`, `--raio-s 10` |
| Detalhe | Regras duplicadas | `.partida__topo` e `.partida__rodada` (`:338/339` e `:406/407`), `.ranking` (`:442` e `:451`) | Juntar cada uma num só lugar |
| Detalhe | `botao--confirmar` sobrescreve `botao--perigo` por classe solta | `theme.css:497` | Virar uma variante de verdade do `Botao` (`perigo-forte`) |
| Detalhe | Fonte carregada por `@import` | `theme.css:1` | Usar `<link rel="preconnect">` e `<link>` no `index.html`; o cache offline continua |

## 5. UX copy

| Prioridade | Hoje | Onde | Sugestão |
|---|---|---|---|
| Importante | Três nomes: "Nossas cartas", "Jogo de cartas", "Cartas" | `index.html`, Home, tile, manifesto | "Nossas cartas" em todo lugar; o tile tem o subtítulo "Jogo de cartas a dois" |
| Importante | O botão diz "Novo jogo" e a tela "Nova partida"; os botões são "Encerrar" e "Encerrar partida" | Home, Nova partida, Partida | Usar sempre "partida": "Nova partida", "Encerrar partida", "Continuar partida" |
| Importante | "Intensidade", "Intensidades" e "Nível de todas" | Minhas cartas, Nova partida | Usar "Nível" em todo lugar |
| Importante | "Nenhuma carta disponível com essas categorias e intensidades." | `validacao.ts:22` | "Não há cartas com essas categorias e níveis. Ligue mais categorias ou níveis no passo 2." |
| Importante | "Adicione pelo menos 2 participantes." e "Adicione pelo menos duas pessoas." | `validacao.ts:8`, Nova partida | "Adicione pelo menos duas pessoas." nos dois lugares |
| Detalhe | "Jogar de novo com a mesma configuração" | `FimDeJogo.tsx:62` | "Jogar de novo" |
| Detalhe | "‹ Início" e "Sair para o início" (ambíguo com o 12/12) | Minhas cartas, Nova partida, Pausa, Fim | "‹ Cartas" ou "Sair da partida" |
| Detalhe | "Backup e temas", "Receita", "Aposentar" | Minhas cartas, Nova partida | "Guardar e trocar cartas", "Escolher quantas de cada", "Tirar do jogo" (e "Voltar ao jogo") |
| Detalhe | "Leve · +1" (separador de template) | Lista de cartas | "Leve, vale 1" |

## 6. Acessibilidade (WCAG 2.1 AA)

### Contraste (calculado)

| Elemento | Cores | Razão | Mínimo | Resultado |
|---|---|---|---|---|
| Texto normal / secundário | `#f6effb`, `#b99be0` sobre `#1f0d29` | 7,7–17 | 4,5 | ✅ |
| Etiqueta "Ousado" na carta (14px) | `#d6417f` sobre `#ffe3f0` | 3,56 | 4,5 | ❌ |
| Etiqueta e pontos "Picante" na carta | `#c2127a` sobre `#ffd0ea` | 4,22 | 4,5 | ❌ |
| Botão "Substituir minhas cartas" e pílula Picante | `#fff` sobre `#ff2e9a` | 3,44 | 4,5 | ❌ |
| Toast "Paga prenda!" (26px negrito) | `#fff` sobre `#ff2e9a` | 3,44 | 3,0 | ✅ |
| Borda do campo de texto | `#1f0d29` sobre `#34183f` | 1,17 | 3,0 | ❌ |
| Contorno da pílula e trilho da chave desligada | `#4a2558` sobre `#1f0d29` | 1,48 | 3,0 | ❌ |

### Problemas

| Prioridade | Problema | Critério | Onde | Como corrigir |
|---|---|---|---|---|
| Crítico | Contraste do nível na carta | 1.4.3 | `theme.css:283`, `:290` | `#a8285f` (5,58) e `#a30e66` (5,5) |
| Importante | Branco sobre magenta | 1.4.3 | `theme.css:123`, `:497` | Texto `--tinta` sobre o magenta (4,93), ou fundo `#c8006a` (5,73) |
| Importante | Campos, pílulas e chave sem contorno visível | 1.4.11 | `theme.css:95`, `:117`, `:135-137` | Borda de 2px com `#8a5ca8` (3,6) |
| Importante | Foco cai no `<body>` a cada troca de tela e ao virar a carta (confirmado no navegador) | 2.4.3 | `App.tsx`, `CartaView.tsx:45` | Ao trocar de tela, foco no `<h1>`; ao virar a carta, foco no texto dela |
| Importante | Placar, Pausa e confirmação de importar não movem nem prendem o foco e não fecham com Esc | 2.1.2 / 4.1.2 | `Partida.tsx:185`, `Pausa.tsx`, `MinhasCartas.tsx` | Usar `<dialog>` nativo com `showModal()` |
| Importante | Editar, Aposentar e Apagar têm 50×34px com 6px de espaço; ↑ ↓ ✕ têm 40px | 2.5.5 (AAA em 2.1; Android recomenda 48dp) | Minhas cartas, Nova partida | Mínimo de 44px de altura e 8px de espaço |
| Detalhe | Foco invisível no "Importar" (input escondido) | 2.4.7 | `theme.css:494` | `.backup__importar:focus-within { outline: … }` |
| Detalhe | O anel magenta permanente do tile esconde o contorno de foco | 2.4.7 | `theme.css:207` | Contorno de foco de outra cor ou mais grosso |
| Detalhe | Progresso do assistente não é anunciado (`aria-label` em `<div>` sem papel) | 4.1.2 | `NovaPartida.tsx:325` | `role="progressbar"` com `aria-valuenow`, ou o texto "Passo 3 de 5" |

**Já está certo:** rótulos em todos os campos, `aria-pressed` e `role="switch"` corretos, `prefers-reduced-motion` respeitado, `lang="pt-BR"`, emojis decorativos com `aria-hidden`.

## 7. Plano de correção (mais impacto, menos esforço primeiro)

1. **Ajustes rápidos e seguros (~1h).**
   - Corrigir as 3 cores que falham no contraste e pôr os contornos de 2px.
   - Pedir confirmação em "Encerrar partida".
   - Travar o toque duplo em Avançar → Começar.
   - Criar o "‹ Jogos" na Home.
   - Unificar os nomes ("Nossas cartas", "partida", "Nível") e reescrever os 2 erros.
   - Encurtar o "Jogar de novo".
2. **Tokens (~1h, sem mudar o visual).** Criar a escala de cores, fonte, espaço, raio e sombra, trocar os valores soltos e juntar as regras duplicadas.
3. **Foco e diálogos (~1–2h).** Foco no `<h1>` a cada troca de tela e na carta virada; Placar, Pausa e confirmação com `<dialog>`; botões das cartas com 44px.
4. **Hierarquia e telas (~2h).** Título da barra menor que o passo, abas diferentes dos filtros, "Apagar categoria" no fim do painel, fim de jogo sem festa no 0 × 0, corações atrás dos botões.
5. **Direção estética, "baralho sobre a mesa" (~3–4h).** Cantos de carta no lugar das pílulas, um brilho por tela, ícones SVG próprios, o monte no centro da Partida e a "mesa" no desktop. A fonte manuscrita só entra com aprovação.

As etapas 1 a 3 cabem antes do dia 12. A etapa 5 é a mais bonita, mas também a de maior risco perto da data.

## 8. Mudar o design quebra o projeto?

**Na maior parte, não.** Motivos:

- **Os dados não mudam.** Cartas, categorias, favoritos, partida salva, mensagem especial e data do backup ficam no celular, em chaves que o design não toca. Mudar cor, fonte ou layout não apaga nada.
- **Os 93 testes testam comportamento, não aparência.** Eles procuram botões e textos pelo nome ("Sortear", "Cumpriu") e conferem o que acontece. Mudar CSS não quebra nenhum.
- **O que pode quebrar teste é mudar texto.** Trocar "Novo jogo" por "Nova partida" faz o teste que procura "Novo jogo" falhar. Isso é esperado: o teste é atualizado junto, no mesmo commit.
- **Cada etapa vira um commit separado**, com os testes passando, o `tsc` limpo e conferência no navegador em 390px. Se algo ficar ruim, dá para voltar só aquela etapa com o git.
- **No celular**, a versão nova chega pelo service worker: em geral, na segunda vez que o app é aberto depois do deploy.

**Onde há risco real:**

- **Etapa 3 (foco e diálogos)** e **etapa 5 (monte na Partida e ícones)** mexem no HTML das telas, não só no CSS. Por isso vêm com testes novos e conferência da partida inteira no navegador.
- **Perto do dia 12**, cada mudança tem menos tempo para ser testada no celular de verdade. O ideal é terminar até o dia 10 e só jogar uma partida de teste no dia 11.
