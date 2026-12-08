import { expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Pausa from '../../src/screens/Pausa';

function montar() {
  const acoes = { onContinuar: vi.fn(), onSair: vi.fn(), onEncerrar: vi.fn() };
  render(<Pausa {...acoes} />);
  return acoes;
}

test('Encerrar partida pede confirmação antes de encerrar', () => {
  const { onEncerrar } = montar();
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar partida' }));
  expect(onEncerrar).not.toHaveBeenCalled();
  expect(screen.getByText('Encerrar e ver o resultado?')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Sim, encerrar' }));
  expect(onEncerrar).toHaveBeenCalledOnce();
});

test('Não, continuar jogando desfaz a confirmação', () => {
  const { onEncerrar } = montar();
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar partida' }));
  fireEvent.click(screen.getByRole('button', { name: 'Não, continuar jogando' }));
  expect(onEncerrar).not.toHaveBeenCalled();
  expect(screen.queryByText('Encerrar e ver o resultado?')).toBeNull();
  expect(screen.getByRole('button', { name: 'Encerrar partida' })).toBeInTheDocument();
});
