import { useWakeLock } from './hooks/useWakeLock';
import { Abertura, Jogos } from './screens/Abertura';
import FimDeJogo from './screens/FimDeJogo';
import Home from './screens/Home';
import MinhasCartas from './screens/MinhasCartas';
import NovaPartida from './screens/NovaPartida';
import Partida from './screens/Partida';
import PasseCelular from './screens/PasseCelular';
import { useJogo } from './store/jogo';

export default function App() {
  const tela = useJogo(s => s.tela);
  useWakeLock(tela === 'partida' || tela === 'passe'); // tela não apaga durante a partida
  switch (tela) {
    case 'abertura': return <Abertura />;
    case 'jogos': return <Jogos />;
    case 'cartas': return <MinhasCartas />;
    case 'nova': return <NovaPartida />;
    case 'passe': return <PasseCelular />;
    case 'partida': return <Partida />;
    case 'fim': return <FimDeJogo />;
    default: return <Home />;
  }
}
