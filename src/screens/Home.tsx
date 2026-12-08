import Icone from '../components/Icone';
import { Botao } from '../components/ui';
import { lembreteBackup } from '../lib/lembrete';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';

export default function Home() {
  const partida = useJogo(s => s.partida);
  const ir = useJogo(s => s.ir);
  const favoritos = useJogo(s => s.favoritos);
  const abrirFavorito = useJogo(s => s.abrirFavorito);
  const apagarFavorito = useJogo(s => s.apagarFavorito);
  const temPartida = partida !== null && partida.status !== 'terminada';
  const backup = lembreteBackup(useConteudo(s => s.ultimoBackup));

  return (
    <main className="tela tela--home">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('jogos')} aria-label="Voltar para a escolha do jogo">‹ Jogos</Botao>
        <button type="button" className="icone barra__fim" aria-label="Configurações" onClick={() => ir('config')}>
          <Icone nome="engrenagem" />
        </button>
      </header>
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
          Nova partida
        </Botao>
        <Botao variante="fantasma" onClick={() => ir('cartas')}>Minhas cartas</Botao>
        <Botao variante="fantasma" onClick={() => ir('temas')}>Temas</Botao>
        <Botao variante="fantasma" onClick={() => ir('memorias')}>Memórias</Botao>
      </nav>

      {backup.atrasado && (
        <p className="home__lembrete">{backup.texto} Baixe um em Minhas cartas para não perder nada.</p>
      )}

      {favoritos.length > 0 && (
        <section className="favoritos" aria-label="Favoritos">
          <h2 className="favoritos__titulo">Favoritos</h2>
          <ul className="favoritos__lista">
            {favoritos.map(f => (
              <li key={f.id} className="favoritos__item">
                <button type="button" className="favoritos__abrir" onClick={() => abrirFavorito(f.id)}>
                  <Icone nome="estrela" className="favoritos__estrela" /> {f.nome}
                </button>
                <button type="button" className="icone icone--perigo" aria-label={`Apagar favorito ${f.nome}`}
                  onClick={() => { if (window.confirm(`Apagar o favorito "${f.nome}"?`)) apagarFavorito(f.id); }}><Icone nome="fechar" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
