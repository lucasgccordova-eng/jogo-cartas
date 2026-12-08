import { Botao } from '../components/ui';
import { useJogo } from '../store/jogo';

export default function Home() {
  const partida = useJogo(s => s.partida);
  const ir = useJogo(s => s.ir);
  const temPartida = partida !== null && partida.status !== 'terminada';

  return (
    <main className="tela tela--home">
      <div className="leque" aria-hidden="true">
        <span className="leque__carta" />
        <span className="leque__carta" />
        <span className="leque__carta" />
      </div>

      <header className="home__titulo">
        <h1>Nossas cartas</h1>
        <p>Perguntas, desafios e segredinhos para jogar a dois.</p>
      </header>

      <nav className="home__acoes">
        {temPartida && (
          <Botao grande onClick={() => ir('partida')}>Continuar partida</Botao>
        )}
        <Botao grande variante={temPartida ? 'secundario' : 'primario'} onClick={() => ir('nova')}>
          Novo jogo
        </Botao>
        <Botao variante="fantasma" onClick={() => ir('cartas')}>Minhas cartas</Botao>
      </nav>
    </main>
  );
}
