import { useEffect, useRef, useState } from 'react';
import CartaView from '../components/CartaView';
import { Botao } from '../components/ui';
import { participanteDaVez } from '../engine/partida';
import { useShake } from '../hooks/useShake';
import { vibrar } from '../lib/vibrar';
import { TODAS_CATEGORIAS, type Faltou } from '../engine/sorteio';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import Pausa from './Pausa';

const TRAVA_PROXIMA_MS = 800;

export default function Partida() {
  const { partida, sortear, revelar, avancarVez, permitirRepeticao, pausar, continuar, encerrar, ir } = useJogo();
  const categorias = useConteudo(s => s.categorias);

  const [faltaram, setFaltaram] = useState<Faltou[]>([]);
  const [semCartas, setSemCartas] = useState(false);
  const sorteando = useRef(false); // trava contra toque duplo em "Sortear"
  // "Próxima vez" nasce no mesmo lugar do "Sortear": trava por um instante para um toque duplo não pular a vez.
  const [proximaTravada, setProximaTravada] = useState(false);
  useEffect(() => {
    if (!proximaTravada) return;
    const t = setTimeout(() => setProximaTravada(false), TRAVA_PROXIMA_MS);
    return () => clearTimeout(t);
  }, [proximaTravada]);
  const [distribuindo, setDistribuindo] = useState(false);

  function fazerSorteio() {
    if (sorteando.current) return;
    sorteando.current = true;
    const faltou = sortear();
    const vazio = (useJogo.getState().partida?.cartasDaVez.length ?? 0) === 0;
    setFaltaram(faltou);
    setSemCartas(vazio);
    if (vazio) {
      sorteando.current = false; // deixa tentar de novo depois de "Permitir repetição"
    } else {
      setProximaTravada(true);
      setDistribuindo(true);
      vibrar([60, 40, 60]);
    }
  }

  function liberarRepeticao() {
    permitirRepeticao();
    setSemCartas(false);
    fazerSorteio();
  }

  function fazerPausa() {
    setDistribuindo(false); // ao continuar, as cartas voltam sem animar de novo
    pausar();
  }

  // Chacoalhar = sortear, só com a partida rodando e a vez ainda sem cartas.
  const podeChacoalhar = partida?.status === 'jogando' && partida.cartasDaVez.length === 0 && !semCartas;
  useShake(fazerSorteio, podeChacoalhar);

  if (!partida) {
    return (
      <main className="tela">
        <p className="vazio">Nenhuma partida em andamento.</p>
        <Botao onClick={() => ir('home')}>Início</Botao>
      </main>
    );
  }

  if (partida.status === 'pausada') {
    return <Pausa onContinuar={continuar} onSair={() => ir('home')} onEncerrar={encerrar} />;
  }

  const { config, cartasDaVez } = partida;
  const idDaVez = participanteDaVez(partida);
  const nome = config.participantes.find(p => p.id === idDaVez)?.nome ?? '';
  const rodada = config.rodadas === null
    ? `Rodada ${partida.rodadaAtual}`
    : `Rodada ${partida.rodadaAtual} de ${config.rodadas}`;

  const nomeCategoria = (id: string) => categorias.find(c => c.id === id)?.nome ?? 'uma categoria';

  return (
    <main className="tela tela--partida">
      <header className="partida__topo">
        <span className="partida__rodada">{rodada}</span>
        <button type="button" className="icone icone--pausa" aria-label="Pausar" onClick={fazerPausa}>⏸</button>
      </header>

      <h1 className="partida__vez"><span>Vez de</span> {nome}</h1>

      {cartasDaVez.length > 0 && (
        <>
          {faltaram.length > 0 && (
            <ul className="aviso" role="status">
              {faltaram.map(f => (
                <li key={f.categoriaId}>
                  {f.categoriaId === TODAS_CATEGORIAS
                    ? 'Acabaram as cartas 🙈'
                    : `Acabaram as cartas de ${nomeCategoria(f.categoriaId)} 🙈`}
                  {' '}Vieram {f.obtidas} de {f.pedidas}.
                </li>
              ))}
            </ul>
          )}
          <div className={`mesa${cartasDaVez.length > 1 ? ' mesa--varias' : ''}${distribuindo ? ' mesa--distribuindo' : ''}`}>
            {cartasDaVez.map((item, i) => (
              <div className="mesa__lugar" key={`${item.carta.id}-${i}`} style={{ animationDelay: `${i * 90}ms` }}>
                <CartaView
                  carta={item.carta}
                  categoria={categorias.find(c => c.id === item.carta.categoriaId)}
                  revelada={item.revelada}
                  onRevelar={() => revelar(i)}
                  mostrarPontos={false}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {cartasDaVez.length === 0 && semCartas && (
        <div className="sem-cartas" role="status">
          <p>Não sobrou nenhuma carta para sortear 🙈</p>
          <Botao grande onClick={liberarRepeticao}>Permitir repetição</Botao>
          <Botao variante="secundario" onClick={encerrar}>Encerrar</Botao>
        </div>
      )}

      <footer className="rodape">
        {cartasDaVez.length === 0 ? (
          !semCartas && (
            <>
              <Botao key="sortear" grande onClick={fazerSorteio}>Sortear</Botao>
              <p className="dica-chacoalhar"><span aria-hidden="true">📳</span> Chacoalhe para sortear</p>
            </>
          )
        ) : (
          <Botao key="proxima" grande onClick={() => { if (!proximaTravada) avancarVez(); }}
            aria-disabled={proximaTravada}>Próxima vez</Botao>
        )}
      </footer>
    </main>
  );
}
