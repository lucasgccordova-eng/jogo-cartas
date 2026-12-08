import Icone from '../components/Icone';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Botao, Chave, Contador, NOMES_INTENSIDADE } from '../components/ui';
import { validarConfig } from '../engine/validacao';
import { useShake } from '../hooks/useShake';
import { embaralhar, novoId } from '../lib/random';
import { vibrar } from '../lib/vibrar';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import type { Categoria, ConfigPartida, Intensidade } from '../types';

const INTENSIDADES: Intensidade[] = ['leve', 'ousado', 'picante'];
const TRAVA_COMECAR_MS = 800;
const PASSOS = ['Quem joga', 'Categorias', 'Sorteio', 'Regras', 'Resumo'];

/** Favorito abre exatamente como foi salvo; só some o que foi apagado desde então. */
function configDoFavorito(favorito: ConfigPartida, categorias: Categoria[]): ConfigPartida {
  const existentes = new Set(categorias.map(c => c.id));
  const porVez = favorito.porVez.tipo === 'receita'
    ? {
      tipo: 'receita' as const,
      receita: Object.fromEntries(Object.entries(favorito.porVez.receita).filter(([id]) => existentes.has(id))),
    }
    : favorito.porVez;
  return { ...favorito, categoriasAtivas: favorito.categoriasAtivas.filter(id => existentes.has(id)), porVez };
}

/**
 * Pré-preenche com a última configuração. As categorias ligadas vêm sempre do
 * "Categoria ativa" de Minhas Cartas (o padrão ao montar partida): assim uma categoria
 * criada depois da última partida não fica esquecida desligada.
 */
function configInicial(
  ultimaConfig: ConfigPartida | null,
  ultimosParticipantes: ConfigPartida['participantes'],
  categorias: Categoria[],
): ConfigPartida {
  const ativas = categorias.filter(c => c.ativa).map(c => c.id);
  if (ultimaConfig) {
    const anterior = ultimaConfig.porVez.tipo === 'receita' ? ultimaConfig.porVez.receita : null;
    const porVez = anterior
      ? {
        tipo: 'receita' as const,
        // mantém as contagens escolhidas; categoria que não estava na receita entra com 1
        receita: Object.fromEntries(ativas.map(id => [id, anterior[id] ?? 1])),
      }
      : ultimaConfig.porVez;
    return {
      ...ultimaConfig,
      participantes: ultimosParticipantes.length > 0 ? ultimosParticipantes : ultimaConfig.participantes,
      categoriasAtivas: ativas,
      porVez,
    };
  }
  return {
    participantes: ultimosParticipantes,
    ordem: 'manual',
    rodadas: 3,
    categoriasAtivas: ativas,
    intensidades: [...INTENSIDADES],
    porVez: { tipo: 'aleatorio', quantidade: 1 },
    revelacao: 'individual',
    repetirMesmaPessoa: false,
    repetirEntrePessoas: false,
    sortearNovamente: { ativo: true, limitePorVez: 1 },
    pontuacao: { ativa: true, aoRecusar: 'nada' },
  };
}

/** Grupo de pílulas de escolha única. */
function Escolha<T extends string>({ rotulo, valor, opcoes, onMudar }: {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; nome: string }[];
  onMudar: (valor: T) => void;
}) {
  return (
    <div className="campo">
      <span>{rotulo}</span>
      <div className="pilulas" role="group" aria-label={rotulo}>
        {opcoes.map(o => (
          <button key={o.valor} type="button" className="pilula" aria-pressed={valor === o.valor}
            onClick={() => onMudar(o.valor)}>{o.nome}</button>
        ))}
      </div>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="bloco">
      {titulo && <h2 className="bloco__titulo">{titulo}</h2>}
      {children}
    </section>
  );
}

