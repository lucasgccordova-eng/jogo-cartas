import { usePreferencias } from '../store/preferencias';

export type NomeSom = 'virar' | 'embaralhar' | 'cronometro' | 'prenda' | 'vitoria';

interface Nota {
  freq: number;
  inicio: number; // segundos depois de agora
  dur: number;
  tipo?: OscillatorType;
  freqFim?: number; // desliza até esta frequência
  forca?: number; // 0 a 1, multiplica o volume
}

// Sons fofinhos, gerados aqui (sem arquivos de áudio): notas curtas e suaves.
const SONS: Record<NomeSom, Nota[]> = {
  // "plim" de carta virando
  virar: [
    { freq: 1046, inicio: 0, dur: 0.16, freqFim: 1568 },
    { freq: 2093, inicio: 0.04, dur: 0.12, forca: 0.35 },
  ],
  // cartas se misturando: tiquinhos descendo
  embaralhar: [0, 1, 2, 3, 4, 5].map(i => ({
    freq: 900 - i * 70, inicio: i * 0.045, dur: 0.05, tipo: 'triangle' as const, forca: 0.6,
  })),
  // fim do cronômetro: três bipes, o último mais alto
  cronometro: [
    { freq: 784, inicio: 0, dur: 0.14, tipo: 'triangle' },
    { freq: 784, inicio: 0.2, dur: 0.14, tipo: 'triangle' },
    { freq: 1175, inicio: 0.4, dur: 0.32, tipo: 'triangle' },
  ],
  // "paga prenda": uó-uó brincalhão
  prenda: [
    { freq: 523, inicio: 0, dur: 0.22, tipo: 'triangle', freqFim: 392 },
    { freq: 392, inicio: 0.24, dur: 0.34, tipo: 'triangle', freqFim: 262 },
  ],
  // comemoração: arpejo alegre (dó, mi, sol, dó)
  vitoria: [523, 659, 784, 1046].map((freq, i) => ({ freq, inicio: i * 0.11, dur: i === 3 ? 0.5 : 0.18 })),
};

let contexto: AudioContext | null = null;

function obterContexto(): AudioContext | null {
  if (!contexto) {
    const Construtor = globalThis.AudioContext;
    if (typeof Construtor !== 'function') return null;
    try {
      contexto = new Construtor();
    } catch {
      return null;
    }
  }
  if (contexto.state === 'suspended') void contexto.resume().catch(() => {});
  return contexto;
}

/**
 * O navegador só deixa o áudio tocar depois de um toque: chame num toque do usuário.
 * Com os sons desligados não faz nada (nenhum AudioContext é criado).
 */
export function prepararAudio(): void {
  if (usePreferencias.getState().sons) obterContexto();
}

/** Toca um som; não faz nada se os sons estiverem desligados. */
export function tocarSom(nome: NomeSom): void {
  const { sons, volume } = usePreferencias.getState();
  if (!sons || volume <= 0) return;
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = ctx.currentTime;
  try {
    for (const n of SONS[nome]) {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      const t0 = agora + n.inicio;
      const pico = 0.25 * volume * (n.forca ?? 1);
      osc.type = n.tipo ?? 'sine';
      osc.frequency.setValueAtTime(n.freq, t0);
      if (n.freqFim) osc.frequency.exponentialRampToValueAtTime(n.freqFim, t0 + n.dur);
      ganho.gain.setValueAtTime(0.0001, t0);
      ganho.gain.linearRampToValueAtTime(pico, t0 + 0.012);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.02);
    }
  } catch {
    // som é enfeite: se falhar, o jogo segue
  }
}

/** Só para os testes: esquece o AudioContext criado. */
export function reiniciarAudio(): void {
  contexto = null;
}
