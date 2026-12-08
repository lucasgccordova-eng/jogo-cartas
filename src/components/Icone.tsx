/**
 * Ícones da interface, desenhados num só traço (24×24, cor do texto).
 * Emoji fica só no conteúdo (categorias) e na festa; botão usa ícone.
 */
const CAMINHOS = {
  pausar: 'M9 5v14M15 5v14',
  trocar: 'M4.5 11a7.5 7.5 0 0 1 13-4.6M18.5 3v4h-4M19.5 13a7.5 7.5 0 0 1-13 4.6M5.5 21v-4h4',
  fechar: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  subir: 'M12 19V5M6.5 10.5L12 5l5.5 5.5',
  descer: 'M12 5v14M6.5 13.5L12 19l5.5-5.5',
  cumpriu: 'M5 12.5l4.5 4.5L19 7.5',
  recusou: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  estrela: 'M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z',
  chacoalhar: 'M9 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4.5 9v6M19.5 9v6',
  cronometro: 'M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 9.5v4l2.5 1.5M10 2.5h4M18.5 6l1.5-1.5',
  play: 'M8 5.5v13l10.5-6.5z',
  zerar: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4',
  engrenagem: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM19.4 13.5l1.6 1.2-1.8 3.1-1.9-.7a7.6 7.6 0 0 1-1.9 1.1l-.3 2h-3.6l-.3-2a7.6 7.6 0 0 1-1.9-1.1l-1.9.7-1.8-3.1 1.6-1.2a7.7 7.7 0 0 1 0-3l-1.6-1.2 1.8-3.1 1.9.7a7.6 7.6 0 0 1 1.9-1.1l.3-2h3.6l.3 2a7.6 7.6 0 0 1 1.9 1.1l1.9-.7 1.8 3.1-1.6 1.2a7.7 7.7 0 0 1 0 3z',
} as const;

export type NomeIcone = keyof typeof CAMINHOS;

export default function Icone({ nome, className = '' }: { nome: NomeIcone; className?: string }) {
  return (
    <svg className={`icone-svg ${className}`.trim()} viewBox="0 0 24 24" width="1em" height="1em"
      fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <path d={CAMINHOS[nome]} />
    </svg>
  );
}
