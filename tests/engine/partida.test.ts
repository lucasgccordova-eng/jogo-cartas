import { describe, expect, test } from 'vitest';
import {
  aplicarSorteio, avancarVez, continuar, encerrar, iniciarPartida, participanteDaVez, pausar,
  permitirRepeticao, podeSortearNovamente, registrarResultado, revelar, trocarNaVez,
} from '../../src/engine/partida';

test('permitirRepeticao liga as duas chaves de repetição só na config da partida', () => {
  const cfg = config({ repetirMesmaPessoa: false, repetirEntrePessoas: false });
  const e = permitirRepeticao(iniciarPartida(cfg));
  expect(e.config.repetirMesmaPessoa).toBe(true);
  expect(e.config.repetirEntrePessoas).toBe(true);
  expect(cfg.repetirMesmaPessoa).toBe(false); // a config original não muda
});
import type { Carta, ConfigPartida, Intensidade } from '../../src/types';

function c(id: string, intensidade: Intensidade = 'leve', pontos = 1): Carta {
  return { id, categoriaId: 'cat-desafios', texto: id, intensidade, pontos, ativa: true };
}

function config(extra: Partial<ConfigPartida> = {}): ConfigPartida {
  return {
    participantes: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }, { id: 'c', nome: 'C' }],
    ordem: 'manual',
    rodadas: null,
    categoriasAtivas: ['cat-desafios'],
    intensidades: ['leve', 'ousado', 'picante'],
    porVez: { tipo: 'aleatorio', quantidade: 2 },
    revelacao: 'individual',
    repetirMesmaPessoa: true,
    repetirEntrePessoas: true,
    sortearNovamente: { ativo: true, limitePorVez: 1 },
    pontuacao: { ativa: true, aoRecusar: 'perdePontos' },
    ...extra,
  };
}

const comCartas = (cfg: ConfigPartida) =>
  aplicarSorteio(iniciarPartida(cfg), [c('x', 'picante', 3), c('y', 'leve', 1)]);

describe('início', () => {
  test('ordem manual mantém a ordem; ordem aleatória embaralha com o rng', () => {
    expect(iniciarPartida(config()).ordemTurnos).toEqual(['a', 'b', 'c']);
    const aleatoria = iniciarPartida(config({ ordem: 'aleatoria' }), () => 0);
    expect([...aleatoria.ordemTurnos].sort()).toEqual(['a', 'b', 'c']);
    expect(aleatoria.ordemTurnos).not.toEqual(['a', 'b', 'c']);
  });

  test('placar começa com 0 para todos', () => {
    const e = iniciarPartida(config());
    expect(e.placar).toEqual({ a: 0, b: 0, c: 0 });
    expect(e.status).toBe('jogando');
    expect(e.rodadaAtual).toBe(1);
    expect(participanteDaVez(e)).toBe('a');
  });
});

describe('cartas da vez e pontos', () => {
  test('aplicarSorteio em lote deixa todas reveladas; individual deixa todas viradas', () => {
    expect(comCartas(config({ revelacao: 'lote' })).cartasDaVez.every(x => x.revelada)).toBe(true);
    const individual = comCartas(config());
    expect(individual.cartasDaVez.every(x => !x.revelada)).toBe(true);
    expect(revelar(individual, 1).cartasDaVez.map(x => x.revelada)).toEqual([false, true]);
  });

  test('cumpriu soma pontos da carta; recusou com perdePontos subtrai', () => {
    let e = comCartas(config());
    e = registrarResultado(e, 0, 'cumpriu');
    expect(e.placar.a).toBe(3);
    e = registrarResultado(e, 1, 'recusou');
    expect(e.placar.a).toBe(2);
  });

  test('recusou com prenda ou nada não mexe no placar', () => {
    for (const aoRecusar of ['prenda', 'nada'] as const) {
      const e = registrarResultado(comCartas(config({ pontuacao: { ativa: true, aoRecusar } })), 0, 'recusou');
      expect(e.placar.a).toBe(0);
      expect(e.cartasDaVez[0].resultado).toBe('recusou');
    }
  });

  test('trocar cumpriu→recusou recalcula o placar corretamente', () => {
    let e = registrarResultado(comCartas(config()), 0, 'cumpriu');
    e = registrarResultado(e, 0, 'recusou');
    expect(e.placar.a).toBe(-3);
    e = registrarResultado(e, 0, 'cumpriu');
    expect(e.placar.a).toBe(3);
  });

  test('pontuação desligada: placar não muda', () => {
    const e = registrarResultado(
      comCartas(config({ pontuacao: { ativa: false, aoRecusar: 'perdePontos' } })), 0, 'cumpriu');
    expect(e.placar.a).toBe(0);
  });

  test('trocarNaVez incrementa o contador; podeSortearNovamente false ao atingir o limite ou com sortearNovamente.ativo=false', () => {
    let e = comCartas(config());
    expect(podeSortearNovamente(e)).toBe(true);
    e = trocarNaVez(e, 0, c('z'));
    expect(e.cartasDaVez[0].carta.id).toBe('z');
    expect(e.sorteiosNovamenteUsados).toBe(1);
    expect(podeSortearNovamente(e)).toBe(false);
    expect(podeSortearNovamente(comCartas(config({ sortearNovamente: { ativo: false, limitePorVez: 5 } })))).toBe(false);
  });
});

