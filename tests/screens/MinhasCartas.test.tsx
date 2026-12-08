import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import MinhasCartas from '../../src/screens/MinhasCartas';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
});

test('criar uma carta na categoria Desafios faz ela aparecer na lista dessa categoria', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('tab', { name: /Desafios/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }));
  fireEvent.change(screen.getByLabelText('Texto da carta'), { target: { value: 'Cantar uma música pra mim' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar carta' }));

  expect(screen.getByText('Cantar uma música pra mim')).toBeInTheDocument();
  const salva = useConteudo.getState().cartas.find(c => c.texto === 'Cantar uma música pra mim');
  expect(salva?.categoriaId).toBe('cat-desafios');
});

test('desativar categoria a mostra esmaecida', () => {
  render(<MinhasCartas />);
  const aba = screen.getByRole('tab', { name: /Desafios/ });
  fireEvent.click(aba);
  expect(aba).not.toHaveClass('esmaecida');
  fireEvent.click(screen.getByRole('switch', { name: 'Categoria ativa' }));
  expect(screen.getByRole('tab', { name: /Desafios/ })).toHaveClass('esmaecida');
});
