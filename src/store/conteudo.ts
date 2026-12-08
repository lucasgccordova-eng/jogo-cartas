import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CARTAS_EXEMPLO, CATEGORIAS_PADRAO } from '../data/seed';
import type { Carta, Categoria } from '../types';

interface EstadoConteudo {
  categorias: Categoria[];
  cartas: Carta[];
  salvarCategoria(categoria: Categoria): void;
  /** Apaga a categoria e as cartas dela (a tela pede confirmação antes). */
  apagarCategoria(id: string): void;
  salvarCarta(carta: Carta): void;
  apagarCarta(id: string): void;
  alternarCarta(id: string): void;
  substituirTudo(categorias: Categoria[], cartas: Carta[]): void;
  /** Texto especial mostrado na tela de fim de jogo ('' = nenhum). */
  mensagemFinal: string;
  salvarMensagemFinal(texto: string): void;
  /** Quando o último backup foi baixado (ISO), ou null se nunca. */
  ultimoBackup: string | null;
  marcarBackup(quando: string): void;
  /** Ids dos temas prontos já importados (podem ser importados de novo). */
  temasImportados: string[];
  marcarTemaImportado(id: string): void;
}

/** Cria ou substitui pelo id. */
function salvar<T extends { id: string }>(lista: T[], item: T): T[] {
  return lista.some(x => x.id === item.id)
    ? lista.map(x => (x.id === item.id ? item : x))
    : [...lista, item];
}

export const useConteudo = create<EstadoConteudo>()(
  persist(
    set => ({
      categorias: CATEGORIAS_PADRAO,
      cartas: CARTAS_EXEMPLO,
      salvarCategoria: categoria => set(s => ({ categorias: salvar(s.categorias, categoria) })),
      apagarCategoria: id => set(s => ({
        categorias: s.categorias.filter(c => c.id !== id),
        cartas: s.cartas.filter(c => c.categoriaId !== id),
      })),
      salvarCarta: carta => set(s => ({ cartas: salvar(s.cartas, carta) })),
      apagarCarta: id => set(s => ({ cartas: s.cartas.filter(c => c.id !== id) })),
      alternarCarta: id => set(s => ({
        cartas: s.cartas.map(c => (c.id === id ? { ...c, ativa: !c.ativa } : c)),
      })),
      substituirTudo: (categorias, cartas) => set({ categorias, cartas }),
      mensagemFinal: '',
      salvarMensagemFinal: mensagemFinal => set({ mensagemFinal }),
      ultimoBackup: null,
      marcarBackup: ultimoBackup => set({ ultimoBackup }),
      temasImportados: [],
      marcarTemaImportado: id => set(s => ({
        temasImportados: s.temasImportados.includes(id) ? s.temasImportados : [...s.temasImportados, id],
      })),
    }),
    { name: 'conteudo', version: 1 },
  ),
);
