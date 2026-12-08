import { useEffect, useState } from 'react';
import { Botao } from './ui';
import { compartilharTexto } from '../lib/compartilhar';
import { memoriaParaTexto } from '../lib/memorias';
import type { Memoria } from '../types';

const TEMPO_AVISO_MS = 2500;

/** Botão "Compartilhar" de uma noite, com o aviso "Copiado!" quando não dá para compartilhar. */
export default function CompartilharMemoria({ memoria, variante = 'primario' }: {
  memoria: Memoria;
  variante?: 'primario' | 'secundario';
}) {
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(''), TEMPO_AVISO_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  async function compartilhar() {
    const r = await compartilharTexto('Memórias da noite', memoriaParaTexto(memoria));
    if (r === 'copiado') setAviso('Copiado!');
    if (r === 'falhou') setAviso('Não deu para compartilhar 🙈');
  }

  return (
    <>
      <Botao variante={variante} onClick={compartilhar}>Compartilhar</Botao>
      {aviso && <p className="memoria__aviso" role="status">{aviso}</p>}
    </>
  );
}
