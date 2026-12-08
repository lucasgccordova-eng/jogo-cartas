import { Botao } from '../components/ui';
import { useJogo } from '../store/jogo';

export default function FimDeJogo() {
  const { partida, ultimaConfig, iniciar, ir } = useJogo();
  const config = ultimaConfig ?? partida?.config;

  return (
    <main className="tela tela--fim">
      <div className="fim__miolo">
        <span className="fim__coracao" aria-hidden="true">💜</span>
        <h1 className="fim__titulo">Fim de jogo</h1>
        {partida && (
          <p className="fim__resumo">
            {partida.historico.length} {partida.historico.length === 1 ? 'carta jogada' : 'cartas jogadas'} em{' '}
            {partida.rodadaAtual} {partida.rodadaAtual === 1 ? 'rodada' : 'rodadas'}.
          </p>
        )}
      </div>
      <nav className="home__acoes">
        {config && (
          <Botao grande onClick={() => iniciar(config)}>Jogar de novo com a mesma configuração</Botao>
        )}
        <Botao variante="fantasma" onClick={() => ir('home')}>Início</Botao>
      </nav>
    </main>
  );
}
