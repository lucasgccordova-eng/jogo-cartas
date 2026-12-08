import { beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import MinhasCartas from '../../src/screens/MinhasCartas';
import CartaView from '../../src/components/CartaView';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
});

const formulario = () => screen.getByRole('form', { name: /categoria/i });

test('editar o nome da categoria reflete na aba e as cartas continuam nela', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('tab', { name: /Desafios/ }));
  const antes = useConteudo.getState().cartas.filter(c => c.categoriaId === 'cat-desafios').length;
  fireEvent.click(screen.getByRole('button', { name: 'Editar categoria' }));
  const nome = within(formulario()).getByLabelText('Nome da categoria');
  expect(nome).toHaveValue('Desafios');
  fireEvent.change(nome, { target: { value: 'Desafios quentes' } });
  fireEvent.click(within(formulario()).getByRole('button', { name: 'Salvar categoria' }));

  expect(screen.getByRole('tab', { name: /Desafios quentes/ })).toBeInTheDocument();
  const cat = useConteudo.getState().categorias.find(c => c.id === 'cat-desafios');
  expect(cat?.nome).toBe('Desafios quentes');
  expect(useConteudo.getState().cartas.filter(c => c.categoriaId === 'cat-desafios')).toHaveLength(antes);
});

test('nome vazio não é salvo e mostra a mensagem', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Editar categoria' }));
  fireEvent.change(within(formulario()).getByLabelText('Nome da categoria'), { target: { value: '   ' } });
  fireEvent.click(within(formulario()).getByRole('button', { name: 'Salvar categoria' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Dê um nome para a categoria.');
  expect(useConteudo.getState().categorias[0].nome).toBe('Perguntas');
});

test('nome repetido (mesmo com outra caixa) não é salvo e mostra a mensagem', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Nova categoria' }));
  fireEvent.change(within(formulario()).getByLabelText('Nome da categoria'), { target: { value: ' desafios ' } });
  fireEvent.click(within(formulario()).getByRole('button', { name: 'Criar categoria' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Já existe uma categoria com esse nome.');
  expect(useConteudo.getState().categorias).toHaveLength(CATEGORIAS_PADRAO.length);
});

test('nova categoria com cor da paleta', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Nova categoria' }));
  fireEvent.change(within(formulario()).getByLabelText('Nome da categoria'), { target: { value: 'Viagem' } });
  fireEvent.change(within(formulario()).getByLabelText('Emoji'), { target: { value: '✈️' } });
  fireEvent.click(within(formulario()).getByRole('radio', { name: 'Menta' }));
  fireEvent.click(within(formulario()).getByRole('button', { name: 'Criar categoria' }));
  const nova = useConteudo.getState().categorias.find(c => c.nome === 'Viagem');
  expect(nova).toMatchObject({ emoji: '✈️', cor: '#80cbc4', ativa: true });
  expect(screen.getByRole('tab', { name: /Viagem/, selected: true })).toBeInTheDocument();
});

test('a cor personalizada é salva', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Editar categoria' }));
  fireEvent.click(within(formulario()).getByRole('radio', { name: 'Personalizada' }));
  fireEvent.change(within(formulario()).getByLabelText('Escolher cor personalizada'), { target: { value: '#123456' } });
  fireEvent.click(within(formulario()).getByRole('button', { name: 'Salvar categoria' }));
  expect(useConteudo.getState().categorias[0].cor).toBe('#123456');
});

test('a prévia mostra a carta com o nome, o emoji e a cor da categoria ao vivo', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Editar categoria' }));
  fireEvent.change(within(formulario()).getByLabelText('Nome da categoria'), { target: { value: 'Lembranças' } });
  fireEvent.click(within(formulario()).getByRole('radio', { name: 'Azul-noite' }));
  const previa = within(formulario()).getByLabelText('Prévia da categoria');
  const selo = within(previa).getByText('Lembranças');
  expect(selo.closest('.carta__categoria')).toHaveStyle({ backgroundColor: '#283593', color: '#ffffff' });
});

test('a carta mostra a cor da categoria no selo, com texto legível', () => {
  const { container } = render(
    <CartaView carta={CARTAS_EXEMPLO[0]} categoria={{ ...CATEGORIAS_PADRAO[0], cor: '#ffd54f' }} revelada />);
  expect(container.querySelector('.carta__categoria')).toHaveStyle({ backgroundColor: '#ffd54f', color: '#1a0f24' });
});

test('apagar categoria pede confirmação dizendo quantas cartas vão junto', () => {
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(<MinhasCartas />);
  const n = useConteudo.getState().cartas.filter(c => c.categoriaId === 'cat-perguntas').length;
  fireEvent.click(screen.getByRole('button', { name: 'Apagar categoria' }));
  expect(confirmar.mock.calls[0][0]).toContain(`${n} cartas`);
  expect(useConteudo.getState().categorias).toHaveLength(CATEGORIAS_PADRAO.length);
  confirmar.mockRestore();
});
