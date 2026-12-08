import { expect, test } from 'vitest';
import { validarConfig } from '../../src/engine/validacao';
import { CARTAS_EXEMPLO } from '../../src/data/seed';
import type { ConfigPartida } from '../../src/types';

function config(extra: Partial<ConfigPartida> = {}): ConfigPartida {
  return {
    participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }],
    ordem: 'manual',
    rodadas: 3,
    categoriasAtivas: ['cat-perguntas', 'cat-desafios'],
    intensidades: ['leve'],
    porVez: { tipo: 'aleatorio', quantidade: 2 },
    revelacao: 'individual',
    repetirMesmaPessoa: false,
    repetirEntrePessoas: false,
    sortearNovamente: { ativo: true, limitePorVez: 1 },
    pontuacao: { ativa: true, aoRecusar: 'nada' },
    ...extra,
  };
}

test('config válida não gera mensagens', () => {
  expect(validarConfig(config(), CARTAS_EXEMPLO)).toEqual([]);
});

test('validarConfig: <2 participantes, sem categorias, sem intensidades, quantidade 0, receita zerada e nenhuma carta elegível geram mensagens', () => {
  const casos: Partial<ConfigPartida>[] = [
    { participantes: [{ id: 'a', nome: 'A' }] },
    { categoriasAtivas: [] },
    { intensidades: [] },
    { porVez: { tipo: 'aleatorio', quantidade: 0 } },
    { porVez: { tipo: 'receita', receita: { 'cat-perguntas': 0, 'cat-desafios': 0 } } },
  ];
  for (const caso of casos) {
    expect(validarConfig(config(caso), CARTAS_EXEMPLO).length).toBeGreaterThan(0);
  }
  // categorias e níveis ligados, mas nenhuma carta deles existe
  expect(validarConfig(config(), [])).toContain(
    'Não há cartas com essas categorias e níveis. Ligue mais categorias ou níveis no passo 2.');
  expect(validarConfig(config({ intensidades: [] }), CARTAS_EXEMPLO)).toContain('Escolha pelo menos um nível.');
});
