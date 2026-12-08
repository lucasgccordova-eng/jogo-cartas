import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { prepararAudio, reiniciarAudio, tocarSom } from '../../src/lib/sons';
import { usePreferencias } from '../../src/store/preferencias';

const criados: FakeContext[] = [];

class FakeParam {
  value = 0;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}
class FakeNode {
  connect = vi.fn(() => this);
  start = vi.fn();
  stop = vi.fn();
  type = 'sine';
  frequency = new FakeParam();
  gain = new FakeParam();
}
class FakeContext {
  currentTime = 0;
  state = 'running';
  destination = {};
  osciladores: FakeNode[] = [];
  resume = vi.fn(async () => {});
  constructor() { criados.push(this); }
  createOscillator() { const n = new FakeNode(); this.osciladores.push(n); return n; }
  createGain() { return new FakeNode(); }
}

beforeEach(() => {
  criados.length = 0;
  localStorage.clear();
  reiniciarAudio();
  usePreferencias.setState(usePreferencias.getInitialState(), true);
  vi.stubGlobal('AudioContext', FakeContext);
});
afterEach(() => vi.unstubAllGlobals());

test('os sons começam desligados', () => {
  expect(usePreferencias.getState().sons).toBe(false);
});

test('com sons desligados, tocarSom e prepararAudio não criam AudioContext', () => {
  tocarSom('virar');
  tocarSom('vitoria');
  prepararAudio();
  expect(criados).toHaveLength(0);
});

test('com sons ligados, cria o AudioContext uma vez só e reaproveita', () => {
  usePreferencias.getState().ligarSons(true);
  tocarSom('virar');
  tocarSom('embaralhar');
  tocarSom('cronometro');
  tocarSom('prenda');
  tocarSom('vitoria');
  expect(criados).toHaveLength(1);
  expect(criados[0].osciladores.length).toBeGreaterThanOrEqual(5);
  expect(criados[0].osciladores.every(o => o.start.mock.calls.length === 1)).toBe(true);
});

test('prepararAudio (no primeiro toque) cria e acorda o AudioContext', () => {
  usePreferencias.getState().ligarSons(true);
  prepararAudio();
  prepararAudio();
  expect(criados).toHaveLength(1);
});

test('sem Web Audio no navegador, tocarSom não quebra', () => {
  vi.stubGlobal('AudioContext', undefined);
  usePreferencias.getState().ligarSons(true);
  expect(() => tocarSom('virar')).not.toThrow();
});

test('a preferência de sons e o volume ficam salvos', () => {
  usePreferencias.getState().ligarSons(true);
  usePreferencias.getState().mudarVolume(0.3);
  const salvo = JSON.parse(localStorage.getItem('preferencias')!).state;
  expect(salvo).toEqual({ sons: true, volume: 0.3 });
});
