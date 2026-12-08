import { beforeEach, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import FimDeJogo from '../../src/screens/FimDeJogo';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { encerrar, iniciarPartida } from '../../src/engine/partida';
import type { ConfigPartida } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }],
  ordem: 'manual', rodadas: 1, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 1 }, pontuacao: { ativa: true, aoRecusar: 'zero' },
};

beforeEach(() => {
  localStorage.clear();
  useJogo.setState({ ...useJogo.getInitialState(), partida: encerrar(iniciarPartida(config)), tela: 'fim' }, true);
});

test('mostra a mensagem especial na tela de fim de jogo', () => {
  useConteudo.setState({ mensagemFinal: 'Feliz 1 ano, meu amor 💜' });
  render(<FimDeJogo />);
  expect(screen.getByText('Feliz 1 ano, meu amor 💜')).toBeInTheDocument();
});

test('o botão principal é curto: Jogar de novo', () => {
  render(<FimDeJogo />);
  expect(screen.getByRole('button', { name: 'Jogar de novo' })).toBeInTheDocument();
});

test('sem mensagem, não mostra nada a mais', () => {
  useConteudo.setState({ mensagemFinal: '' });
  const { container } = render(<FimDeJogo />);
  expect(container.querySelector('.fim__mensagem')).toBeNull();
});

test('sem nenhuma carta jogada, não comemora: só "Fim de jogo", sem troféu nem festa', () => {
  const { container } = render(<FimDeJogo />); // partida encerrada sem jogar nada
  expect(screen.getByRole('heading', { level: 1, name: 'Fim de jogo' })).toBeInTheDocument();
  expect(screen.queryByText(/venceu|venceram/)).toBeNull();
  expect(container.querySelector('.festa')).toBeNull();
  expect(screen.queryByText('🏆')).toBeNull();
});
