export interface Amostra { x: number; y: number; z: number; t: number }

/**
 * Detector de chacoalho (puro). Devolve uma função que recebe amostras de aceleração
 * (sem gravidade, em m/s²; t em ms) e retorna true uma única vez quando há `picos`
 * picos com magnitude ≥ `limiar` dentro de `janelaMs`. Depois ignora tudo por `travaMs`.
 * Um pico é a subida acima do limiar: várias amostras seguidas acima contam como um só.
 */
export function criarDetectorChacoalho(opts: {
  limiar?: number; picos?: number; janelaMs?: number; travaMs?: number;
} = {}): (a: Amostra) => boolean {
  const { limiar = 15, picos = 2, janelaMs = 500, travaMs = 1500 } = opts;
  let instantes: number[] = [];
  let acima = false;
  let travadoAte = -Infinity;

  return ({ x, y, z, t }) => {
    const agoraAcima = Math.hypot(x, y, z) >= limiar;
    const subiu = agoraAcima && !acima;
    acima = agoraAcima;

    if (t < travadoAte || !subiu) return false;

    instantes = [...instantes.filter(i => t - i <= janelaMs), t];
    if (instantes.length < picos) return false;

    instantes = [];
    travadoAte = t + travaMs;
    return true;
  };
}

type Eixos = { x: number | null; y: number | null; z: number | null } | null;
const GRAVIDADE = 9.81;

/**
 * Converte um DeviceMotionEvent em amostra sem gravidade. Usa `acceleration`;
 * se ela não vier (null ou eixos null), usa a magnitude de `accelerationIncludingGravity` − 9,81.
 */
export function amostraDoEvento(
  e: { acceleration: Eixos; accelerationIncludingGravity: Eixos },
  t: number,
): Amostra {
  const a = e.acceleration;
  if (a && a.x !== null && a.y !== null && a.z !== null) return { x: a.x, y: a.y, z: a.z, t };
  const g = e.accelerationIncludingGravity;
  const magnitude = g ? Math.hypot(g.x ?? 0, g.y ?? 0, g.z ?? 0) : GRAVIDADE;
  return { x: Math.max(0, magnitude - GRAVIDADE), y: 0, z: 0, t };
}
