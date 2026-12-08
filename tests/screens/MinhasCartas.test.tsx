import { beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

test('colar várias cartas adiciona uma por linha na categoria e no nível escolhidos', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('tab', { name: /Desafios/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Colar várias' }));
  fireEvent.change(screen.getByLabelText('Uma carta por linha'), {
    target: { value: 'Dançar sem música\n\nImitar um bicho' },
  });
  fireEvent.click(within(screen.getByRole('group', { name: 'Nível das cartas' })).getByRole('button', { name: 'Picante' }));
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar 2 cartas' }));

  expect(screen.getByText('Dançar sem música')).toBeInTheDocument();
  const novas = useConteudo.getState().cartas.filter(c => ['Dançar sem música', 'Imitar um bicho'].includes(c.texto));
  expect(novas).toHaveLength(2);
  expect(novas.every(c => c.categoriaId === 'cat-desafios' && c.intensidade === 'picante')).toBe(true);
});

test('desativar categoria a mostra esmaecida', () => {
  render(<MinhasCartas />);
  const aba = screen.getByRole('tab', { name: /Desafios/ });
  fireEvent.click(aba);
  expect(aba).not.toHaveClass('esmaecida');
  fireEvent.click(screen.getByRole('switch', { name: 'Categoria ativa' }));
  expect(screen.getByRole('tab', { name: /Desafios/ })).toHaveClass('esmaecida');
});

test('importar mostra uma confirmação e só substitui as cartas depois de confirmar', async () => {
  const backup = JSON.stringify({
    versao: 1,
    categorias: [{ id: 'cat-x', nome: 'Natal', emoji: '🎄', cor: '#b99be0', ativa: true }],
    cartas: [{ id: 'x1', categoriaId: 'cat-x', texto: 'Cante uma música de Natal', intensidade: 'leve', pontos: 1, ativa: true }],
  });
  render(<MinhasCartas />);
  const arquivo = new File([backup], 'tema-natal.json', { type: 'application/json' });
  fireEvent.change(screen.getByLabelText('Importar cartas'), { target: { files: [arquivo] } });

  const confirmar = await screen.findByRole('button', { name: 'Substituir minhas cartas' });
  expect(useConteudo.getState().cartas).toEqual(CARTAS_EXEMPLO); // nada mudou ainda

  fireEvent.click(confirmar);
  expect(useConteudo.getState().categorias.map(c => c.nome)).toEqual(['Natal']);
  expect(useConteudo.getState().cartas).toHaveLength(1);
});

test('importar arquivo inválido mostra o erro e não mexe nas cartas', async () => {
  render(<MinhasCartas />);
  const arquivo = new File(['não é json'], 'quebrado.json', { type: 'application/json' });
  fireEvent.change(screen.getByLabelText('Importar cartas'), { target: { files: [arquivo] } });
  expect(await screen.findByText(/Arquivo inválido/)).toBeInTheDocument();
  expect(useConteudo.getState().cartas).toEqual(CARTAS_EXEMPLO);
});

test('escrever a mensagem do fim de jogo salva no conteúdo', () => {
  useConteudo.setState({ mensagemFinal: '' });
  render(<MinhasCartas />);
  fireEvent.change(screen.getByLabelText('Mensagem do fim de jogo'), { target: { value: 'Feliz 1 ano 💜' } });
  expect(useConteudo.getState().mensagemFinal).toBe('Feliz 1 ano 💜');
});

test('baixar backup guarda a data e a seção mostra quando foi o último', () => {
  useConteudo.setState({ ultimoBackup: null });
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  render(<MinhasCartas />);
  expect(screen.getByText('Você ainda não fez nenhum backup.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Baixar backup' }));
  expect(useConteudo.getState().ultimoBackup).not.toBeNull();
  expect(screen.getByText('Seu último backup foi hoje.')).toBeInTheDocument();
});

test('a confirmação de importar recebe o foco no Cancelar', async () => {
  const backup = JSON.stringify({ versao: 1, categorias: [], cartas: [] });
  render(<MinhasCartas />);
  fireEvent.change(screen.getByLabelText('Importar cartas'), { target: { files: [new File([backup], 'b.json')] } });
  await screen.findByRole('alertdialog', { name: 'Confirmar importação' });
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
});

test('Apagar categoria fica no fim do painel, depois da lista de cartas', () => {
  render(<MinhasCartas />);
  const apagar = screen.getByRole('button', { name: 'Apagar categoria' });
  const ultimaCarta = screen.getAllByRole('listitem').at(-1)!;
  expect(ultimaCarta.compareDocumentPosition(apagar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('o editor de carta explica {outro} e {eu} e mostra uma prévia com nomes de exemplo', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }));
  const campo = screen.getByLabelText('Texto da carta');
  expect(campo).toHaveAccessibleDescription(/Use \{outro\} para o nome de outra pessoa e \{eu\} para quem está jogando/);
  expect(screen.queryByText(/^Prévia:/)).not.toBeInTheDocument();

  fireEvent.change(campo, { target: { value: '{eu} faz massagem em {outro}' } });
  expect(screen.getByText('Prévia: Ana faz massagem em Leo')).toBeInTheDocument();
});

test('o editor de carta escolhe o tempo do cronômetro (pronto ou personalizado)', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('tab', { name: /Desafios/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }));
  fireEvent.change(screen.getByLabelText('Texto da carta'), { target: { value: 'Prancha' } });
  const tempo = within(screen.getByRole('group', { name: 'Tempo' }));
  expect(tempo.getByRole('button', { name: 'Sem tempo' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(tempo.getByRole('button', { name: '30 s' }));
  fireEvent.click(screen.getByRole('button', { name: 'Salvar carta' }));
  expect(useConteudo.getState().cartas.find(c => c.texto === 'Prancha')?.tempoSegundos).toBe(30);

  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }));
  fireEvent.change(screen.getByLabelText('Texto da carta'), { target: { value: 'Abraço longo' } });
  fireEvent.click(within(screen.getByRole('group', { name: 'Tempo' })).getByRole('button', { name: 'Personalizado' }));
  fireEvent.change(screen.getByLabelText('Segundos'), { target: { value: '45' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar carta' }));
  expect(useConteudo.getState().cartas.find(c => c.texto === 'Abraço longo')?.tempoSegundos).toBe(45);
});

test('carta sem tempo é salva sem tempoSegundos', () => {
  render(<MinhasCartas />);
  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }));
  fireEvent.change(screen.getByLabelText('Texto da carta'), { target: { value: 'Sem pressa' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar carta' }));
  expect(useConteudo.getState().cartas.find(c => c.texto === 'Sem pressa')).not.toHaveProperty('tempoSegundos');
});
