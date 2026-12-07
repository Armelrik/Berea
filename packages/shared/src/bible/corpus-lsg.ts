/**
 * Échantillon de texte biblique pour le prototype.
 * Source : Louis Segond 1910 (domaine public).
 *
 * La traduction cible du produit (KJF) n'est PAS incluse : son édition exacte et
 * ses droits de diffusion doivent d'abord être validés (cahier des charges §13).
 * Le corpus complet sera servi par l'API (/v1/bible/...) depuis Neon PostgreSQL.
 */

type Passage = { partial: boolean; verses: Record<number, string> };

export const LSG_SAMPLE: Record<string, Passage> = {
  'GEN.1': {
    partial: true,
    verses: {
      1: 'Au commencement, Dieu créa les cieux et la terre.',
      2: "La terre était informe et vide: il y avait des ténèbres à la surface de l'abîme, et l'esprit de Dieu se mouvait au-dessus des eaux.",
      3: 'Dieu dit: Que la lumière soit! Et la lumière fut.',
      4: "Dieu vit que la lumière était bonne; et Dieu sépara la lumière d'avec les ténèbres.",
      5: 'Dieu appela la lumière jour, et il appela les ténèbres nuit. Ainsi, il y eut un soir, et il y eut un matin: ce fut le premier jour.',
    },
  },
  'DEU.6': {
    partial: true,
    verses: {
      4: "Écoute, Israël! l'Éternel, notre Dieu, est le seul Éternel.",
    },
  },
  'JOS.1': {
    partial: true,
    verses: {
      8: "Que ce livre de la loi ne s'éloigne point de ta bouche; médite-le jour et nuit, pour agir fidèlement selon tout ce qui y est écrit; car c'est alors que tu auras du succès dans tes entreprises, c'est alors que tu réussiras.",
    },
  },
  'PSA.23': {
    partial: false,
    verses: {
      1: "Cantique de David. L'Éternel est mon berger: je ne manquerai de rien.",
      2: 'Il me fait reposer dans de verts pâturages, Il me dirige près des eaux paisibles.',
      3: 'Il restaure mon âme, Il me conduit dans les sentiers de la justice, A cause de son nom.',
      4: "Quand je marche dans la vallée de l'ombre de la mort, Je ne crains aucun mal, car tu es avec moi: Ta houlette et ton bâton me rassurent.",
      5: "Tu dresses devant moi une table, En face de mes adversaires; Tu oins d'huile ma tête, Et ma coupe déborde.",
      6: "Oui, le bonheur et la grâce m'accompagneront Tous les jours de ma vie, Et j'habiterai dans la maison de l'Éternel Jusqu'à la fin de mes jours.",
    },
  },
  'PSA.119': {
    partial: true,
    verses: {
      105: 'Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier.',
    },
  },
  'MAT.3': {
    partial: true,
    verses: {
      16: "Dès que Jésus eut été baptisé, il sortit de l'eau. Et voici, les cieux s'ouvrirent, et il vit l'Esprit de Dieu descendre comme une colombe et venir sur lui.",
      17: 'Et voici, une voix fit entendre des cieux ces paroles: Celui-ci est mon Fils bien-aimé, en qui j\'ai mis toute mon affection.',
    },
  },
  'MAT.11': {
    partial: true,
    verses: {
      28: 'Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.',
      29: 'Prenez mon joug sur vous et recevez mes instructions, car je suis doux et humble de cœur; et vous trouverez du repos pour vos âmes.',
      30: 'Car mon joug est doux, et mon fardeau léger.',
    },
  },
  'MAT.28': {
    partial: true,
    verses: {
      19: 'Allez, faites de toutes les nations des disciples, les baptisant au nom du Père, du Fils et du Saint Esprit,',
    },
  },
  'JHN.1': {
    partial: true,
    verses: {
      1: 'Au commencement était la Parole, et la Parole était avec Dieu, et la Parole était Dieu.',
      2: 'Elle était au commencement avec Dieu.',
      3: "Toutes choses ont été faites par elle, et rien de ce qui a été fait n'a été fait sans elle.",
      4: 'En elle était la vie, et la vie était la lumière des hommes.',
      5: "La lumière luit dans les ténèbres, et les ténèbres ne l'ont point reçue.",
      6: 'Il y eut un homme envoyé de Dieu: son nom était Jean.',
      7: 'Il vint pour servir de témoin, pour rendre témoignage à la lumière, afin que tous crussent par lui.',
      8: "Il n'était pas la lumière, mais il parut pour rendre témoignage à la lumière.",
      9: 'Cette lumière était la véritable lumière, qui, en venant dans le monde, éclaire tout homme.',
      10: "Elle était dans le monde, et le monde a été fait par elle, et le monde ne l'a point connue.",
      11: "Elle est venue chez les siens, et les siens ne l'ont point reçue.",
      12: "Mais à tous ceux qui l'ont reçue, à ceux qui croient en son nom, elle a donné le pouvoir de devenir enfants de Dieu,",
      13: "lesquels sont nés, non du sang, ni de la volonté de la chair, ni de la volonté de l'homme, mais de Dieu.",
      14: 'Et la parole a été faite chair, et elle a habité parmi nous, pleine de grâce et de vérité; et nous avons contemplé sa gloire, une gloire comme la gloire du Fils unique venu du Père.',
      15: "Jean lui a rendu témoignage, et s'est écrié: C'est celui dont j'ai dit: Celui qui vient après moi m'a précédé, car il était avant moi.",
      16: 'Et nous avons tous reçu de sa plénitude, et grâce pour grâce;',
      17: 'car la loi a été donnée par Moïse, la grâce et la vérité sont venues par Jésus Christ.',
      18: "Personne n'a jamais vu Dieu; le Fils unique, qui est dans le sein du Père, est celui qui l'a fait connaître.",
    },
  },
  'JHN.3': {
    partial: true,
    verses: {
      16: "Car Dieu a tant aimé le monde qu'il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu'il ait la vie éternelle.",
      17: "Dieu, en effet, n'a pas envoyé son Fils dans le monde pour qu'il juge le monde, mais pour que le monde soit sauvé par lui.",
    },
  },
  'JHN.14': {
    partial: true,
    verses: {
      6: 'Jésus lui dit: Je suis le chemin, la vérité, et la vie. Nul ne vient au Père que par moi.',
    },
  },
  'ACT.17': {
    partial: true,
    verses: {
      10: "Aussitôt les frères firent partir de nuit Paul et Silas pour Bérée. Lorsqu'ils furent arrivés, ils entrèrent dans la synagogue des Juifs.",
      11: "Ces Juifs avaient des sentiments plus nobles que ceux de Thessalonique; ils reçurent la parole avec beaucoup d'empressement, et ils examinaient chaque jour les Écritures, pour voir si ce qu'on leur disait était exact.",
      12: "Plusieurs d'entre eux crurent, ainsi que des femmes grecques de distinction, et beaucoup d'hommes.",
    },
  },
  'ROM.5': {
    partial: true,
    verses: {
      1: 'Étant donc justifiés par la foi, nous avons la paix avec Dieu par notre Seigneur Jésus Christ,',
    },
  },
  'ROM.6': {
    partial: true,
    verses: {
      4: 'Nous avons donc été ensevelis avec lui par le baptême en sa mort, afin que, comme Christ est ressuscité des morts par la gloire du Père, de même nous aussi nous marchions en nouveauté de vie.',
    },
  },
  '2CO.13': {
    partial: true,
    verses: {
      13: 'Que la grâce du Seigneur Jésus Christ, l\'amour de Dieu, et la communication du Saint Esprit, soient avec vous tous!',
    },
  },
  'EPH.2': {
    partial: true,
    verses: {
      8: "Car c'est par la grâce que vous êtes sauvés, par le moyen de la foi. Et cela ne vient pas de vous, c'est le don de Dieu.",
      9: "Ce n'est point par les œuvres, afin que personne ne se glorifie.",
    },
  },
  'PHP.4': {
    partial: true,
    verses: {
      6: 'Ne vous inquiétez de rien; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces.',
      7: 'Et la paix de Dieu, qui surpasse toute intelligence, gardera vos cœurs et vos pensées en Jésus Christ.',
    },
  },
  '2TI.3': {
    partial: true,
    verses: {
      16: 'Toute Écriture est inspirée de Dieu, et utile pour enseigner, pour convaincre, pour corriger, pour instruire dans la justice,',
      17: "afin que l'homme de Dieu soit accompli et propre à toute bonne œuvre.",
    },
  },
  'HEB.4': {
    partial: true,
    verses: {
      12: "Car la parole de Dieu est vivante et efficace, plus tranchante qu'une épée quelconque à deux tranchants, pénétrante jusqu'à partager âme et esprit, jointures et moelles; elle juge les sentiments et les pensées du cœur.",
    },
  },
  'JAS.2': {
    partial: true,
    verses: {
      17: "Il en est ainsi de la foi: si elle n'a pas les œuvres, elle est morte en elle-même.",
    },
  },
};
