import { montarMonte } from './sorteio';
import type { Carta, ConfigPartida } from '../types';

/** Lista de erros em português; vazia = ok. */
export function validarConfig(config: ConfigPartida, cartas: Carta[]): string[] {
  const erros: string[] = [];

  if (config.participantes.length < 2) erros.push('Adicione pelo menos 2 participantes.');
  if (config.categoriasAtivas.length === 0) erros.push('Escolha pelo menos uma categoria.');
  if (config.intensidades.length === 0) erros.push('Escolha pelo menos uma intensidade.');

  if (config.porVez.tipo === 'aleatorio') {
    if (config.porVez.quantidade < 1) erros.push('Sorteie pelo menos 1 carta por vez.');
  } else {
    const receita = config.porVez.receita;
    const total = config.categoriasAtivas.reduce((soma, id) => soma + (receita[id] ?? 0), 0);
    if (total < 1) erros.push('A receita precisa pedir pelo menos 1 carta.');
  }

  if (config.categoriasAtivas.length > 0 && config.intensidades.length > 0
    && montarMonte(cartas, config, [], '').length === 0) {
    erros.push('Nenhuma carta disponível com essas categorias e intensidades.');
  }

  return erros;
}
