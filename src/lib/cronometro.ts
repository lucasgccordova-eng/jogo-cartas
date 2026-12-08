export interface Cronometro {
  iniciar(agora: number): void;
  pausar(agora: number): void;
  zerar(): void;
  restanteMs(agora: number): number;
  terminou(agora: number): boolean;
  rodando(): boolean;
}

/**
 * Cronômetro regressivo calculado pelo relógio (Date.now), não somando ticks:
 * não atrasa se o celular ficar lento ou a aba dormir.
 */
export function criarCronometro(duracaoMs: number): Cronometro {
  let acumulado = 0; // tempo já corrido antes do último iniciar
  let inicio: number | null = null; // quando começou a rodar (null = parado)

  const corrido = (agora: number) => acumulado + (inicio === null ? 0 : agora - inicio);
  const restanteMs = (agora: number) => Math.max(0, duracaoMs - corrido(agora));

  return {
    iniciar(agora) {
      if (inicio === null) inicio = agora;
    },
    pausar(agora) {
      if (inicio === null) return;
      acumulado = corrido(agora);
      inicio = null;
    },
    zerar() {
      acumulado = 0;
      inicio = null;
    },
    restanteMs,
    terminou: agora => restanteMs(agora) === 0,
    rodando: () => inicio !== null,
  };
}

/** 29001 ms → "0:30" (arredonda para cima, como um cronômetro de verdade). */
export function formatarTempo(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 30 → "30 s"; 120 → "2 min"; 90 → "1 min 30 s". */
export function rotuloTempo(segundos: number): string {
  const min = Math.floor(segundos / 60);
  const s = segundos % 60;
  if (min === 0) return `${s} s`;
  return s === 0 ? `${min} min` : `${min} min ${s} s`;
}
