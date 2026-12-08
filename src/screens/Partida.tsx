import Icone from '../components/Icone';
import Dialogo from '../components/Dialogo';
import { useEffect, useRef, useState } from 'react';
import CartaView from '../components/CartaView';
import CronometroView from '../components/CronometroView';
import { criarCronometro, type Cronometro } from '../lib/cronometro';
import { Botao } from '../components/ui';
import { participanteDaVez, podeSortearNovamente } from '../engine/partida';
import { useShake } from '../hooks/useShake';
import { vibrar } from '../lib/vibrar';
import { tocarSom } from '../lib/sons';
import { TODAS_CATEGORIAS, type Faltou } from '../engine/sorteio';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import Pausa from './Pausa';

const TRAVA_PROXIMA_MS = 800;
const TEMPO_AVISO_MS = 2500;

export default function Partida() {
  const {
    partida, sortear, revelar, registrarResultado, trocar, avancarVez, permitirRepeticao,
    pausar, continuar, encerrar, ir,
  } = useJogo();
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
  const [placarAberto, setPlacarAberto] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; id: number } | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), TEMPO_AVISO_MS);
    return () => clearTimeout(t);
  }, [aviso]);
  const mostrarAviso = (texto: string) => setAviso({ texto, id: Date.now() });

  // Cronômetros das cartas da vez. Ficam aqui (e não no componente) para sobreviver à tela de pausa.
  const cronometros = useRef(new Map<string, Cronometro>());
  const cronometroDe = (chave: string, segundos: number) => {
    let c = cronometros.current.get(chave);
    if (!c) { c = criarCronometro(segundos * 1000); cronometros.current.set(chave, c); }
    return c;
  };
  const semCartasDaVez = (partida?.cartasDaVez.length ?? 0) === 0;
  useEffect(() => { if (semCartasDaVez) cronometros.current.clear(); }, [semCartasDaVez]);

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
      tocarSom('embaralhar');
    }
  }

  function liberarRepeticao() {
    permitirRepeticao();
    setSemCartas(false);
    fazerSorteio();
  }

  function fazerPausa() {
    setDistribuindo(false); // ao continuar, as cartas voltam sem animar de novo
    const agora = Date.now();
    cronometros.current.forEach(c => c.pausar(agora)); // continuar não retoma sozinho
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
  const nomeDe = (id: string) => config.participantes.find(p => p.id === id)?.nome ?? '';
  const comPontos = config.pontuacao.ativa;
  const podeTrocar = podeSortearNovamente(partida);

  function marcar(indice: number, resultado: 'cumpriu' | 'recusou') {
    registrarResultado(indice, resultado);
    if (resultado === 'recusou' && config.pontuacao.aoRecusar === 'prenda') {
      mostrarAviso('Paga prenda! 😈');
      tocarSom('prenda');
    }
  }

  function trocarCarta(indice: number) {
    if (!trocar(indice)) mostrarAviso('Não tem outra carta para trocar 🙈');
  }

  return (
    <main className="tela tela--partida">
      <header className="partida__topo">
        <span className="partida__rodada">{rodada}</span>
        {comPontos && (
          <button type="button" className="placar-mini" aria-label={`Placar: ${partida.ordemTurnos.map(id => `${nomeDe(id)} ${partida.placar[id] ?? 0}`).join(', ')}`}
            onClick={() => setPlacarAberto(true)}>
            <Icone nome="estrela" /> <span aria-hidden="true">{partida.ordemTurnos.map(id => partida.placar[id] ?? 0).join(' × ')}</span>
          </button>
        )}
        <button type="button" className="icone icone--pausa" aria-label="Pausar" onClick={fazerPausa}><Icone nome="pausar" /></button>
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
                  texto={item.textoFinal}
                  categoria={categorias.find(c => c.id === item.carta.categoriaId)}
                  revelada={item.revelada}
                  onRevelar={() => { revelar(i); tocarSom('virar'); }}
                  mostrarPontos={comPontos}
                />
                {item.revelada && (item.carta.tempoSegundos ?? 0) > 0 && (
                  <CronometroView cronometro={cronometroDe(`${item.carta.id}-${i}`, item.carta.tempoSegundos!)}
                    segundos={item.carta.tempoSegundos!} />
                )}
                {item.revelada && (comPontos || podeTrocar) && (
                  <div className="carta-acoes">
                    {comPontos && (
                      <>
                        <button type="button" className="carta-acao carta-acao--cumpriu"
                          aria-pressed={item.resultado === 'cumpriu'} onClick={() => marcar(i, 'cumpriu')}>
                          <Icone nome="cumpriu" /> Cumpriu
                        </button>
                        <button type="button" className="carta-acao carta-acao--recusou"
                          aria-pressed={item.resultado === 'recusou'} onClick={() => marcar(i, 'recusou')}>
                          <Icone nome="recusou" /> Recusou
                        </button>
                      </>
                    )}
                    {podeTrocar && (
                      <button type="button" className="carta-acao carta-acao--trocar" aria-label="Sortear novamente esta carta"
                        onClick={() => trocarCarta(i)}><Icone nome="trocar" /></button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {cartasDaVez.length === 0 && !semCartas && (
        // O monte é um atalho de toque para o "Sortear" do rodapé (que continua sendo o botão de verdade):
        // fora do Tab e escondido do leitor de tela, para não aparecer duas vezes.
        <button type="button" className="monte" tabIndex={-1} aria-hidden="true" onClick={fazerSorteio}>
          <span className="monte__carta" />
          <span className="monte__carta" />
          <span className="monte__carta"><span className="carta__selo">💜</span></span>
        </button>
      )}

      {cartasDaVez.length === 0 && semCartas && (
        <div className="sem-cartas" role="status">
          <p>Não sobrou nenhuma carta para sortear 🙈</p>
          <Botao grande onClick={liberarRepeticao}>Permitir repetição</Botao>
          <Botao variante="secundario" onClick={encerrar}>Encerrar partida</Botao>
        </div>
      )}

      {aviso && (
        <div key={aviso.id} className="toast" role="status">{aviso.texto}</div>
      )}

      {placarAberto && (
        <Dialogo className="folha" aria-label="Placar" onFechar={() => setPlacarAberto(false)}
          onClick={() => setPlacarAberto(false)}>
          <div className="folha__miolo" onClick={e => e.stopPropagation()}>
            <h2>Placar</h2>
            <ol className="placar-lista">
              {[...partida.ordemTurnos]
                .sort((x, y) => (partida.placar[y] ?? 0) - (partida.placar[x] ?? 0))
                .map(id => (
                  <li key={id} className={id === idDaVez ? 'placar-lista__vez' : ''}>
                    <span>{nomeDe(id)}</span><strong>{partida.placar[id] ?? 0}</strong>
                  </li>
                ))}
            </ol>
            <Botao onClick={() => setPlacarAberto(false)}>Fechar</Botao>
          </div>
        </Dialogo>
      )}

      <footer className="rodape">
        {cartasDaVez.length === 0 ? (
          !semCartas && (
            <>
              <Botao key="sortear" grande onClick={fazerSorteio}>Sortear</Botao>
              <p className="dica-chacoalhar"><Icone nome="chacoalhar" /> Chacoalhe para sortear</p>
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
