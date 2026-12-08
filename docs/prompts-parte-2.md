# Prompts parte 2: novidades e Play Store

**Quando usar:** depois do aniversário, com os prompts da parte 1 concluídos, **incluindo o 11 (Favoritos) e o 12 (Backup em JSON)**. O prompt dos temas prontos depende do backup.

**Como usar:** igual à parte 1. Use o Claude Code com a pasta do projeto aberta, uma conversa nova por prompt, na ordem, e só avance quando os testes passarem e você conferir no celular.

**Ordem recomendada:** primeiro as novidades (prompts 13 a 19), depois a Play Store (prompts 20 a 22). Assim a versão que vai para a loja já sai completa. Lembre que durante os 14 dias de teste fechado não é bom ficar mandando versões novas.

---

## Prompt 13: Atualizar o design e o plano (rode primeiro)

```
Vamos adicionar 6 novidades ao jogo. Antes de codar, leia docs/design.md, docs/plano.md e o código atual.

Novidades:
4. {outro} e {eu} nas cartas
5. Cronômetro nos desafios
6. Memórias da noite
7. Editar categoria e escolher a cor
8. Temas prontos para importar
9. Sons opcionais

Os detalhes de cada uma estão nos prompts que vou te mandar depois. Por enquanto:
1. Acrescente uma seção "14. Novidades pós-aniversário" no docs/design.md, com uma linha por novidade.
2. Me diga quais tipos (src/types.ts) e quais partes do motor vão precisar mudar no total, para não quebrarmos nada.
3. Confira se a persistência precisa de migração (version: 1 → 2) para quem já tem cartas e partidas salvas no celular. Se precisar, me proponha como fazer SEM apagar os dados de ninguém.

Não escreva código de produção ainda. Faça o commit só da documentação.
```

---

## Prompt 14: Nome do outro na carta ({outro} e {eu})

```
Implemente: o texto de uma carta pode ter {outro} e {eu}.

Regras:
- {eu} vira o nome de quem está jogando a vez.
- {outro} vira o nome de outra pessoa. Com 2 participantes, é sempre o outro. Com 3 ou mais, sorteia uma pessoa diferente de quem está jogando.
- A troca acontece NA HORA DO SORTEIO e fica gravada na cópia da carta em cartasDaVez (campo textoFinal). O nome não pode mudar se a tela redesenhar ou se a partida for pausada e retomada.
- Se a carta tiver vários {outro}, todos viram o MESMO nome.
- Marcadores desconhecidos (ex.: {xyz}) ficam como estão.
- No editor de cartas, mostre uma dica: "Use {outro} para o nome de outra pessoa e {eu} para quem está jogando", e uma prévia com nomes de exemplo.

Função pura em src/engine/marcadores.ts:
preencherMarcadores(texto: string, participanteId: string, participantes: Participante[], rng?: Rng): string

Testes primeiro (tests/engine/marcadores.test.ts):
- 2 participantes: {outro} vira o outro nome
- 3 participantes: {outro} nunca é quem está jogando (rode com vários rng)
- vários {outro} no mesmo texto viram o mesmo nome
- {eu} vira o nome da vez
- texto sem marcadores fica igual; {xyz} fica igual
- depois de pausar e continuar, o textoFinal continua o mesmo

Ajuste o motor e a CartaView para mostrar textoFinal. Rode todos os testes e faça o commit "feat: marcadores {outro} e {eu}".
```

---

## Prompt 15: Cronômetro nos desafios

