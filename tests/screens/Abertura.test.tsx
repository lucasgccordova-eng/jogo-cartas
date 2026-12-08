import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { useJogo } from '../../src/store/jogo';

beforeEach(() => {
  localStorage.clear();
  useJogo.setState(useJogo.getInitialState(), true);
});

test('o app abre na tela 12/12', () => {
  expect(useJogo.getInitialState().tela).toBe('abertura');
  render(<App />);
  expect(screen.getByText('12/12')).toBeInTheDocument();
});

test('12/12 → Jogar → Jogo de cartas → abre o jogo de cartas', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Jogar' }));
  expect(useJogo.getState().tela).toBe('jogos');

  fireEvent.click(screen.getByRole('button', { name: /Jogo de cartas/ }));
  expect(useJogo.getState().tela).toBe('home');
  expect(screen.getByRole('button', { name: 'Nova partida' })).toBeInTheDocument();
});

test('ao trocar de tela, o foco vai para o título da tela nova', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Jogar' }));
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Escolha o jogo' }));
});
