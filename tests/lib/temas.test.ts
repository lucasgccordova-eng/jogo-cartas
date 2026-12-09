import { describe, expect, test } from 'vitest';
import { importarConteudo } from '../../src/lib/backup';
import { categoriasEmConflito, mesclarConteudo, TEMAS } from '../../src/lib/temas';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../../src/data/seed';
import type { Carta, Categoria } from '../../src/types';

const atual = { categorias: CATEGORIAS_PADRAO, cartas: CARTAS_EXEMPLO };
const desafiosDoTema = {
  categorias: [{ id: 'x-desafios', nome: 'desafios ', emoji: '⭐', cor: '#ffd54f', ativa: true }] as Categoria[],
  cartas: [
    { id: 'x-1', categoriaId: 'x-desafios', texto: 'Novo desafio', intensidade: 'leve', pontos: 1, ativa: true },
  ] as Carta[],
};

const PEQUENOS = TEMAS.filter(t => t.id !== 'noite-do-casal');

test('os temas prontos passam na validação do importar', () => {
  expect(TEMAS.map(t => t.id)).toEqual(['noite-do-casal', 'natal', 'viagem', 'festa-com-amigos']);
  for (const tema of TEMAS) {
    const lido = importarConteudo(JSON.stringify(tema));
    expect(lido.cartas).toHaveLength(tema.cartas.length);
    expect(tema.nome && tema.emoji && tema.descricao).toBeTruthy();
  }
});

test('os 3 temas pequenos têm de 20 a 30 cartas', () => {
  for (const tema of PEQUENOS) {
    const lido = importarConteudo(JSON.stringify(tema));
    expect(lido.cartas.length).toBeGreaterThanOrEqual(20);
    expect(lido.cartas.length).toBeLessThanOrEqual(30);
  }
});

test('nenhum tema pequeno tem carta picante, e nenhum repete texto', () => {
  for (const tema of PEQUENOS) {
    expect(tema.cartas.every(c => c.intensidade !== 'picante')).toBe(true);
    expect(new Set(tema.cartas.map(c => c.texto)).size).toBe(tema.cartas.length);
  }
});

describe('Noite do casal', () => {
  const casal = TEMAS.find(t => t.id === 'noite-do-casal')!;
  const contar = (cat: string, nivel: string) =>
    casal.cartas.filter(c => c.categoriaId === `casal-${cat}` && c.intensidade === nivel).length;

  test('tem as 6 categorias com os nomes das que já existem (mais as especiais)', () => {
    expect(casal.categorias.map(c => c.nome)).toEqual([
      'Perguntas', 'Desafios', 'Temas de conversa', 'Competição', 'Surpresa', 'Cartas especiais',
    ]);
    expect(categoriasEmConflito(atual.categorias, casal)).toHaveLength(5);
  });

  test('tem 287 cartas, divididas por categoria e nível', () => {
    expect(casal.cartas).toHaveLength(287);
    const esperado: Record<string, [number, number, number]> = {
      perguntas: [25, 20, 20],
      desafios: [20, 20, 20],
      temas: [20, 20, 20],
      competicao: [20, 15, 12],
      surpresa: [15, 15, 15],
      especiais: [8, 2, 0],
    };
    for (const [cat, [leve, ousado, picante]] of Object.entries(esperado)) {
      expect([contar(cat, 'leve'), contar(cat, 'ousado'), contar(cat, 'picante')]).toEqual([leve, ousado, picante]);
    }
  });

  test('pontos seguem o nível, ids são únicos e não há texto repetido na mesma categoria', () => {
    const pontos = { leve: 1, ousado: 2, picante: 3 };
    expect(casal.cartas.every(c => c.pontos === pontos[c.intensidade] && c.ativa)).toBe(true);
    expect(new Set(casal.cartas.map(c => c.id)).size).toBe(287);
    const chaves = casal.cartas.map(c => `${c.categoriaId}|${c.texto}`);
    expect(new Set(chaves).size).toBe(287);
  });

  test('cartas com tempo no texto já vêm com cronômetro', () => {
    const tempo = (trecho: string) => casal.cartas.find(c => c.texto.includes(trecho))?.tempoSegundos;
    expect(tempo('Dance comigo por 30 segundos')).toBe(30);
    expect(tempo('Dê um abraço de um minuto')).toBe(60);
    expect(tempo('massagem de dois minutos')).toBe(120);
    expect(tempo('Troquem os celulares por cinco minutos')).toBe(300);
    expect(casal.cartas.filter(c => c.tempoSegundos).length).toBe(14);
  });

  test('texto corrigido: surpresa que já fiz', () => {
    expect(casal.cartas.some(c => c.texto === 'Qual foi a maior surpresa que já fiz para você?')).toBe(true);
  });
});

