import type { Carta, Categoria, Historico, Participante } from '../types';

/** Registro do histórico como era antes da versão 3 do armazenamento (só ids). */
type HistoricoAntigo = Pick<Historico, 'participanteId' | 'cartaId' | 'resultado'> & Partial<Historico>;

/**
 * Completa um histórico salvo antes das memórias da noite, sem perder nada:
 * nome pelos participantes, rodada recontada pela ordem dos turnos,
 * texto e categoria pelo conteúdo atual (ou "(carta antiga)" se a carta sumiu).
 */
export function completarHistorico(
  historico: HistoricoAntigo[], ordemTurnos: string[], participantes: Participante[],
  cartas: Carta[], categorias: Categoria[],
): Historico[] {
  let rodada = 1;
  let indiceAnterior = -1;
  let anterior: string | null = null;

  return historico.map(h => {
    if (h.participanteId !== anterior) {
      const indice = ordemTurnos.indexOf(h.participanteId);
      if (anterior !== null && indice <= indiceAnterior) rodada += 1;
      indiceAnterior = indice;
      anterior = h.participanteId;
    }
    if (h.rodada !== undefined && h.nome !== undefined && h.categoria && h.textoFinal !== undefined) {
      return h as Historico;
    }
    const carta = cartas.find(c => c.id === h.cartaId);
    const categoria = carta && categorias.find(c => c.id === carta.categoriaId);
    return {
      ...h,
      rodada,
      nome: participantes.find(p => p.id === h.participanteId)?.nome ?? '',
      categoria: categoria ? { nome: categoria.nome, emoji: categoria.emoji } : { nome: '', emoji: '🃏' },
      textoFinal: carta?.texto ?? '(carta antiga)',
    };
  });
}
