import { useState } from 'react';
import CompartilharMemoria from '../components/CompartilharMemoria';
import Dialogo from '../components/Dialogo';
import MemoriaView from '../components/MemoriaView';
import { Botao } from '../components/ui';
import { formatarData, juntarNomes } from '../lib/memorias';
import { useJogo } from '../store/jogo';
import { useMemorias } from '../store/memorias';

/** Noites guardadas: abrir, compartilhar ou apagar. */
export default function Memorias() {
  const ir = useJogo(s => s.ir);
  const { memorias, apagar } = useMemorias();
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const aberta = memorias.find(m => m.id === abertaId);

  if (aberta) {
    return (
      <main className="tela tela--memorias">
        <header className="barra">
          <Botao variante="fantasma" onClick={() => setAbertaId(null)} aria-label="Voltar para as memórias">‹ Memórias</Botao>
          <h1 className="barra__titulo">Memórias da noite</h1>
        </header>
        <MemoriaView memoria={aberta} />
        {confirmando ? (
          <Dialogo className="confirmacao" role="alertdialog" aria-label="Apagar memória"
            onFechar={() => setConfirmando(false)}>
            <p>Apagar a noite de {formatarData(aberta.data)}? Não dá para desfazer.</p>
            <div className="form-carta__acoes">
              <Botao variante="fantasma" onClick={() => setConfirmando(false)}>Cancelar</Botao>
              <Botao variante="perigo-forte" onClick={() => { apagar(aberta.id); setConfirmando(false); setAbertaId(null); }}>
                Apagar memória
              </Botao>
            </div>
          </Dialogo>
        ) : (
          <nav className="memoria__acoes">
            <CompartilharMemoria memoria={aberta} />
            <Botao variante="perigo" onClick={() => setConfirmando(true)}>Apagar</Botao>
          </nav>
        )}
      </main>
    );
  }

  return (
    <main className="tela tela--memorias">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('home')} aria-label="Voltar para o início">‹ Início</Botao>
        <h1 className="barra__titulo">Memórias</h1>
      </header>
      {memorias.length === 0 ? (
        <p className="vazio">
          Nenhuma noite guardada ainda. No fim de uma partida, toque em “Ver memórias da noite” e depois em Guardar.
        </p>
      ) : (
        <ul className="memorias__lista">
          {memorias.map(m => (
            <li key={m.id}>
              <button type="button" className="memorias__item" onClick={() => setAbertaId(m.id)}>
                <strong>{formatarData(m.data)}</strong>
                <span>{juntarNomes(m.participantes)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