```
Implemente o cronômetro opcional por carta.

Regras:
- Carta ganha o campo opcional tempoSegundos?: number. No editor, um seletor: "Sem tempo", 15 s, 30 s, 60 s, 2 min ou personalizado.
- Na partida, a carta revelada com tempo mostra "⏱ 30 s" e um botão "Iniciar". Depois de iniciar: contagem regressiva grande, botão de pausar o cronômetro e botão de zerar.
- Nos últimos 5 segundos o número pulsa em magenta.
- No fim: vibrar([200,100,200,100,400]) e uma animação. Se os sons estiverem ligados (Prompt 19), toca um som; deixe um ponto de chamada pronto para isso.
- Pausar a partida PAUSA o cronômetro. Continuar NÃO retoma sozinho: a pessoa toca de novo.
- Use o horário real (Date.now) para calcular o tempo, não setInterval somando segundos, para não atrasar quando o celular fica lento.
- O cronômetro não precisa sobreviver ao fechamento do app (reabriu, volta para "Iniciar").

Lógica pura em src/lib/cronometro.ts:
criarCronometro(duracaoMs: number): { iniciar(agora): void; pausar(agora): void; zerar(): void; restanteMs(agora): number; terminou(agora): boolean }

Testes primeiro: conta certo com tempos simulados; pausar congela o restante; zerar volta ao total; terminou só é true uma vez que o restante chega a 0; restante nunca fica negativo.

Hook useCronometro na interface. Rode todos os testes e faça o commit "feat: cronômetro nos desafios".
```

---

## Prompt 16: Memórias da noite

```
Implemente "Memórias da noite".

Regras:
- O histórico da partida precisa guardar, para cada carta: rodada, nome de quem jogou, categoria (nome + emoji), textoFinal e resultado (cumpriu, recusou ou sem resposta). Hoje ele guarda só ids. Ajuste com cuidado e faça a migração se precisar (veja o que combinamos no Prompt 13).
- Na tela de Fim de Jogo: botão "Ver memórias da noite". A lista vem agrupada por rodada, com ✅/❌, e no topo a data, os participantes e o placar (se teve pontuação).
- Botões:
  • "Compartilhar": Web Share API com o texto formatado. Se não estiver disponível, copia para a área de transferência e mostra "Copiado!".
  • "Guardar": salva em uma lista de memórias no celular.
- Na Home, um item "Memórias" abre a lista de noites guardadas (data + participantes). Cada uma pode ser aberta, compartilhada ou apagada (com confirmação).
- Guarde no máximo 50 noites. Se passar disso, avise e não apague nada sozinho.

Funções puras em src/lib/memorias.ts:
- montarMemoria(estado: EstadoPartida): Memoria
- memoriaParaTexto(m: Memoria): string (texto bonito para WhatsApp, com emojis e quebras de linha)

Testes primeiro: a memória tem todas as cartas na ordem; textoFinal com nomes preenchidos; carta sem resposta aparece como "—"; sem pontuação o placar não aparece no texto; o texto gerado bate com um exemplo fixo (snapshot).

Rode todos os testes e faça o commit "feat: memórias da noite".
```

---

## Prompt 17: Editar categoria e escolher a cor

```
Implemente a edição completa de categorias.

Regras:
- Em "Minhas cartas", cada categoria ganha um botão de editar que abre um formulário com nome, emoji e cor.
- Cor: uma paleta de 10 cores prontas que combinam com o tema roxo (lilás, lavanda, magenta, rosa, vinho, ametista, coral, azul-noite, menta, dourado) e um "Personalizada" com <input type="color">.
- Prévia ao vivo de uma carta com a categoria editada.
- Botão "Nova categoria" com o mesmo formulário.
- A cor da categoria aparece na faixa/selo da carta (CartaView), em Minhas Cartas e no assistente. A cor da INTENSIDADE (leve, ousado, picante) continua no brilho/borda da carta: não misture as duas.
- Garanta que o texto sobre a cor continue legível: calcule o contraste e use texto claro ou escuro automaticamente.
- Nome vazio ou repetido não pode ser salvo (mostre a mensagem).
- Apagar categoria continua pedindo confirmação e diz quantas cartas serão apagadas junto.

Função pura em src/lib/cores.ts: corDoTexto(fundoHex: string): '#ffffff' | '#1a0f24' (contraste WCAG).

Testes primeiro: corDoTexto para fundos claros e escuros; editar o nome reflete nas cartas daquela categoria; nome vazio e nome repetido são bloqueados; a cor personalizada é salva.

Rode todos os testes e faça o commit "feat: editar categoria e cor".
```

