import casal from '../data/temas/noite-do-casal.json';
import natal from '../data/temas/natal.json';
import viagem from '../data/temas/viagem.json';
import festa from '../data/temas/festa-com-amigos.json';
import { novoId } from './random';
import type { Carta, Categoria } from '../types';

export interface Conteudo {
  categorias: Categoria[];
  cartas: Carta[];
}

/** Tema pronto: um backup (versao 1) com nome, emoji e descrição. */
export interface Tema extends Conteudo {
  id: string;
  nome: string;
  emoji: string;
  descricao: string;
  versao: number;
}

export const TEMAS = [casal, natal, viagem, festa] as Tema[];

const normal = (nome: string) => nome.trim().toLocaleLowerCase('pt-BR');

/** Nomes (como estão hoje) das categorias atuais que o tema também tem. */
export function categoriasEmConflito(atuais: Categoria[], tema: Conteudo): string[] {
  const doTema = new Set(tema.categorias.map(c => normal(c.nome)));
  return atuais.filter(c => doTema.has(normal(c.nome))).map(c => c.nome);
}

/** "Desafios" → "Desafios 2" (ou 3, 4...) se o nome já existe. */
function nomeLivre(nome: string, usados: Set<string>): string {
  const base = nome.trim();
  let tentativa = base;
  for (let n = 2; usados.has(normal(tentativa)); n++) tentativa = `${base} ${n}`;
  return tentativa;
}

/**
 * Junta o tema ao conteúdo atual, com ids novos (nunca batem com os existentes).
 * Categoria com o mesmo nome: junta na existente, ou cria outra com nome diferente.
 */
export function mesclarConteudo(
  atual: Conteudo, tema: Conteudo, opcoes: { juntarCategoriasMesmoNome: boolean },
): Conteudo {
  const categorias = [...atual.categorias];
  const usados = new Set(categorias.map(c => normal(c.nome)));
  const novoIdDe = new Map<string, string>(); // id no tema → id no resultado

  for (const c of tema.categorias) {
    const existente = categorias.find(x => normal(x.nome) === normal(c.nome));
    if (existente && opcoes.juntarCategoriasMesmoNome) {
      novoIdDe.set(c.id, existente.id);
      continue;
    }
    const nova = { ...c, id: `cat-${novoId()}`, nome: nomeLivre(c.nome, usados) };
    usados.add(normal(nova.nome));
    categorias.push(nova);
    novoIdDe.set(c.id, nova.id);
  }

  const cartas = [
    ...atual.cartas,
    ...tema.cartas
      .filter(c => novoIdDe.has(c.categoriaId))
      .map(c => ({ ...c, id: novoId(), categoriaId: novoIdDe.get(c.categoriaId)! })),
  ];
  return { categorias, cartas };
}
