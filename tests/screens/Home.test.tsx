import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Home from '../../src/screens/Home';
import { useJogo } from '../../src/store/jogo';
import { iniciarPartida, encerrar, pausar } from '../../src/engine/partida';
import type { ConfigPartida } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }],
  ordem: 'manual', rodadas: null, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'individual',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 0 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
};

beforeEach(() => {
  localStorage.clear();
  useJogo.setState(useJogo.getInitialState(), true);
});

test('sem partida salva, a Home não mostra Continuar partida', () => {
  render(<Home />);
  expect(screen.getByRole('button', { name: /Novo jogo/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Continuar partida/ })).toBeNull();
});

test('Continuar partida aparece só com partida não terminada', () => {
  useJogo.setState({ partida: pausar(iniciarPartida(config)) });
  const { unmount } = render(<Home />);
  expect(screen.getByRole('button', { name: /Continuar partida/ })).toBeInTheDocument();
  unmount();

  useJogo.setState({ partida: encerrar(iniciarPartida(config)) });
  render(<Home />);
  expect(screen.queryByRole('button', { name: /Continuar partida/ })).toBeNull();
});

test('a Home lista os favoritos e tocar em um abre a nova partida', () => {
  useJogo.getState().salvarFavorito('Noite picante', config);
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Noite picante' }));
  expect(useJogo.getState().tela).toBe('nova');
});
