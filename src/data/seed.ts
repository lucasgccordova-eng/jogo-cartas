import type { Carta, Categoria, Intensidade } from '../types';

export const PONTOS_PADRAO: Record<Intensidade, number> = { leve: 1, ousado: 2, picante: 3 };

export const CATEGORIAS_PADRAO: Categoria[] = [
  { id: 'cat-perguntas', nome: 'Perguntas', emoji: '💬', cor: '#b39ddb', ativa: true },
  { id: 'cat-desafios', nome: 'Desafios', emoji: '🔥', cor: '#f06292', ativa: true },
  { id: 'cat-temas', nome: 'Temas de conversa', emoji: '🗨️', cor: '#9575cd', ativa: true },
  { id: 'cat-competicao', nome: 'Competição', emoji: '🏆', cor: '#ba68c8', ativa: true },
  { id: 'cat-surpresa', nome: 'Surpresa', emoji: '🎁', cor: '#e040fb', ativa: true },
];

function carta(id: string, categoriaId: string, intensidade: Intensidade, texto: string): Carta {
  return { id, categoriaId, texto, intensidade, pontos: PONTOS_PADRAO[intensidade], ativa: true };
}

export const CARTAS_EXEMPLO: Carta[] = [
  carta('ex-perguntas-1', 'cat-perguntas', 'leve', 'Qual foi a primeira coisa que você reparou em mim?'),
  carta('ex-perguntas-2', 'cat-perguntas', 'ousado', 'Qual momento nosso você repetiria hoje mesmo?'),
  carta('ex-perguntas-3', 'cat-perguntas', 'picante', 'Qual a sua fantasia que você ainda não me contou?'),

  carta('ex-desafios-1', 'cat-desafios', 'leve', 'Imite o jeito que eu falo quando estou com sono.'),
  carta('ex-desafios-2', 'cat-desafios', 'ousado', 'Faça uma massagem de 1 minuto nos meus ombros.'),
  carta('ex-desafios-3', 'cat-desafios', 'picante', 'Me dê um beijo onde eu escolher.'),

  carta('ex-temas-1', 'cat-temas', 'leve', 'Nossa viagem dos sonhos: para onde e por quê?'),
  carta('ex-temas-2', 'cat-temas', 'ousado', 'O que mudou em você desde que a gente começou a namorar?'),
  carta('ex-temas-3', 'cat-temas', 'picante', 'O que mais te atrai em mim hoje?'),

  carta('ex-competicao-1', 'cat-competicao', 'leve', 'Quem fica mais tempo sem piscar?'),
  carta('ex-competicao-2', 'cat-competicao', 'ousado', 'Quem acerta mais detalhes do nosso primeiro encontro?'),
  carta('ex-competicao-3', 'cat-competicao', 'picante', 'Quem aguenta mais tempo sem beijar o outro olhando nos olhos?'),

  carta('ex-surpresa-1', 'cat-surpresa', 'leve', 'Escolha a próxima música que vai tocar.'),
  carta('ex-surpresa-2', 'cat-surpresa', 'ousado', 'Troque de lugar com o outro jogador por uma rodada.'),
  carta('ex-surpresa-3', 'cat-surpresa', 'picante', 'O outro escolhe uma peça de roupa para você tirar.'),
];
