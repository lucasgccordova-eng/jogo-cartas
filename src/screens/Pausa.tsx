import Icone from '../components/Icone';
import { useState } from 'react';
import Dialogo from '../components/Dialogo';
import { Botao } from '../components/ui';

/** Cobre a tela inteira: nenhuma carta fica visível enquanto o celular passa de mão. */
export default function Pausa({ onContinuar, onSair, onEncerrar }: {
  onContinuar: () => void;
  onSair: () => void;
  onEncerrar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  return (
    <Dialogo className="pausa" aria-label="Partida pausada">
      <div className="pausa__miolo">
        <Icone nome="pausar" className="pausa__icone" />
        <h1>Partida pausada</h1>
        <p>As cartas ficam escondidas até alguém tocar em Continuar.</p>
        <div className="pausa__acoes">
          <Botao grande onClick={onContinuar}>Continuar</Botao>
          <Botao variante="secundario" onClick={onSair}>Sair para o início</Botao>
          {confirmando ? (
            <div className="confirmacao" role="group" aria-label="Confirmar encerramento">
              <p><strong>Encerrar e ver o resultado?</strong></p>
              <div className="pausa__acoes">
                <Botao variante="perigo-forte" onClick={onEncerrar}>Sim, encerrar</Botao>
                <Botao variante="fantasma" autoFocus onClick={() => setConfirmando(false)}>Não, continuar jogando</Botao>
              </div>
            </div>
          ) : (
            <Botao variante="perigo" onClick={() => setConfirmando(true)}>Encerrar partida</Botao>
          )}
        </div>
      </div>
    </Dialogo>
  );
}
