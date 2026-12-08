import { formatarData, juntarNomes, porRodada, SIMBOLO_RESULTADO } from '../lib/memorias';
import type { Memoria, Resultado } from '../types';

const NOME_RESULTADO: Record<Resultado | 'nenhum', string> = {
  cumpriu: 'Cumpriu', recusou: 'Recusou', nenhum: 'Sem resposta',
};

/** O conteúdo de uma noite: data, quem jogou, placar e as cartas por rodada. */
export default function MemoriaView({ memoria }: { memoria: Memoria }) {
  return (
    <div className="memoria">
      <p className="memoria__cabeca">
        <span>{formatarData(memoria.data)}</span>
        <span>{juntarNomes(memoria.participantes)}</span>
      </p>

      {memoria.placar && (
        <ol className="memoria__placar" aria-label="Placar">
          {memoria.placar.map(p => (
            <li key={p.nome}><span>{p.nome}</span><strong>{p.pontos}</strong></li>
          ))}
        </ol>
      )}

      {porRodada(memoria).map(([rodada, cartas]) => (
        <section key={rodada} className="memoria__rodada" aria-label={`Rodada ${rodada}`}>
          <h2 className="memoria__rodada-titulo">Rodada {rodada}</h2>
          <ul className="memoria__cartas">
            {cartas.map((c, i) => {
              const r = c.resultado ?? 'nenhum';
              return (
                <li key={i} className={`memoria__carta memoria__carta--${r}`}>
                  <span className="memoria__resultado" role="img" aria-label={NOME_RESULTADO[r]}>{SIMBOLO_RESULTADO[r]}</span>
                  <div>
                    <span className="memoria__quem">
                      {c.nome}
                      {c.categoria.nome && <> <span aria-hidden="true">{c.categoria.emoji}</span> {c.categoria.nome}</>}
                    </span>
                    <p className="memoria__texto">{c.texto}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
