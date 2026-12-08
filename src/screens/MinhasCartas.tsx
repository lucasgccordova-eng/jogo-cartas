import { useId, useState } from 'react';
import CartaView from '../components/CartaView';
import Dialogo from '../components/Dialogo';
import { Botao, Chave, Contador, NOMES_INTENSIDADE } from '../components/ui';
import { PONTOS_PADRAO } from '../data/seed';
import { preencherMarcadores } from '../engine/marcadores';
import { exportarConteudo, importarConteudo } from '../lib/backup';
import { cartasDoTexto } from '../lib/colar';
import { PALETA } from '../lib/cores';
import { lembreteBackup } from '../lib/lembrete';
import { rotuloTempo } from '../lib/cronometro';
import { novoId } from '../lib/random';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import type { Carta, Categoria, Intensidade } from '../types';

const INTENSIDADES: Intensidade[] = ['leve', 'ousado', 'picante'];

/** Tempos prontos do cronômetro, em segundos. */
const TEMPOS = [15, 30, 60, 120];

/** Nomes de exemplo para a prévia de {eu} e {outro} no editor. */
const EXEMPLO = [{ id: 'eu', nome: 'Ana' }, { id: 'outro', nome: 'Leo' }];

function baixarArquivo(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Exportar e importar as cartas (backup e troca de temas). */
function Backup({ categorias, cartas, ultimoBackup, onBaixado, onSubstituir }: {
  categorias: Categoria[];
  cartas: Carta[];
  ultimoBackup: string | null;
  onBaixado: (quando: string) => void;
  onSubstituir: (categorias: Categoria[], cartas: Carta[]) => void;
}) {
  const [importado, setImportado] = useState<{ categorias: Categoria[]; cartas: Carta[]; arquivo: string } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);

  async function lerArquivo(arquivo: File | undefined) {
    setErro(null);
    setFeito(false);
    if (!arquivo) return;
    try {
      setImportado({ ...importarConteudo(await arquivo.text()), arquivo: arquivo.name });
    } catch (e) {
      setImportado(null);
      setErro(e instanceof Error ? e.message : 'Arquivo inválido.');
    }
  }

  function baixar() {
    const hoje = new Date().toISOString().slice(0, 10);
    baixarArquivo(`cartas-backup-${hoje}.json`, exportarConteudo(categorias, cartas));
    onBaixado(new Date().toISOString());
  }
  const lembrete = lembreteBackup(ultimoBackup);

  return (
    <section className="backup" aria-label="Backup">
      <h2 className="backup__titulo">Backup e temas</h2>
      <p className="backup__dica">Baixe um arquivo com todas as cartas, ou importe um para trocar o tema.</p>
      <p className={`backup__ultimo${lembrete.atrasado ? ' backup__ultimo--atrasado' : ''}`}>{lembrete.texto}</p>
      <div className="backup__botoes">
        <Botao variante="secundario" onClick={baixar}>Baixar backup</Botao>
        <label className="botao botao--secundario backup__importar">
          Importar
          <input type="file" accept=".json,application/json" aria-label="Importar cartas" className="escondido"
            onChange={e => { void lerArquivo(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      </div>

      {erro && <p className="erros" role="alert">{erro}</p>}
      {feito && <p className="dica-chacoalhar" role="status">Cartas substituídas 💜</p>}

      {importado && (
        <Dialogo className="confirmacao" role="alertdialog" aria-label="Confirmar importação"
          onFechar={() => setImportado(null)}>
          <p>
            <strong>Isso substitui todas as suas cartas.</strong> Hoje você tem {categorias.length}{' '}
            {categorias.length === 1 ? 'categoria' : 'categorias'} e {cartas.length} {cartas.length === 1 ? 'carta' : 'cartas'}.
            O arquivo “{importado.arquivo}” tem {importado.categorias.length}{' '}
            {importado.categorias.length === 1 ? 'categoria' : 'categorias'} e {importado.cartas.length}{' '}
            {importado.cartas.length === 1 ? 'carta' : 'cartas'}.
          </p>
          <p className="backup__dica">Se quiser guardar as atuais, baixe um backup antes.</p>
          <div className="form-carta__acoes">
            <Botao variante="fantasma" onClick={() => setImportado(null)}>Cancelar</Botao>
            <Botao variante="perigo-forte" onClick={() => {
              onSubstituir(importado.categorias, importado.cartas);
              setImportado(null);
              setFeito(true);
            }}>Substituir minhas cartas</Botao>
          </div>
        </Dialogo>
      )}
    </section>
  );
}

/** Texto especial que aparece na tela de fim de jogo. */
function MensagemFinal({ texto, onMudar }: { texto: string; onMudar: (texto: string) => void }) {
  return (
    <section className="backup" aria-label="Mensagem especial">
      <h2 className="backup__titulo">Mensagem especial</h2>
      <label className="campo">
        <span className="backup__dica">Aparece na tela de fim de jogo, junto com o vencedor.</span>
        <textarea rows={2} value={texto} aria-label="Mensagem do fim de jogo"
          placeholder="Ex.: Feliz 1 ano, meu amor 💜" onChange={e => onMudar(e.target.value)} />
      </label>
    </section>
  );
}

function FormCarta({ inicial, onSalvar, onCancelar }: {
  inicial: Carta;
  onSalvar: (carta: Carta) => void;
  onCancelar: () => void;
}) {
  const [carta, setCarta] = useState(inicial);
  const vazio = carta.texto.trim() === '';
  const idDica = useId();
  const previa = preencherMarcadores(carta.texto.trim(), 'eu', EXEMPLO);
  const [personalizado, setPersonalizado] = useState(
    carta.tempoSegundos !== undefined && !TEMPOS.includes(carta.tempoSegundos));
  const mudarTempo = (tempoSegundos: number | undefined) => {
    const { tempoSegundos: _, ...resto } = carta;
    setCarta(tempoSegundos ? { ...resto, tempoSegundos } : resto);
  };

  return (
    <form className="form-carta" onSubmit={e => { e.preventDefault(); if (!vazio) onSalvar({ ...carta, texto: carta.texto.trim() }); }}>
      <label className="campo">
        <span>Texto da carta</span>
        <textarea
          rows={3}
          value={carta.texto}
          autoFocus
          placeholder="Ex.: Conte um segredo que ninguém sabe"
          aria-describedby={idDica}
          onChange={e => setCarta({ ...carta, texto: e.target.value })}
        />
      </label>
      <p className="campo__dica" id={idDica}>
        Use {'{outro}'} para o nome de outra pessoa e {'{eu}'} para quem está jogando.
      </p>
      {previa !== carta.texto.trim() && <p className="campo__previa">Prévia: {previa}</p>}

      <div className="campo">
        <span>Nível</span>
        <div className="pilulas" role="group" aria-label="Nível">
          {INTENSIDADES.map(i => (
            <button key={i} type="button" aria-pressed={carta.intensidade === i}
              className={`pilula pilula--${i}`}
              onClick={() => setCarta({ ...carta, intensidade: i, pontos: PONTOS_PADRAO[i] })}>
              {NOMES_INTENSIDADE[i]}
            </button>
          ))}
        </div>
      </div>

      <Contador rotulo="Pontos" valor={carta.pontos} min={0} max={10}
        onMudar={pontos => setCarta({ ...carta, pontos })} />

      <div className="campo">
        <span>Cronômetro</span>
        <div className="pilulas" role="group" aria-label="Tempo">
          <button type="button" className="pilula" aria-pressed={!personalizado && !carta.tempoSegundos}
            onClick={() => { setPersonalizado(false); mudarTempo(undefined); }}>Sem tempo</button>
          {TEMPOS.map(t => (
            <button key={t} type="button" className="pilula" aria-pressed={!personalizado && carta.tempoSegundos === t}
              onClick={() => { setPersonalizado(false); mudarTempo(t); }}>{rotuloTempo(t)}</button>
          ))}
          <button type="button" className="pilula" aria-pressed={personalizado}
            onClick={() => { setPersonalizado(true); mudarTempo(carta.tempoSegundos ?? 45); }}>Personalizado</button>
        </div>
        {personalizado && (
          <label className="campo campo--curto">
            <span>Segundos</span>
            <input type="number" inputMode="numeric" min={1} max={3600} value={carta.tempoSegundos ?? ''}
              onChange={e => mudarTempo(Math.min(3600, Math.max(0, Math.round(Number(e.target.value)))) || undefined)} />
          </label>
        )}
      </div>

      <div className="form-carta__acoes">
        <Botao variante="fantasma" onClick={onCancelar}>Cancelar</Botao>
        <Botao type="submit" disabled={vazio}>Salvar carta</Botao>
      </div>
    </form>
  );
}

/** Colar várias cartas de uma vez: uma por linha, todas no mesmo nível. */
function FormColar({ categoria, onSalvar, onCancelar }: {
  categoria: Categoria;
  onSalvar: (cartas: Carta[]) => void;
  onCancelar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [intensidade, setIntensidade] = useState<Intensidade>('leve');
  const novas = cartasDoTexto(texto, categoria.id, intensidade);
  const rotulo = novas.length === 1 ? 'Adicionar 1 carta' : `Adicionar ${novas.length} cartas`;

  return (
    <form className="form-carta" onSubmit={e => { e.preventDefault(); if (novas.length > 0) onSalvar(novas); }}>
      <label className="campo">
        <span>Uma carta por linha</span>
        <textarea
          rows={6}
          value={texto}
          autoFocus
          placeholder={'Conte seu sonho mais estranho\nImite meu jeito de rir\nQual foi nosso melhor encontro?'}
          onChange={e => setTexto(e.target.value)}
        />
      </label>

      <div className="campo">
        <span>Nível de todas</span>
        <div className="pilulas" role="group" aria-label="Nível das cartas">
          {INTENSIDADES.map(i => (
            <button key={i} type="button" aria-pressed={intensidade === i}
              className={`pilula pilula--${i}`} onClick={() => setIntensidade(i)}>
              {NOMES_INTENSIDADE[i]}
            </button>
          ))}
        </div>
      </div>

      <div className="form-carta__acoes">
        <Botao variante="fantasma" onClick={onCancelar}>Cancelar</Botao>
        <Botao type="submit" disabled={novas.length === 0}>{rotulo}</Botao>
      </div>
    </form>
  );
}

type DadosCategoria = Pick<Categoria, 'nome' | 'emoji' | 'cor'>;

/** Criar ou editar categoria: nome, emoji e cor, com prévia ao vivo da carta. */
function FormCategoria({ inicial, outrosNomes, onSalvar, onCancelar }: {
  inicial?: Categoria;
  /** Nomes das outras categorias (para não repetir). */
  outrosNomes: string[];
  onSalvar: (dados: DadosCategoria) => void;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [emoji, setEmoji] = useState(inicial?.emoji ?? '💜');
  const [cor, setCor] = useState<string>(inicial?.cor ?? PALETA[0].cor);
  const [personalizada, setPersonalizada] = useState(!PALETA.some(p => p.cor === cor));
  const [erro, setErro] = useState('');
  const titulo = inicial ? 'Editar categoria' : 'Nova categoria';

  function salvar() {
    const limpo = nome.trim();
    const normal = (t: string) => t.trim().toLocaleLowerCase('pt-BR');
    if (!limpo) return setErro('Dê um nome para a categoria.');
    if (outrosNomes.some(n => normal(n) === normal(limpo))) return setErro('Já existe uma categoria com esse nome.');
    onSalvar({ nome: limpo, emoji: emoji.trim() || '💜', cor });
  }

  const exemplo: Carta = { id: 'previa', categoriaId: 'previa', texto: 'Assim fica uma carta desta categoria', intensidade: 'leve', pontos: 1, ativa: true };
  const previa: Categoria = { id: 'previa', nome: nome.trim() || 'Categoria', emoji: emoji.trim() || '💜', cor, ativa: true };

  return (
    <form className="form-carta" aria-label={titulo} onSubmit={e => { e.preventDefault(); salvar(); }}>
      <label className="campo">
        <span>Nome da categoria</span>
        <input value={nome} autoFocus onChange={e => { setNome(e.target.value); setErro(''); }} placeholder="Ex.: Lembranças"
          aria-invalid={erro !== ''} />
      </label>
      {erro && <p className="campo__erro" role="alert">{erro}</p>}
      <label className="campo campo--curto">
        <span>Emoji</span>
        <input value={emoji} onChange={e => setEmoji(e.target.value)} maxLength={4} />
      </label>

      <fieldset className="campo cores">
        <legend>Cor</legend>
        <div className="cores__lista">
          {PALETA.map(p => (
            <label key={p.cor} className="cor-amostra" title={p.nome}>
              <input type="radio" name="cor" checked={!personalizada && cor === p.cor}
                onChange={() => { setPersonalizada(false); setCor(p.cor); }} />
              <span className="cor-amostra__bola" style={{ background: p.cor }} aria-hidden="true" />
              <span className="visualmente-oculto">{p.nome}</span>
            </label>
          ))}
          <label className="cor-amostra cor-amostra--personalizada">
            <input type="radio" name="cor" checked={personalizada} onChange={() => setPersonalizada(true)} />
            <span className="cor-amostra__bola" aria-hidden="true" />
            <span className="visualmente-oculto">Personalizada</span>
          </label>
        </div>
        {personalizada && (
          <label className="cores__personalizada">
            <input type="color" value={cor} aria-label="Escolher cor personalizada" onChange={e => setCor(e.target.value)} />
            <span>{cor}</span>
          </label>
        )}
      </fieldset>

      <div className="categoria-previa" aria-label="Prévia da categoria" role="group">
        <CartaView carta={exemplo} categoria={previa} revelada mostrarPontos={false} />
      </div>

      <div className="form-carta__acoes">
        <Botao variante="fantasma" onClick={onCancelar}>Cancelar</Botao>
        <Botao type="submit">{inicial ? 'Salvar categoria' : 'Criar categoria'}</Botao>
      </div>
    </form>
  );
}

export default function MinhasCartas() {
  const {
    categorias, cartas, salvarCategoria, apagarCategoria, salvarCarta, apagarCarta, alternarCarta, substituirTudo,
    mensagemFinal, salvarMensagemFinal, ultimoBackup, marcarBackup,
  } = useConteudo();
  const ir = useJogo(s => s.ir);

  const [selecionada, setSelecionada] = useState(categorias[0]?.id ?? '');
  const [filtro, setFiltro] = useState<Intensidade | 'todas'>('todas');
  const [editando, setEditando] = useState<Carta | null>(null);
  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const [editandoCategoria, setEditandoCategoria] = useState(false);
  const [colando, setColando] = useState(false);

  const categoria = categorias.find(c => c.id === selecionada) ?? categorias[0];
  const daCategoria = cartas.filter(c => c.categoriaId === categoria?.id);
  const visiveis = daCategoria.filter(c => filtro === 'todas' || c.intensidade === filtro);

  function novaCarta() {
    if (!categoria) return;
    setEditando({
      id: novoId(), categoriaId: categoria.id, texto: '', intensidade: 'leve', pontos: PONTOS_PADRAO.leve, ativa: true,
    });
  }

  function apagarCategoriaAtual() {
    if (!categoria) return;
    const ok = window.confirm(
      `Apagar a categoria "${categoria.nome}" e as ${daCategoria.length} cartas dela? Isso não pode ser desfeito.`);
    if (ok) {
      apagarCategoria(categoria.id);
      setSelecionada(categorias.find(c => c.id !== categoria.id)?.id ?? '');
    }
  }

  return (
    <main className="tela tela--cartas">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('home')} aria-label="Voltar para o início">‹ Início</Botao>
        <h1 className="barra__titulo">Minhas cartas</h1>
      </header>

      <div className="abas" role="tablist" aria-label="Categorias">
        {categorias.map(c => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={c.id === categoria?.id}
            className={`aba${c.ativa ? '' : ' esmaecida'}`}
            onClick={() => { setSelecionada(c.id); setEditando(null); setColando(false); setEditandoCategoria(false); }}
          >
            <span className="aba__cor" style={{ background: c.cor }} aria-hidden="true" />
            <span aria-hidden="true">{c.emoji}</span> {c.nome}
            <span className="aba__conta">{cartas.filter(x => x.categoriaId === c.id).length}</span>
          </button>
        ))}
        <button type="button" className="aba aba--nova"
          onClick={() => { setCriandoCategoria(true); setEditandoCategoria(false); }}>
          <span aria-hidden="true">+</span> Nova categoria
        </button>
      </div>

      {criandoCategoria && (
        <FormCategoria
          outrosNomes={categorias.map(c => c.nome)}
          onCancelar={() => setCriandoCategoria(false)}
          onSalvar={dados => {
            const id = `cat-${novoId()}`;
            salvarCategoria({ id, ...dados, ativa: true });
            setSelecionada(id);
            setCriandoCategoria(false);
          }}
        />
      )}

      {categoria ? (
        <section className="painel" role="tabpanel" aria-label={categoria.nome}>
          <div className="painel__linha">
            <Chave rotulo="Categoria ativa" ligado={categoria.ativa}
              onMudar={ativa => salvarCategoria({ ...categoria, ativa })} />
            {!editandoCategoria && (
              <button type="button" className="link" onClick={() => { setEditandoCategoria(true); setCriandoCategoria(false); }}>
                Editar categoria
              </button>
            )}
          </div>

          {editandoCategoria && (
            <FormCategoria
              key={categoria.id}
              inicial={categoria}
              outrosNomes={categorias.filter(c => c.id !== categoria.id).map(c => c.nome)}
              onCancelar={() => setEditandoCategoria(false)}
              onSalvar={dados => { salvarCategoria({ ...categoria, ...dados }); setEditandoCategoria(false); }}
            />
          )}

          <div className="pilulas pilulas--filtro" role="group" aria-label="Filtrar por nível">
            {(['todas', ...INTENSIDADES] as const).map(i => (
              <button key={i} type="button" aria-pressed={filtro === i}
                className={`pilula pilula--${i}`} onClick={() => setFiltro(i)}>
                {i === 'todas' ? 'Todas' : NOMES_INTENSIDADE[i]}
              </button>
            ))}
          </div>

          {editando ? (
            <FormCarta
              key={editando.id}
              inicial={editando}
              onCancelar={() => setEditando(null)}
              onSalvar={carta => { salvarCarta(carta); setEditando(null); }}
            />
          ) : colando ? (
            <FormColar
              categoria={categoria}
              onCancelar={() => setColando(false)}
              onSalvar={novas => { novas.forEach(salvarCarta); setColando(false); }}
            />
          ) : (
            <div className="painel__novas">
              <Botao grande onClick={novaCarta}>Nova carta</Botao>
              <Botao variante="secundario" onClick={() => setColando(true)}>Colar várias</Botao>
            </div>
          )}

          {visiveis.length === 0 ? (
            <p className="vazio">
              {daCategoria.length === 0
                ? 'Nenhuma carta aqui ainda. Toque em "Nova carta" para escrever a primeira.'
                : 'Nenhuma carta com essa intensidade.'}
            </p>
          ) : (
            <ul className="lista-cartas">
              {visiveis.map(c => (
                <li key={c.id} className={`item-carta item-carta--${c.intensidade}${c.ativa ? '' : ' esmaecida'}`}>
                  <p className="item-carta__texto">{c.texto}</p>
                  <div className="item-carta__rodape">
                    <span className={`selo selo--${c.intensidade}`}>
                      {NOMES_INTENSIDADE[c.intensidade]} · +{c.pontos}
                    </span>
                    <span className="item-carta__acoes">
                      <button type="button" className="link" onClick={() => setEditando(c)}>Editar</button>
                      <button type="button" className="link" onClick={() => alternarCarta(c.id)}>
                        {c.ativa ? 'Aposentar' : 'Reativar'}
                      </button>
                      <button type="button" className="link link--perigo"
                        onClick={() => { if (window.confirm('Apagar esta carta?')) apagarCarta(c.id); }}>
                        Apagar
                      </button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Botao variante="perigo" className="painel__apagar" onClick={apagarCategoriaAtual}>
            Apagar categoria
          </Botao>
        </section>
      ) : (
        <p className="vazio">Crie uma categoria para começar a escrever cartas.</p>
      )}

      <MensagemFinal texto={mensagemFinal} onMudar={salvarMensagemFinal} />

      <Backup categorias={categorias} cartas={cartas} ultimoBackup={ultimoBackup} onBaixado={marcarBackup}
        onSubstituir={(novasCategorias, novasCartas) => {
        substituirTudo(novasCategorias, novasCartas);
        setSelecionada(novasCategorias[0]?.id ?? '');
        setEditando(null);
      }} />
    </main>
  );
}
