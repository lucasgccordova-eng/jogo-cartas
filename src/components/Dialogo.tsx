import { useEffect, useRef, type HTMLAttributes } from 'react';

const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])';

/**
 * Caixa modal acessível: ao abrir, leva o foco para o primeiro controle; o Tab fica preso dentro;
 * Esc chama onFechar (se houver); ao fechar, devolve o foco para onde estava.
 */
export default function Dialogo({ onFechar, role = 'dialog', ...resto }: HTMLAttributes<HTMLDivElement> & {
  onFechar?: () => void;
  role?: 'dialog' | 'alertdialog';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  useEffect(() => {
    const caixa = ref.current;
    if (!caixa) return;
    const anterior = document.activeElement as HTMLElement | null;
    const focaveis = () => [...caixa.querySelectorAll<HTMLElement>(FOCAVEIS)];
    focaveis()[0]?.focus();

    function tecla(e: KeyboardEvent) {
      if (e.key === 'Escape' && fechar.current) {
        e.preventDefault();
        fechar.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = focaveis();
      if (lista.length === 0) return;
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    }

    caixa.addEventListener('keydown', tecla);
    return () => {
      caixa.removeEventListener('keydown', tecla);
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  return <div ref={ref} role={role} aria-modal="true" {...resto} />;
}
