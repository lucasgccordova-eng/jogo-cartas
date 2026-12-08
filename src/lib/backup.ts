import type { Carta, Categoria, Intensidade } from '../types';

const VERSAO = 1;
const INTENSIDADES: Intensidade[] = ['leve', 'ousado', 'picante'];

export function exportarConteudo(categorias: Categoria[], cartas: Carta[]): string {
  return JSON.stringify({ versao: VERSAO, categorias, cartas }, null, 2);
}

const ehTexto = (v: unknown): v is string => typeof v === 'string';

function categoriaValida(c: unknown): c is Categoria {
  const x = c as Categoria;
  return typeof c === 'object' && c !== null
    && ehTexto(x.id) && ehTexto(x.nome) && ehTexto(x.emoji) && ehTexto(x.cor) && typeof x.ativa === 'boolean';
}

function cartaValida(c: unknown): c is Carta {
  const x = c as Carta;
  return typeof c === 'object' && c !== null
    && ehTexto(x.id) && ehTexto(x.categoriaId) && ehTexto(x.texto)
    && INTENSIDADES.includes(x.intensidade) && typeof x.pontos === 'number' && typeof x.ativa === 'boolean'
    && (x.tempoSegundos === undefined || (typeof x.tempoSegundos === 'number' && x.tempoSegundos > 0));
}

/** Lê um backup. Lança Error com mensagem em português, pronta para a tela, se for inválido. */
export function importarConteudo(json: string): { categorias: Categoria[]; cartas: Carta[] } {
  let dados: unknown;
  try {
    dados = JSON.parse(json);
  } catch {
    throw new Error('Arquivo inválido: não é um backup de cartas.');
  }

  const { versao, categorias, cartas } = (dados ?? {}) as { versao?: unknown; categorias?: unknown; cartas?: unknown };
  if (versao !== VERSAO || !Array.isArray(categorias) || !Array.isArray(cartas)
    || !categorias.every(categoriaValida) || !cartas.every(cartaValida)) {
    throw new Error('Arquivo inválido: não é um backup de cartas.');
  }

  const ids = new Set(categorias.map(c => c.id));
  const orfa = cartas.find(c => !ids.has(c.categoriaId));
  if (orfa) throw new Error(`A carta "${orfa.texto}" aponta para uma categoria que não existe.`);

  return { categorias, cartas };
}
