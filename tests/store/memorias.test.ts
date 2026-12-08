import { beforeEach, expect, test } from 'vitest';
import { LIMITE_MEMORIAS, useMemorias } from '../../src/store/memorias';
import type { Memoria } from '../../src/types';

const memoria = (id: string): Memoria => ({ id, data: '2026-12-12T22:00:00.000Z', participantes: ['A', 'B'], placar: null, cartas: [] });

beforeEach(() => {
  localStorage.clear();
  useMemorias.setState(useMemorias.getInitialState(), true);
});

test('guardar põe a noite mais recente no começo e salva no celular', () => {
  expect(useMemorias.getState().guardar(memoria('1'))).toBe(true);
  useMemorias.getState().guardar(memoria('2'));
  expect(useMemorias.getState().memorias.map(m => m.id)).toEqual(['2', '1']);
  expect(JSON.parse(localStorage.getItem('memorias')!).state.memorias).toHaveLength(2);
});

test('guardar a mesma noite duas vezes não duplica', () => {
  useMemorias.getState().guardar(memoria('1'));
  expect(useMemorias.getState().guardar(memoria('1'))).toBe(true);
  expect(useMemorias.getState().memorias).toHaveLength(1);
});

test(`com ${LIMITE_MEMORIAS} noites guardadas, não guarda mais e não apaga nenhuma`, () => {
  useMemorias.setState({ memorias: Array.from({ length: LIMITE_MEMORIAS }, (_, i) => memoria(`m${i}`)) });
  expect(useMemorias.getState().guardar(memoria('nova'))).toBe(false);
  expect(useMemorias.getState().memorias).toHaveLength(LIMITE_MEMORIAS);
  expect(useMemorias.getState().memorias.some(m => m.id === 'nova')).toBe(false);
});

test('apagar tira só aquela noite', () => {
  useMemorias.getState().guardar(memoria('1'));
  useMemorias.getState().guardar(memoria('2'));
  useMemorias.getState().apagar('1');
  expect(useMemorias.getState().memorias.map(m => m.id)).toEqual(['2']);
});
