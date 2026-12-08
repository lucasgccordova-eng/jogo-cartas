import { expect, test } from 'vitest';
import { cartasDoTexto } from '../../src/lib/colar';

test('uma carta por linha, ignorando linhas vazias e espaços', () => {
  const cartas = cartasDoTexto('  Primeira  \n\n- Segunda\r\n   \n• Terceira\n', 'cat-x', 'ousado');
  expect(cartas.map(c => c.texto)).toEqual(['Primeira', 'Segunda', 'Terceira']);
  for (const c of cartas) {
    expect(c).toMatchObject({ categoriaId: 'cat-x', intensidade: 'ousado', pontos: 2, ativa: true });
  }
  expect(new Set(cartas.map(c => c.id)).size).toBe(3);
});

test('texto vazio não gera cartas', () => {
  expect(cartasDoTexto('\n  \n', 'cat-x', 'leve')).toEqual([]);
});
