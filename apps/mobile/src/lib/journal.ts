import type { JournalKind } from '@berea/shared';

import type { IconName } from '@/components/Icon';

export const JOURNAL_KINDS: { id: JournalKind; label: string; icon: IconName }[] = [
  { id: 'note', label: 'Note', icon: 'file-text' },
  { id: 'priere', label: 'Prière', icon: 'heart' },
  { id: 'reflexion', label: 'Réflexion', icon: 'feather' },
  { id: 'meditation', label: 'Méditation', icon: 'meditation' },
];

export const kindLabel = (k: JournalKind) => JOURNAL_KINDS.find((x) => x.id === k)!.label;
export const kindIcon = (k: JournalKind) => JOURNAL_KINDS.find((x) => x.id === k)!.icon;