test('o tema de grupo usa {outro} e {eu}', () => {
  const festa = TEMAS.find(t => t.id === 'festa-com-amigos')!;
  expect(festa.cartas.some(c => c.texto.includes('{outro}'))).toBe(true);
  expect(festa.cartas.some(c => c.texto.includes('{eu}'))).toBe(true);
});

test('mesclar gera ids novos e únicos, sem bater com os existentes', () => {
  const tema = TEMAS.find(t => t.id === 'natal')!;
  const r = mesclarConteudo(atual, tema, { juntarCategoriasMesmoNome: false });
  const idsCartas = r.cartas.map(c => c.id);
  const idsCategorias = r.categorias.map(c => c.id);
  expect(new Set(idsCartas).size).toBe(idsCartas.length);
  expect(new Set(idsCategorias).size).toBe(idsCategorias.length);
  expect(r.cartas).toHaveLength(CARTAS_EXEMPLO.length + tema.cartas.length);
  expect(r.categorias).toHaveLength(CATEGORIAS_PADRAO.length + tema.categorias.length);
  const novas = r.cartas.slice(CARTAS_EXEMPLO.length);
  expect(novas.every(c => !tema.cartas.some(t => t.id === c.id))).toBe(true);
  expect(novas.every(c => idsCategorias.includes(c.categoriaId))).toBe(true);
  expect(r.cartas.slice(0, CARTAS_EXEMPLO.length)).toEqual(CARTAS_EXEMPLO); // as atuais não mudam
});

test('categoriasEmConflito acha nomes iguais, ignorando maiúsculas e espaços', () => {
  expect(categoriasEmConflito(atual.categorias, desafiosDoTema)).toEqual(['Desafios']);
  expect(categoriasEmConflito(atual.categorias, TEMAS.find(t => t.id === 'natal')!)).toEqual([]);
});

test('juntar categorias com o mesmo nome põe as cartas na categoria que já existe', () => {
  const r = mesclarConteudo(atual, desafiosDoTema, { juntarCategoriasMesmoNome: true });
  expect(r.categorias).toHaveLength(CATEGORIAS_PADRAO.length);
  expect(r.cartas.find(c => c.texto === 'Novo desafio')?.categoriaId).toBe('cat-desafios');
});

test('sem juntar, cria outra categoria com nome diferente', () => {
  const r = mesclarConteudo(atual, desafiosDoTema, { juntarCategoriasMesmoNome: false });
  const nova = r.categorias[r.categorias.length - 1];
  expect(nova.nome).toBe('desafios 2'); // o nome do tema, com número para não repetir
  expect(r.cartas.find(c => c.texto === 'Novo desafio')?.categoriaId).toBe(nova.id);
});

test('importar o mesmo tema duas vezes não quebra nada', () => {
  const tema = TEMAS.find(t => t.id === 'viagem')!;
  const uma = mesclarConteudo(atual, tema, { juntarCategoriasMesmoNome: false });
  const duas = mesclarConteudo(uma, tema, { juntarCategoriasMesmoNome: false });
  expect(new Set(duas.cartas.map(c => c.id)).size).toBe(duas.cartas.length);
  expect(new Set(duas.categorias.map(c => c.nome)).size).toBe(duas.categorias.length);
  expect(() => importarConteudo(JSON.stringify({ versao: 1, ...duas }))).not.toThrow();
});
