import { expect, test } from 'vitest';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO, PONTOS_PADRAO } from '../../src/data/seed';

test('seed tem as 5 categorias padrão e cartas válidas', () => {
  expect(CATEGORIAS_PADRAO.map(c => c.nome)).toEqual(
    ['Perguntas', 'Desafios', 'Temas de conversa', 'Competição', 'Surpresa']);
  for (const c of CARTAS_EXEMPLO) {
    expect(CATEGORIAS_PADRAO.some(cat => cat.id === c.categoriaId)).toBe(true);
    expect(c.pontos).toBe(PONTOS_PADRAO[c.intensidade]);
  }
  expect(PONTOS_PADRAO).toEqual({ leve: 1, ousado: 2, picante: 3 });
});