---

## Prompt 18: Temas prontos para importar

```
Implemente temas prontos para importar, usando o formato de backup JSON da Tarefa 12.

Regras:
- Crie 3 temas em src/data/temas/: natal.json, viagem.json e festa-com-amigos.json. Cada um tem nome, emoji, descrição curta, categorias próprias e 20 a 30 cartas.
  • Natal: clima romântico e divertido de fim de ano, leve e ousado.
  • Viagem: perguntas sobre sonhos, lugares e memórias, desafios para fazer na viagem; leve e ousado.
  • Festa com amigos: para grupo, com competição e surpresas, usando {outro} e {eu}. SÓ leve e ousado, nada picante, porque é para grupo.
  Escreva as cartas em português, criativas e variadas, sem repetir a mesma ideia.
- Nova tela "Temas" (acesso pela Home e por Minhas Cartas): lista os temas prontos com emoji, nome, descrição e número de cartas, mais "Importar de arquivo" para um JSON do celular.
- Ao importar, perguntar:
  • "Adicionar às minhas cartas": junta, gerando ids novos para não bater com os existentes. Se já existir categoria com o mesmo nome, pergunte se junta nela ou cria outra.
  • "Substituir tudo": confirmação forte ("isso apaga suas cartas atuais"), e sugira baixar o backup antes.
- Um tema já importado aparece como "Já importado" (guarde o id do tema), mas pode ser importado de novo.

Funções puras em src/lib/temas.ts:
- mesclarConteudo(atual, tema, opcoes: { juntarCategoriasMesmoNome: boolean }): { categorias: Categoria[]; cartas: Carta[] }

Testes primeiro: os 3 JSON passam na validação do importarConteudo(); nenhum tema de grupo tem carta picante; mesclar gera ids únicos; juntar categorias com o mesmo nome funciona; substituir troca tudo; importar duas vezes não quebra nada.

Rode todos os testes e faça o commit "feat: temas prontos".
```

---

## Prompt 19: Sons opcionais

```
Implemente sons opcionais.

Regras:
- Crie uma tela "Configurações" (ícone de engrenagem na Home) com a chave "Sons" (DESLIGADA por padrão) e um controle de volume. É a mesma tela onde no futuro entram outras preferências.
- Sons: virar carta, chacoalhar/embaralhar, fim do cronômetro (Prompt 15), "paga prenda" e comemoração no fim do jogo.
- Gere os sons com Web Audio API no código (osciladores e envelopes), sem baixar arquivos de áudio. Assim não há problema de direitos autorais e o app continua leve e offline. Estilo fofinho: notas suaves e curtas, um "plim" para virar, um arpejo alegre para a comemoração.
- O AudioContext só pode ser criado depois de um toque do usuário (regra do navegador). Crie na primeira interação.
- Com "Sons" desligado, nenhum AudioContext é criado.
- Uma função só para tocar: tocarSom(nome: 'virar' | 'embaralhar' | 'cronometro' | 'prenda' | 'vitoria'): void, que não faz nada se estiver desligado.

Testes primeiro: com sons desligados, tocarSom não cria AudioContext (use mock); com sons ligados, cria uma vez só e reaproveita; a preferência persiste.

Ligue os sons nos lugares certos. Rode todos os testes e faça o commit "feat: sons opcionais".
```

---

## PLAY STORE

### Prompt 20: Preparar o app para a loja

