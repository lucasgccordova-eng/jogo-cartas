import { useEffect, useState } from 'react';
import type { Cronometro } from '../lib/cronometro';

const TICK_MS = 200;

/**
 * Liga um Cronometro (que guarda o tempo) à tela: redesenha enquanto roda
 * e chama onFim uma vez quando chega a zero (e para o cronômetro).
 */
export function useCronometro(cronometro: Cronometro, onFim: () => void) {
  const [, setTick] = useState(0);
  const redesenhar = () => setTick(t => t + 1);
  const rodando = cronometro.rodando();

  useEffect(() => {
    if (!rodando) return;
    const verificar = () => {
      const agora = Date.now();
      if (cronometro.terminou(agora)) {
        cronometro.pausar(agora);
        onFim();
      }
      redesenhar();
    };
    const t = setInterval(verificar, TICK_MS);
    return () => clearInterval(t);
  }, [cronometro, rodando, onFim]);

  const agora = Date.now();
  return {
    restanteMs: cronometro.restanteMs(agora),
    rodando,
    terminou: cronometro.terminou(agora),
    iniciar: () => { cronometro.iniciar(Date.now()); redesenhar(); },
    pausar: () => { cronometro.pausar(Date.now()); redesenhar(); },
    zerar: () => { cronometro.zerar(); redesenhar(); },
  };
}
