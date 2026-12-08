import { Botao } from './components/ui';
import Home from './screens/Home';
import MinhasCartas from './screens/MinhasCartas';
import NovaPartida from './screens/NovaPartida';
import { useJogo } from './store/jogo';

/** Telas que ainda vão ser construídas nas próximas tarefas. */
function EmBreve() {
  const ir = useJogo(s => s.ir);
  return (
    <main className="tela">
      <p className="vazio">Esta tela chega nas próximas tarefas.</p>
      <Botao variante="fantasma" onClick={() => ir('home')}>‹ Início</Botao>
    </main>
  );
}

export default function App() {
  const tela = useJogo(s => s.tela);
  switch (tela) {
    case 'home': return <Home />;
    case 'cartas': return <MinhasCartas />;
    case 'nova': return <NovaPartida />;
    default: return <EmBreve />;
  }
}
