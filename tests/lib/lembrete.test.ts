import { expect, test } from 'vitest';
import { lembreteBackup } from '../../src/lib/lembrete';

const agora = new Date(2026, 11, 12, 21, 0); // 12/12/2026 21h

test('sem backup nenhum, avisa e marca como atrasado', () => {
  expect(lembreteBackup(null, agora)).toEqual({ texto: 'Você ainda não fez nenhum backup.', atrasado: true });
});

test('conta dias de calendário: hoje, ontem, há N dias', () => {
  expect(lembreteBackup(new Date(2026, 11, 12, 8, 0).toISOString(), agora).texto).toBe('Seu último backup foi hoje.');
  expect(lembreteBackup(new Date(2026, 11, 11, 23, 0).toISOString(), agora).texto).toBe('Seu último backup foi ontem.');
  expect(lembreteBackup(new Date(2026, 11, 7, 10, 0).toISOString(), agora))
    .toEqual({ texto: 'Seu último backup foi há 5 dias.', atrasado: false });
});

test('a partir de 7 dias fica atrasado', () => {
  expect(lembreteBackup(new Date(2026, 11, 5, 10, 0).toISOString(), agora))
    .toEqual({ texto: 'Seu último backup foi há 7 dias.', atrasado: true });
});
