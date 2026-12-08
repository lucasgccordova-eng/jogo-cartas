import { expect, test, vi } from 'vitest';
import { pedirArmazenamentoPersistente } from '../../src/lib/armazenamento';

test('pede armazenamento persistente quando ainda não é persistente', async () => {
  const persist = vi.fn().mockResolvedValue(true);
  const storage = { persisted: vi.fn().mockResolvedValue(false), persist };
  expect(await pedirArmazenamentoPersistente(storage)).toBe(true);
  expect(persist).toHaveBeenCalledOnce();
});

test('não pede de novo se já é persistente', async () => {
  const persist = vi.fn();
  const storage = { persisted: vi.fn().mockResolvedValue(true), persist };
  expect(await pedirArmazenamentoPersistente(storage)).toBe(true);
  expect(persist).not.toHaveBeenCalled();
});

test('navegador sem a API ou com erro não quebra o app', async () => {
  expect(await pedirArmazenamentoPersistente(undefined)).toBe(false);
  const storage = { persisted: vi.fn().mockRejectedValue(new Error('x')), persist: vi.fn() };
  expect(await pedirArmazenamentoPersistente(storage)).toBe(false);
});
