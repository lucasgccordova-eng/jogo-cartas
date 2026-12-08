import { beforeEach, expect, test } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Partida from '../../src/screens/Partida';
import FimDeJogo from '../../src/screens/FimDeJogo';
import { useJogo } from '../../src/store/jogo';
import { useConteudo } from '../../src/store/conteudo';
import { encerrar, iniciarPartida } from '../../src/engine/partida';
import { CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Carta, ConfigPartida } from '../../src/types';

const cartas: Carta[] = [
  { id: 'd1', categoriaId: 'cat-desafios', texto: 'Desafio um', intensidade: 'picante', pontos: 3, ativa: true },
  { id: 'd2', categoriaId: 'cat-desafios', texto: 'Desafio dois', intensidade: 'picante', pontos: 3, ativa: true },
  { id: 'd3', categoriaId: 'cat-desafios', texto: 'Desafio três', intensidade: 'picante', pontos: 3, ativa: true },
];

function config(extra: Partial<ConfigPartida> = {}): ConfigPartida {
  return {
    participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }],
    ordem: 'manual', rodadas: 2, categoriasAtivas: ['cat-desafios'], intensidades: ['leve', 'ousado', 'picante'],
    porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote',
    repetirMesmaPessoa: true, repetirEntrePessoas: true,
    sortearNovamente: { ativo: true, limitePorVez: 1 }, pontuacao: { ativa: true, aoRecusar: 'perdePontos' },
    ...extra,
  };
}

/** Começa a partida e já sorteia as cartas da vez. */
function comCartas(extra: Partial<ConfigPartida> = {}) {
  useJogo.setState({ partida: iniciarPartida(config(extra)), tela: 'partida' });
  render(<Partida />);
  fireEvent.click(screen.getByRole('button', { name: 'Sortear' }));
}

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas });
  useJogo.setState(useJogo.getInitialState(), true);
});

test('com pontuação ativa, cada carta revelada mostra +pontos e botões Cumpriu/Recusou', () => {
  comCartas({ porVez: { tipo: 'aleatorio', quantidade: 2 } });
  expect(screen.getAllByText('+3')).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: /Cumpriu/ })).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: /Recusou/ })).toHaveLength(2);

  fireEvent.click(screen.getAllByRole('button', { name: /Cumpriu/ })[0]);
  expect(useJogo.getState().partida!.placar.a).toBe(3);
  expect(screen.getByRole('button', { name: /Placar/ })).toHaveTextContent('3');
});

test('tocar no placar abre a lista completa', () => {
  comCartas();
  fireEvent.click(screen.getByRole('button', { name: /Placar/ }));
  const lista = screen.getByRole('dialog', { name: 'Placar' });
  expect(within(lista).getByText('Lucas')).toBeInTheDocument();
  expect(within(lista).getByText('Amor')).toBeInTheDocument();
});

test('com pontuação desligada, não aparece placar nem pontos', () => {
  comCartas({ pontuacao: { ativa: false, aoRecusar: 'nada' } });
  expect(screen.getByText(/^Desafio (um|dois|três)$/)).toBeInTheDocument();
  expect(screen.queryByText('+3')).toBeNull();
  expect(screen.queryByRole('button', { name: /Placar/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Cumpriu/ })).toBeNull();
});

test('recusar com prenda mostra aviso "Paga prenda! 😈" sem mudar o placar', () => {
  comCartas({ pontuacao: { ativa: true, aoRecusar: 'prenda' } });
  fireEvent.click(screen.getByRole('button', { name: /Recusou/ }));
  expect(screen.getByText('Paga prenda! 😈')).toBeInTheDocument();
  expect(useJogo.getState().partida!.placar.a).toBe(0);
});

test('botão Sortear novamente troca a carta e some ao atingir o limite', () => {
  comCartas();
  const antes = useJogo.getState().partida!.cartasDaVez[0].carta.id;
  fireEvent.click(screen.getByRole('button', { name: /Sortear novamente/ }));
  const depois = useJogo.getState().partida!.cartasDaVez[0].carta.id;
  expect(depois).not.toBe(antes);
  expect(screen.queryByRole('button', { name: /Sortear novamente/ })).toBeNull();
});

test('fim de jogo mostra ranking em ordem decrescente e o vencedor; empate mostra os dois', () => {
  const participantes = [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }, { id: 'c', nome: 'Bia' }];
  const fim = (placar: Record<string, number>) => {
    const p = encerrar(iniciarPartida(config({ participantes })));
    useJogo.setState({ partida: { ...p, placar }, tela: 'fim' });
    return render(<FimDeJogo />);
  };

  const { unmount } = fim({ a: 2, b: 7, c: 4 });
  const linhas = within(screen.getByRole('list', { name: 'Ranking' })).getAllByRole('listitem');
  expect(linhas.map(l => l.textContent)).toEqual(['Amor7', 'Bia4', 'Lucas2']);
  expect(screen.getByText('Amor venceu!')).toBeInTheDocument();
  unmount();

  fim({ a: 5, b: 3, c: 5 });
  expect(screen.getByText('Empate! Lucas e Bia venceram!')).toBeInTheDocument();
});

test('o placar recebe o foco, prende o Tab e fecha com Esc devolvendo o foco', () => {
  comCartas();
  const abrir = screen.getByRole('button', { name: /Placar/ });
  abrir.focus();
  fireEvent.click(abrir);
  const dialogo = screen.getByRole('dialog', { name: 'Placar' });
  const fechar = within(dialogo).getByRole('button', { name: 'Fechar' });
  expect(document.activeElement).toBe(fechar);

  fireEvent.keyDown(dialogo, { key: 'Tab' }); // único botão: o Tab continua dentro
  expect(document.activeElement).toBe(fechar);

  fireEvent.keyDown(dialogo, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Placar' })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /Placar/ }));
});

test('os botões da partida usam ícones desenhados, não emojis', () => {
  comCartas({ sortearNovamente: { ativo: true, limitePorVez: 1 } });
  const botoes = [
    screen.getByRole('button', { name: 'Pausar' }),
    screen.getByRole('button', { name: 'Sortear novamente esta carta' }),
    screen.getAllByRole('button', { name: /Cumpriu/ })[0],
    screen.getAllByRole('button', { name: /Recusou/ })[0],
  ];
  for (const botao of botoes) {
    expect(botao.querySelector('svg')).not.toBeNull();
    expect(botao.textContent).not.toMatch(/[⏸🔄✅❌⭐]/u);
  }
});

test('antes de sortear, o monte fica no centro e tocar nele sorteia', () => {
  useJogo.setState({ partida: iniciarPartida(config()), tela: 'partida' });
  const { container } = render(<Partida />);
  const monte = container.querySelector<HTMLButtonElement>('button.monte')!;
  expect(monte).not.toBeNull();
  expect(monte).toHaveAttribute('aria-hidden', 'true'); // atalho de toque; o botão Sortear continua lá
  expect(monte.tabIndex).toBe(-1);

  fireEvent.click(monte);
  expect(useJogo.getState().partida!.cartasDaVez.length).toBeGreaterThan(0);
  expect(container.querySelector('button.monte')).toBeNull();
});
