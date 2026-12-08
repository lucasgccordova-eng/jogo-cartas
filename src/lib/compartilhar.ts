export type ResultadoCompartilhar = 'compartilhado' | 'copiado' | 'cancelado' | 'falhou';

/** Abre o compartilhar do celular; sem ele, copia para a área de transferência. */
export async function compartilharTexto(titulo: string, texto: string): Promise<ResultadoCompartilhar> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: titulo, text: texto });
      return 'compartilhado';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelado';
      // outro erro: tenta copiar
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
    return 'copiado';
  } catch {
    return 'falhou';
  }
}
