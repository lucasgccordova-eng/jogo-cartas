import { useEffect, useRef, useState } from 'react';
import CompartilharMemoria from '../components/CompartilharMemoria';
import MemoriaView from '../components/MemoriaView';
import { Botao } from '../components/ui';
import { juntarNomes, montarMemoria } from '../lib/memorias';
import { tocarSom } from '../lib/sons';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import { LIMITE_MEMORIAS, useMemorias } from '../store/memorias';
import type { EstadoPartida } from '../types';

/** As memórias da partida que acabou: ver, compartilhar e guardar. */
function MemoriasDaNoite({ partida, onVoltar }: { partida: EstadoPartida; onVoltar: () => void }) {
  const [memoria] = useState(() => montarMemoria(partida));
  const guardar = useMemorias(s => s.guardar);
  const guardada = useMemorias(s => s.memorias.some(m => m.id === memoria.id));
  const [cheio, setCheio] = useState(false);

  return (
    <main className="tela tela--memorias">
      <header className="barra">
        <Botao variante="fantasma" onClick={onVoltar} aria-label="Voltar para o fim de jogo">‹ Voltar</Botao>
        <h1 className="barra__titulo">Memórias da noite</h1>
      </header>
      <MemoriaView memoria={memoria} />
      {cheio && (
        <p className="memoria__aviso" role="status">
          Você já tem {LIMITE_MEMORIAS} noites guardadas. Apague alguma em Memórias para guardar esta.
        </p>
      )}
      <nav className="memoria__acoes">
        <CompartilharMemoria memoria={memoria} />
        <Botao variante="secundario" disabled={guardada} onClick={() => setCheio(!guardar(memoria))}>
          {guardada ? 'Guardada' : 'Guardar'}
        </Botao>
      </nav>
    </main>
  );
}

const CORACOES = ['💜', '💗', '✨', '💜', '💖', '✨', '💜', '💗', '💖', '✨', '💜', '💗'];

export default function FimDeJogo() {
  const { partida, ultimaConfig, iniciar, ir } = useJogo();
  const config = ultimaConfig ?? partida?.config;
  const mensagemFinal = useConteudo(s => s.mensagemFinal.trim());
  const [vendoMemorias, setVendoMemorias] = useState(false);

  const comPontos = partida?.config.pontuacao.ativa ?? false;
  // Encerrada sem nenhuma carta jogada: não tem o que comemorar.
  const jogou = (partida?.historico.length ?? 0) > 0 || Object.values(partida?.placar ?? {}).some(v => v !== 0);
  const comemorou = useRef(false);
  useEffect(() => {
    if (jogou && !comemorou.current) { comemorou.current = true; tocarSom('vitoria'); }
  }, [jogou]);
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

  if (vendoMemorias && partida) {
    return <MemoriasDaNoite partida={partida} onVoltar={() => setVendoMemorias(false)} />;
  }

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
        {jogou && partida && partida.historico.length > 0 && (
          <Botao variante="secundario" onClick={() => setVendoMemorias(true)}>Ver memórias da noite</Botao>
        )}
        <Botao variante="fantasma" onClick={() => ir('home')}>Início</Botao>
      </nav>
    </main>
  );
}
