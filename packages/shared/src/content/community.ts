import type { CommunityCategory, CommunityKind, CommunityPost } from '../types';
import { ref } from '../bible/references';

export const CATEGORY_LABELS: Record<CommunityCategory, string> = {
  temoignage: 'Témoignage',
  'rencontre-jesus': 'Rencontre avec Jésus',
  'parcours-foi': 'Parcours de foi',
  priere: 'Prière et exaucement',
  transformation: 'Transformation',
  'vie-chretienne': 'Vie chrétienne et familiale',
  decouverte: 'Découverte biblique',
  question: 'Question théologique',
  'bible-coran': 'Dialogue Bible & Coran',
};

export const KIND_LABELS: Record<CommunityKind, string> = {
  temoignage: 'Témoignages',
  discussion: 'Discussions',
  question: 'Q&R',
};

/** Filtres rapides affichés en tête de la communauté. */
export const QUICK_FILTERS: { id: 'tous' | CommunityCategory; label: string }[] = [
  { id: 'tous', label: 'Tous' },
  { id: 'bible-coran', label: 'Bible & Coran' },
  { id: 'parcours-foi', label: 'Conversion' },
  { id: 'priere', label: 'Prière' },
  { id: 'transformation', label: 'Transformation' },
  { id: 'decouverte', label: 'Découvertes' },
];

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

/** Publications de démonstration (fictives). */
export const SEED_POSTS: CommunityPost[] = [
  {
    id: 'p1',
    kind: 'temoignage',
    category: 'bible-coran',
    title: 'Une conversation qui a changé ma vision de Jésus',
    excerpt: 'Mon échange avec un ami musulman autour de la crucifixion…',
    body: [
      'Pendant des mois, un collègue musulman et moi avons pris l’habitude de déjeuner ensemble et de comparer ce que nos Écritures disent de Jésus.',
      'Nous avons découvert beaucoup de points communs — la naissance virginale, le titre de Messie — et une différence majeure autour de la crucifixion.',
      'Ce qui m’a marqué, c’est le respect avec lequel nous avons pu examiner les textes, sans chercher à « gagner ». J’ai relu les récits de la Passion avec un regard neuf.',
    ],
    author: 'Samuel',
    visibility: 'pseudonyme',
    references: [ref('JHN', 1, 14)],
    externalReferences: ['Coran 4:157'],
    tags: ['dialogue', 'crucifixion'],
    reactions: 132,
    comments: [
      { id: 'c1', author: 'Anonyme', text: 'Merci pour ce témoignage plein de respect.', createdAt: daysAgo(1) },
    ],
    createdAt: daysAgo(2),
    art: 'mosque',
  },
  {
    id: 'p2',
    kind: 'temoignage',
    category: 'transformation',
    title: 'Comment Dieu a restauré ma vie',
    excerpt: 'Après des années de difficultés, j’ai découvert…',
    body: [
      'Après des années de difficultés familiales et professionnelles, je me sentais à bout.',
      'Une amie m’a proposé de lire un psaume chaque matin. Le Psaume 23 est devenu ma prière quotidienne.',
      'Rien n’a changé du jour au lendemain, mais j’ai retrouvé une paix que je n’attendais plus.',
    ],
    author: 'Claire',
    visibility: 'public',
    references: [ref('PSA', 23, 1, 3)],
    tags: ['paix', 'psaumes'],
    reactions: 287,
    comments: [],
    createdAt: daysAgo(4),
    art: 'open-arms',
  },
  {
    id: 'p3',
    kind: 'temoignage',
    category: 'priere',
    title: 'Ne vous inquiétez de rien',
    excerpt: 'Un verset qui m’a accompagné pendant une période d’attente…',
    body: [
      'Pendant trois mois d’attente d’un diagnostic médical, Philippiens 4:6–7 a été mon point d’appui.',
      'Je ne dis pas que la prière garantit une issue ; elle m’a aidé à traverser l’inquiétude.',
    ],
    author: 'Anonyme',
    visibility: 'anonyme',
    references: [ref('PHP', 4, 6, 7)],
    tags: ['prière', 'attente'],
    reactions: 96,
    comments: [],
    createdAt: daysAgo(6),
    art: 'sunrise',
  },
  {
    id: 'p4',
    kind: 'discussion',
    category: 'decouverte',
    title: 'Le parallèle entre Genèse 1 et Jean 1',
    excerpt: '« Au commencement » : qu’apporte cette reprise ?',
    body: [
      'Je découvre que Jean 1:1 reprend les premiers mots de Genèse 1:1. Lumière et ténèbres reviennent aussi.',
      'Quelles conséquences en tirez-vous pour la lecture du prologue ?',
    ],
    author: 'Lydie',
    visibility: 'public',
    references: [ref('GEN', 1, 1, 3), ref('JHN', 1, 1, 5)],
    tags: ['prologue', 'création'],
    reactions: 41,
    comments: [
      { id: 'c2', author: 'Marc', text: 'On parle parfois de « nouvelle création ». Mais attention à ne pas forcer le parallèle.', createdAt: daysAgo(1) },
    ],
    createdAt: daysAgo(3),
    art: 'book',
  },
  {
    id: 'p5',
    kind: 'question',
    category: 'question',
    title: 'Comment concilier Paul et Jacques sur la foi et les œuvres ?',
    excerpt: 'Éphésiens 2:8–9 et Jacques 2:17 semblent s’opposer…',
    body: [
      'Éphésiens 2:8–9 insiste sur la grâce et non les œuvres ; Jacques 2:17 dit qu’une foi sans œuvres est morte.',
      'Comment lisez-vous ces deux textes ensemble ?',
    ],
    author: 'Thomas',
    visibility: 'pseudonyme',
    references: [ref('EPH', 2, 8, 9), ref('JAS', 2, 17)],
    tags: ['foi', 'œuvres'],
    reactions: 58,
    comments: [],
    createdAt: daysAgo(5),
    art: 'columns',
  },
];
