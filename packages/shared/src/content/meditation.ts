import type { MeditationStepDef, MeditationStepId, VerseRef } from '../types';
import { ref } from '../bible/references';

export const MEDITATION_STEPS: MeditationStepDef[] = [
  {
    id: 'observation',
    index: 1,
    title: 'Observation',
    question: 'Que dit le texte ?',
    prompts: [
      'Qui parle, à qui, et de quoi ?',
      'Quels mots ou expressions reviennent ?',
      'Qu’est-ce qui vous surprend dans le passage ?',
    ],
  },
  {
    id: 'comprehension',
    index: 2,
    title: 'Compréhension',
    question: 'Quel est le sens ?',
    prompts: [
      'Quel est le contexte littéraire (ce qui précède et suit) ?',
      'Quel est le contexte historique et culturel ?',
      'Quels termes mériteraient d’être clarifiés ?',
    ],
  },
  {
    id: 'interpretation',
    index: 3,
    title: 'Interprétation',
    question: 'Quelles implications ?',
    prompts: [
      'Quel message principal l’auteur transmet-il ?',
      'D’autres passages éclairent-ils ou nuancent-ils ce texte ?',
      'Quelles lectures différentes existent ?',
    ],
  },
  {
    id: 'reflexion',
    index: 4,
    title: 'Réflexion personnelle',
    question: 'Qu’est-ce que cela m’apprend ?',
    prompts: [
      'Qu’est-ce que ce texte révèle de Dieu ?',
      'Qu’est-ce qu’il révèle de l’être humain, de moi ?',
      'Quelle question reste ouverte pour moi ?',
    ],
  },
  {
    id: 'application',
    index: 5,
    title: 'Application',
    question: 'Comment le mettre en pratique ?',
    prompts: [
      'Quelle démarche concrète puis-je adopter cette semaine ?',
      'Y a-t-il une prière que ce texte m’inspire ?',
    ],
  },
];

export const DEFAULT_MEDITATION_PASSAGE: VerseRef = ref('JHN', 1, 1, 5);

/**
 * Suggestions d'accompagnement pour Jean 1:1–5. Elles sont toujours affichées comme
 * des « suggestions », jamais comme des instructions (cahier des charges §5.3).
 */
export const MEDITATION_SUGGESTIONS: Record<MeditationStepId, string> = {
  observation:
    'Le passage s’ouvre par « Au commencement », comme Genèse 1:1. Trois affirmations se suivent sur « la Parole » : elle était au commencement, avec Dieu, et elle était Dieu. Les mots « vie », « lumière » et « ténèbres » structurent les versets 4 et 5.',
  comprehension:
    '« Parole » traduit le grec logos, un terme connu à la fois du judaïsme (la parole créatrice de Dieu) et de la philosophie grecque. Le verset 14 précise ensuite que cette Parole « a été faite chair ». Le prologue (versets 1–18) introduit les thèmes de tout l’Évangile.',
  interpretation:
    'La tradition chrétienne majoritaire y lit la préexistence et la divinité du Christ. D’autres lectures ont existé dans l’histoire (débats christologiques des premiers siècles). Le lien avec Genèse 1 suggère une « nouvelle création » ; le contraste lumière/ténèbres annonce le conflit qui traverse le récit.',
  reflexion:
    'Vous pouvez vous demander ce que signifie, pour vous, une lumière que les ténèbres « n’ont point reçue » — ou n’ont pas vaincue, selon certaines traductions. Notez ce qui reste obscur ou interrogeant : c’est une piste d’étude.',
  application:
    'Une piste possible : relire le passage chaque jour de la semaine et noter un mot qui retient votre attention. Ce n’est qu’une suggestion : l’application vous appartient.',
};
