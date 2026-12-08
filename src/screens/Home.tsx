import { Botao } from '../components/ui';
import { useJogo } from '../store/jogo';

export default function Home() {
  const partida = useJogo(s => s.partida);
  const ir = useJogo(s => s.ir);
  const favoritos = useJogo(s => s.favoritos);
  const abrirFavorito = useJogo(s => s.abrirFavorito);
  const apagarFavorito = useJogo(s => s.apagarFavorito);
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

      {favoritos.length > 0 && (
        <section className="favoritos" aria-label="Favoritos">
          <h2 className="favoritos__titulo">Favoritos</h2>
          <ul className="favoritos__lista">
            {favoritos.map(f => (
              <li key={f.id} className="favoritos__item">
                <button type="button" className="favoritos__abrir" onClick={() => abrirFavorito(f.id)}>
                  <span aria-hidden="true">⭐</span> {f.nome}
                </button>
                <button type="button" className="icone icone--perigo" aria-label={`Apagar favorito ${f.nome}`}
                  onClick={() => { if (window.confirm(`Apagar o favorito "${f.nome}"?`)) apagarFavorito(f.id); }}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
