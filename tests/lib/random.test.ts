import { expect, test } from 'vitest';
import { embaralhar, novoId, sortearN } from '../../src/lib/random';

test('novoId gera ids diferentes a cada chamada', () => {
  const ids = new Set(Array.from({ length: 50 }, () => novoId()));
  expect(ids.size).toBe(50);
});

test('embaralhar devolve uma permutação sem alterar a entrada', () => {
  const entrada = [1, 2, 3, 4, 5];
  const copia = [...entrada];
  const saida = embaralhar(entrada, () => 0);
  expect(entrada).toEqual(copia);
  expect(saida).not.toBe(entrada);
  expect([...saida].sort()).toEqual(copia);
  expect(saida).not.toEqual(copia); // com rng=0 o Fisher–Yates muda a ordem
});

test('sortearN devolve n itens distintos', () => {
  const saida = sortearN([1, 2, 3, 4, 5], 3, () => 0.5);
  expect(saida).toHaveLength(3);
  expect(new Set(saida).size).toBe(3);
});

test('sortearN com n maior que a lista devolve todos', () => {
  expect(sortearN([1, 2], 5, () => 0)).toHaveLength(2);
  expect(sortearN([], 3, () => 0)).toEqual([]);
});
