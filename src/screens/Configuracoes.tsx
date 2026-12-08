import { Botao, Chave } from '../components/ui';
import { prepararAudio, tocarSom } from '../lib/sons';
import { useJogo } from '../store/jogo';
import { usePreferencias } from '../store/preferencias';

/** Preferências do app (por enquanto, os sons). */
export default function Configuracoes() {
  const ir = useJogo(s => s.ir);
  const { sons, volume, ligarSons, mudarVolume } = usePreferencias();

  function mudarSons(ligado: boolean) {
    ligarSons(ligado);
    if (ligado) {
      prepararAudio(); // este toque libera o áudio no navegador
      tocarSom('virar');
    }
  }

  return (
    <main className="tela tela--config">
      <header className="barra">
        <Botao variante="fantasma" onClick={() => ir('home')} aria-label="Voltar para o início">‹ Início</Botao>
        <h1 className="barra__titulo">Configurações</h1>
      </header>

      <section className="painel">
        <Chave rotulo="Sons" ligado={sons} onMudar={mudarSons} />
        <p className="campo__dica">Plim ao virar a carta, embaralhar, fim do cronômetro, prenda e comemoração.</p>
        <label className="campo">
          <span>Volume</span>
          <input type="range" min={0} max={100} step={10} value={Math.round(volume * 100)} disabled={!sons}
            onChange={e => mudarVolume(Number(e.target.value) / 100)}
            onPointerUp={() => tocarSom('virar')} onKeyUp={() => tocarSom('virar')} />
        </label>
      </section>
    </main>
  );
}
