import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../src/lib/sons', () => ({ tocarSom: vi.fn(), prepararAudio: vi.fn(), reiniciarAudio: vi.fn() }));

import { prepararAudio, tocarSom } from '../../src/lib/sons';
import Configuracoes from '../../src/screens/Configuracoes';
import Home from '../../src/screens/Home';
import Partida from '../../src/screens/Partida';
import FimDeJogo from '../../src/screens/FimDeJogo';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { usePreferencias } from '../../src/store/preferencias';
import { iniciarPartida } from '../../src/engine/partida';
import { CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { ConfigPartida } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }],
  ordem: 'manual', rodadas: 2, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'individual',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 0 }, pontuacao: { ativa: true, aoRecusar: 'prenda' },
};

beforeEach(() => {
  vi.mocked(tocarSom).mockClear();
  vi.mocked(prepararAudio).mockClear();
  localStorage.clear();
  usePreferencias.setState(usePreferencias.getInitialState(), true);
  useConteudo.setState({
    categorias: CATEGORIAS_PADRAO,
    cartas: [{ id: 'd', categoriaId: 'cat-desafios', texto: 'Pule', intensidade: 'leve', pontos: 1, ativa: true, tempoSegundos: 15 }],
  });
  useJogo.setState({ ...useJogo.getInitialState(), partida: iniciarPartida(config), tela: 'partida' }, true);
});
afterEach(() => vi.useRealTimers());

test('a Home tem a engrenagem de Configurações', () => {
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Configurações' }));
  expect(useJogo.getState().tela).toBe('config');
});

test('Configurações: Sons começa desligado; ligar salva, prepara o áudio e toca um exemplo', () => {
  render(<Configuracoes />);
  const chave = screen.getByRole('switch', { name: 'Sons' });
  expect(chave).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByLabelText('Volume')).toBeDisabled();

  fireEvent.click(chave);
  expect(usePreferencias.getState().sons).toBe(true);
  expect(prepararAudio).toHaveBeenCalled();
  expect(tocarSom).toHaveBeenCalledWith('virar');

  fireEvent.change(screen.getByLabelText('Volume'), { target: { value: '30' } });
  expect(usePreferencias.getState().volume).toBe(0.3);
});

test('na partida: sortear embaralha, virar faz plim, recusar com prenda toca a prenda', () => {
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  expect(tocarSom).toHaveBeenLastCalledWith('embaralhar');
  fireEvent.click(screen.getByRole('button', { name: 'Virar carta' }));
  expect(tocarSom).toHaveBeenLastCalledWith('virar');
  fireEvent.click(screen.getByRole('button', { name: /Recusou/ }));
  expect(tocarSom).toHaveBeenLastCalledWith('prenda');
});

test('o fim do cronômetro toca o som do cronômetro', () => {
  vi.useFakeTimers();
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
  fireEvent.click(screen.getByRole('button', { name: 'Virar carta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
  act(() => { vi.advanceTimersByTime(15_500); });
  expect(tocarSom).toHaveBeenLastCalledWith('cronometro');
});

test('o fim de jogo com cartas jogadas comemora; sem cartas, não', () => {
  const p = iniciarPartida(config);
  useJogo.setState({ partida: { ...p, status: 'terminada', placar: { a: 0, b: 0 } }, tela: 'fim' });
  const { unmount } = render(<FimDeJogo />);
  expect(tocarSom).not.toHaveBeenCalledWith('vitoria');
  unmount();
  useJogo.setState({ partida: { ...p, status: 'terminada', placar: { a: 2, b: 0 } } });
  render(<FimDeJogo />);
  expect(tocarSom).toHaveBeenCalledWith('vitoria');
});
