import type { Carta, Categoria } from '../types';
import { NOMES_INTENSIDADE } from './ui';

/**
 * Carta com flip 3D. Virada para baixo, só o verso existe no DOM:
 * o texto nunca fica escondido "atrás" da carta para alguém espiar.
 */
export default function CartaView({ carta, categoria, revelada, onRevelar, mostrarPontos = true }: {
  carta: Carta;
  categoria?: Categoria;
  revelada: boolean;
  onRevelar?: () => void;
  mostrarPontos?: boolean;
}) {
  const classes = `carta carta--${carta.intensidade}${revelada ? ' carta--revelada' : ''}`;
  const miolo = (
    <div className="carta__miolo">
      <div className="carta__face carta__verso" aria-hidden="true">
        <span className="carta__selo">💜</span>
      </div>
      <div className="carta__face carta__frente">
        {revelada && (
          <>
            <div className="carta__topo">
              <span className="carta__categoria">
                <span aria-hidden="true">{categoria?.emoji}</span> {categoria?.nome}
              </span>
              <span className="carta__nivel">
                {carta.intensidade === 'picante' && <span aria-hidden="true">🔥 </span>}
                {NOMES_INTENSIDADE[carta.intensidade]}
              </span>
            </div>
            <p className="carta__texto">{carta.texto}</p>
            {mostrarPontos && <span className="carta__pontos">+{carta.pontos}</span>}
          </>
        )}
      </div>
    </div>
  );

  if (revelada || !onRevelar) {
    return <div className={classes}>{miolo}</div>;
  }
  return (
    <button type="button" className={classes} onClick={onRevelar} aria-label="Virar carta">
      {miolo}
    </button>
  );
}
