import type { BibleBook, BibleTranslation } from '../types';

type Row = [id: string, name: string, abbr: string, chapters: number];

const AT: Row[] = [
  ['GEN', 'Genèse', 'Gn', 50],
  ['EXO', 'Exode', 'Ex', 40],
  ['LEV', 'Lévitique', 'Lv', 27],
  ['NUM', 'Nombres', 'Nb', 36],
  ['DEU', 'Deutéronome', 'Dt', 34],
  ['JOS', 'Josué', 'Jos', 24],
  ['JDG', 'Juges', 'Jg', 21],
  ['RUT', 'Ruth', 'Rt', 4],
  ['1SA', '1 Samuel', '1 S', 31],
  ['2SA', '2 Samuel', '2 S', 24],
  ['1KI', '1 Rois', '1 R', 22],
  ['2KI', '2 Rois', '2 R', 25],
  ['1CH', '1 Chroniques', '1 Ch', 29],
  ['2CH', '2 Chroniques', '2 Ch', 36],
  ['EZR', 'Esdras', 'Esd', 10],
  ['NEH', 'Néhémie', 'Né', 13],
  ['EST', 'Esther', 'Est', 10],
  ['JOB', 'Job', 'Jb', 42],
  ['PSA', 'Psaumes', 'Ps', 150],
  ['PRO', 'Proverbes', 'Pr', 31],
  ['ECC', 'Ecclésiaste', 'Ec', 12],
  ['SNG', 'Cantique des cantiques', 'Ct', 8],
  ['ISA', 'Ésaïe', 'Es', 66],
  ['JER', 'Jérémie', 'Jr', 52],
  ['LAM', 'Lamentations', 'Lm', 5],
  ['EZK', 'Ézéchiel', 'Ez', 48],
  ['DAN', 'Daniel', 'Dn', 12],
  ['HOS', 'Osée', 'Os', 14],
  ['JOL', 'Joël', 'Jl', 3],
  ['AMO', 'Amos', 'Am', 9],
  ['OBA', 'Abdias', 'Ab', 1],
  ['JON', 'Jonas', 'Jon', 4],
  ['MIC', 'Michée', 'Mi', 7],
  ['NAM', 'Nahum', 'Na', 3],
  ['HAB', 'Habacuc', 'Ha', 3],
  ['ZEP', 'Sophonie', 'So', 3],
  ['HAG', 'Aggée', 'Ag', 2],
  ['ZEC', 'Zacharie', 'Za', 14],
  ['MAL', 'Malachie', 'Ml', 4],
];

const NT: Row[] = [
  ['MAT', 'Matthieu', 'Mt', 28],
  ['MRK', 'Marc', 'Mc', 16],
  ['LUK', 'Luc', 'Lc', 24],
  ['JHN', 'Jean', 'Jn', 21],
  ['ACT', 'Actes', 'Ac', 28],
  ['ROM', 'Romains', 'Rm', 16],
  ['1CO', '1 Corinthiens', '1 Co', 16],
  ['2CO', '2 Corinthiens', '2 Co', 13],
  ['GAL', 'Galates', 'Ga', 6],
  ['EPH', 'Éphésiens', 'Ep', 6],
  ['PHP', 'Philippiens', 'Ph', 4],
  ['COL', 'Colossiens', 'Col', 4],
  ['1TH', '1 Thessaloniciens', '1 Th', 5],
  ['2TH', '2 Thessaloniciens', '2 Th', 3],
  ['1TI', '1 Timothée', '1 Tm', 6],
  ['2TI', '2 Timothée', '2 Tm', 4],
  ['TIT', 'Tite', 'Tt', 3],
  ['PHM', 'Philémon', 'Phm', 1],
  ['HEB', 'Hébreux', 'He', 13],
  ['JAS', 'Jacques', 'Jc', 5],
  ['1PE', '1 Pierre', '1 P', 5],
  ['2PE', '2 Pierre', '2 P', 3],
  ['1JN', '1 Jean', '1 Jn', 5],
  ['2JN', '2 Jean', '2 Jn', 1],
  ['3JN', '3 Jean', '3 Jn', 1],
  ['JUD', 'Jude', 'Jude', 1],
  ['REV', 'Apocalypse', 'Ap', 22],
];

const toBook =
  (testament: 'AT' | 'NT') =>
  ([id, name, abbr, chapters]: Row): BibleBook => ({ id, name, abbr, chapters, testament });

export const BOOKS: BibleBook[] = [...AT.map(toBook('AT')), ...NT.map(toBook('NT'))];

const BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export function getBook(id: string): BibleBook | undefined {
  return BY_ID.get(id);
}

export const TRANSLATIONS: BibleTranslation[] = [
  {
    id: 'LSG',
    name: 'Louis Segond 1910',
    shortName: 'LSG',
    license: 'public-domain',
    note: 'Texte intégral (66 livres, 31 170 versets) — domaine public. Source : eBible.org.',
  },
  {
    id: 'KJF',
    name: 'King James Française',
    shortName: 'KJF',
    license: 'licensed',
    note: 'Texte intégral (66 livres, 31 102 versets) fourni par le propriétaire du projet (dépôt verse-of-day-api).',
  },
];
