type Armazenamento = Pick<StorageManager, 'persisted' | 'persist'>;

/**
 * Pede ao navegador para não apagar o localStorage sozinho (ex.: celular com pouco espaço).
 * Devolve true se o armazenamento ficou persistente. Nunca lança erro.
 */
export async function pedirArmazenamentoPersistente(
  storage: Armazenamento | undefined = typeof navigator === 'undefined' ? undefined : navigator.storage,
): Promise<boolean> {
  if (!storage?.persist || !storage.persisted) return false;
  try {
    if (await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
