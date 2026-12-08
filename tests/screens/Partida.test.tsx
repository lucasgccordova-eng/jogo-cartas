import { beforeEach, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Partida from '../../src/screens/Partida';
import PasseCelular from '../../src/screens/PasseCelular';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { avancarVez, iniciarPartida, participanteDaVez } from '../../src/engine/partida';
import { CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Carta, ConfigPartida } from '../../src/types';

const cartas: Carta[] = [
  { id: 'd1', categoriaId: 'cat-desafios', texto: 'Desafio um', intensidade: 'leve', pontos: 1, ativa: true },
  { id: 'd2', categoriaId: 'cat-desafios', texto: 'Desafio dois', intensidade: 'picante', pontos: 3, ativa: true },
];

function config(extra: Partial<ConfigPartida> = {}): ConfigPartida {
  return {
    participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }],
    ordem: 'manual', rodadas: 2, categoriasAtivas: ['cat-desafios'], intensidades: ['leve', 'ousado', 'picante'],
    porVez: { tipo: 'aleatorio', quantidade: 2 }, revelacao: 'individual',
    repetirMesmaPessoa: true, repetirEntrePessoas: true,
    sortearNovamente: { ativo: false, limitePorVez: 0 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
    ...extra,
  };
}

function comecar(extra: Partial<ConfigPartida> = {}) {
  useJogo.setState({ partida: iniciarPartida(config(extra)), tela: 'partida' });
}

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas });
  useJogo.setState(useJogo.getInitialState(), true);
});

test('tocar Sortear duas vezes rápido sorteia uma vez só', () => {
  comecar();
  const original = useJogo.getState().sortear;
  let chamadas = 0;
  useJogo.setState({ sortear: () => { chamadas++; return original(); } });

  render(<Partida />);
  const botao = screen.getByRole('button', { name: 'Sortear' });
  fireEvent.click(botao);
  fireEvent.click(botao);
  expect(chamadas).toBe(1);
  expect(useJogo.getState().partida!.cartasDaVez).toHaveLength(2);
});

test('segundo toque rápido no mesmo lugar não pula a vez (Próxima vez trava um instante)', () => {
  vi.useFakeTimers();
  try {
    comecar();
    render(<Partida />);
    fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
    const proxima = screen.getByRole('button', { name: 'Próxima vez' });
    fireEvent.click(proxima); // o dedo ainda está no mesmo lugar
    expect(participanteDaVez(useJogo.getState().partida!)).toBe('a');
    expect(useJogo.getState().partida!.cartasDaVez).toHaveLength(2);

    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(screen.getByRole('button', { name: 'Próxima vez' }));
    expect(participanteDaVez(useJogo.getState().partida!)).toBe('b');
  } finally {
    vi.useRealTimers();
  }
});

test('modo individual: cartas aparecem viradas e viram ao tocar', () => {
  comecar();
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  const viradas = screen.getAllByRole('button', { name: 'Virar carta' });
  expect(viradas).toHaveLength(2);
  expect(screen.queryByText('Desafio um')).toBeNull();
  expect(screen.queryByText('Desafio dois')).toBeNull();

  fireEvent.click(viradas[0]);
  expect(screen.getAllByRole('button', { name: 'Virar carta' })).toHaveLength(1);
  const primeira = useJogo.getState().partida!.cartasDaVez[0].carta.texto;
  expect(screen.getByText(primeira)).toBeInTheDocument();
});

