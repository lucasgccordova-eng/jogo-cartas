import { Botao } from '../components/ui';
import { participanteDaVez } from '../engine/partida';
import { useJogo } from '../store/jogo';

/** Transição entre vezes. Nunca mostra cartas. */
export default function PasseCelular() {
  const partida = useJogo(s => s.partida);
  const ir = useJogo(s => s.ir);
  if (!partida) return null;

  const id = participanteDaVez(partida);
  const nome = partida.config.participantes.find(p => p.id === id)?.nome ?? '';

  return (
    <main className="tela tela--passe">
      <div className="passe__miolo">
        <div className="passe__verso" aria-hidden="true"><span className="carta__selo">💜</span></div>
        <h1 className="passe__titulo">Passe o celular para {nome} 💜</h1>
        <p className="passe__dica">Só toque no botão quando o celular estiver na sua mão.</p>
      </div>
      <Botao grande onClick={() => ir('partida')}>Sou eu</Botao>
    </main>
  );
}
