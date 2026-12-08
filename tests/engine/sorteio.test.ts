import { describe, expect, test } from 'vitest';
import { montarMonte, sortearVez, trocarCarta } from '../../src/engine/sorteio';
import type { Carta, ConfigPartida, Historico, Intensidade } from '../../src/types';

const rng = () => 0;

function c(id: string, categoriaId: string, intensidade: Intensidade = 'leve', ativa = true): Carta {
  return { id, categoriaId, texto: id, intensidade, pontos: 1, ativa };
}

function config(extra: Partial<ConfigPartida> = {}): ConfigPartida {
  return {
    participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }],
    ordem: 'manual',
    rodadas: null,
    categoriasAtivas: ['cat-perguntas', 'cat-desafios', 'cat-temas'],
    intensidades: ['leve', 'ousado', 'picante'],
    porVez: { tipo: 'aleatorio', quantidade: 2 },
    revelacao: 'individual',
    repetirMesmaPessoa: true,
    repetirEntrePessoas: true,
    sortearNovamente: { ativo: true, limitePorVez: 1 },
    pontuacao: { ativa: true, aoRecusar: 'nada' },
    ...extra,
  };
}

const cartas: Carta[] = [
  c('p1', 'cat-perguntas'), c('p2', 'cat-perguntas'), c('p3', 'cat-perguntas', 'picante'),
  c('d1', 'cat-desafios'),
  c('t1', 'cat-temas'), c('t2', 'cat-temas'),
  c('x1', 'cat-surpresa'),
  c('inativa', 'cat-perguntas', 'leve', false),
];

const ids = (lista: Carta[]) => lista.map(x => x.id).sort();

describe('montarMonte', () => {
  test('montarMonte filtra inativas, categorias desligadas e intensidades fora do filtro', () => {
    const monte = montarMonte(cartas, config({ intensidades: ['leve'] }), [], 'a');
    expect(ids(monte)).toEqual(['d1', 'p1', 'p2', 't1', 't2']);
  });

  const historico: Historico[] = [
    { participanteId: 'a', cartaId: 'p1' },
    { participanteId: 'b', cartaId: 'p2' },
  ];

  test('repetirMesmaPessoa=false exclui cartas já recebidas por essa pessoa', () => {
    const monte = montarMonte(cartas, config({ repetirMesmaPessoa: false }), historico, 'a');
    expect(ids(monte)).not.toContain('p1');
    expect(ids(monte)).toContain('p2');
  });

  test('repetirEntrePessoas=false exclui cartas recebidas por outras pessoas', () => {
    const monte = montarMonte(cartas, config({ repetirEntrePessoas: false }), historico, 'a');
    expect(ids(monte)).toContain('p1');
    expect(ids(monte)).not.toContain('p2');
  });

  test('as duas chaves false: nenhuma carta do histórico volta', () => {
    const monte = montarMonte(
      cartas, config({ repetirMesmaPessoa: false, repetirEntrePessoas: false }), historico, 'a');
    expect(ids(monte)).not.toContain('p1');
    expect(ids(monte)).not.toContain('p2');
    expect(ids(monte)).toContain('p3');
  });
});

describe('sortearVez', () => {
  test('modo aleatório retorna N cartas distintas', () => {
    const r = sortearVez(cartas, config({ porVez: { tipo: 'aleatorio', quantidade: 3 } }), [], 'a', rng);
    expect(r.cartas).toHaveLength(3);
    expect(new Set(r.cartas.map(x => x.id)).size).toBe(3);
    expect(r.faltaram).toEqual([]);
  });

  test('modo receita {desafios:2, perguntas:2, temas:1} retorna exatamente essas contagens', () => {
    const mais = [...cartas, c('d2', 'cat-desafios')];
    const cfg = config({
      porVez: { tipo: 'receita', receita: { 'cat-desafios': 2, 'cat-perguntas': 2, 'cat-temas': 1 } },
    });
    const r = sortearVez(mais, cfg, [], 'a', rng);
    const conta = (cat: string) => r.cartas.filter(x => x.categoriaId === cat).length;
    expect(conta('cat-desafios')).toBe(2);
    expect(conta('cat-perguntas')).toBe(2);
    expect(conta('cat-temas')).toBe(1);
    expect(r.cartas).toHaveLength(5);
    expect(r.faltaram).toEqual([]);
  });

  test('receita pede 3 desafios, só existe 1: retorna 1 e faltaram=[{categoriaId:"cat-desafios",pedidas:3,obtidas:1}]', () => {
    const cfg = config({ porVez: { tipo: 'receita', receita: { 'cat-desafios': 3 } } });
    const r = sortearVez(cartas, cfg, [], 'a', rng);
    expect(ids(r.cartas)).toEqual(['d1']);
    expect(r.faltaram).toEqual([{ categoriaId: 'cat-desafios', pedidas: 3, obtidas: 1 }]);
  });

  test('monte vazio: retorna cartas=[] sem lançar erro', () => {
    const r = sortearVez(cartas, config({ categoriasAtivas: [] }), [], 'a', rng);
    expect(r.cartas).toEqual([]);
  });
});

describe('trocarCarta', () => {
  test('trocarCarta no modo receita devolve carta da mesma categoria, diferente das atuais', () => {
    const cfg = config({ porVez: { tipo: 'receita', receita: { 'cat-perguntas': 2, 'cat-temas': 1 } } });
    const atuais = [cartas[0], cartas[1], cartas[4]]; // p1, p2, t1
    const nova = trocarCarta(cartas, cfg, [], 'a', atuais, 0, rng);
    expect(nova?.id).toBe('p3');
  });

  test('trocarCarta sem alternativa devolve null', () => {
    const cfg = config({ porVez: { tipo: 'receita', receita: { 'cat-desafios': 1 } } });
    const atuais = [cartas[3]]; // d1, único desafio
    expect(trocarCarta(cartas, cfg, [], 'a', atuais, 0, rng)).toBeNull();
  });
});
