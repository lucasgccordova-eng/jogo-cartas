import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Preferencias {
  sons: boolean; // desligado por padrão
  volume: number; // 0 a 1
  ligarSons(ligado: boolean): void;
  mudarVolume(volume: number): void;
}

export const usePreferencias = create<Preferencias>()(
  persist(
    set => ({
      sons: false,
      volume: 0.7,
      ligarSons: sons => set({ sons }),
      mudarVolume: volume => set({ volume: Math.min(1, Math.max(0, volume)) }),
    }),
    { name: 'preferencias', version: 1 },
  ),
);
