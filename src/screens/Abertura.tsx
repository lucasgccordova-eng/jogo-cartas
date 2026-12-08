import { Botao } from '../components/ui';
import { useJogo } from '../store/jogo';

const CORACOES = ['💜', '💗', '✨', '💖', '💜', '✨', '💗', '💜'];

/** Primeira tela do app: a data de 1 ano. */
export function Abertura() {
  const ir = useJogo(s => s.ir);
  return (
    <main className="tela tela--abertura">
      <div className="festa festa--calma" aria-hidden="true">
        {CORACOES.map((c, i) => (
          <span key={i} style={{ left: `${(i * 37 + 8) % 100}%`, animationDelay: `${i * 0.7}s` }}>{c}</span>
        ))}
      </div>

      <div className="abertura__miolo">
        <h1 className="abertura__data">12/12</h1>
        <p className="abertura__frase">1 ano de nós 💜</p>
      </div>

      <Botao grande onClick={() => ir('jogos')}>Jogar</Botao>
    </main>
  );
}

/** Lista de jogos (por enquanto, só o de cartas). */
export function Jogos() {
  const ir = useJogo(s => s.ir);
  return (
    <main className="tela tela--jogos">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('abertura')} aria-label="Voltar para o 12/12">‹ 12/12</Botao>
        <h1 className="barra__titulo">Escolha o jogo</h1>
      </header>

      <button type="button" className="jogo-tile" onClick={() => ir('home')}>
        <span className="jogo-tile__leque" aria-hidden="true">
          <span /><span /><span />
        </span>
        <span className="jogo-tile__texto">
          <strong>Jogo de cartas</strong>
          <span>Perguntas, desafios e segredinhos</span>
        </span>
      </button>
    </main>
  );
}
