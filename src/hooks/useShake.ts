import { useEffect, useRef } from 'react';
import { amostraDoEvento, criarDetectorChacoalho } from '../lib/shake';

/** Chama `onShake` quando o celular é chacoalhado, só enquanto `ativo` for true. */
export function useShake(onShake: () => void, ativo: boolean): void {
  const callback = useRef(onShake);
  useEffect(() => { callback.current = onShake; });

  useEffect(() => {
    if (!ativo || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
    const detectar = criarDetectorChacoalho();
    const ouvir = (e: DeviceMotionEvent) => {
      if (detectar(amostraDoEvento(e, e.timeStamp))) callback.current();
    };
    window.addEventListener('devicemotion', ouvir);
    return () => window.removeEventListener('devicemotion', ouvir);
  }, [ativo]);
}
