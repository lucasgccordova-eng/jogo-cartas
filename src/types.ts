export type Rng = () => number;

export type Intensidade = 'leve' | 'ousado' | 'picante';

export interface Categoria {
  id: string;
  nome: string;
  emoji: string;
  cor: string;
  ativa: boolean; // padrão ao montar partida
}

export interface Carta {
  id: string;
  categoriaId: string;
  texto: string;
  intensidade: Intensidade;
  pontos: number; // padrão: leve 1, ousado 2, picante 3 (editável)
  ativa: boolean; // dá para "aposentar" uma carta sem apagar
  tempoSegundos?: number; // cronômetro opcional (desafios)
}

export interface Participante {
  id: string;
  nome: string;
}

export interface ConfigPartida {
  participantes: Participante[]; // a ordem do array É a ordem de jogo
  ordem: 'manual' | 'aleatoria';
  rodadas: number | null; // null = sem limite
  categoriasAtivas: string[];
  intensidades: Intensidade[]; // filtro de nível
  porVez:
    | { tipo: 'aleatorio'; quantidade: number }
    | { tipo: 'receita'; receita: Record<string /* categoriaId */, number> };
  revelacao: 'individual' | 'lote';
  repetirMesmaPessoa: boolean; // carta pode sair de novo para quem já a recebeu?
  repetirEntrePessoas: boolean; // carta que saiu para A pode sair para B?
  sortearNovamente: { ativo: boolean; limitePorVez: number };
  pontuacao: { ativa: boolean; aoRecusar: 'perdePontos' | 'prenda' | 'nada' };
}

export interface Favorito {
  id: string;
  nome: string;
  config: ConfigPartida;
}

export type Resultado = 'cumpriu' | 'recusou';

export type Historico = {
  participanteId: string;
  cartaId: string;
  resultado?: Resultado;
  // Para as memórias da noite (cópias: sobrevivem a edição/remoção da carta e da categoria).
  rodada: number;
  nome: string;
  categoria: { nome: string; emoji: string };
  textoFinal: string;
};

export interface CartaDaVez {
  carta: Carta; // cópia da carta sorteada (sobrevive a edição/remoção)
  textoFinal: string; // texto com {eu} e {outro} já trocados no sorteio
  revelada: boolean;
  resultado?: Resultado;
}

export interface EstadoPartida {
  config: ConfigPartida; // cópia congelada no início
  ordemTurnos: string[]; // ids dos participantes
  rodadaAtual: number;
  vezAtual: number; // índice em ordemTurnos
  cartasDaVez: CartaDaVez[];
  sorteiosNovamenteUsados: number;
  historico: Historico[];
  placar: Record<string, number>;
  status: 'jogando' | 'pausada' | 'terminada';
}

export interface CartaDaMemoria {
  rodada: number;
  nome: string;
  categoria: { nome: string; emoji: string };
  texto: string;
  resultado?: Resultado;
}

/** Uma noite guardada: cópia de tudo, não depende das cartas nem da partida. */
export interface Memoria {
  id: string;
  data: string; // ISO
  participantes: string[];
  placar: { nome: string; pontos: number }[] | null; // null = jogaram sem pontuação
  cartas: CartaDaMemoria[];
}
