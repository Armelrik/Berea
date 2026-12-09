import {
  CATEGORY_LABELS,
  KIND_LABELS,
  QUICK_FILTERS,
  type CommunityCategory,
  type CommunityKind,
  type CommunityPost,
} from '@berea/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Art } from '@/components/Art';
import { Icon } from '@/components/Icon';
import { BarButton, TopBar } from '@/components/TopBar';
import { Chip, EmptyState, Segmented } from '@/components/ui';
import { normalize, timeAgo } from '@/lib/format';
import { usePosts } from '@/lib/posts';
import { useStore } from '@/lib/store';
import { colors, MAX_WIDTH, radius, shadow, space } from '@/theme';

type Filter = 'tous' | CommunityCategory;

export default function CommunityScreen() {
  const params = useLocalSearchParams<{ onglet?: CommunityKind; filtre?: Filter }>();
  const { state } = useStore();
  const posts = usePosts();
  const [kind, setKind] = useState<CommunityKind>('temoignage');
  const [filter, setFilter] = useState<Filter>('tous');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const paramSig = `${params.onglet}|${params.filtre}`;
  const [seenParams, setSeenParams] = useState<string | null>(null);
  if (paramSig !== seenParams) {
    setSeenParams(paramSig);
    if (params.onglet && params.onglet in KIND_LABELS) setKind(params.onglet);
    setFilter(params.filtre ?? 'tous');
  }

  const list = posts.filter(
    (p) =>
      p.kind === kind &&
      (filter === 'tous' || p.category === filter) &&
      (!query || normalize(`${p.title} ${p.excerpt} ${p.tags.join(' ')}`).includes(normalize(query))),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Communauté" right={<BarButton icon="search" label="Rechercher" onPress={() => setSearching((s) => !s)} />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {searching && (
            <View style={styles.search}>
              <Icon name="search" size={17} color={colors.muted} />
              <TextInput value={query} onChangeText={setQuery} placeholder="Rechercher un témoignage, un thème…" placeholderTextColor={colors.muted} style={styles.searchInput} autoFocus />
            </View>
          )}
          <Segmented options={(Object.keys(KIND_LABELS) as CommunityKind[]).map((k) => ({ id: k, label: KIND_LABELS[k] }))} value={kind} onChange={setKind} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filtersInner}>
            {QUICK_FILTERS.map((f) => (
              <Chip key={f.id} label={f.label} active={filter === f.id} onPress={() => setFilter(f.id)} />
            ))}
          </ScrollView>

          {list.length === 0 ? (
            <EmptyState icon="community" title="Aucune publication pour ce filtre" text="Soyez le premier à partager — dans un esprit de respect et de vérité." />
          ) : (
            list.map((p) => <PostCard key={p.id} post={p} hidden={state.reported.includes(p.id)} reacted={!!state.reacted[p.id]} extraComments={state.comments[p.id]?.length ?? 0} />)
          )}
        </View>
      </ScrollView>
      <Pressable style={styles.fab} onPress={() => router.push({ pathname: '/publication/nouvelle', params: { type: kind } })} accessibilityRole="button" accessibilityLabel="Partager une publication">
        <Icon name="plus" size={20} color={colors.surface} />
        <Text style={styles.fabText}>Partager</Text>
      </Pressable>
    </View>
  );
}

function PostCard({ post, hidden, reacted, extraComments }: { post: CommunityPost; hidden: boolean; reacted: boolean; extraComments: number }) {
  if (hidden)
    return (
      <View style={[styles.card, { padding: space.lg }]}>
        <Text style={{ color: colors.muted, fontSize: 14 }}>Publication masquée après votre signalement, en attente de revue par la modération.</Text>
      </View>
    );
  const isDialogue = post.category === 'bible-coran';
  return (
    <Pressable onPress={() => router.push({ pathname: '/publication/[id]', params: { id: post.id } })} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      <View style={styles.thumb}>
        <Art variant={post.art} style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.cardBody}>
        <View style={[styles.badge, isDialogue ? styles.badgeGold : styles.badgeBlue]}>
          <Text style={[styles.badgeText, { color: isDialogue ? '#8A4B12' : colors.primaryDark }]}>{CATEGORY_LABELS[post.category]}</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {post.title}
        </Text>
        <Text style={styles.excerpt} numberOfLines={2}>
          {post.excerpt}
        </Text>
        <View style={styles.meta}>
          <Icon name="heart" size={14} color={reacted ? colors.danger : colors.inkSoft} />
          <Text style={styles.metaText}>{post.reactions + (reacted ? 1 : 0)}</Text>
          <Icon name="message-square" size={14} color={colors.inkSoft} />
          <Text style={styles.metaText}>{post.comments.length + extraComments}</Text>
          <Text style={[styles.metaText, { marginLeft: 'auto' }]}>{timeAgo(post.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.lg, paddingBottom: 110 },
  inner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', gap: space.md },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: colors.ink },
  // Sur iOS, un ScrollView horizontal hérite de flexGrow: 1 et peut s'étirer en hauteur : on le borne.
  filters: { flexGrow: 0, flexShrink: 0 },
  filtersInner: { gap: 8, alignItems: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadow },
  thumb: { width: 104, minHeight: 130, alignSelf: 'stretch', overflow: 'hidden' },
  cardBody: { flex: 1, padding: space.md, gap: 5 },
  badge: { alignSelf: 'flex-start', borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  badgeBlue: { backgroundColor: colors.skySoft },
  badgeGold: { backgroundColor: '#FBE3C8' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 15.5, fontWeight: '800', color: colors.ink, lineHeight: 20 },
  excerpt: { fontSize: 13, color: colors.inkSoft, lineHeight: 18 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  metaText: { fontSize: 12, color: colors.inkSoft, marginRight: 8 },
  fab: {
    position: 'absolute',
    right: space.lg,
    bottom: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    height: 50,
    borderRadius: 25,
    ...shadow,
  },
  fabText: { color: colors.surface, fontWeight: '800', fontSize: 15 },
});