export default function NovaPartida() {
  const categorias = useConteudo(s => s.categorias);
  const cartas = useConteudo(s => s.cartas);
  const { ultimaConfig, ultimosParticipantes, favoritoAberto, iniciar, ir, salvarFavorito } = useJogo();

  // Favorito escolhido na Home: abre direto no resumo, com as pessoas do favorito.
  const [config, setConfig] = useState(() => favoritoAberto
    ? configDoFavorito(favoritoAberto, categorias)
    : configInicial(ultimaConfig, ultimosParticipantes, categorias));
  const [passo, setPasso] = useState(() => (favoritoAberto ? PASSOS.length - 1 : 0));
  useEffect(() => { useJogo.setState({ favoritoAberto: null }); }, []);
  const [nome, setNome] = useState('');
  const [nomeFavorito, setNomeFavorito] = useState<string | null>(null); // null = formulário fechado
  const [favoritoSalvo, setFavoritoSalvo] = useState(false);

  const mudar = (parcial: Partial<ConfigPartida>) => setConfig(c => ({ ...c, ...parcial }));
  const erros = validarConfig(config, cartas);
  const ativas = categorias.filter(c => config.categoriasAtivas.includes(c.id));

  // ---------- Passo 1: participantes ----------
  const participantes = config.participantes;
  function adicionar() {
    const limpo = nome.trim();
    if (!limpo) return;
    mudar({ participantes: [...participantes, { id: novoId(), nome: limpo }] });
    setNome('');
  }
  function mover(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= participantes.length) return;
    const lista = [...participantes];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    mudar({ participantes: lista });
  }

  function embaralharOrdem() {
    setConfig(c => ({ ...c, participantes: embaralhar(c.participantes) }));
    vibrar(40);
  }
  // No passo "Quem joga", chacoalhar = embaralhar a ordem.
  useShake(embaralharOrdem, passo === 0 && participantes.length >= 2);

  // ---------- Passo 2: categorias e intensidades ----------
  function alternarCategoria(id: string, ligada: boolean) {
    mudar({
      categoriasAtivas: ligada
        ? categorias.filter(c => c.id === id || config.categoriasAtivas.includes(c.id)).map(c => c.id)
        : config.categoriasAtivas.filter(x => x !== id),
    });
  }
  function alternarIntensidade(i: Intensidade) {
    const tem = config.intensidades.includes(i);
    mudar({ intensidades: tem ? config.intensidades.filter(x => x !== i) : INTENSIDADES.filter(x => x === i || config.intensidades.includes(x)) });
  }

  // ---------- Passo 3: sorteio ----------
  const receita = config.porVez.tipo === 'receita' ? config.porVez.receita : {};
  const totalReceita = ativas.reduce((soma, c) => soma + (receita[c.id] ?? 0), 0);
  function mudarModo(tipo: 'aleatorio' | 'receita') {
    if (tipo === config.porVez.tipo) return;
    mudar({
      porVez: tipo === 'aleatorio'
        ? { tipo, quantidade: 1 }
        : { tipo, receita: Object.fromEntries(ativas.map(c => [c.id, 1])) },
    });
  }

  const telas = [
    <Bloco key="p1">
      <form className="linha-nome" onSubmit={e => { e.preventDefault(); adicionar(); }}>
        <label className="campo linha-nome__campo">
          <span>Nome</span>
          <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Quem vai jogar?" />
        </label>
        <Botao type="submit" disabled={!nome.trim()}>Adicionar</Botao>
      </form>

      {participantes.length === 0 ? (
        <p className="vazio">Adicione pelo menos duas pessoas.</p>
      ) : (
        <ol className="lista-nomes">
          {participantes.map((p, i) => (
            <li key={p.id} className="lista-nomes__item">
              <span className="lista-nomes__nome">{p.nome}</span>
              <button type="button" className="icone" aria-label={`Subir ${p.nome}`} disabled={i === 0} onClick={() => mover(i, -1)}><Icone nome="subir" /></button>
              <button type="button" className="icone" aria-label={`Descer ${p.nome}`} disabled={i === participantes.length - 1} onClick={() => mover(i, 1)}><Icone nome="descer" /></button>
              <button type="button" className="icone icone--perigo" aria-label={`Remover ${p.nome}`}
                onClick={() => mudar({ participantes: participantes.filter(x => x.id !== p.id) })}><Icone nome="fechar" /></button>
            </li>
          ))}
        </ol>
      )}

      <Botao variante="secundario" disabled={participantes.length < 2}
        onClick={embaralharOrdem}>Embaralhar ordem</Botao>
      {participantes.length >= 2 && (
        <p className="dica-chacoalhar"><Icone nome="chacoalhar" /> Ou chacoalhe o celular</p>
      )}

      <Escolha rotulo="Ordem de jogo" valor={config.ordem} onMudar={ordem => mudar({ ordem })}
        opcoes={[{ valor: 'manual', nome: 'Como está na lista' }, { valor: 'aleatoria', nome: 'Sortear ao começar' }]} />
    </Bloco>,

    <Bloco key="p2">
      <div className="lista-chaves">
        {categorias.map(c => (
          <Chave key={c.id} rotulo={<><span className="aba__cor" style={{ background: c.cor }} aria-hidden="true" /><span aria-hidden="true">{c.emoji}</span> {c.nome}</>}
            ligado={config.categoriasAtivas.includes(c.id)} onMudar={l => alternarCategoria(c.id, l)} />
        ))}
      </div>
      <div className="campo">
        <span>Níveis</span>
        <div className="pilulas" role="group" aria-label="Níveis">
          {INTENSIDADES.map(i => (
            <button key={i} type="button" className={`pilula pilula--${i}`} aria-pressed={config.intensidades.includes(i)}
              onClick={() => alternarIntensidade(i)}>{NOMES_INTENSIDADE[i]}</button>
          ))}
        </div>
      </div>
    </Bloco>,

    <Bloco key="p3">
      <Escolha rotulo="Como sortear" valor={config.porVez.tipo} onMudar={mudarModo}
        opcoes={[{ valor: 'aleatorio', nome: 'Aleatório' }, { valor: 'receita', nome: 'Receita' }]} />

      {config.porVez.tipo === 'aleatorio' ? (
        <Contador rotulo="Cartas por vez" valor={config.porVez.quantidade} min={1} max={10}
          onMudar={quantidade => mudar({ porVez: { tipo: 'aleatorio', quantidade } })} />
      ) : (
        <div className="receita">
          {ativas.length === 0 && <p className="vazio">Ligue alguma categoria no passo anterior.</p>}
          {ativas.map(c => (
            <Contador key={c.id} rotulo={c.nome} valor={receita[c.id] ?? 0} min={0} max={5}
              onMudar={n => mudar({ porVez: { tipo: 'receita', receita: { ...receita, [c.id]: n } } })} />
          ))}
          <p className="receita__total">Total: {totalReceita} {totalReceita === 1 ? 'carta' : 'cartas'} por vez</p>
        </div>
      )}

      <Escolha rotulo="Revelar as cartas" valor={config.revelacao} onMudar={revelacao => mudar({ revelacao })}
        opcoes={[{ valor: 'individual', nome: 'Uma por uma' }, { valor: 'lote', nome: 'Todas juntas' }]} />

      <Chave rotulo="Pode sortear de novo uma carta" ligado={config.sortearNovamente.ativo}
        onMudar={ativo => mudar({ sortearNovamente: { ...config.sortearNovamente, ativo } })} />
      {config.sortearNovamente.ativo && (
        <Contador rotulo="Trocas por vez" valor={config.sortearNovamente.limitePorVez} min={1} max={5}
          onMudar={limitePorVez => mudar({ sortearNovamente: { ...config.sortearNovamente, limitePorVez } })} />
      )}
    </Bloco>,

    <Bloco key="p4">
      <Chave rotulo="Mesma carta pode voltar para a mesma pessoa" ligado={config.repetirMesmaPessoa}
        onMudar={repetirMesmaPessoa => mudar({ repetirMesmaPessoa })} />
      <Chave rotulo="Carta de uma pessoa pode sair para outra" ligado={config.repetirEntrePessoas}
        onMudar={repetirEntrePessoas => mudar({ repetirEntrePessoas })} />

      <Chave rotulo="Sem limite de rodadas" ligado={config.rodadas === null}
        onMudar={semLimite => mudar({ rodadas: semLimite ? null : 3 })} />
      {config.rodadas !== null && (
        <Contador rotulo="Rodadas" valor={config.rodadas} min={1} max={30} onMudar={rodadas => mudar({ rodadas })} />
      )}

      <Chave rotulo="Contar pontos" ligado={config.pontuacao.ativa}
        onMudar={ativa => mudar({ pontuacao: { ...config.pontuacao, ativa } })} />
      {config.pontuacao.ativa && (
        <Escolha rotulo="Quem recusa uma carta" valor={config.pontuacao.aoRecusar}
          onMudar={aoRecusar => mudar({ pontuacao: { ...config.pontuacao, aoRecusar } })}
          opcoes={[
            { valor: 'perdePontos', nome: 'Perde os pontos' },
            { valor: 'prenda', nome: 'Paga prenda' },
            { valor: 'nada', nome: 'Nada acontece' },
          ]} />
      )}
    </Bloco>,

    <Bloco key="p5">
      <dl className="resumo">
        <dt>Quem joga</dt>
        <dd>{participantes.map(p => p.nome).join(', ') || 'Ninguém ainda'}{config.ordem === 'aleatoria' ? ' (ordem sorteada)' : ''}</dd>
        <dt>Categorias</dt>
        <dd>{ativas.map(c => `${c.emoji} ${c.nome}`).join(', ') || 'Nenhuma'}</dd>
        <dt>Níveis</dt>
        <dd>{config.intensidades.map(i => NOMES_INTENSIDADE[i]).join(', ') || 'Nenhuma'}</dd>
        <dt>Por vez</dt>
        <dd>
          {config.porVez.tipo === 'aleatorio'
            ? `${config.porVez.quantidade} ${config.porVez.quantidade === 1 ? 'carta aleatória' : 'cartas aleatórias'}`
            : ativas.filter(c => (receita[c.id] ?? 0) > 0).map(c => `${receita[c.id]} ${c.nome}`).join(' + ') || 'Nenhuma carta'}
          {config.revelacao === 'individual' ? ', reveladas uma por uma' : ', reveladas juntas'}
        </dd>
        <dt>Rodadas</dt>
        <dd>{config.rodadas === null ? 'Sem limite' : config.rodadas}</dd>
        <dt>Pontos</dt>
        <dd>{config.pontuacao.ativa ? 'Valendo' : 'Só diversão'}</dd>
      </dl>

      {nomeFavorito === null ? (
        favoritoSalvo
          ? <p className="dica-chacoalhar">Salvo nos favoritos 💜</p>
          : <Botao variante="secundario" onClick={() => setNomeFavorito('')}>Salvar como favorito</Botao>
      ) : (
        <form className="linha-nome" onSubmit={e => {
          e.preventDefault();
          if (!nomeFavorito.trim()) return;
          salvarFavorito(nomeFavorito.trim(), config);
          setNomeFavorito(null);
          setFavoritoSalvo(true);
        }}>
          <label className="campo linha-nome__campo">
            <span>Nome do favorito</span>
            <input value={nomeFavorito} autoFocus placeholder="Ex.: Noite de sexta"
              onChange={e => setNomeFavorito(e.target.value)} />
          </label>
          <Botao type="submit" disabled={!nomeFavorito.trim()}>Salvar</Botao>
        </form>
      )}
    </Bloco>,
  ];

  const ultimo = passo === PASSOS.length - 1;
  // Começar fica travado logo que aparece: um toque duplo em Avançar não inicia a partida sem ver o Resumo.
  // A trava vale pelo horário marcado no próprio clique (síncrono): o segundo toque pode chegar antes de
  // qualquer efeito do React rodar. O estado só serve para o visual (aria-disabled).
  const travaComecarAte = useRef(0);
  const [comecarTravado, setComecarTravado] = useState(false);
  useEffect(() => {
    if (!ultimo) return;
    setComecarTravado(true);
    const t = setTimeout(() => setComecarTravado(false), TRAVA_COMECAR_MS);
    return () => clearTimeout(t);
  }, [ultimo]);

  return (
    <main className="tela tela--nova">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('home')} aria-label="Voltar para o início">‹ Início</Botao>
        <h1 className="barra__titulo">Nova partida</h1>
      </header>

      <div className="passos" role="progressbar" aria-label="Progresso" aria-valuemin={1}
        aria-valuemax={PASSOS.length} aria-valuenow={passo + 1}
        aria-valuetext={`Passo ${passo + 1} de ${PASSOS.length}: ${PASSOS[passo]}`}>
        {PASSOS.map((p, i) => (
          <span key={p} className={`passos__ponto${i === passo ? ' passos__ponto--atual' : ''}${i < passo ? ' passos__ponto--feito' : ''}`} />
        ))}
      </div>
      <h2 className="tela__subtitulo">{PASSOS[passo]}</h2>

      {telas[passo]}

      <footer className="rodape">
        {ultimo && erros.length > 0 && (
          <ul className="erros" role="alert">
            {erros.map(e => <li key={e}>{e}</li>)}
          </ul>
        )}
        <div className="rodape__botoes">
          {passo > 0 && <Botao variante="fantasma" onClick={() => setPasso(passo - 1)}>Voltar</Botao>}
          {ultimo ? (
            <Botao key="comecar" grande disabled={erros.length > 0} aria-disabled={comecarTravado}
              onClick={() => { if (Date.now() >= travaComecarAte.current) iniciar(config); }}>Começar</Botao>
          ) : (
            <Botao key="avancar" grande onClick={() => {
              travaComecarAte.current = Date.now() + TRAVA_COMECAR_MS;
              setPasso(passo + 1);
            }}>Avançar</Botao>
          )}
        </div>
      </footer>
    </main>
  );
}
