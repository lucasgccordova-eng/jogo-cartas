import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as motor from '../engine/partida';
import { sortearVez, trocarCarta, type Faltou } from '../engine/sorteio';
import { novoId } from '../lib/random';
import { useConteudo } from './conteudo';
import { completarHistorico } from './migracao';
import type { ConfigPartida, EstadoPartida, Favorito, Participante, Resultado } from '../types';

export type Tela = 'abertura' | 'jogos' | 'home' | 'cartas' | 'nova' | 'partida' | 'passe' | 'fim' | 'memorias' | 'temas' | 'config';

interface EstadoJogo {
  tela: Tela; // não é persistida: o app sempre abre no 12/12
  partida: EstadoPartida | null;
  favoritos: Favorito[];
  ultimosParticipantes: Participante[];
  ultimaConfig: ConfigPartida | null;
  /** Favorito escolhido na Home, a abrir no resumo da Nova Partida (não é persistido). */
  favoritoAberto: ConfigPartida | null;

  ir(tela: Tela): void;
  salvarFavorito(nome: string, config: ConfigPartida): void;
  apagarFavorito(id: string): void;
  /** Config do favorito, ou null se ele não existe mais. Nunca lança erro. */
  carregarFavorito(id: string): ConfigPartida | null;
  /** Abre a Nova Partida direto no resumo com a config do favorito. */
  abrirFavorito(id: string): void;
  iniciar(config: ConfigPartida): void;
  /** Sorteia as cartas da vez; ignorado se já houver cartas ou se não estiver jogando. */
  sortear(): Faltou[];
  revelar(indice: number): void;
  registrarResultado(indice: number, resultado: Resultado): void;
  /** "Sortear novamente" uma carta; false se não houver alternativa ou limite atingido. */
  trocar(indice: number): boolean;
  avancarVez(): void;
  permitirRepeticao(): void;
  encerrar(): void;
  pausar(): void;
  continuar(): void;
}

type Dados = Pick<EstadoJogo, 'partida' | 'favoritos' | 'ultimosParticipantes' | 'ultimaConfig'>;

export const useJogo = create<EstadoJogo>()(
  persist(
    (set, get) => {
      /** Aplica uma função do motor na partida atual (se houver). */
      const naPartida = (f: (p: EstadoPartida) => EstadoPartida) => {
        const { partida } = get();
        if (partida) set({ partida: f(partida) });
      };

      return {
        tela: 'abertura',
        partida: null,
        favoritos: [],
        ultimosParticipantes: [],
        ultimaConfig: null,
        favoritoAberto: null,

        ir: tela => set({ tela }),

        salvarFavorito: (nome, config) =>
          set(s => ({ favoritos: [...s.favoritos, { id: novoId(), nome, config }] })),
        apagarFavorito: id => set(s => ({ favoritos: s.favoritos.filter(f => f.id !== id) })),
        carregarFavorito: id => get().favoritos.find(f => f.id === id)?.config ?? null,
        abrirFavorito: id => {
          const config = get().carregarFavorito(id);
          if (config) set({ favoritoAberto: config, tela: 'nova' });
        },

        iniciar: config => set({
          partida: motor.iniciarPartida(config),
          ultimaConfig: config,
          ultimosParticipantes: config.participantes,
          tela: 'passe',
        }),

        sortear: () => {
          const { partida } = get();
          if (!partida || partida.status !== 'jogando' || partida.cartasDaVez.length > 0) return [];
          const r = sortearVez(
            useConteudo.getState().cartas, partida.config, partida.historico, motor.participanteDaVez(partida));
          set({ partida: motor.aplicarSorteio(partida, r.cartas) });
          return r.faltaram;
        },

        revelar: indice => naPartida(p => motor.revelar(p, indice)),
        registrarResultado: (indice, resultado) => naPartida(p => motor.registrarResultado(p, indice, resultado)),

        trocar: indice => {
          const { partida } = get();
          if (!partida || !motor.podeSortearNovamente(partida)) return false;
          const nova = trocarCarta(
            useConteudo.getState().cartas, partida.config, partida.historico,
            motor.participanteDaVez(partida), partida.cartasDaVez.map(x => x.carta), indice);
          if (!nova) return false;
          set({ partida: motor.trocarNaVez(partida, indice, nova) });
          return true;
        },

        avancarVez: () => {
          naPartida(p => motor.avancarVez(p, useConteudo.getState().categorias));
          set({ tela: get().partida?.status === 'terminada' ? 'fim' : 'passe' });
        },
        permitirRepeticao: () => naPartida(motor.permitirRepeticao),
        encerrar: () => {
          naPartida(p => motor.encerrar(p, useConteudo.getState().categorias));
          set({ tela: 'fim' });
        },
        pausar: () => naPartida(motor.pausar),
        continuar: () => naPartida(motor.continuar),
      };
    },
    {
      name: 'jogo',
      version: 3,
      // Nenhuma migração apaga dados: só completa o que as versões novas precisam.
      migrate: (salvo, versao) => {
        const dados = (salvo ?? {}) as Partial<Dados>;
        const p = dados.partida;
        if (p && versao < 2) {
          // v2: cartas da vez ganham textoFinal (o texto da própria cópia da carta).
          p.cartasDaVez = p.cartasDaVez.map(x => ({ ...x, textoFinal: x.textoFinal ?? x.carta.texto }));
        }
        if (p && versao < 3) {
          // v3: o histórico guarda o que as memórias da noite mostram.
          const { cartas, categorias } = useConteudo.getState();
          p.historico = completarHistorico(p.historico, p.ordemTurnos, p.config.participantes, cartas, categorias);
        }
        return dados as Dados;
      },
      partialize: (s): Dados => ({
        partida: s.partida,
        favoritos: s.favoritos,
        ultimosParticipantes: s.ultimosParticipantes,
        ultimaConfig: s.ultimaConfig,
      }),
      // Ao reabrir o app, uma partida que estava "jogando" volta pausada (cartas escondidas).
      merge: (salvo, atual) => {
        const dados = (salvo ?? {}) as Partial<Dados>;
        const partida = dados.partida?.status === 'jogando'
          ? { ...dados.partida, status: 'pausada' as const }
          : dados.partida ?? null;
        return { ...atual, ...dados, partida, tela: 'abertura', favoritoAberto: null };
      },
    },
  ),
);
