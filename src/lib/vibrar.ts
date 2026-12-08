/** Vibra o celular; não faz nada onde não há suporte. */
export function vibrar(padrao: number | number[]): void {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    // sem vibração, sem problema
  }
}
