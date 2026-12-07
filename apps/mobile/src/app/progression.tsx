import { getBook, getPlan } from '@berea/shared';
import { router } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { Card, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

/** Indicateurs personnels encourageants, sans classement ni comparaison (§5.8). */
export default function ProgressScreen() {
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const plan = getPlan(state.activePlan)!;
  const planDone = state.planProgress[plan.id]?.length ?? 0;

  const stats: { icon: IconName; value: string; label: string }[] = [
    { icon: 'calendar', value: `${Math.round((planDone / plan.days.length) * 100)} %`, label: plan.title },
    { icon: 'meditation', value: String(state.meditations.filter((m) => m.status === 'completed').length), label: 'Méditations terminées' },
    { icon: 'journal', value: String(state.journal.length), label: 'Entrées de journal' },
    { icon: 'target', value: String(state.memorization.length), label: 'Versets en mémorisation' },
    { icon: 'edit-2', value: String(Object.keys(state.highlights).length), label: 'Versets surlignés' },
    { icon: 'heart', value: String(state.bookmarks.length), label: 'Favoris' },
  ];
  const cols = width >= 600 ? 3 : 2;

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Progression" left="back" />
      <Screen>
        <Notice>Ces repères sont pour vous seul. La vie spirituelle ne se réduit pas à des chiffres : ils servent simplement à reprendre là où vous en étiez.</Notice>
        <View style={styles.grid}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.stat, { width: `${100 / cols - 3}%` }]}>
              <Icon name={s.icon} size={22} color={colors.primary} />
              <Text style={styles.value}>{s.value}</Text>
              <Text style={T.small} numberOfLines={2}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>

        <SectionTitle action="Ouvrir la Bible" onAction={() => router.push('/bible')}>
          Lectures récentes
        </SectionTitle>
        {state.history.length === 0 ? (
          <Text style={T.small}>Aucune lecture enregistrée pour l’instant.</Text>
        ) : (
          state.history.slice(0, 8).map((h) => (
            <Card
              key={`${h.bookId}.${h.chapter}`}
              onPress={() => router.push({ pathname: '/bible', params: { book: h.bookId, chapter: String(h.chapter) } })}
              style={styles.row}>
              <Icon name="bible" size={18} color={colors.primary} />
              <Text style={[T.h3, { flex: 1 }]}>
                {getBook(h.bookId)?.name} {h.chapter}
              </Text>
              <Text style={T.caption}>{timeAgo(h.at)}</Text>
            </Card>
          ))
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  stat: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 4, borderWidth: 1, borderColor: colors.border, flexGrow: 1 },
  value: { fontSize: 26, fontWeight: '800', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
});
