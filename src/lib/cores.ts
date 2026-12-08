const CLARO = '#ffffff';
const ESCURO = '#1a0f24';

/** Cores prontas para categorias, pensadas para o tema roxo. */
export const PALETA = [
  { nome: 'Lilás', cor: '#b39ddb' },
  { nome: 'Lavanda', cor: '#d1c4e9' },
  { nome: 'Magenta', cor: '#e040fb' },
  { nome: 'Rosa', cor: '#f48fb1' },
  { nome: 'Vinho', cor: '#8e244d' },
  { nome: 'Ametista', cor: '#9c4dcc' },
  { nome: 'Coral', cor: '#ff8a80' },
  { nome: 'Azul-noite', cor: '#283593' },
  { nome: 'Menta', cor: '#80cbc4' },
  { nome: 'Dourado', cor: '#ffd54f' },
] as const;

function canais(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Luminância relativa (WCAG 2.1). */
function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Texto claro ou escuro, o que tiver mais contraste com o fundo. */
export function corDoTexto(fundoHex: string): '#ffffff' | '#1a0f24' {
  return contraste(fundoHex, CLARO) >= contraste(fundoHex, ESCURO) ? CLARO : ESCURO;
}
