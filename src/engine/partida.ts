import { embaralhar } from '../lib/random';
import { preencherMarcadores } from './marcadores';
import type { Carta, CartaDaVez, Categoria, ConfigPartida, EstadoPartida, Historico, Resultado, Rng } from '../types';

export function iniciarPartida(config: ConfigPartida, rng: Rng = Math.random): EstadoPartida {
  const ids = config.participantes.map(p => p.id);
  return {
    config,
    ordemTurnos: config.ordem === 'aleatoria' ? embaralhar(ids, rng) : ids,
    rodadaAtual: 1,
    vezAtual: 0,
    cartasDaVez: [],
    sorteiosNovamenteUsados: 0,
    historico: [],
    placar: Object.fromEntries(ids.map(id => [id, 0])),
    status: 'jogando',
  };
}

export function participanteDaVez(estado: EstadoPartida): string {
  return estado.ordemTurnos[estado.vezAtual];
}

/** Texto da carta com os nomes de quem joga e de outra pessoa (fica gravado na vez). */
function textoFinal(estado: EstadoPartida, carta: Carta, rng: Rng): string {
  return preencherMarcadores(carta.texto, participanteDaVez(estado), estado.config.participantes, rng);
}

export function aplicarSorteio(estado: EstadoPartida, cartas: Carta[], rng: Rng = Math.random): EstadoPartida {
  const revelada = estado.config.revelacao === 'lote';
  return {
    ...estado,
    cartasDaVez: cartas.map(carta => ({ carta, textoFinal: textoFinal(estado, carta, rng), revelada })),
  };
}

function trocarItem(estado: EstadoPartida, indice: number, item: CartaDaVez): CartaDaVez[] {
  return estado.cartasDaVez.map((x, i) => (i === indice ? item : x));
}

export function revelar(estado: EstadoPartida, indice: number): EstadoPartida {
  const item = estado.cartasDaVez[indice];
  if (!item) return estado;
  return { ...estado, cartasDaVez: trocarItem(estado, indice, { ...item, revelada: true }) };
}

/** Quanto um resultado vale no placar, conforme a configuração. */
function efeito(config: ConfigPartida, item: CartaDaVez): number {
  if (!config.pontuacao.ativa || !item.resultado) return 0;
  if (item.resultado === 'cumpriu') return item.carta.pontos;
  return config.pontuacao.aoRecusar === 'perdePontos' ? -item.carta.pontos : 0;
}

function somarNoPlacar(estado: EstadoPartida, delta: number): Record<string, number> {
  if (delta === 0) return estado.placar;
  const id = participanteDaVez(estado);
  return { ...estado.placar, [id]: (estado.placar[id] ?? 0) + delta };
}

/** Desfaz o efeito do resultado anterior antes de aplicar o novo. */
export function registrarResultado(estado: EstadoPartida, indice: number, resultado: Resultado): EstadoPartida {
  const item = estado.cartasDaVez[indice];
  if (!item) return estado;
  const novo = { ...item, resultado };
  const delta = efeito(estado.config, novo) - efeito(estado.config, item);
  return {
    ...estado,
    cartasDaVez: trocarItem(estado, indice, novo),
    placar: somarNoPlacar(estado, delta),
  };
}

export function podeSortearNovamente(estado: EstadoPartida): boolean {
  const { ativo, limitePorVez } = estado.config.sortearNovamente;
  return ativo && estado.sorteiosNovamenteUsados < limitePorVez;
}

/** Troca a carta `indice` pela nova; desfaz o efeito de um resultado já marcado. */
export function trocarNaVez(estado: EstadoPartida, indice: number, nova: Carta, rng: Rng = Math.random): EstadoPartida {
  const item = estado.cartasDaVez[indice];
  if (!item) return estado;
  return {
    ...estado,
    cartasDaVez: trocarItem(estado, indice, { carta: nova, textoFinal: textoFinal(estado, nova, rng), revelada: item.revelada }),
    placar: somarNoPlacar(estado, -efeito(estado.config, item)),
    sorteiosNovamenteUsados: estado.sorteiosNovamenteUsados + 1,
  };
}

/** Registro de uma carta jogada, com cópias de tudo o que as memórias da noite mostram. */
function paraHistorico(estado: EstadoPartida, item: CartaDaVez, categorias: Categoria[]): Historico {
  const participanteId = participanteDaVez(estado);
  const categoria = categorias.find(c => c.id === item.carta.categoriaId);
  return {
    participanteId,
    cartaId: item.carta.id,
    resultado: item.resultado,
    rodada: estado.rodadaAtual,
    nome: estado.config.participantes.find(p => p.id === participanteId)?.nome ?? '',
    categoria: categoria ? { nome: categoria.nome, emoji: categoria.emoji } : { nome: '', emoji: '🃏' },
    textoFinal: item.textoFinal,
  };
}

export function avancarVez(estado: EstadoPartida, categorias: Categoria[] = []): EstadoPartida {
  const historico = [...estado.historico, ...estado.cartasDaVez.map(x => paraHistorico(estado, x, categorias))];
  const base = { ...estado, historico, cartasDaVez: [], sorteiosNovamenteUsados: 0 };

  const proxima = estado.vezAtual + 1;
  if (proxima < estado.ordemTurnos.length) return { ...base, vezAtual: proxima };

  const { rodadas } = estado.config;
  if (rodadas !== null && estado.rodadaAtual >= rodadas) return { ...base, status: 'terminada' };
  return { ...base, vezAtual: 0, rodadaAtual: estado.rodadaAtual + 1 };
}

/** Quando o monte acaba: libera repetição só nesta partida (a config salva não muda). */
export function permitirRepeticao(estado: EstadoPartida): EstadoPartida {
  return { ...estado, config: { ...estado.config, repetirMesmaPessoa: true, repetirEntrePessoas: true } };
}

/** Termina a partida; cartas já viradas na mesa contam como jogadas. */
export function encerrar(estado: EstadoPartida, categorias: Categoria[] = []): EstadoPartida {
  const viradas = estado.cartasDaVez.filter(x => x.revelada).map(x => paraHistorico(estado, x, categorias));
  return { ...estado, historico: [...estado.historico, ...viradas], cartasDaVez: [], status: 'terminada' };
}

export function pausar(estado: EstadoPartida): EstadoPartida {
  return estado.status === 'jogando' ? { ...estado, status: 'pausada' } : estado;
}

export function continuar(estado: EstadoPartida): EstadoPartida {
  return estado.status === 'pausada' ? { ...estado, status: 'jogando' } : estado;
}
