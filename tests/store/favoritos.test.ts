import { beforeEach, expect, test } from 'vitest';
import { useJogo } from '../../src/store/jogo';
import type { ConfigPartida } from '../../src/types';

const config: ConfigPartida = {
  participantes: [{ id: 'a', nome: 'Lucas' }, { id: 'b', nome: 'Amor' }],
  ordem: 'aleatoria', rodadas: 5, categoriasAtivas: ['cat-desafios', 'cat-perguntas'], intensidades: ['picante'],
  porVez: { tipo: 'receita', receita: { 'cat-desafios': 2, 'cat-perguntas': 1 } }, revelacao: 'individual',
  repetirMesmaPessoa: false, repetirEntrePessoas: true,
  sortearNovamente: { ativo: true, limitePorVez: 2 }, pontuacao: { ativa: true, aoRecusar: 'prenda' },
};

beforeEach(() => {
  localStorage.clear();
  useJogo.setState(useJogo.getInitialState(), true);
});

test('salvar e carregar devolve a mesma config', () => {
  useJogo.getState().salvarFavorito('Noite picante', config);
  const [favorito] = useJogo.getState().favoritos;
  expect(favorito.nome).toBe('Noite picante');
  expect(useJogo.getState().carregarFavorito(favorito.id)).toEqual(config);

  useJogo.getState().apagarFavorito(favorito.id);
  expect(useJogo.getState().favoritos).toEqual([]);
});

test('favorito com participante removido ainda carrega e só pede revisão', () => {
  useJogo.getState().salvarFavorito('Só eu', { ...config, participantes: [{ id: 'a', nome: 'Lucas' }] });
  const [favorito] = useJogo.getState().favoritos;
  expect(() => useJogo.getState().carregarFavorito(favorito.id)).not.toThrow();
  expect(useJogo.getState().carregarFavorito(favorito.id)?.participantes).toHaveLength(1);
});
