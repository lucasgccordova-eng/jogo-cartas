import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo' | 'perigo-forte';

export function Botao({
  variante = 'primario', grande = false, className = '', ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; grande?: boolean }) {
  const classes = ['botao', `botao--${variante}`, grande ? 'botao--grande' : '', className].filter(Boolean);
  return <button type="button" className={classes.join(' ')} {...resto} />;
}

/** Interruptor liga/desliga com o rótulo ao lado. */
export function Chave({ rotulo, ligado, onMudar }: {
  rotulo: ReactNode;
  ligado: boolean;
  onMudar: (ligado: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      className="chave"
      onClick={() => onMudar(!ligado)}
    >
      <span className="chave__rotulo">{rotulo}</span>
      <span className="chave__trilho" aria-hidden="true"><span className="chave__bolinha" /></span>
    </button>
  );
}

/** Contador com botões − e +. */
export function Contador({ rotulo, valor, min = 0, max = 99, onMudar }: {
  rotulo: string;
  valor: number;
  min?: number;
  max?: number;
  onMudar: (valor: number) => void;
}) {
  return (
    <div className="contador" role="group" aria-label={rotulo}>
      <span className="contador__rotulo">{rotulo}</span>
      <button type="button" className="contador__botao" aria-label={`Menos ${rotulo}`}
        disabled={valor <= min} onClick={() => onMudar(Math.max(min, valor - 1))}>−</button>
      <output className="contador__valor">{valor}</output>
      <button type="button" className="contador__botao" aria-label={`Mais ${rotulo}`}
        disabled={valor >= max} onClick={() => onMudar(Math.min(max, valor + 1))}>+</button>
    </div>
  );
}

export const NOMES_INTENSIDADE = { leve: 'Leve', ousado: 'Ousado', picante: 'Picante' } as const;
