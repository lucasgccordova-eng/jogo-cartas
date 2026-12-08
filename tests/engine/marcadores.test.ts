import { describe, expect, test } from 'vitest';
import { preencherMarcadores } from '../../src/engine/marcadores';
import type { Participante } from '../../src/types';

const dois: Participante[] = [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }];
const tres: Participante[] = [...dois, { id: 'c', nome: 'Caio' }];

describe('preencherMarcadores', () => {
  test('com 2 participantes, {outro} vira o nome da outra pessoa', () => {
    expect(preencherMarcadores('Abrace {outro}', 'a', dois)).toBe('Abrace Bia');
    expect(preencherMarcadores('Abrace {outro}', 'b', dois)).toBe('Abrace Lucas');
  });

  test('com 3 participantes, {outro} nunca é quem está jogando', () => {
    for (let i = 0; i < 20; i++) {
      const rng = () => i / 20;
      const texto = preencherMarcadores('{outro}', 'b', tres, rng);
      expect(['Lucas', 'Caio']).toContain(texto);
    }
  });

  test('com 3 participantes, o rng escolhe entre os outros', () => {
    expect(preencherMarcadores('{outro}', 'b', tres, () => 0)).toBe('Lucas');
    expect(preencherMarcadores('{outro}', 'b', tres, () => 0.99)).toBe('Caio');
  });

  test('vários {outro} no mesmo texto viram o mesmo nome', () => {
    let n = 0;
    const rng = () => [0, 0.99][n++ % 2];
    expect(preencherMarcadores('{outro}, {outro} e {outro}', 'b', tres, rng)).toMatch(/^(\w+), \1 e \1$/);
  });

  test('{eu} vira o nome de quem está jogando', () => {
    expect(preencherMarcadores('{eu} canta para {outro}', 'a', dois)).toBe('Lucas canta para Bia');
  });

  test('texto sem marcadores fica igual; marcador desconhecido fica como está', () => {
    expect(preencherMarcadores('Conte um segredo', 'a', dois)).toBe('Conte um segredo');
    expect(preencherMarcadores('Fale {xyz} para {outro}', 'a', dois)).toBe('Fale {xyz} para Bia');
  });

  test('sozinho na partida, {outro} fica como está', () => {
    expect(preencherMarcadores('Abrace {outro}', 'a', [dois[0]])).toBe('Abrace {outro}');
  });
});
