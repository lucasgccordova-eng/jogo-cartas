import { beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Temas from '../../src/screens/Temas';
import Home from '../../src/screens/Home';
import MinhasCartas from '../../src/screens/MinhasCartas';
import { useConteudo } from '../../src/store/conteudo';
import { useJogo } from '../../src/store/jogo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import { TEMAS } from '../../src/lib/temas';

const natal = TEMAS.find(t => t.id === 'natal')!;

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO, temasImportados: [] });
  useJogo.setState(useJogo.getInitialState(), true);
});

const item = (nome: string) => screen.getByRole('listitem', { name: new RegExp(nome) });

test('a Home e Minhas cartas levam para Temas', () => {
  const { unmount } = render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Temas' }));
  expect(useJogo.getState().tela).toBe('temas');
  unmount();
  useJogo.setState({ tela: 'cartas' });
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Temas prontos' }));
  expect(useJogo.getState().tela).toBe('temas');
});

test('lista os 3 temas com emoji, nome, descrição e número de cartas', () => {
  render(<Temas />);
  for (const t of TEMAS) {
    const li = item(t.nome);
    expect(li).toHaveTextContent(t.descricao);
    expect(li).toHaveTextContent(`${t.cartas.length} cartas`);
  }
});

test('Adicionar às minhas cartas junta o tema e marca como já importado', () => {
  render(<Temas />);
  fireEvent.click(within(item('Natal')).getByRole('button', { name: 'Importar' }));
  const dialogo = screen.getByRole('dialog', { name: 'Importar Natal' });
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Adicionar às minhas cartas' }));

  const { cartas, categorias, temasImportados } = useConteudo.getState();
  expect(cartas).toHaveLength(CARTAS_EXEMPLO.length + natal.cartas.length);
  expect(categorias.some(c => c.nome === 'Perguntas de Natal')).toBe(true);
  expect(temasImportados).toEqual(['natal']);
  expect(within(item('Natal')).getByText('Já importado')).toBeInTheDocument();
  expect(within(item('Natal')).getByRole('button', { name: 'Importar de novo' })).toBeInTheDocument();
});

test('com categoria de mesmo nome, pergunta se junta ou cria outra', () => {
  useConteudo.setState({
    categorias: [...CATEGORIAS_PADRAO, { id: 'cat-x', nome: 'Fim de ano', emoji: '🥂', cor: '#fff', ativa: true }],
  });
  render(<Temas />);
  fireEvent.click(within(item('Natal')).getByRole('button', { name: 'Importar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar às minhas cartas' }));
  const pergunta = screen.getByRole('dialog', { name: 'Importar Natal' });
  expect(pergunta).toHaveTextContent('Fim de ano');
  fireEvent.click(within(pergunta).getByRole('button', { name: 'Juntar nas que já existem' }));

  const { categorias, cartas } = useConteudo.getState();
  expect(categorias.filter(c => c.nome === 'Fim de ano')).toHaveLength(1);
  const doFimDeAno = natal.cartas.filter(c => c.categoriaId === 'natal-fim-de-ano').length;
  expect(cartas.filter(c => c.categoriaId === 'cat-x')).toHaveLength(doFimDeAno);
});

test('Substituir tudo pede uma confirmação forte e troca todas as cartas', () => {
  render(<Temas />);
  fireEvent.click(within(item('Viagem')).getByRole('button', { name: 'Importar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Substituir tudo' }));
  const confirmacao = screen.getByRole('alertdialog', { name: 'Substituir tudo' });
  expect(confirmacao).toHaveTextContent(/isso apaga suas cartas atuais/i);
  expect(within(confirmacao).getByRole('button', { name: 'Baixar backup antes' })).toBeInTheDocument();
  expect(useConteudo.getState().cartas).toEqual(CARTAS_EXEMPLO);

  fireEvent.click(within(confirmacao).getByRole('button', { name: 'Apagar e substituir' }));
  const { cartas, categorias } = useConteudo.getState();
  expect(cartas).toHaveLength(TEMAS.find(t => t.id === 'viagem')!.cartas.length);
  expect(categorias.map(c => c.nome)).toEqual(TEMAS.find(t => t.id === 'viagem')!.categorias.map(c => c.nome));
});

test('Importar de arquivo lê um backup do celular e abre as mesmas opções', async () => {
  render(<Temas />);
  const json = JSON.stringify({ versao: 1, categorias: natal.categorias, cartas: natal.cartas });
  const arquivo = new File([json], 'meu-tema.json', { type: 'application/json' });
  fireEvent.change(screen.getByLabelText('Importar de arquivo'), { target: { files: [arquivo] } });
  const dialogo = await screen.findByRole('dialog', { name: 'Importar meu-tema.json' });
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Adicionar às minhas cartas' }));
  expect(useConteudo.getState().cartas).toHaveLength(CARTAS_EXEMPLO.length + natal.cartas.length);
  expect(useConteudo.getState().temasImportados).toEqual([]);
});

test('arquivo inválido mostra o erro', async () => {
  render(<Temas />);
  const arquivo = new File(['nada'], 'x.json', { type: 'application/json' });
  fireEvent.change(screen.getByLabelText('Importar de arquivo'), { target: { files: [arquivo] } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Arquivo inválido');
});

test('baixar backup antes de substituir baixa o arquivo', () => {
  const criar = vi.fn(() => 'blob:x');
  Object.assign(URL, { createObjectURL: criar, revokeObjectURL: vi.fn() });
  render(<Temas />);
  fireEvent.click(within(item('Natal')).getByRole('button', { name: 'Importar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Substituir tudo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Baixar backup antes' }));
  expect(criar).toHaveBeenCalled();
  expect(useConteudo.getState().ultimoBackup).not.toBeNull();
});
