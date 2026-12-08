import { expect, test } from 'vitest';
import { amostraDoEvento, criarDetectorChacoalho } from '../../src/lib/shake';

test('amostraDoEvento usa acceleration; se vier null, usa accelerationIncludingGravity menos 9,81', () => {
  expect(amostraDoEvento({ acceleration: { x: 3, y: 4, z: 0 }, accelerationIncludingGravity: null }, 10))
    .toEqual({ x: 3, y: 4, z: 0, t: 10 });

  const s = amostraDoEvento({ acceleration: null, accelerationIncludingGravity: { x: 0, y: 0, z: 29.81 } }, 20);
  expect(Math.hypot(s.x, s.y, s.z)).toBeCloseTo(20);

  const parado = amostraDoEvento({ acceleration: { x: null, y: null, z: null }, accelerationIncludingGravity: { x: 0, y: 9.81, z: 0 } }, 30);
  expect(Math.hypot(parado.x, parado.y, parado.z)).toBeCloseTo(0);
});

/** Amostra de aceleração (sem gravidade) com magnitude `m` no eixo x, no instante t (ms). */
const forte = (t: number) => ({ x: 20, y: 0, z: 0, t });
const fraca = (t: number) => ({ x: 1, y: 0, z: 0, t });

/** Passa as amostras e conta quantas vezes o detector disparou. */
function disparos(amostras: { x: number; y: number; z: number; t: number }[]) {
  const detectar = criarDetectorChacoalho();
  return amostras.filter(a => detectar(a)).length;
}

test('um pico isolado não dispara', () => {
  expect(disparos([fraca(0), forte(50), fraca(100), fraca(150), fraca(1000)])).toBe(0);
});

test('dois picos dentro de 500 ms disparam uma vez', () => {
  expect(disparos([fraca(0), forte(100), fraca(200), forte(400), fraca(450)])).toBe(1);
});

test('dois picos separados por 800 ms não disparam', () => {
  expect(disparos([forte(0), fraca(100), forte(800), fraca(900)])).toBe(0);
});

test('novo chacoalhão dentro de 1500 ms após disparo é ignorado; depois disso dispara de novo', () => {
  const detectar = criarDetectorChacoalho();
  const sequencia = (inicio: number) =>
    [forte(inicio), fraca(inicio + 100), forte(inicio + 200), fraca(inicio + 300)].map(a => detectar(a));

  expect(sequencia(0).filter(Boolean)).toHaveLength(1);    // dispara em t=200
  expect(sequencia(600).filter(Boolean)).toHaveLength(0);  // dentro da trava (até t=1700)
  expect(sequencia(2000).filter(Boolean)).toHaveLength(1); // trava acabou
});
