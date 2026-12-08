import { useCallback } from 'react';
import Icone from './Icone';
import { useCronometro } from '../hooks/useCronometro';
import { formatarTempo, rotuloTempo, type Cronometro } from '../lib/cronometro';
import { vibrar } from '../lib/vibrar';
import { tocarSom } from '../lib/sons';

const URGENTE_MS = 5000;

/** Cronômetro de um desafio. O tempo fica no objeto `cronometro` (sobrevive à pausa da partida). */
export default function CronometroView({ cronometro, segundos }: { cronometro: Cronometro; segundos: number }) {
  const aoTerminar = useCallback(() => {
    vibrar([200, 100, 200, 100, 400]);
    tocarSom('cronometro');
  }, []);
  const c = useCronometro(cronometro, aoTerminar);
  const total = segundos * 1000;
  const parado = !c.rodando && c.restanteMs === total;

  if (parado) {
    return (
      <div className="cronometro">
        <span className="cronometro__duracao"><Icone nome="cronometro" /> {rotuloTempo(segundos)}</span>
        <button type="button" className="carta-acao" onClick={c.iniciar}><Icone nome="play" /> Iniciar</button>
      </div>
    );
  }

  const urgente = c.rodando && c.restanteMs <= URGENTE_MS;
  return (
    <div className={`cronometro${c.terminou ? ' cronometro--fim' : ''}`}>
      <span role="timer" aria-label="Tempo restante"
        className={`cronometro__visor${urgente || c.terminou ? ' cronometro__visor--fim' : ''}`}>
        {formatarTempo(c.restanteMs)}
      </span>
      {c.terminou && <span className="cronometro__aviso" role="status">Tempo!</span>}
      <div className="cronometro__botoes">
        {!c.terminou && (c.rodando
          ? <button type="button" className="carta-acao" aria-label="Pausar cronômetro" onClick={c.pausar}><Icone nome="pausar" /></button>
          : <button type="button" className="carta-acao" onClick={c.iniciar}><Icone nome="play" /> Retomar</button>)}
        <button type="button" className="carta-acao" aria-label="Zerar cronômetro" onClick={c.zerar}><Icone nome="zerar" /></button>
      </div>
    </div>
  );
}
