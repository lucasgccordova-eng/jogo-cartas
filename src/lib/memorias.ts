import { novoId } from './random';
import type { EstadoPartida, Memoria } from '../types';

/** "A", "A e B", "A, B e C". */
export function juntarNomes(nomes: string[]): string {
  return nomes.length <= 1 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

export function montarMemoria(estado: EstadoPartida, agora = new Date(), id = novoId()): Memoria {
  const { config, ordemTurnos, placar, historico } = estado;
  const nomeDe = (pid: string) => config.participantes.find(p => p.id === pid)?.nome ?? '';
  return {
    id,
    data: agora.toISOString(),
    participantes: ordemTurnos.map(nomeDe),
    // ordenação estável: em empate, mantém a ordem de jogo
    placar: config.pontuacao.ativa
      ? [...ordemTurnos].sort((x, y) => (placar[y] ?? 0) - (placar[x] ?? 0))
        .map(pid => ({ nome: nomeDe(pid), pontos: placar[pid] ?? 0 }))
      : null,
    cartas: historico.map(h => ({
      rodada: h.rodada, nome: h.nome, categoria: h.categoria, texto: h.textoFinal, resultado: h.resultado,
    })),
  };
}

/** 12/12/2026 (no fuso do celular). */
export function formatarData(iso: string): string {
  const d = new Date(iso);
  return [d.getDate(), d.getMonth() + 1].map(n => String(n).padStart(2, '0')).join('/') + `/${d.getFullYear()}`;
}

export const SIMBOLO_RESULTADO = { cumpriu: '✅', recusou: '❌', nenhum: '—' } as const;

/** Rodadas com as cartas de cada uma, na ordem. */
export function porRodada(m: Memoria): [number, Memoria['cartas']][] {
  const grupos = new Map<number, Memoria['cartas']>();
  for (const c of m.cartas) grupos.set(c.rodada, [...(grupos.get(c.rodada) ?? []), c]);
  return [...grupos];
}

/** Texto para mandar no WhatsApp. */
export function memoriaParaTexto(m: Memoria): string {
  const blocos = [[
    '💜 Memórias da noite',
    `📅 ${formatarData(m.data)}`,
    `👥 ${juntarNomes(m.participantes)}`,
  ]];
  if (m.placar) blocos.push(['🏆 Placar', ...m.placar.map(p => `${p.nome}: ${p.pontos}`)]);
  for (const [rodada, cartas] of porRodada(m)) {
    blocos.push([
      `Rodada ${rodada}`,
      ...cartas.map(c => {
        const categoria = c.categoria.nome ? ` (${c.categoria.emoji} ${c.categoria.nome})` : '';
        return `${SIMBOLO_RESULTADO[c.resultado ?? 'nenhum']} ${c.nome}${categoria}: ${c.texto}`;
      }),
    ]);
  }
  return blocos.map(b => b.join('\n')).join('\n\n');
}
