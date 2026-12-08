import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Memoria } from '../types';

export const LIMITE_MEMORIAS = 50;

interface EstadoMemorias {
  memorias: Memoria[]; // mais recente primeiro
  /** false se já há LIMITE_MEMORIAS noites (nada é apagado sozinho). */
  guardar(memoria: Memoria): boolean;
  apagar(id: string): void;
}

export const useMemorias = create<EstadoMemorias>()(
  persist(
    (set, get) => ({
      memorias: [],
      guardar: memoria => {
        const { memorias } = get();
        if (memorias.some(m => m.id === memoria.id)) return true;
        if (memorias.length >= LIMITE_MEMORIAS) return false;
        set({ memorias: [memoria, ...memorias] });
        return true;
      },
      apagar: id => set(s => ({ memorias: s.memorias.filter(m => m.id !== id) })),
    }),
    { name: 'memorias', version: 1 },
  ),
);
