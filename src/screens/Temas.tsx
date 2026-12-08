import { useState } from 'react';
import Dialogo from '../components/Dialogo';
import { Botao } from '../components/ui';
import { importarConteudo } from '../lib/backup';
import { baixarBackup } from '../lib/baixar';
import { categoriasEmConflito, mesclarConteudo, TEMAS, type Conteudo } from '../lib/temas';
import { useConteudo } from '../store/conteudo';
import { useJogo } from '../store/jogo';

interface Pendente {
  titulo: string; // nome do tema ou do arquivo
  conteudo: Conteudo;
  temaId?: string; // só para temas prontos
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Temas prontos para importar, mais importar de arquivo. */
export default function Temas() {
  const ir = useJogo(s => s.ir);
  const {
    categorias, cartas, temasImportados, substituirTudo, marcarTemaImportado, marcarBackup,
  } = useConteudo();
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [etapa, setEtapa] = useState<'escolher' | 'conflito' | 'substituir'>('escolher');
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const conflitos = pendente ? categoriasEmConflito(categorias, pendente.conteudo) : [];

  function abrir(p: Pendente) {
    setErro(null);
    setFeito(null);
    setEtapa('escolher');
    setPendente(p);
  }
  const fechar = () => setPendente(null);

  function concluir(novo: Conteudo) {
    if (!pendente) return;
    substituirTudo(novo.categorias, novo.cartas);
    if (pendente.temaId) marcarTemaImportado(pendente.temaId);
    setFeito(`${pendente.titulo}: ${plural(pendente.conteudo.cartas.length, 'carta importada', 'cartas importadas')} 💜`);
    setPendente(null);
  }

  const adicionar = (juntarCategoriasMesmoNome: boolean) =>
    pendente && concluir(mesclarConteudo({ categorias, cartas }, pendente.conteudo, { juntarCategoriasMesmoNome }));
  // Ids novos também ao substituir: o conteúdo do tema nunca é usado com os ids do arquivo.
  const substituir = () =>
    pendente && concluir(mesclarConteudo({ categorias: [], cartas: [] }, pendente.conteudo, { juntarCategoriasMesmoNome: false }));

  async function lerArquivo(arquivo: File | undefined) {
    setErro(null);
    setFeito(null);
    if (!arquivo) return;
    try {
      abrir({ titulo: arquivo.name, conteudo: importarConteudo(await arquivo.text()) });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Arquivo inválido.');
    }
  }

  return (
    <main className="tela tela--temas">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('home')} aria-label="Voltar para o início">‹ Início</Botao>
        <h1 className="barra__titulo">Temas</h1>
      </header>
      <p className="backup__dica">Pacotes de cartas prontos. Você escolhe se junta às suas cartas ou troca tudo.</p>

      <ul className="temas__lista">
        {TEMAS.map(t => {
          const importado = temasImportados.includes(t.id);
          return (
            <li key={t.id} className="tema" aria-label={t.nome}>
              <span className="tema__emoji" aria-hidden="true">{t.emoji}</span>
              <div className="tema__info">
                <strong className="tema__nome">{t.nome}</strong>
                <span className="tema__descricao">{t.descricao}</span>
                <span className="tema__conta">
                  {plural(t.cartas.length, 'carta', 'cartas')}
                  {importado && <span className="tema__importado"> Já importado</span>}
                </span>
              </div>
              <Botao variante={importado ? 'fantasma' : 'secundario'}
                onClick={() => abrir({ titulo: t.nome, conteudo: t, temaId: t.id })}>
                {importado ? 'Importar de novo' : 'Importar'}
              </Botao>
            </li>
          );
        })}
      </ul>

      <label className="botao botao--secundario backup__importar">
        Importar de arquivo
        <input type="file" accept=".json,application/json" aria-label="Importar de arquivo" className="escondido"
          onChange={e => { void lerArquivo(e.target.files?.[0]); e.target.value = ''; }} />
      </label>

      {erro && <p className="erros" role="alert">{erro}</p>}
      {feito && <p className="dica-chacoalhar" role="status">{feito}</p>}

      {pendente && etapa !== 'substituir' && (
        <Dialogo className="folha" aria-label={`Importar ${pendente.titulo}`} onFechar={fechar} onClick={fechar}>
          <div className="folha__miolo" onClick={e => e.stopPropagation()}>
            <h2>Importar {pendente.titulo}</h2>
            {etapa === 'escolher' ? (
              <>
                <p>
                  {plural(pendente.conteudo.cartas.length, 'carta', 'cartas')} em{' '}
                  {plural(pendente.conteudo.categorias.length, 'categoria', 'categorias')}. O que fazer com elas?
                </p>
                <Botao onClick={() => (conflitos.length > 0 ? setEtapa('conflito') : adicionar(false))}>
                  Adicionar às minhas cartas
                </Botao>
                <Botao variante="perigo" onClick={() => setEtapa('substituir')}>Substituir tudo</Botao>
              </>
            ) : (
              <>
                <p>
                  Você já tem {conflitos.length === 1 ? 'uma categoria' : 'categorias'} com o mesmo nome:{' '}
                  <strong>{conflitos.join(', ')}</strong>. Juntar as cartas novas nelas ou criar outras?
                </p>
                <Botao onClick={() => adicionar(true)}>Juntar nas que já existem</Botao>
                <Botao variante="secundario" onClick={() => adicionar(false)}>Criar outras</Botao>
              </>
            )}
            <Botao variante="fantasma" onClick={fechar}>Cancelar</Botao>
          </div>
        </Dialogo>
      )}

      {pendente && etapa === 'substituir' && (
        <Dialogo className="folha" role="alertdialog" aria-label="Substituir tudo" onFechar={fechar} onClick={fechar}>
          <div className="folha__miolo confirmacao" onClick={e => e.stopPropagation()}>
            <h2>Substituir tudo?</h2>
            <p>
              <strong>Isso apaga suas cartas atuais</strong> ({plural(cartas.length, 'carta', 'cartas')} em{' '}
              {plural(categorias.length, 'categoria', 'categorias')}) e deixa só as de {pendente.titulo}.
              Se quiser guardar as atuais, baixe um backup antes.
            </p>
            <Botao variante="secundario" onClick={() => marcarBackup(baixarBackup(categorias, cartas))}>
              Baixar backup antes
            </Botao>
            <Botao variante="perigo-forte" onClick={substituir}>Apagar e substituir</Botao>
            <Botao variante="fantasma" onClick={fechar}>Cancelar</Botao>
          </div>
        </Dialogo>
      )}
    </main>
  );
}
