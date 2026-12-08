import type { Participante, Rng } from '../types';

/**
 * Troca {eu} pelo nome de quem joga e {outro} pelo nome de outra pessoa
 * (sorteada uma vez só: todos os {outro} do texto viram o mesmo nome).
 * Marcadores desconhecidos ficam como estão.
 */
export function preencherMarcadores(
  texto: string, participanteId: string, participantes: Participante[], rng: Rng = Math.random,
): string {
  const eu = participantes.find(p => p.id === participanteId);
  const outros = participantes.filter(p => p.id !== participanteId);
  let saida = eu ? texto.replaceAll('{eu}', eu.nome) : texto;
  if (outros.length > 0 && saida.includes('{outro}')) {
    const outro = outros[Math.floor(rng() * outros.length)];
    saida = saida.replaceAll('{outro}', outro.nome);
  }
  return saida;
}
