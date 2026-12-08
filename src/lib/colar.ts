import { PONTOS_PADRAO } from '../data/seed';
import type { Carta, Intensidade } from '../types';
import { novoId } from './random';

/** Transforma um texto colado em cartas: uma por linha, sem linhas vazias nem marcadores de lista. */
export function cartasDoTexto(texto: string, categoriaId: string, intensidade: Intensidade): Carta[] {
  return texto
    .split(/\r?\n/)
    .map(linha => linha.trim().replace(/^[-•*]\s*/, '').trim())
    .filter(linha => linha !== '')
    .map(linha => ({
      id: novoId(), categoriaId, texto: linha, intensidade, pontos: PONTOS_PADRAO[intensidade], ativa: true,
    }));
}
