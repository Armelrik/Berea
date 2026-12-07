import { SEED_POSTS } from '@berea/shared';
import { useMemo } from 'react';

import { useStore } from './store';

/** Publications visibles : celles de l'utilisateur puis les contenus de démonstration. */
export function usePosts() {
  const { state } = useStore();
  return useMemo(() => [...state.myPosts, ...SEED_POSTS], [state.myPosts]);
}
