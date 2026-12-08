import { Botao } from '../components/ui';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';

/** "A", "A e B", "A, B e C". */
function juntarNomes(nomes: string[]): string {
  return nomes.length <= 1 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

const CORACOES = ['💜', '💗', '✨', '💜', '💖', '✨', '💜', '💗', '💖', '✨', '💜', '💗'];

export default function FimDeJogo() {
  const { partida, ultimaConfig, iniciar, ir } = useJogo();
  const config = ultimaConfig ?? partida?.config;
  const mensagemFinal = useConteudo(s => s.mensagemFinal.trim());

  const comPontos = partida?.config.pontuacao.ativa ?? false;
  // Encerrada sem nenhuma carta jogada: não tem o que comemorar.
  const jogou = (partida?.historico.length ?? 0) > 0 || Object.values(partida?.placar ?? {}).some(v => v !== 0);
  const nomeDe = (id: string) => partida?.config.participantes.find(p => p.id === id)?.nome ?? '';
  // ordenação estável: em empate, mantém a ordem de jogo
  const ranking = partida
    ? [...partida.ordemTurnos].sort((a, b) => (partida.placar[b] ?? 0) - (partida.placar[a] ?? 0))
    : [];
  const maior = ranking.length > 0 ? partida!.placar[ranking[0]] ?? 0 : 0;
  const vencedores = ranking.filter(id => (partida!.placar[id] ?? 0) === maior).map(nomeDe);
  const frase = vencedores.length > 1
    ? `Empate! ${juntarNomes(vencedores)} venceram!`
    : `${vencedores[0]} venceu!`;

  return (
    <main className="tela tela--fim">
      {jogou && (
        <div className="festa" aria-hidden="true">
          {CORACOES.map((c, i) => (
            <span key={i} style={{ left: `${(i * 83) % 100}%`, animationDelay: `${(i % 6) * 0.35}s` }}>{c}</span>
          ))}
        </div>
      )}

      <div className="fim__miolo">
        <span className="fim__coracao" aria-hidden="true">{comPontos && jogou ? '🏆' : '💜'}</span>
        <h1 className="fim__titulo">{comPontos && jogou && ranking.length > 0 ? frase : 'Fim de jogo'}</h1>
        {partida && (
          <p className="fim__resumo">
            {partida.historico.length} {partida.historico.length === 1 ? 'carta jogada' : 'cartas jogadas'} em{' '}
            {partida.rodadaAtual} {partida.rodadaAtual === 1 ? 'rodada' : 'rodadas'}.
          </p>
        )}

        {mensagemFinal && <p className="fim__mensagem">{mensagemFinal}</p>}

        {comPontos && jogou && (
          <ol className="ranking" aria-label="Ranking">
            {ranking.map(id => (
              <li key={id} className={(partida!.placar[id] ?? 0) === maior ? 'ranking__vencedor' : ''}>
                <span>{nomeDe(id)}</span><strong>{partida!.placar[id] ?? 0}</strong>
              </li>
            ))}
          </ol>
        )}
      </div>

      <nav className="home__acoes">
        {config && (
          <Botao grande onClick={() => iniciar(config)}>Jogar de novo</Botao>
        )}
        <Botao variante="fantasma" onClick={() => ir('home')}>Início</Botao>
      </nav>
    </main>
  );
}
