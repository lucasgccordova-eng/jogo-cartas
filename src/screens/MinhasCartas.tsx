import { useState } from 'react';
import { Botao, Chave, Contador, NOMES_INTENSIDADE } from '../components/ui';
import { PONTOS_PADRAO } from '../data/seed';
import { novoId } from '../lib/random';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';
import type { Carta, Intensidade } from '../types';

const INTENSIDADES: Intensidade[] = ['leve', 'ousado', 'picante'];

function FormCarta({ inicial, onSalvar, onCancelar }: {
  inicial: Carta;
  onSalvar: (carta: Carta) => void;
  onCancelar: () => void;
}) {
  const [carta, setCarta] = useState(inicial);
  const vazio = carta.texto.trim() === '';

  return (
    <form className="form-carta" onSubmit={e => { e.preventDefault(); if (!vazio) onSalvar({ ...carta, texto: carta.texto.trim() }); }}>
      <label className="campo">
        <span>Texto da carta</span>
        <textarea
          rows={3}
          value={carta.texto}
          autoFocus
          placeholder="Ex.: Conte um segredo que ninguém sabe"
          onChange={e => setCarta({ ...carta, texto: e.target.value })}
        />
      </label>

      <div className="campo">
        <span>Intensidade</span>
        <div className="pilulas" role="group" aria-label="Intensidade">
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

      <div className="form-carta__acoes">
        <Botao variante="fantasma" onClick={onCancelar}>Cancelar</Botao>
        <Botao type="submit" disabled={vazio}>Salvar carta</Botao>
      </div>
    </form>
  );
}

function FormCategoria({ onSalvar, onCancelar }: {
  onSalvar: (nome: string, emoji: string) => void;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState('');
  const [emoji, setEmoji] = useState('💜');
  return (
    <form className="form-carta" onSubmit={e => { e.preventDefault(); if (nome.trim()) onSalvar(nome.trim(), emoji.trim() || '💜'); }}>
      <label className="campo">
        <span>Nome da categoria</span>
        <input value={nome} autoFocus onChange={e => setNome(e.target.value)} placeholder="Ex.: Lembranças" />
      </label>
      <label className="campo campo--curto">
        <span>Emoji</span>
        <input value={emoji} onChange={e => setEmoji(e.target.value)} maxLength={4} />
      </label>
      <div className="form-carta__acoes">
        <Botao variante="fantasma" onClick={onCancelar}>Cancelar</Botao>
        <Botao type="submit" disabled={!nome.trim()}>Criar categoria</Botao>
      </div>
    </form>
  );
}

export default function MinhasCartas() {
  const { categorias, cartas, salvarCategoria, apagarCategoria, salvarCarta, apagarCarta, alternarCarta } = useConteudo();
  const ir = useJogo(s => s.ir);

  const [selecionada, setSelecionada] = useState(categorias[0]?.id ?? '');
  const [filtro, setFiltro] = useState<Intensidade | 'todas'>('todas');
  const [editando, setEditando] = useState<Carta | null>(null);
  const [criandoCategoria, setCriandoCategoria] = useState(false);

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
            onClick={() => { setSelecionada(c.id); setEditando(null); }}
          >
            <span aria-hidden="true">{c.emoji}</span> {c.nome}
            <span className="aba__conta">{cartas.filter(x => x.categoriaId === c.id).length}</span>
          </button>
        ))}
        <button type="button" className="aba aba--nova" onClick={() => setCriandoCategoria(true)}>
          + Categoria
        </button>
      </div>

      {criandoCategoria && (
        <FormCategoria
          onCancelar={() => setCriandoCategoria(false)}
          onSalvar={(nome, emoji) => {
            const id = `cat-${novoId()}`;
            salvarCategoria({ id, nome, emoji, cor: '#b99be0', ativa: true });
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
            <Botao variante="perigo" onClick={apagarCategoriaAtual}>Apagar categoria</Botao>
          </div>

          <div className="pilulas" role="group" aria-label="Filtrar por intensidade">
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
          ) : (
            <Botao grande onClick={novaCarta}>Nova carta</Botao>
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
        </section>
      ) : (
        <p className="vazio">Crie uma categoria para começar a escrever cartas.</p>
      )}
    </main>
  );
}
