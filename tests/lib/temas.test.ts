import { expect, test } from 'vitest';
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

test('os 3 temas prontos passam na validação do importar', () => {
  expect(TEMAS.map(t => t.id)).toEqual(['natal', 'viagem', 'festa-com-amigos']);
  for (const tema of TEMAS) {
    const lido = importarConteudo(JSON.stringify(tema));
    expect(lido.cartas.length).toBeGreaterThanOrEqual(20);
    expect(lido.cartas.length).toBeLessThanOrEqual(30);
    expect(tema.nome && tema.emoji && tema.descricao).toBeTruthy();
  }
});

test('nenhum tema pronto tem carta picante, e nenhum repete texto', () => {
  for (const tema of TEMAS) {
    expect(tema.cartas.every(c => c.intensidade !== 'picante')).toBe(true);
    expect(new Set(tema.cartas.map(c => c.texto)).size).toBe(tema.cartas.length);
  }
});

test('o tema de grupo usa {outro} e {eu}', () => {
  const festa = TEMAS.find(t => t.id === 'festa-com-amigos')!;
  expect(festa.cartas.some(c => c.texto.includes('{outro}'))).toBe(true);
  expect(festa.cartas.some(c => c.texto.includes('{eu}'))).toBe(true);
});

test('mesclar gera ids novos e únicos, sem bater com os existentes', () => {
  const tema = TEMAS[0];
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
  expect(categoriasEmConflito(atual.categorias, TEMAS[0])).toEqual([]);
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
  const tema = TEMAS[1];
  const uma = mesclarConteudo(atual, tema, { juntarCategoriasMesmoNome: false });
  const duas = mesclarConteudo(uma, tema, { juntarCategoriasMesmoNome: false });
  expect(new Set(duas.cartas.map(c => c.id)).size).toBe(duas.cartas.length);
  expect(new Set(duas.categorias.map(c => c.nome)).size).toBe(duas.categorias.length);
  expect(() => importarConteudo(JSON.stringify({ versao: 1, ...duas }))).not.toThrow();
});
