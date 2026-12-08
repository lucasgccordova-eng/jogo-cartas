import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Partida from '../../src/screens/Partida';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { iniciarPartida } from '../../src/engine/partida';
import { CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Carta, ConfigPartida } from '../../src/types';

const comTempo: Carta = {
  id: 't1', categoriaId: 'cat-desafios', texto: 'Dance sem música', intensidade: 'leve', pontos: 1, ativa: true,
  tempoSegundos: 30,
};

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }],
  ordem: 'manual', rodadas: 2, categoriasAtivas: ['cat-desafios'], intensidades: ['leve', 'ousado', 'picante'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 0 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
};

const vibrate = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  vibrate.mockClear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: [comTempo] });
  useJogo.setState(useJogo.getInitialState(), true);
  useJogo.setState({ partida: iniciarPartida(config), tela: 'partida' });
});
afterEach(() => vi.useRealTimers());

function sortearCarta() {
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
}
const passar = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const visor = () => screen.getByRole('timer');

test('carta com tempo mostra a duração e o botão Iniciar', () => {
  sortearCarta();
  expect(screen.getByText('30 s')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
});

test('carta sem tempo não mostra cronômetro', () => {
  useConteudo.setState({ cartas: [{ ...comTempo, tempoSegundos: undefined }] });
  sortearCarta();
  expect(screen.queryByRole('button', { name: 'Iniciar' })).not.toBeInTheDocument();
});

test('depois de iniciar, conta para baixo e no fim vibra', () => {
  sortearCarta();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  passar(10_000);
  expect(visor()).toHaveTextContent('0:20');
  passar(20_000);
  expect(visor()).toHaveTextContent('0:00');
  expect(screen.getByText('Tempo!')).toBeInTheDocument();
  expect(vibrate).toHaveBeenCalledWith([200, 100, 200, 100, 400]);
  expect(vibrate).toHaveBeenCalledTimes(2); // 1 do sorteio + 1 do fim
});

test('nos últimos 5 segundos o visor ganha o destaque de urgência', () => {
  sortearCarta();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  passar(24_000);
  expect(visor()).not.toHaveClass('cronometro__visor--fim');
  passar(1_500);
  expect(visor()).toHaveClass('cronometro__visor--fim');
});

test('pausar o cronômetro congela e zerar volta ao total', () => {
  sortearCarta();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  passar(5_000);
  fireEvent.click(screen.getByRole('button', { name: 'Pausar cronômetro' }));
  passar(10_000);
  expect(visor()).toHaveTextContent('0:25');
  fireEvent.click(screen.getByRole('button', { name: 'Zerar cronômetro' }));
  expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  expect(screen.getByText('30 s')).toBeInTheDocument();
});

test('pausar a partida pausa o cronômetro, e continuar não retoma sozinho', () => {
  sortearCarta();
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  passar(10_000);
  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  passar(60_000);
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  passar(5_000);
  expect(visor()).toHaveTextContent('0:20');
  fireEvent.click(screen.getByRole('button', { name: 'Retomar' }));
  passar(5_000);
  expect(visor()).toHaveTextContent('0:15');
});
