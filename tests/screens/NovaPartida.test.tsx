import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import NovaPartida from '../../src/screens/NovaPartida';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { ConfigPartida, Participante } from '../../src/types';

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
  expect(screen.getByText('Adicione pelo menos duas pessoas.')).toBeInTheDocument();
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

afterEach(() => { vi.useRealTimers(); });

test('toque duplo em Avançar no passo Regras não pula o Resumo', () => {
  vi.useFakeTimers();
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(4);
  fireEvent.click(screen.getByRole('button', { name: 'Avançar' }));
  // o segundo toque cai no mesmo lugar, onde agora está o Começar
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(useJogo.getState().tela).not.toBe('passe');
  expect(screen.getByRole('heading', { name: 'Resumo' })).toBeInTheDocument();

  act(() => { vi.advanceTimersByTime(800); });
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(useJogo.getState().tela).toBe('passe');
});

test('Começar com config válida cria partida e vai para a tela passe', () => {
  vi.useFakeTimers();
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(5);
  const comecar = screen.getByRole('button', { name: 'Começar' });
  expect(comecar).toBeEnabled();
  act(() => { vi.advanceTimersByTime(800); });
  fireEvent.click(comecar);
  const { partida, tela } = useJogo.getState();
  expect(tela).toBe('passe');
  expect(partida?.ordemTurnos).toEqual(['a', 'b']);
});

test('abrir um favorito vai direto pro resumo; se faltar alguém, Começar pede revisão', () => {
  useJogo.getState().salvarFavorito('Só eu', {
    participantes: [A], ordem: 'manual', rodadas: 3, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
    porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote', repetirMesmaPessoa: true, repetirEntrePessoas: true,
    sortearNovamente: { ativo: false, limitePorVez: 1 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
  });
  useJogo.getState().abrirFavorito(useJogo.getState().favoritos[0].id);
  render(<NovaPartida />);
  expect(screen.getByRole('heading', { name: 'Resumo' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Começar' })).toBeDisabled();
  expect(screen.getByText('Adicione pelo menos duas pessoas.')).toBeInTheDocument();
});

test('no resumo, "Salvar como favorito" guarda a configuração com o nome dado', () => {
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(5);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar como favorito' }));
  fireEvent.change(screen.getByLabelText('Nome do favorito'), { target: { value: 'Noite de sexta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  const [favorito] = useJogo.getState().favoritos;
  expect(favorito.nome).toBe('Noite de sexta');
  expect(favorito.config.participantes).toEqual([A, B]);
});

describe('com uma partida anterior salva', () => {
  const ultima: ConfigPartida = {
    participantes: [A, B], ordem: 'manual', rodadas: 3,
    categoriasAtivas: ['cat-perguntas', 'cat-desafios'], intensidades: ['leve'],
    porVez: { tipo: 'receita', receita: { 'cat-perguntas': 2, 'cat-desafios': 0 } }, revelacao: 'lote',
    repetirMesmaPessoa: false, repetirEntrePessoas: false,
    sortearNovamente: { ativo: false, limitePorVez: 1 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
  };

  test('categoria criada depois da última partida vem ligada (e com 1 na receita)', () => {
    useConteudo.getState().salvarCategoria({ id: 'cat-ano', nome: 'Nosso primeiro ano', emoji: '💍', cor: '#b99be0', ativa: true });
    useJogo.setState({ ultimaConfig: ultima, ultimosParticipantes: [A, B] });
    render(<NovaPartida />);
    irParaPasso(2);
    expect(screen.getByRole('switch', { name: /Nosso primeiro ano/ })).toHaveAttribute('aria-checked', 'true');
    irParaPasso(2); // do passo 2 até o 3
    const grupo = screen.getByRole('group', { name: 'Nosso primeiro ano' });
    expect(within(grupo).getByText('1')).toBeInTheDocument();
    // as contagens escolhidas na última partida continuam iguais
    expect(within(screen.getByRole('group', { name: 'Perguntas' })).getByText('2')).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Desafios' })).getByText('0')).toBeInTheDocument();
  });

  test('categoria desativada em Minhas Cartas vem desligada, mesmo se estava na última partida', () => {
    const desafios = useConteudo.getState().categorias.find(c => c.id === 'cat-desafios')!;
    useConteudo.getState().salvarCategoria({ ...desafios, ativa: false });
    useJogo.setState({ ultimaConfig: ultima, ultimosParticipantes: [A, B] });
    render(<NovaPartida />);
    irParaPasso(2);
    expect(screen.getByRole('switch', { name: /Desafios/ })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('switch', { name: /Perguntas/ })).toHaveAttribute('aria-checked', 'true');
  });
});

test('favorito abre com as categorias que foram salvas nele', () => {
  useJogo.getState().salvarFavorito('Só desafios', {
    participantes: [A, B], ordem: 'manual', rodadas: 3, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
    porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote', repetirMesmaPessoa: true, repetirEntrePessoas: true,
    sortearNovamente: { ativo: false, limitePorVez: 1 }, pontuacao: { ativa: false, aoRecusar: 'nada' },
  });
  useJogo.getState().abrirFavorito(useJogo.getState().favoritos[0].id);
  render(<NovaPartida />);
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' })); // 4
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' })); // 3
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' })); // 2: categorias
  expect(screen.getByRole('switch', { name: /Desafios/ })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('switch', { name: /Perguntas/ })).toHaveAttribute('aria-checked', 'false');
});

test('o progresso do assistente é anunciado como "Passo N de 5"', () => {
  comParticipantes([A, B]);
  render(<NovaPartida />);
  irParaPasso(3);
  const progresso = screen.getByRole('progressbar', { name: 'Progresso' });
  expect(progresso).toHaveAttribute('aria-valuenow', '3');
  expect(progresso).toHaveAttribute('aria-valuetext', 'Passo 3 de 5: Sorteio');
});