test('pausar esconde as cartas; continuar mostra as mesmas', () => {
  comecar({ revelacao: 'lote' });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  expect(screen.getByText('Desafio um')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  expect(screen.queryByText('Desafio um')).toBeNull();
  expect(screen.queryByText('Desafio dois')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.getByText('Desafio um')).toBeInTheDocument();
  expect(screen.getByText('Desafio dois')).toBeInTheDocument();
});

test('faltando cartas, aparece um aviso', () => {
  comecar({ porVez: { tipo: 'receita', receita: { 'cat-desafios': 3 } }, revelacao: 'lote' });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  expect(screen.getByText(/Acabaram as cartas de Desafios/)).toBeInTheDocument();
});

test('monte vazio mostra Permitir repetição e Encerrar', () => {
  comecar({ repetirMesmaPessoa: false, repetirEntrePessoas: false });
  useConteudo.setState({ cartas: [] });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  expect(screen.getByRole('button', { name: 'Permitir repetição' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Encerrar partida' })).toBeInTheDocument();
});

test('última vez da última rodada leva para a tela de fim', () => {
  let p = iniciarPartida(config({ rodadas: 1 }));
  p = avancarVez(p); // vez do último jogador da única rodada
  useJogo.setState({ partida: p, tela: 'partida' });
  vi.useFakeTimers();
  try {
    render(<Partida />);
    fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(screen.getByRole('button', { name: 'Próxima vez' }));
    expect(useJogo.getState().tela).toBe('fim');
  } finally {
    vi.useRealTimers();
  }
});

test('a tela de passe mostra o nome da vez e nunca mostra cartas', () => {
  comecar({ revelacao: 'lote' });
  useJogo.getState().sortear();
  render(<PasseCelular />);
  expect(screen.getByText(/Passe o celular para Lucas/)).toBeInTheDocument();
  expect(screen.queryByText('Desafio um')).toBeNull();
  expect(screen.queryByText('Desafio dois')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Sou eu' }));
  expect(useJogo.getState().tela).toBe('partida');
});

/** Simula um chacoalho: dois picos fortes separados por uma amostra fraca. */
function chacoalhar() {
  const evento = (x: number) => Object.assign(new Event('devicemotion'), {
    acceleration: { x, y: 0, z: 0 }, accelerationIncludingGravity: null,
  });
  act(() => {
    window.dispatchEvent(evento(25));
    window.dispatchEvent(evento(0));
    window.dispatchEvent(evento(25));
  });
}

test('chacoalhar sorteia; pausada ou com cartas na mesa, chacoalhar é ignorado', () => {
  Object.assign(window, { DeviceMotionEvent: class {} });
  try {
    comecar({ revelacao: 'lote' });
    useJogo.getState().pausar();
    const { rerender } = render(<Partida />);
    chacoalhar();
    expect(useJogo.getState().partida!.cartasDaVez).toHaveLength(0); // pausada: nada

    act(() => useJogo.getState().continuar());
    rerender(<Partida />);
    chacoalhar();
    const sorteadas = useJogo.getState().partida!.cartasDaVez;
    expect(sorteadas).toHaveLength(2); // rodando e sem cartas: sorteia

    chacoalhar();
    expect(useJogo.getState().partida!.cartasDaVez).toBe(sorteadas); // já tem cartas: nada muda
  } finally {
    delete (window as { DeviceMotionEvent?: unknown }).DeviceMotionEvent;
  }
});

test('virar a carta leva o foco para o texto dela', () => {
  comecar({ porVez: { tipo: 'aleatorio', quantidade: 1 } });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  fireEvent.click(screen.getByRole('button', { name: 'Virar carta' }));
  expect(document.activeElement?.textContent).toMatch(/^Desafio (um|dois)$/);
});

test('a pausa recebe o foco no Continuar', () => {
  comecar();
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Continuar' }));
});

test('a carta revelada mostra os nomes no lugar de {eu} e {outro}', () => {
  useConteudo.setState({ cartas: [{ ...cartas[0], texto: '{eu} faz cafuné em {outro}' }] });
  comecar({ porVez: { tipo: 'aleatorio', quantidade: 1 } });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  fireEvent.click(screen.getByRole('button', { name: 'Virar carta' }));
  expect(screen.getByText('Lucas faz cafuné em Amor')).toBeInTheDocument();
});
