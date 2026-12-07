import type { DoctrinalStudy } from '../types';
import { ref } from '../bible/references';

/**
 * Études doctrinales de démonstration. Chaque argument indique sa nature
 * (texte explicite, déduction, tradition) — cf. cahier des charges §5.5.
 * Contenu éditorial à relire et valider avant publication.
 */
export const STUDIES: DoctrinalStudy[] = [
  {
    id: 'trinite',
    title: 'La Trinité est-elle biblique ?',
    subtitle: 'Analyse des textes, arguments et réponses',
    icon: 'trinity',
    question:
      'La doctrine d’un Dieu unique en trois personnes (Père, Fils, Saint-Esprit) est-elle enseignée par les Écritures, et sous quelle forme ?',
    definitions: [
      { term: 'Trinité', definition: 'Doctrine selon laquelle Dieu est un en essence et trois en personnes.' },
      { term: 'Monothéisme', definition: 'Affirmation de l’existence d’un seul Dieu.' },
      { term: 'Personne (hypostase)', definition: 'Terme technique des conciles pour désigner le Père, le Fils et l’Esprit dans leur distinction.' },
    ],
    context: [
      'Le mot « Trinité » n’apparaît pas dans la Bible ; la formulation doctrinale s’est précisée aux IVe et Ve siècles (conciles de Nicée en 325 et de Constantinople en 381).',
      'Le Nouveau Testament est écrit dans un cadre juif strictement monothéiste (Deutéronome 6:4).',
    ],
    positions: [
      { tradition: 'Catholique, orthodoxe, protestante majoritaire', summary: 'La Trinité est une doctrine biblique, formulée plus tard mais fidèle aux données des textes.' },
      { tradition: 'Courants unitariens', summary: 'Seul le Père est Dieu au sens plein ; le Fils et l’Esprit lui sont subordonnés ou distincts.' },
      { tradition: 'Unicité (modalisme)', summary: 'Un seul Dieu se manifeste successivement comme Père, Fils et Esprit.' },
      { tradition: 'Islam', summary: 'Rejette la Trinité au nom de l’unicité absolue de Dieu (tawhid).' },
    ],
    arguments: [
      { claim: 'Le Nouveau Testament affirme le monothéisme hérité de l’Ancien Testament.', references: [ref('DEU', 6, 4)], nature: 'explicite' },
      { claim: 'Le prologue de Jean distingue la Parole de Dieu tout en l’appelant Dieu.', references: [ref('JHN', 1, 1)], nature: 'explicite' },
      { claim: 'Le Père, le Fils et l’Esprit sont associés dans une même formule baptismale ou de bénédiction.', references: [ref('MAT', 28, 19), ref('2CO', 13, 13)], nature: 'deduction' },
      { claim: 'Au baptême de Jésus, le Père, le Fils et l’Esprit apparaissent ensemble.', references: [ref('MAT', 3, 16, 17)], nature: 'deduction' },
    ],
    counterArguments: [
      { claim: 'Aucun texte ne formule explicitement « un Dieu en trois personnes » ; la formulation dépend de catégories philosophiques ultérieures.', references: [], nature: 'tradition' },
      { claim: 'Les formules triadiques peuvent associer sans affirmer une égalité d’essence.', references: [ref('MAT', 28, 19)], nature: 'deduction' },
    ],
    externalReferences: [
      { label: 'Coran 4:171 ; 5:73 ; 5:116', note: 'Passages coraniques qui rejettent la notion de « trois » en Dieu. Cités par référence ; texte à intégrer selon licence.' },
    ],
    synthesis:
      'Les textes affirment à la fois l’unicité de Dieu et une forme de divinité du Fils et de l’Esprit. La doctrine trinitaire est une synthèse qui cherche à tenir ces données ensemble ; ses critiques soulignent qu’elle n’est pas formulée telle quelle dans les Écritures.',
    openQuestions: [
      'Comment articuler les textes de distinction et les textes d’unité ?',
      'Quel rôle accorder aux conciles dans la lecture des Écritures ?',
    ],
  },
  {
    id: 'salut-foi',
    title: 'Le salut par la foi',
    subtitle: 'Que dit réellement la Bible ?',
    icon: 'cross',
    question: 'Le salut est-il reçu par la foi seule, ou la foi doit-elle s’accompagner des œuvres ?',
    definitions: [
      { term: 'Justification', definition: 'Acte par lequel Dieu déclare ou rend juste le croyant.' },
      { term: 'Grâce', definition: 'Faveur imméritée accordée par Dieu.' },
      { term: 'Sola fide', definition: 'Formule de la Réforme : « par la foi seule ».' },
    ],
    context: [
      'Paul écrit dans le contexte de débats sur la place de la Loi de Moïse pour les croyants non juifs.',
      'Jacques s’adresse à des communautés où la foi risquait de rester purement déclarative.',
      'Le débat a été central lors de la Réforme (XVIe siècle) ; la Déclaration commune catholique-luthérienne de 1999 a rapproché les positions.',
    ],
    positions: [
      { tradition: 'Protestante', summary: 'Justification par la grâce, au moyen de la foi seule ; les œuvres sont le fruit du salut.' },
      { tradition: 'Catholique', summary: 'Justification par la grâce, reçue dans la foi et vécue dans la charité ; rôle des sacrements.' },
      { tradition: 'Orthodoxe', summary: 'Le salut comme processus de transformation (théosis) dans la synergie entre grâce et liberté.' },
    ],
    arguments: [
      { claim: 'Le salut est un don reçu par la foi, non le fruit des œuvres.', references: [ref('EPH', 2, 8, 9), ref('ROM', 5, 1)], nature: 'explicite' },
      { claim: 'La foi est le moyen de recevoir la vie éternelle.', references: [ref('JHN', 3, 16)], nature: 'explicite' },
    ],
    counterArguments: [
      { claim: 'Une foi sans œuvres est dite « morte ».', references: [ref('JAS', 2, 17)], nature: 'explicite' },
      { claim: 'Paul et Jacques n’emploient peut-être pas « foi » et « œuvres » dans le même sens ; leur opposition apparente est débattue.', references: [], nature: 'deduction' },
    ],
    synthesis:
      'Les textes s’accordent sur l’initiative de la grâce divine. Les traditions divergent sur la manière d’articuler foi, œuvres et sacrements ; une partie de l’opposition tient à des définitions différentes des mêmes mots.',
    openQuestions: ['Que recouvre exactement le mot « foi » chez Paul et chez Jacques ?'],
  },
  {
    id: 'jesus-bible-coran',
    title: 'Jésus dans la Bible et le Coran',
    subtitle: 'Comparaison, convergences et différences',
    icon: 'book',
    question: 'Quelles sont les convergences et les divergences entre la présentation de Jésus dans la Bible et dans le Coran ?',
    definitions: [
      { term: 'Messie (Christ)', definition: 'Titre donné à Jésus dans le Nouveau Testament comme dans le Coran (al-Masih), avec des contenus différents.' },
      { term: 'Isa', definition: 'Nom de Jésus dans le Coran.' },
    ],
    context: [
      'Le Nouveau Testament est rédigé au Ier siècle ; le Coran au VIIe siècle.',
      'Les deux corpus se lisent dans des cadres d’interprétation propres ; la comparaison exige de ne pas plaquer les catégories de l’un sur l’autre.',
    ],
    positions: [
      { tradition: 'Christianisme', summary: 'Jésus est le Fils de Dieu, mort sur la croix et ressuscité.' },
      { tradition: 'Islam', summary: 'Jésus est un prophète majeur et le Messie, né d’une vierge, mais non divin ; la crucifixion est niée dans la lecture majoritaire.' },
    ],
    arguments: [
      { claim: 'Le Nouveau Testament présente Jésus comme la Parole faite chair.', references: [ref('JHN', 1, 14)], nature: 'explicite' },
      { claim: 'Jésus se présente comme le chemin vers le Père.', references: [ref('JHN', 14, 6)], nature: 'explicite' },
    ],
    counterArguments: [
      { claim: 'Le Coran affirme que Jésus n’a été ni tué ni crucifié (lecture majoritaire de Coran 4:157).', references: [], nature: 'tradition' },
    ],
    externalReferences: [
      { label: 'Coran 3:45', note: 'Jésus appelé Messie et « parole » venant de Dieu.' },
      { label: 'Coran 19:16–34', note: 'Récit de la naissance de Jésus (sourate Maryam).' },
      { label: 'Coran 4:157', note: 'Passage relatif à la crucifixion.' },
    ],
    synthesis:
      'Convergences : naissance virginale, titre de Messie, rôle prophétique, miracles. Divergences : divinité, crucifixion, résurrection. Une comparaison honnête présente chaque position selon ses propres sources.',
    openQuestions: ['Que signifie le titre « Messie » dans chacun des deux corpus ?'],
  },
  {
    id: 'bapteme',
    title: 'Le baptême : sens et pratique',
    subtitle: 'Étude biblique approfondie',
    icon: 'water',
    question: 'Que signifie le baptême dans le Nouveau Testament, et qui doit le recevoir ?',
    definitions: [
      { term: 'Baptême', definition: 'Du grec baptizô, « plonger, immerger ».' },
      { term: 'Pédobaptisme', definition: 'Pratique du baptême des enfants.' },
      { term: 'Crédobaptisme', definition: 'Baptême réservé aux personnes qui confessent personnellement leur foi.' },
    ],
    context: ['Le baptême de Jean précède le ministère de Jésus ; le baptême chrétien se pratique dès les débuts de l’Église (Actes).'],
    positions: [
      { tradition: 'Catholique, orthodoxe, luthérienne, réformée', summary: 'Le baptême des enfants est légitime ; il signifie la grâce reçue.' },
      { tradition: 'Baptiste, évangélique, pentecôtiste', summary: 'Baptême des croyants, généralement par immersion.' },
    ],
    arguments: [
      { claim: 'Le baptême est associé à la mort et à la résurrection avec le Christ.', references: [ref('ROM', 6, 4)], nature: 'explicite' },
      { claim: 'Le baptême fait partie de la mission confiée aux disciples.', references: [ref('MAT', 28, 19)], nature: 'explicite' },
    ],
    counterArguments: [
      { claim: 'Les baptêmes de « maisons » entières (Actes) sont lus par certains comme incluant des enfants, par d’autres non.', references: [], nature: 'deduction' },
    ],
    synthesis: 'Le sens du baptême (union au Christ) fait largement consensus ; ses modalités et ses destinataires restent débattus.',
    openQuestions: ['Le mode (immersion, aspersion) a-t-il une portée théologique ?'],
  },
];

export const getStudy = (id: string) => STUDIES.find((s) => s.id === id);