describe('vez e rodadas', () => {
  test('avancarVez move as cartas da vez para o histórico e limpa cartasDaVez', () => {
    const e = avancarVez(registrarResultado(comCartas(config()), 0, 'cumpriu'));
    expect(e.cartasDaVez).toEqual([]);
    expect(e.historico.map(h => ({ participanteId: h.participanteId, cartaId: h.cartaId, resultado: h.resultado })))
      .toEqual([
        { participanteId: 'a', cartaId: 'x', resultado: 'cumpriu' },
        { participanteId: 'a', cartaId: 'y', resultado: undefined },
      ]);
    expect(participanteDaVez(e)).toBe('b');
    expect(e.sorteiosNovamenteUsados).toBe(0);
  });

  test('avancarVez no último jogador passa para a próxima rodada', () => {
    let e = iniciarPartida(config());
    e = avancarVez(avancarVez(avancarVez(e)));
    expect(e.rodadaAtual).toBe(2);
    expect(participanteDaVez(e)).toBe('a');
  });

  test('rodadas=2: depois da última vez da rodada 2, status = terminada', () => {
    let e = iniciarPartida(config({ rodadas: 2 }));
    for (let i = 0; i < 5; i++) e = avancarVez(e);
    expect(e.status).toBe('jogando');
    e = avancarVez(e);
    expect(e.status).toBe('terminada');
  });

  test('rodadas=null nunca termina sozinha; encerrar() termina', () => {
    let e = iniciarPartida(config());
    for (let i = 0; i < 30; i++) e = avancarVez(e);
    expect(e.status).toBe('jogando');
    expect(encerrar(e).status).toBe('terminada');
  });

  test('pausar/continuar alternam o status sem mexer em cartasDaVez', () => {
    const e = comCartas(config());
    const pausada = pausar(e);
    expect(pausada.status).toBe('pausada');
    expect(pausada.cartasDaVez).toEqual(e.cartasDaVez);
    const de_volta = continuar(pausada);
    expect(de_volta.status).toBe('jogando');
    expect(de_volta.cartasDaVez).toEqual(e.cartasDaVez);
  });
});

describe('textoFinal ({outro} e {eu})', () => {
  const cfg2 = () => config({ participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Bia' }] });
  const marcada: Carta = { ...c('m'), texto: '{eu} beija {outro}' };

  test('aplicarSorteio grava o texto com os nomes de quem joga e do outro', () => {
    const e = aplicarSorteio(iniciarPartida(cfg2()), [marcada]);
    expect(e.cartasDaVez[0].textoFinal).toBe('Lucas beija Bia');
    expect(e.cartasDaVez[0].carta.texto).toBe('{eu} beija {outro}'); // a cópia da carta não muda
  });

  test('trocarNaVez grava o textoFinal da carta nova', () => {
    const e = trocarNaVez(aplicarSorteio(iniciarPartida(cfg2()), [c('x')]), 0, marcada);
    expect(e.cartasDaVez[0].textoFinal).toBe('Lucas beija Bia');
  });

  test('pausar, continuar, revelar e marcar resultado não mudam o textoFinal', () => {
    let e = aplicarSorteio(iniciarPartida(cfg2()), [marcada]);
    e = registrarResultado(revelar(continuar(pausar(e)), 0), 0, 'cumpriu');
    expect(e.cartasDaVez[0].textoFinal).toBe('Lucas beija Bia');
  });
});

describe('histórico completo (memórias da noite)', () => {
  const categorias = [{ id: 'cat-desafios', nome: 'Desafios', emoji: '🔥', cor: '#f0f', ativa: true }];

  test('avancarVez grava rodada, nome, categoria, texto final e resultado', () => {
    let e = aplicarSorteio(iniciarPartida(config()), [{ ...c('x'), texto: '{eu} canta' }]);
    e = avancarVez(registrarResultado(e, 0, 'recusou'), categorias);
    expect(e.historico[0]).toEqual({
      participanteId: 'a', cartaId: 'x', resultado: 'recusou',
      rodada: 1, nome: 'A', categoria: { nome: 'Desafios', emoji: '🔥' }, textoFinal: 'A canta',
    });
  });

  test('a rodada gravada acompanha a rodada da partida', () => {
    let e = iniciarPartida(config());
    for (let i = 0; i < 3; i++) e = avancarVez(aplicarSorteio(e, [c('x')]), categorias);
    e = avancarVez(aplicarSorteio(e, [c('y')]), categorias);
    expect(e.historico.map(h => h.rodada)).toEqual([1, 1, 1, 2]);
  });

  test('categoria que não existe mais fica sem nome', () => {
    const e = avancarVez(comCartas(config()), []);
    expect(e.historico[0].categoria).toEqual({ nome: '', emoji: '🃏' });
  });

  test('encerrar com cartas viradas na mesa grava essas cartas no histórico', () => {
    let e = comCartas(config()); // revelação individual: nenhuma virada ainda
    e = revelar(e, 0);
    e = encerrar(e, categorias);
    expect(e.historico.map(h => h.cartaId)).toEqual(['x']);
    expect(e.cartasDaVez).toEqual([]);
  });
});
