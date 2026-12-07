import type { AssistantAnswer, AssistantMode, AssistantSection, VerseRef } from '../types';
import { formatRef, parseRef, passageText, ref, verifyRef } from '../bible/references';

/**
 * Assistant SIMULÉ, hors ligne, pour le prototype.
 *
 * En production, les clients n'appellent jamais un fournisseur de modèle : ils passent
 * par l'API BEREA (/v1/ai/...), qui orchestre RAG, quotas et validation des références
 * (cahier des charges §9). Ce module reproduit uniquement la FORME des réponses attendues :
 * sections distinguant texte / contexte / interprétations / limites, et références vérifiées.
 */

export const MODE_LABELS: Record<AssistantMode, string> = {
  expliquer: 'Expliquer un passage',
  theme: 'Approfondir un thème',
  references: 'Références croisées',
  comparer: 'Comparer des interprétations',
  examiner: 'Examiner une affirmation',
  personnel: 'Question personnelle',
};

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

interface Topic {
  match: (q: string) => boolean;
  answer: () => AssistantAnswer;
}

const TOPICS: Topic[] = [
  {
    match: (q) => /jean 1|jn 1|logos|la parole etait/.test(q),
    answer: () => ({
      summary:
        'Jean 1:1 présente Jésus, appelé « la Parole » (le Logos), comme existant au commencement, distinct de Dieu (« avec Dieu ») et pourtant identifié à Dieu (« était Dieu »).',
      certainty: 'debattu',
      sections: [
        {
          kind: 'texte',
          title: 'Ce que dit le texte',
          body: [
            '« Au commencement » : reprise des premiers mots de Genèse 1:1.',
            '« La Parole était avec Dieu » : distinction entre la Parole et Dieu.',
            '« La Parole était Dieu » : affirmation de sa nature divine.',
            'Le verset 14 identifie cette Parole à une personne : « la parole a été faite chair ».',
          ],
        },
        {
          kind: 'contexte',
          title: 'Contexte',
          body: [
            'Le prologue (Jean 1:1–18) introduit les thèmes de tout l’Évangile : vie, lumière, témoignage, gloire.',
            'Le terme grec logos parlait à la fois aux lecteurs juifs (parole créatrice) et grecs (principe rationnel du monde).',
          ],
        },
        {
          kind: 'interpretations',
          title: 'Interprétations',
          body: [
            'Lecture chrétienne majoritaire (catholique, orthodoxe, protestante) : affirmation de la préexistence et de la divinité du Christ.',
            'Certaines traductions minoritaires rendent « la Parole était un dieu » ; cette lecture est contestée par la plupart des spécialistes du grec.',
          ],
        },
        {
          kind: 'limites',
          title: 'Limites',
          body: ['Le sens précis de theos sans article au verset 1 fait l’objet de débats grammaticaux ; je résume ici les positions principales sans trancher.'],
        },
      ],
      references: [ref('JHN', 1, 1, 3), ref('JHN', 1, 14), ref('GEN', 1, 1)],
    }),
  },
  {
    match: (q) => /beree|actes 17|berea/.test(q),
    answer: () => ({
      summary:
        'Les habitants de Bérée sont cités en exemple parce qu’ils recevaient l’enseignement avec empressement tout en l’examinant chaque jour à la lumière des Écritures.',
      certainty: 'texte-explicite',
      sections: [
        { kind: 'texte', title: 'Ce que dit le texte', body: ['Ils « examinaient chaque jour les Écritures, pour voir si ce qu’on leur disait était exact ».'] },
        {
          kind: 'contexte',
          title: 'Contexte',
          body: ['Paul et Silas viennent de quitter Thessalonique après une opposition. Bérée est une ville de Macédoine.', 'Les « Écritures » désignent ici les écrits de l’Ancien Testament.'],
        },
        { kind: 'pistes', title: 'Pistes de lecture', body: ['Accueil et examen ne s’opposent pas : le texte valorise les deux attitudes ensemble.'] },
      ],
      references: [ref('ACT', 17, 10, 12)],
    }),
  },
  {
    match: (q) => /psaume 23|berger/.test(q),
    answer: () => ({
      summary: 'Le Psaume 23 décrit Dieu comme un berger qui guide, nourrit et protège, puis comme un hôte qui accueille.',
      certainty: 'texte-explicite',
      sections: [
        { kind: 'texte', title: 'Ce que dit le texte', body: ['Versets 1–4 : l’image du berger. Versets 5–6 : l’image de l’hôte et de la maison de l’Éternel.'] },
        { kind: 'contexte', title: 'Contexte', body: ['Le psaume est attribué à David, lui-même berger selon les récits de 1 Samuel. L’image du roi-berger était courante dans le Proche-Orient ancien.'] },
        { kind: 'interpretations', title: 'Interprétations', body: ['Lecture juive : confiance en Dieu dans l’épreuve. Lecture chrétienne : souvent reliée à Jésus « bon berger » (Jean 10).'] },
      ],
      references: [ref('PSA', 23, 1, 6)],
    }),
  },
  {
    match: (q) => /trinite|trois personnes/.test(q),
    answer: () => ({
      summary:
        'Le mot « Trinité » n’apparaît pas dans la Bible. La doctrine est une synthèse formulée aux IVe–Ve siècles à partir de textes qui affirment l’unicité de Dieu et associent le Père, le Fils et l’Esprit.',
      certainty: 'debattu',
      sections: [
        { kind: 'texte', title: 'Ce que disent les textes', body: ['Unicité de Dieu (Deutéronome 6:4).', 'Formules associant Père, Fils et Esprit (Matthieu 28:19 ; 2 Corinthiens 13:13).'] },
        { kind: 'interpretations', title: 'Interprétations', body: ['Position trinitaire (majorité des Églises), positions unitariennes et modalistes, rejet par l’islam.'] },
        { kind: 'objections', title: 'Objections', body: ['Aucun texte ne formule « un Dieu en trois personnes » ; les formules triadiques n’impliquent pas nécessairement l’égalité d’essence.'] },
        { kind: 'pistes', title: 'Pour aller plus loin', body: ['Voir l’étude doctrinale « La Trinité est-elle biblique ? ».'] },
      ],
      references: [ref('DEU', 6, 4), ref('MAT', 28, 19), ref('2CO', 13, 13), ref('JHN', 1, 1)],
    }),
  },
  {
    match: (q) => /salut|sauve|grace|oeuvres|justifi/.test(q),
    answer: () => ({
      summary: 'Le Nouveau Testament présente le salut comme un don de la grâce reçu par la foi ; la place des œuvres est débattue entre traditions.',
      certainty: 'debattu',
      sections: [
        { kind: 'texte', title: 'Ce que disent les textes', body: ['« C’est par la grâce que vous êtes sauvés, par le moyen de la foi » (Éphésiens 2:8).', '« Si elle n’a pas les œuvres, elle est morte » (Jacques 2:17).'] },
        { kind: 'interpretations', title: 'Interprétations', body: ['Protestante : par la foi seule. Catholique : foi vécue dans la charité. Orthodoxe : transformation progressive.'] },
        { kind: 'limites', title: 'Limites', body: ['Paul et Jacques n’emploient peut-être pas les mots « foi » et « œuvres » dans le même sens.'] },
      ],
      references: [ref('EPH', 2, 8, 9), ref('ROM', 5, 1), ref('JAS', 2, 17)],
    }),
  },
  {
    match: (q) => /bapteme|baptise/.test(q),
    answer: () => ({
      summary: 'Le baptême est associé à l’union avec le Christ dans sa mort et sa résurrection ; ses modalités (âge, mode) restent débattues.',
      certainty: 'debattu',
      sections: [
        { kind: 'texte', title: 'Ce que disent les textes', body: ['« Ensevelis avec lui par le baptême en sa mort » (Romains 6:4).'] },
        { kind: 'interpretations', title: 'Interprétations', body: ['Baptême des enfants (catholiques, orthodoxes, luthériens, réformés) ; baptême des croyants (baptistes, évangéliques).'] },
      ],
      references: [ref('ROM', 6, 4), ref('MAT', 28, 19), ref('MAT', 3, 16)],
    }),
  },
];

