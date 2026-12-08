import { exportarConteudo } from './backup';
import type { Carta, Categoria } from '../types';

export function baixarArquivo(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Baixa o backup de todas as cartas; devolve quando foi (ISO), para o lembrete. */
export function baixarBackup(categorias: Categoria[], cartas: Carta[]): string {
  const agora = new Date().toISOString();
  baixarArquivo(`cartas-backup-${agora.slice(0, 10)}.json`, exportarConteudo(categorias, cartas));
  return agora;
}
