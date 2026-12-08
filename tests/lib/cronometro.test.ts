import { expect, test } from 'vitest';
import { criarCronometro, formatarTempo, rotuloTempo } from '../../src/lib/cronometro';

test('antes de iniciar, o restante é o total e não terminou', () => {
  const c = criarCronometro(30_000);
  expect(c.restanteMs(1_000_000)).toBe(30_000);
  expect(c.terminou(1_000_000)).toBe(false);
  expect(c.rodando()).toBe(false);
});

test('conta pelo relógio real', () => {
  const c = criarCronometro(30_000);
  c.iniciar(1000);
  expect(c.rodando()).toBe(true);
  expect(c.restanteMs(1000)).toBe(30_000);
  expect(c.restanteMs(11_000)).toBe(20_000);
  expect(c.restanteMs(30_999)).toBe(1);
});

test('pausar congela o restante; iniciar de novo continua de onde parou', () => {
  const c = criarCronometro(30_000);
  c.iniciar(0);
  c.pausar(10_000);
  expect(c.rodando()).toBe(false);
  expect(c.restanteMs(50_000)).toBe(20_000);
  c.iniciar(60_000);
  expect(c.restanteMs(65_000)).toBe(15_000);
});

test('pausar duas vezes ou iniciar duas vezes não muda a conta', () => {
  const c = criarCronometro(30_000);
  c.iniciar(0);
  c.iniciar(5_000);
  expect(c.restanteMs(10_000)).toBe(20_000);
  c.pausar(10_000);
  c.pausar(20_000);
  expect(c.restanteMs(30_000)).toBe(20_000);
});

test('zerar volta ao total e para', () => {
  const c = criarCronometro(30_000);
  c.iniciar(0);
  c.zerar();
  expect(c.rodando()).toBe(false);
  expect(c.restanteMs(99_000)).toBe(30_000);
});

test('terminou só fica true quando o restante chega a 0, e o restante nunca fica negativo', () => {
  const c = criarCronometro(30_000);
  c.iniciar(0);
  expect(c.terminou(29_999)).toBe(false);
  expect(c.terminou(30_000)).toBe(true);
  expect(c.restanteMs(99_000)).toBe(0);
  expect(c.terminou(99_000)).toBe(true);
});

test('formatarTempo mostra minutos e segundos, arredondando para cima', () => {
  expect(formatarTempo(30_000)).toBe('0:30');
  expect(formatarTempo(29_001)).toBe('0:30');
  expect(formatarTempo(120_000)).toBe('2:00');
  expect(formatarTempo(0)).toBe('0:00');
});

test('rotuloTempo mostra segundos ou minutos', () => {
  expect(rotuloTempo(30)).toBe('30 s');
  expect(rotuloTempo(120)).toBe('2 min');
  expect(rotuloTempo(90)).toBe('1 min 30 s');
});
