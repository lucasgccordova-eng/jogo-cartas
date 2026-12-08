import { expect, test } from 'vitest';
import { completarHistorico } from '../../src/store/migracao';
import type { Carta, Categoria } from '../../src/types';

const categorias: Categoria[] = [{ id: 'cat-p', nome: 'Perguntas', emoji: '💬', cor: '#fff', ativa: true }];
const cartas: Carta[] = [{ id: 'c1', categoriaId: 'cat-p', texto: 'Qual seu sonho?', intensidade: 'leve', pontos: 1, ativa: true }];
const participantes = [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }];

test('histórico antigo (só ids) ganha nome, rodada, texto e categoria sem perder nada', () => {
  const antigo = [
    { participanteId: 'a', cartaId: 'c1', resultado: 'cumpriu' as const },
    { participanteId: 'a', cartaId: 'sumiu' },
    { participanteId: 'b', cartaId: 'c1' },
    { participanteId: 'a', cartaId: 'c1', resultado: 'recusou' as const },
  ];
  const novo = completarHistorico(antigo, ['a', 'b'], participantes, cartas, categorias);
  expect(novo.map(h => h.rodada)).toEqual([1, 1, 1, 2]);
  expect(novo.map(h => h.nome)).toEqual(['Lucas', 'Lucas', 'Bia', 'Lucas']);
  expect(novo[0]).toMatchObject({
    participanteId: 'a', cartaId: 'c1', resultado: 'cumpriu',
    textoFinal: 'Qual seu sonho?', categoria: { nome: 'Perguntas', emoji: '💬' },
  });
  expect(novo[1]).toMatchObject({ textoFinal: '(carta antiga)', categoria: { nome: '', emoji: '🃏' } });
  expect(novo[3].resultado).toBe('recusou');
});

test('registros que já estão completos não mudam', () => {
  const completo = {
    participanteId: 'b', cartaId: 'x', rodada: 4, nome: 'Bia', textoFinal: 'oi', categoria: { nome: 'X', emoji: '⭐' },
  };
  expect(completarHistorico([completo], ['a', 'b'], participantes, cartas, categorias)).toEqual([completo]);
});
