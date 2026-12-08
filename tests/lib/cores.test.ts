import { expect, test } from 'vitest';
import { contraste, corDoTexto, PALETA } from '../../src/lib/cores';

test('fundos claros pedem texto escuro', () => {
  expect(corDoTexto('#ffffff')).toBe('#1a0f24');
  expect(corDoTexto('#ffd54f')).toBe('#1a0f24');
  expect(corDoTexto('#f06292')).toBe('#1a0f24');
});

test('fundos escuros pedem texto claro', () => {
  expect(corDoTexto('#000000')).toBe('#ffffff');
  expect(corDoTexto('#283593')).toBe('#ffffff');
  expect(corDoTexto('#8e244d')).toBe('#ffffff');
});

test('aceita hex curto e maiúsculo', () => {
  expect(corDoTexto('#FFF')).toBe('#1a0f24');
  expect(corDoTexto('#000')).toBe('#ffffff');
});

test('contraste segue a fórmula do WCAG', () => {
  expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 1);
  expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
});

test('a paleta tem 10 cores e todas ficam legíveis (contraste AA para texto grande)', () => {
  expect(PALETA).toHaveLength(10);
  for (const { cor } of PALETA) expect(contraste(cor, corDoTexto(cor))).toBeGreaterThanOrEqual(4.5);
});