function passageAnswer(r: VerseRef): AssistantAnswer {
  return {
    summary: `Voici le passage ${formatRef(r)} tel qu’il figure dans le corpus disponible.`,
    certainty: 'incertain',
    sections: [
      { kind: 'texte', title: 'Ce que dit le texte', body: [`« ${passageText(r)} »`] },
      {
        kind: 'limites',
        title: 'Limites',
        body: ['Le prototype ne dispose pas d’une analyse détaillée de ce passage. La version connectée s’appuiera sur la recherche dans le corpus et sur des sources vérifiées.'],
      },
    ],
    references: [r],
  };
}

function fallback(): AssistantAnswer {
  return {
    summary:
      'Je n’ai pas trouvé de passage ni de thème correspondant dans le corpus de démonstration. Dans ce prototype, essayez par exemple : « Que signifie Jean 1:1 ? », « Qui étaient les Béréens ? », « Le salut par la foi », « Le baptême ».',
    certainty: 'incertain',
    sections: [
      {
        kind: 'limites',
        title: 'Limites',
        body: ['Réponses simulées : l’assistant connecté (via l’API BEREA) cherchera dans le corpus complet et signalera ses incertitudes.'],
      },
    ],
    references: [],
  };
}

function modeSection(mode: AssistantMode): AssistantSection | undefined {
  switch (mode) {
    case 'examiner':
      return {
        kind: 'objections',
        title: 'Lecture critique',
        body: ['Avant d’adopter une conclusion, cherchez les passages qui la nuancent ou la contredisent, et vérifiez le contexte de chaque citation.'],
      };
    case 'personnel':
      return {
        kind: 'pistes',
        title: 'À noter',
        body: ['Je peux éclairer les textes, mais je ne remplace ni votre discernement, ni une communauté, ni un accompagnement humain ou professionnel.'],
      };
    default:
      return undefined;
  }
}

export function mockAnswer(question: string, mode: AssistantMode = 'expliquer'): AssistantAnswer {
  const q = norm(question);
  const topic = TOPICS.find((t) => t.match(q));
  let answer: AssistantAnswer;
  if (topic) {
    answer = topic.answer();
  } else {
    const match = question.match(/((?:[1-3]\s*)?[A-Za-zÀ-ÿ]+\.?\s*\d+(?:[:.]\d+(?:[-–]\d+)?)?)/g) ?? [];
    const r = match.map((m) => parseRef(m)).find((x) => x && verifyRef(x));
    answer = r ? passageAnswer(r) : fallback();
  }
  const extra = modeSection(mode);
  return {
    ...answer,
    sections: extra ? [...answer.sections, extra] : answer.sections,
    // Exigence : ne jamais afficher une référence absente de la base.
    references: answer.references.filter(verifyRef),
  };
}

/** Texte brut d'une réponse (pour le streaming simulé et l'export). */
export function answerToText(a: AssistantAnswer): string {
  return [a.summary, ...a.sections.flatMap((s) => [s.title, ...s.body.map((b) => `• ${b}`)])].join('\n');
}
