import { useEffect, useRef } from 'react';
import type { Carta, Categoria } from '../types';
import { NOMES_INTENSIDADE } from './ui';
import { corDoTexto } from '../lib/cores';

/**
 * Carta com flip 3D. Virada para baixo, só o verso existe no DOM:
 * o texto nunca fica escondido "atrás" da carta para alguém espiar.
 */
export default function CartaView({ carta, texto = carta.texto, categoria, revelada, onRevelar, mostrarPontos = true }: {
  carta: Carta;
  /** Texto a mostrar (o textoFinal da vez, com os nomes); padrão: o texto da carta. */
  texto?: string;
  categoria?: Categoria;
  revelada: boolean;
  onRevelar?: () => void;
  mostrarPontos?: boolean;
}) {
  const classes = `carta carta--${carta.intensidade}${revelada ? ' carta--revelada' : ''}`;

  // Ao virar, o botão "Virar carta" some: o foco vai para o texto, e o leitor de tela lê a carta.
  const textoRef = useRef<HTMLParagraphElement>(null);
  const estavaRevelada = useRef(revelada);
  useEffect(() => {
    if (revelada && !estavaRevelada.current) textoRef.current?.focus();
    estavaRevelada.current = revelada;
  }, [revelada]);
  const miolo = (
    <div className="carta__miolo">
      <div className="carta__face carta__verso" aria-hidden="true">
        <span className="carta__selo">💜</span>
      </div>
      <div className="carta__face carta__frente">
        {revelada && (
          <>
            <div className="carta__topo">
              <span className="carta__categoria"
                style={categoria ? { backgroundColor: categoria.cor, color: corDoTexto(categoria.cor) } : undefined}>
                <span aria-hidden="true">{categoria?.emoji}</span> {categoria?.nome}
              </span>
              <span className="carta__nivel">
                {carta.intensidade === 'picante' && <span aria-hidden="true">🔥 </span>}
                {NOMES_INTENSIDADE[carta.intensidade]}
              </span>
            </div>
            <p className="carta__texto" ref={textoRef} tabIndex={-1}>{texto}</p>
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
