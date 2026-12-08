import { beforeEach, expect, test } from 'vitest';
import { useConteudo } from '../../src/store/conteudo';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Carta } from '../../src/types';

beforeEach(() => {
  localStorage.clear();
  useConteudo.setState({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
});

test('estado inicial do conteúdo é o seed', () => {
  expect(useConteudo.getInitialState().categorias).toEqual(CATEGORIAS_PADRAO);
  expect(useConteudo.getInitialState().cartas).toEqual(CARTAS_EXEMPLO);
});

test('salvarCarta cria e edita; alternarCarta muda ativa', () => {
  const nova: Carta = {
    id: 'nova', categoriaId: 'cat-desafios', texto: 'Dançar', intensidade: 'leve', pontos: 1, ativa: true,
  };
  useConteudo.getState().salvarCarta(nova);
  expect(useConteudo.getState().cartas).toContainEqual(nova);

  useConteudo.getState().salvarCarta({ ...nova, texto: 'Dançar juntinho' });
  const salvas = useConteudo.getState().cartas.filter(c => c.id === 'nova');
  expect(salvas).toHaveLength(1);
  expect(salvas[0].texto).toBe('Dançar juntinho');

  useConteudo.getState().alternarCarta('nova');
  expect(useConteudo.getState().cartas.find(c => c.id === 'nova')?.ativa).toBe(false);
});

test('apagarCategoria remove também as cartas da categoria', () => {
  useConteudo.getState().apagarCategoria('cat-desafios');
  const { categorias, cartas } = useConteudo.getState();
  expect(categorias.some(c => c.id === 'cat-desafios')).toBe(false);
  expect(cartas.some(c => c.categoriaId === 'cat-desafios')).toBe(false);
  expect(cartas.some(c => c.categoriaId === 'cat-perguntas')).toBe(true);
});
