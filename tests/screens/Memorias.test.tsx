import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import FimDeJogo from '../../src/screens/FimDeJogo';
import Home from '../../src/screens/Home';
import Memorias from '../../src/screens/Memorias';
import { useJogo } from '../../src/store/jogo';
import { useMemorias } from '../../src/store/memorias';
import { iniciarPartida } from '../../src/engine/partida';
import type { ConfigPartida, EstadoPartida, Memoria } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }],
  ordem: 'manual', rodadas: 2, categoriasAtivas: ['cat-desafios'], intensidades: ['leve'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'lote',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 1 }, pontuacao: { ativa: true, aoRecusar: 'nada' },
};
const cat = { nome: 'Desafios', emoji: '🔥' };
const jogada: EstadoPartida = {
  ...iniciarPartida(config),
  status: 'terminada',
  rodadaAtual: 2,
  placar: { a: 1, b: 0 },
  historico: [
    { participanteId: 'a', cartaId: '1', resultado: 'cumpriu', rodada: 1, nome: 'Lucas', categoria: cat, textoFinal: 'Dance para Bia' },
    { participanteId: 'b', cartaId: '2', resultado: 'recusou', rodada: 1, nome: 'Bia', categoria: cat, textoFinal: 'Cante para Lucas' },
    { participanteId: 'a', cartaId: '3', rodada: 2, nome: 'Lucas', categoria: cat, textoFinal: 'Conte uma piada' },
  ],
};
const guardada: Memoria = {
  id: 'g1', data: new Date(2026, 11, 12, 22).toISOString(), participantes: ['Lucas', 'Bia'], placar: null,
  cartas: [{ rodada: 1, nome: 'Lucas', categoria: cat, texto: 'Abrace Bia', resultado: 'cumpriu' }],
};

beforeEach(() => {
  localStorage.clear();
  useMemorias.setState(useMemorias.getInitialState(), true);
  useJogo.setState({ ...useJogo.getInitialState(), partida: jogada, tela: 'fim' }, true);
});
afterEach(() => {
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
});

function abrirMemorias() {
  render(<FimDeJogo />);
  fireEvent.click(screen.getByRole('button', { name: 'Ver memórias da noite' }));
}

test('Ver memórias da noite mostra as cartas agrupadas por rodada, com o resultado', () => {
  abrirMemorias();
  const rodada1 = screen.getByRole('region', { name: 'Rodada 1' });
  expect(within(rodada1).getByText('Dance para Bia')).toBeInTheDocument();
  expect(within(rodada1).getByText('Cante para Lucas')).toBeInTheDocument();
  expect(within(rodada1).getByLabelText('Cumpriu')).toBeInTheDocument();
  expect(within(rodada1).getByLabelText('Recusou')).toBeInTheDocument();
  const rodada2 = screen.getByRole('region', { name: 'Rodada 2' });
  expect(within(rodada2).getByLabelText('Sem resposta')).toBeInTheDocument();
  expect(screen.getByText('Lucas e Bia')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Placar' })).toBeInTheDocument();
});

test('sem nenhuma carta jogada, não oferece memórias', () => {
  useJogo.setState({ partida: { ...jogada, historico: [], placar: { a: 0, b: 0 } } });
  render(<FimDeJogo />);
  expect(screen.queryByRole('button', { name: 'Ver memórias da noite' })).not.toBeInTheDocument();
});

test('Compartilhar usa o compartilhamento do celular com o texto da noite', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  abrirMemorias();
  fireEvent.click(screen.getByRole('button', { name: 'Compartilhar' }));
  await waitFor(() => expect(share).toHaveBeenCalled());
  expect(share.mock.calls[0][0].text).toContain('✅ Lucas (🔥 Desafios): Dance para Bia');
});

test('sem compartilhamento no navegador, copia o texto e avisa "Copiado!"', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  abrirMemorias();
  fireEvent.click(screen.getByRole('button', { name: 'Compartilhar' }));
  expect(await screen.findByText('Copiado!')).toBeInTheDocument();
  expect(writeText.mock.calls[0][0]).toContain('💜 Memórias da noite');
});

test('Guardar salva a noite uma vez só', () => {
  abrirMemorias();
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(useMemorias.getState().memorias).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Guardada' })).toBeDisabled();
});

test('com 50 noites guardadas, avisa e não apaga nenhuma', () => {
  useMemorias.setState({ memorias: Array.from({ length: 50 }, (_, i) => ({ ...guardada, id: `m${i}` })) });
  abrirMemorias();
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(screen.getByRole('status')).toHaveTextContent(/50 noites guardadas/);
  expect(useMemorias.getState().memorias).toHaveLength(50);
});

test('a Home tem o item Memórias', () => {
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Memórias' }));
  expect(useJogo.getState().tela).toBe('memorias');
});

test('a tela Memórias lista as noites guardadas e abre uma', () => {
  useMemorias.setState({ memorias: [guardada] });
  render(<Memorias />);
  fireEvent.click(screen.getByRole('button', { name: /12\/12\/2026.*Lucas e Bia/ }));
  expect(screen.getByText('Abrace Bia')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Compartilhar' })).toBeInTheDocument();
});

test('apagar uma noite pede confirmação', () => {
  useMemorias.setState({ memorias: [guardada] });
  render(<Memorias />);
  fireEvent.click(screen.getByRole('button', { name: /12\/12\/2026/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
  expect(useMemorias.getState().memorias).toHaveLength(1);
  const confirmar = screen.getByRole('alertdialog', { name: 'Apagar memória' });
  fireEvent.click(within(confirmar).getByRole('button', { name: 'Apagar memória' }));
  expect(useMemorias.getState().memorias).toHaveLength(0);
  expect(screen.getByText(/Nenhuma noite guardada/)).toBeInTheDocument();
});
