import { sortearN } from '../lib/random';
import type { Carta, ConfigPartida, Historico, Rng } from '../types';

/** No modo aleatório, a falta é reportada com esta categoria (todas as categorias). */
export const TODAS_CATEGORIAS = '*';

export interface Faltou {
  categoriaId: string;
  pedidas: number;
  obtidas: number;
}

export function montarMonte(
  cartas: Carta[],
  config: ConfigPartida,
  historico: Historico[],
  participanteId: string,
): Carta[] {
  const bloqueadas = new Set(
    historico
      .filter(h =>
        h.participanteId === participanteId ? !config.repetirMesmaPessoa : !config.repetirEntrePessoas)
      .map(h => h.cartaId),
  );
  return cartas.filter(c =>
    c.ativa
    && config.categoriasAtivas.includes(c.categoriaId)
    && config.intensidades.includes(c.intensidade)
    && !bloqueadas.has(c.id));
}

export function sortearVez(
  cartas: Carta[],
  config: ConfigPartida,
  historico: Historico[],
  participanteId: string,
  rng: Rng = Math.random,
): { cartas: Carta[]; faltaram: Faltou[] } {
  const monte = montarMonte(cartas, config, historico, participanteId);

  if (config.porVez.tipo === 'aleatorio') {
    const pedidas = config.porVez.quantidade;
    const sorteadas = sortearN(monte, pedidas, rng);
    const faltaram = sorteadas.length < pedidas
      ? [{ categoriaId: TODAS_CATEGORIAS, pedidas, obtidas: sorteadas.length }]
      : [];
    return { cartas: sorteadas, faltaram };
  }

  const sorteadas: Carta[] = [];
  const faltaram: Faltou[] = [];
  for (const [categoriaId, pedidas] of Object.entries(config.porVez.receita)) {
    if (pedidas <= 0) continue;
    const daCategoria = monte.filter(c => c.categoriaId === categoriaId);
    const obtidas = sortearN(daCategoria, pedidas, rng);
    sorteadas.push(...obtidas);
    if (obtidas.length < pedidas) faltaram.push({ categoriaId, pedidas, obtidas: obtidas.length });
  }
  return { cartas: sorteadas, faltaram };
}

/** Troca a carta `indice` por outra do mesmo critério; null se não houver alternativa. */
export function trocarCarta(
  cartas: Carta[],
  config: ConfigPartida,
  historico: Historico[],
  participanteId: string,
  atuais: Carta[],
  indice: number,
  rng: Rng = Math.random,
): Carta | null {
  const atual = atuais[indice];
  if (!atual) return null;
  const idsAtuais = new Set(atuais.map(c => c.id));
  const candidatas = montarMonte(cartas, config, historico, participanteId).filter(c =>
    !idsAtuais.has(c.id)
    && (config.porVez.tipo === 'aleatorio' || c.categoriaId === atual.categoriaId));
  return sortearN(candidatas, 1, rng)[0] ?? null;
}
