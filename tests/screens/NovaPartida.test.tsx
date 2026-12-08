import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import NovaPartida from '../../src/screens/NovaPartida';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Participante } from '../../src/types';

const A: Participante = { id: 'a', nome: 'Lucas' };
const B: Participante = { id: 'b', nome: 'Amor' };

function comParticipantes(participantes: Participante[]) {
  useJogo.setState({ ultimosParticipantes: participantes });
}

/** Clica "Avançar" até chegar no passo pedido (1 a 5). */
function irParaPasso(passo: number) {
  for (let i = 1; i < passo; i++) fireEvent.click(screen.getByRole('button', { name: 'Avançar' }));
}

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
  useJogo.setState(useJogo.getInitialState(), true);
});

test('com 1 participante, Começar fica desabilitado e mostra a mensagem do validarConfig', () => {
  comParticipantes([A]);
  render(<NovaPartida />);
  irParaPasso(5);
  expect(screen.getByRole('button', { name: 'Começar' })).toBeDisabled();
  expect(screen.getByText('Adicione pelo menos 2 participantes.')).toBeInTheDocument();
});

test('com todas as categorias desligadas, Começar fica desabilitado', () => {
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(2);
  for (const chave of screen.getAllByRole('switch')) {
    if (chave.getAttribute('aria-checked') === 'true') fireEvent.click(chave);
  }
  irParaPasso(4); // do passo 2 até o 5
  expect(screen.getByRole('button', { name: 'Começar' })).toBeDisabled();
  expect(screen.getByText('Escolha pelo menos uma categoria.')).toBeInTheDocument();
});

test('receita mostra um contador por categoria ativa e o total', () => {
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(3);
  fireEvent.click(screen.getByRole('button', { name: 'Receita' }));
  for (const cat of CATEGORIAS_PADRAO) {
    expect(screen.getByRole('group', { name: cat.nome })).toBeInTheDocument();
  }
  expect(screen.getByText('Total: 5 cartas por vez')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Mais Desafios' }));
  expect(screen.getByText('Total: 6 cartas por vez')).toBeInTheDocument();
});

test('Começar com config válida cria partida e vai para a tela passe', () => {
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(5);
  const comecar = screen.getByRole('button', { name: 'Começar' });
  expect(comecar).toBeEnabled();
  fireEvent.click(comecar);
  const { partida, tela } = useJogo.getState();
  expect(tela).toBe('passe');
  expect(partida?.ordemTurnos).toEqual(['a', 'b']);
});
