import { expect, test } from 'vitest';
import { montarMemoria, memoriaParaTexto } from '../../src/lib/memorias';
import type { ConfigPartida, EstadoPartida, Historico } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }],
  ordem: 'manual', rodadas: 2, categoriasAtivas: [], intensidades: ['leve'],
  porVez: { tipo: 'aleatorio', quantidade: 1 }, revelacao: 'individual',
  repetirMesmaPessoa: true, repetirEntrePessoas: true,
  sortearNovamente: { ativo: false, limitePorVez: 0 }, pontuacao: { ativa: true, aoRecusar: 'nada' },
};
const perguntas = { nome: 'Perguntas', emoji: '💬' };
const desafios = { nome: 'Desafios', emoji: '🔥' };
const historico: Historico[] = [
  { participanteId: 'a', cartaId: '1', resultado: 'cumpriu', rodada: 1, nome: 'Lucas', categoria: perguntas, textoFinal: 'O que você mais gosta na Bia?' },
  { participanteId: 'b', cartaId: '2', resultado: 'recusou', rodada: 1, nome: 'Bia', categoria: desafios, textoFinal: 'Imite o Lucas dançando' },
  { participanteId: 'a', cartaId: '3', rodada: 2, nome: 'Lucas', categoria: perguntas, textoFinal: 'Qual seu sonho?' },
];
const estado: EstadoPartida = {
  config, ordemTurnos: ['a', 'b'], rodadaAtual: 2, vezAtual: 1, cartasDaVez: [], sorteiosNovamenteUsados: 0,
  historico, placar: { a: 1, b: 3 }, status: 'terminada',
};
const quando = new Date(2026, 11, 12, 22, 30);

test('a memória tem todas as cartas, na ordem, com o texto final', () => {
  const m = montarMemoria(estado, quando, 'm1');
  expect(m.id).toBe('m1');
  expect(m.data).toBe(quando.toISOString());
  expect(m.participantes).toEqual(['Lucas', 'Bia']);
  expect(m.cartas.map(c => c.texto)).toEqual(['O que você mais gosta na Bia?', 'Imite o Lucas dançando', 'Qual seu sonho?']);
  expect(m.cartas[1]).toEqual({ rodada: 1, nome: 'Bia', categoria: desafios, texto: 'Imite o Lucas dançando', resultado: 'recusou' });
});

test('com pontuação, o placar vem do maior para o menor', () => {
  expect(montarMemoria(estado, quando).placar).toEqual([{ nome: 'Bia', pontos: 3 }, { nome: 'Lucas', pontos: 1 }]);
});

test('o texto para compartilhar bate com o exemplo', () => {
  expect(memoriaParaTexto(montarMemoria(estado, quando))).toBe(
`💜 Memórias da noite
📅 12/12/2026
👥 Lucas e Bia

🏆 Placar
Bia: 3
Lucas: 1

Rodada 1
✅ Lucas (💬 Perguntas): O que você mais gosta na Bia?
❌ Bia (🔥 Desafios): Imite o Lucas dançando

Rodada 2
— Lucas (💬 Perguntas): Qual seu sonho?`);
});

test('sem pontuação, o placar não aparece no texto', () => {
  const semPontos = { ...estado, config: { ...config, pontuacao: { ativa: false, aoRecusar: 'nada' as const } } };
  const m = montarMemoria(semPontos, quando);
  expect(m.placar).toBeNull();
  expect(memoriaParaTexto(m)).not.toContain('Placar');
});
