import { beforeEach, expect, test } from 'vitest';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { ConfigPartida } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }],
  ordem: 'manual',
  rodadas: 2,
  categoriasAtivas: ['cat-desafios'],
  intensidades: ['leve', 'ousado', 'picante'],
  porVez: { tipo: 'aleatorio', quantidade: 2 },
  revelacao: 'lote',
  repetirMesmaPessoa: true,
  repetirEntrePessoas: true,
  sortearNovamente: { ativo: true, limitePorVez: 1 },
  pontuacao: { ativa: true, aoRecusar: 'nada' },
};

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
  useJogo.setState(useJogo.getInitialState(), true);
});

test('partida salva no localStorage é restaurada como pausada, com as mesmas cartasDaVez', async () => {
  useJogo.getState().iniciar(config);
  useJogo.getState().sortear();
  const antes = useJogo.getState().partida!;
  expect(antes.status).toBe('jogando');
  expect(antes.cartasDaVez).toHaveLength(2);

  // simula fechar e reabrir o app: zera a memória e reidrata do localStorage
  const salvo = localStorage.getItem('jogo');
  expect(salvo).not.toBeNull();
  useJogo.setState(useJogo.getInitialState(), true); // (isso também regrava o storage)
  localStorage.setItem('jogo', salvo!);
  await useJogo.persist.rehydrate();

  const depois = useJogo.getState().partida!;
  expect(depois.status).toBe('pausada');
  expect(depois.cartasDaVez).toEqual(antes.cartasDaVez);
  expect(useJogo.getState().tela).toBe('abertura');
});

test('apagar uma carta não altera a cópia dela em partida.cartasDaVez', () => {
  useJogo.getState().iniciar(config);
  useJogo.getState().sortear();
  const copia = useJogo.getState().partida!.cartasDaVez[0].carta;

  useConteudo.getState().apagarCarta(copia.id);
  expect(useConteudo.getState().cartas.some(c => c.id === copia.id)).toBe(false);
  expect(useJogo.getState().partida!.cartasDaVez[0].carta).toEqual(copia);
});

test('o textoFinal sobrevive a fechar e reabrir o app', async () => {
  useConteudo.setState({ cartas: [{ ...CARTAS_EXEMPLO[0], categoriaId: 'cat-desafios', texto: '{outro} escolhe' }] });
  useJogo.getState().iniciar({ ...config, porVez: { tipo: 'aleatorio', quantidade: 1 } });
  useJogo.getState().sortear();
  const salvo = localStorage.getItem('jogo')!;
  useJogo.setState(useJogo.getInitialState(), true);
  localStorage.setItem('jogo', salvo);
  await useJogo.persist.rehydrate();
  expect(useJogo.getState().partida!.cartasDaVez[0].textoFinal).toBe('B escolhe');
});

test('partida salva na versão 1 (sem textoFinal) é migrada sem perder nada', async () => {
  useJogo.getState().iniciar(config);
  useJogo.getState().sortear();
  const atual = JSON.parse(localStorage.getItem('jogo')!);
  const partidaV1 = {
    ...atual.state.partida,
    cartasDaVez: atual.state.partida.cartasDaVez.map(({ carta, revelada }: { carta: unknown; revelada: boolean }) => ({ carta, revelada })),
  };
  const v1 = { version: 1, state: { ...atual.state, partida: partidaV1 } };

  useJogo.setState(useJogo.getInitialState(), true);
  localStorage.setItem('jogo', JSON.stringify(v1));
  await useJogo.persist.rehydrate();

  const p = useJogo.getState().partida!;
  expect(p.status).toBe('pausada');
  expect(p.cartasDaVez).toHaveLength(2);
  p.cartasDaVez.forEach(x => expect(x.textoFinal).toBe(x.carta.texto));
  expect(useJogo.getState().ultimaConfig).toEqual(config);
});

test('partida salva na versão 2 (histórico só com ids) é migrada com o histórico completo', async () => {
  useJogo.getState().iniciar(config);
  const atual = JSON.parse(localStorage.getItem('jogo')!);
  const carta = CARTAS_EXEMPLO[0];
  const partida = { ...atual.state.partida, historico: [{ participanteId: 'a', cartaId: carta.id, resultado: 'cumpriu' }] };
  useJogo.setState(useJogo.getInitialState(), true);
  localStorage.setItem('jogo', JSON.stringify({ version: 2, state: { ...atual.state, partida } }));
  await useJogo.persist.rehydrate();

  expect(useJogo.getState().partida!.historico[0]).toMatchObject({
    participanteId: 'a', cartaId: carta.id, resultado: 'cumpriu', rodada: 1, nome: 'A', textoFinal: carta.texto,
  });
});
