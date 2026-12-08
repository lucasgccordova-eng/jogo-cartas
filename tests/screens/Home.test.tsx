import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Home from '../../src/screens/Home';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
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
  expect(screen.getByRole('button', { name: 'Nova partida' })).toBeInTheDocument();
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

test('‹ Jogos volta para a escolha do jogo', () => {
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para a escolha do jogo' }));
  expect(useJogo.getState().tela).toBe('jogos');
});

test('a Home lembra do backup quando faz 7 dias ou mais', () => {
  const oitoDias = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
  useConteudo.setState({ ultimoBackup: oitoDias });
  const { unmount } = render(<Home />);
  expect(screen.getByText(/Seu último backup foi há 8 dias/)).toBeInTheDocument();
  unmount();

  useConteudo.setState({ ultimoBackup: new Date().toISOString() });
  render(<Home />);
  expect(screen.queryByText(/último backup/)).toBeNull();
});
