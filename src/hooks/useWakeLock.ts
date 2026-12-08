import { useEffect } from 'react';

/** Mantém a tela acesa enquanto `ativo`. Erros são ignorados em silêncio. */
export function useWakeLock(ativo: boolean): void {
  useEffect(() => {
    if (!ativo || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let cancelado = false;

    const pedir = async () => {
      try {
        const nova = await navigator.wakeLock.request('screen');
        if (cancelado) await nova.release();
        else trava = nova;
      } catch {
        // sem HTTPS, bateria fraca etc.: segue sem a trava
      }
    };
    // o navegador solta a trava quando a aba some; pede de novo ao voltar
    const aoVoltar = () => { if (document.visibilityState === 'visible') void pedir(); };

    void pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      cancelado = true;
      document.removeEventListener('visibilitychange', aoVoltar);
      void trava?.release().catch(() => {});
    };
  }, [ativo]);
}