```
Quero publicar este PWA na Google Play usando Trusted Web Activity (PWABuilder ou Bubblewrap). Prepare o app.

1. Confira se o manifest tem tudo o que o PWABuilder exige: name, short_name, description, id, start_url, scope, display standalone, orientation, theme_color, background_color, ícones 192 e 512 com "purpose": "any" e ícone separado "maskable", screenshots e categories. Complete o que faltar.
2. Ícone maskable: gere uma versão com margem de segurança para não cortar no Android.
3. O app não pode dar erro 404 nem ficar em branco offline em nenhuma rota. Confira o service worker e a configuração do Netlify (redirect de SPA em netlify.toml).
4. Crie a página /privacidade (rota pública) com uma política de privacidade simples e verdadeira: o app não coleta dados, não tem login nem anúncios, tudo fica salvo só no celular, e o compartilhamento das memórias é feito pelo próprio usuário. Use o meu nome (Lucas) como responsável e deixe um campo de e-mail de contato para eu preencher.
5. Cartas que vêm de fábrica (seed e temas prontos): revise e garanta que NADA seja sexualmente explícito, por causa da política do Google Play. Picante pode ser sugestivo e romântico, nunca explícito. Me mostre a lista do que você mudou.
6. Na primeira vez que abrir, mostre um aviso "Este jogo é para maiores de 18 anos" com "Tenho 18 anos ou mais".
7. Rode o Lighthouse (aba PWA/instalabilidade) no build de produção e me mostre o resultado.

Testes para o que for lógica (aviso de idade aparece só uma vez etc.). Commit "chore: preparar para play store".
```

### Prompt 21: Gerar o app Android

```
Me guie, passo a passo e no Windows, para gerar o pacote Android do meu PWA, que já está publicado em [COLE AQUI A URL DO NETLIFY].

Quero usar o PWABuilder (site pwabuilder.com), que é o caminho mais simples. Explique:
1. Como gerar o pacote Android ("Google Play") e quais opções escolher: package id (sugira um como com.lucas.jogodecartas), nome, versão, cor da barra, splash e se é para usar "fallback" para WebView.
2. O que vem no .zip e para que serve cada arquivo (.aab, .apk, chave de assinatura .keystore, assetlinks.json, signing-key-info.txt).
3. ⚠️ Onde guardar a chave de assinatura e a senha com segurança. Se eu perder, não consigo mais atualizar o app. Me lembre de fazer backup.
4. Depois coloque o assetlinks.json em public/.well-known/assetlinks.json no projeto, confira se o Netlify serve esse arquivo com Content-Type application/json, faça o deploy e me dê o link para eu conferir no navegador.
5. Como instalar o .apk no meu Android para testar ANTES de subir na loja, e como saber se o assetlinks está funcionando (sem a barra de endereço do navegador aparecendo no topo).

Se usar o Play App Signing (recomendado), me avise que vou precisar adicionar no assetlinks.json também o SHA-256 da chave do Google, que aparece no Play Console depois do primeiro upload.

Commit "chore: assetlinks para TWA".
```

### Prompt 22: Página na loja e teste fechado

```
Me ajude a montar tudo o que o Play Console pede para o meu app de jogo de cartas para casais e amigos.

1. Textos da página da loja em português:
   - Título (até 30 caracteres): me dê 5 opções
   - Descrição curta (até 80 caracteres): 3 opções
   - Descrição completa (até 4000): uma versão vendedora, honesta e sem nada explícito, destacando as cartas personalizáveis, os sorteios, a pontuação, o chacoalhar, as memórias e os temas.
2. Lista das capturas de tela que eu devo tirar (quais telas, em que ordem) e o tamanho exigido. Também o "gráfico de destaque" (1024x500): me descreva uma arte no visual roxo do app.
3. Como responder o questionário de classificação de conteúdo (IARC) de forma honesta para este app, e qual classificação esperar.
4. Como preencher a "Segurança dos dados" (o app não coleta nada) e o público-alvo (adultos, 18+).
5. Passo a passo do TESTE FECHADO: criar a faixa, subir o .aab, criar a lista de e-mails dos testadores, mandar o link de inscrição. Uma mensagem pronta para eu mandar aos amigos explicando como entrar no teste e pedindo para ficarem inscritos por 14 dias.
6. Um checklist com as datas: dia em que começo o teste, dia em que posso pedir acesso de produção e o que responder nas perguntas que o Google faz ao final do teste.
```
