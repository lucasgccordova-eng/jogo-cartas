import type { Rng } from '../types';

/** Fisher–Yates; não altera a entrada. */
export function embaralhar<T>(itens: T[], rng: Rng = Math.random): T[] {
  const saida = [...itens];
  for (let i = saida.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [saida[i], saida[j]] = [saida[j], saida[i]];
  }
  return saida;
}

let contador = 0;

/** Id curto e único (crypto.randomUUID não existe fora de HTTPS, ex.: vite --host). */
export function novoId(): string {
  contador += 1;
  return `${Date.now().toString(36)}-${contador.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Sorteia até n itens sem repetir; devolve min(n, itens.length). */
export function sortearN<T>(itens: T[], n: number, rng: Rng = Math.random): T[] {
  return embaralhar(itens, rng).slice(0, Math.max(0, n));
}
