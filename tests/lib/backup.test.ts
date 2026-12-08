import { expect, test } from 'vitest';
import { exportarConteudo, importarConteudo } from '../../src/lib/backup';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';

test('exportar → importar devolve o mesmo conteúdo', () => {
  const json = exportarConteudo(CATEGORIAS_PADRAO, CARTAS_EXEMPLO);
  expect(JSON.parse(json).versao).toBe(1);
  expect(importarConteudo(json)).toEqual({ categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO });
});

test('JSON quebrado lança "Arquivo inválido"', () => {
  expect(() => importarConteudo('{ isso não é json')).toThrow('Arquivo inválido');
  expect(() => importarConteudo('{"versao":1,"categorias":"x","cartas":[]}')).toThrow('Arquivo inválido');
  expect(() => importarConteudo(JSON.stringify({ versao: 1, categorias: [], cartas: [{ id: 'c' }] })))
    .toThrow('Arquivo inválido');
});

test('carta apontando para categoria inexistente lança erro', () => {
  const json = exportarConteudo(CATEGORIAS_PADRAO, [{ ...CARTAS_EXEMPLO[0], categoriaId: 'cat-fantasma' }]);
  expect(() => importarConteudo(json)).toThrow(/categoria que não existe/);
});

test('carta com cronômetro (tempoSegundos) passa no backup; tempo inválido não', () => {
  const comTempo = [{ ...CARTAS_EXEMPLO[0], tempoSegundos: 30 }];
  expect(importarConteudo(exportarConteudo(CATEGORIAS_PADRAO, comTempo)).cartas[0].tempoSegundos).toBe(30);
  for (const ruim of [-5, 0, '30']) {
    const json = exportarConteudo(CATEGORIAS_PADRAO, [{ ...CARTAS_EXEMPLO[0], tempoSegundos: ruim as number }]);
    expect(() => importarConteudo(json)).toThrow('Arquivo inválido');
  }
});
