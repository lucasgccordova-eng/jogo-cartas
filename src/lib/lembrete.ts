/** A partir de quantos dias sem backup a Home passa a lembrar. */
export const DIAS_PARA_LEMBRAR = 7;

/** Dias de calendário entre duas datas (no fuso do celular). */
function diasEntre(antes: Date, depois: Date): number {
  const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((dia(depois) - dia(antes)) / 86_400_000);
}

/** Texto do lembrete de backup e se já passou da hora de fazer outro. */
export function lembreteBackup(ultimo: string | null, agora: Date = new Date()): { texto: string; atrasado: boolean } {
  if (!ultimo) return { texto: 'Você ainda não fez nenhum backup.', atrasado: true };
  const dias = Math.max(0, diasEntre(new Date(ultimo), agora));
  const quando = dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  return { texto: `Seu último backup foi ${quando}.`, atrasado: dias >= DIAS_PARA_LEMBRAR };
}
