import { useEffect, useRef } from 'react';
import { useWakeLock } from './hooks/useWakeLock';
import { prepararAudio } from './lib/sons';
import { Abertura, Jogos } from './screens/Abertura';
import Configuracoes from './screens/Configuracoes';
import FimDeJogo from './screens/FimDeJogo';
import Home from './screens/Home';
import Memorias from './screens/Memorias';
import MinhasCartas from './screens/MinhasCartas';
import NovaPartida from './screens/NovaPartida';
import Partida from './screens/Partida';
import PasseCelular from './screens/PasseCelular';
import Temas from './screens/Temas';
import { useJogo } from './store/jogo';

export default function App() {
  const tela = useJogo(s => s.tela);
  useWakeLock(tela === 'partida' || tela === 'passe'); // tela não apaga durante a partida

  // Ao trocar de tela, o foco vai para o título da tela nova (teclado e leitor de tela não ficam perdidos).
  // Na abertura do app não mexe: ninguém navegou ainda.
  // O navegador só libera o áudio depois de um toque: prepara no primeiro (e a cada toque, se dormiu).
  useEffect(() => {
    document.addEventListener('pointerdown', prepararAudio);
    return () => document.removeEventListener('pointerdown', prepararAudio);
  }, []);

  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    const titulo = document.querySelector<HTMLElement>('main h1');
    if (titulo) {
      titulo.tabIndex = -1;
      titulo.focus();
    }
  }, [tela]);
  switch (tela) {
    case 'abertura': return <Abertura />;
    case 'jogos': return <Jogos />;
    case 'cartas': return <MinhasCartas />;
    case 'nova': return <NovaPartida />;
    case 'passe': return <PasseCelular />;
    case 'partida': return <Partida />;
    case 'fim': return <FimDeJogo />;
    case 'memorias': return <Memorias />;
    case 'temas': return <Temas />;
    case 'config': return <Configuracoes />;
    default: return <Home />;
  }
}
