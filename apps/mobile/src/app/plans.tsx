import { getBook, getPlan, READING_PLANS } from '@berea/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { Card, Chip, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

const PAGE = 14;

export default function PlansScreen() {
  const { state } = useStore();
  const actions = useActions();
  const plan = getPlan(state.activePlan)!;
  const done = state.planProgress[plan.id] ?? [];
  const firstOpen = plan.days.find((d) => !done.includes(d.day))?.day ?? plan.days.length;
  const [from, setFrom] = useState(Math.max(1, firstOpen - 2));
  const days = plan.days.slice(from - 1, from - 1 + PAGE);

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Plans de lecture" left="back" />
      <Screen>
        <SectionTitle>Choisir un plan</SectionTitle>
        {READING_PLANS.map((p) => {
          const d = state.planProgress[p.id]?.length ?? 0;
          const pct = Math.round((d / p.days.length) * 100);
          const active = p.id === plan.id;
          return (
            <Card key={p.id} onPress={() => actions.setActivePlan(p.id)} style={[{ gap: 6 }, active && { borderColor: colors.primary, borderWidth: 1.5 }]}>
              <View style={styles.row}>
                <Text style={[T.h3, { flex: 1 }]}>{p.title}</Text>
                {active && <Chip label="Plan actif" tone="soft" icon="check" />}
              </View>
              <Text style={T.small}>{p.description}</Text>
              <View style={styles.row}>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }]} />
                </View>
                <Text style={T.caption}>
                  {d}/{p.days.length} jours · {pct} %
                </Text>
              </View>
            </Card>
          );
        })}

        <SectionTitle>{plan.title} — jours</SectionTitle>
        <Notice>Avancez à votre rythme : un jour manqué n’est pas un échec. Aucune comparaison avec d’autres lecteurs.</Notice>
        {days.map((d) => {
          const isDone = done.includes(d.day);
          const first = d.readings[0];
          const label = d.readings.map((r, i) => (i === 0 || r.bookId !== d.readings[i - 1].bookId ? `${getBook(r.bookId)?.name} ${r.chapter}` : String(r.chapter))).join(', ');
          return (
            <View key={d.day} style={[styles.day, isDone && styles.dayDone]}>
              <Pressable
                onPress={() => actions.togglePlanDay(plan.id, d.day)}
                style={[styles.check, isDone && styles.checkDone]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDone }}
                accessibilityLabel={`Jour ${d.day} ${isDone ? 'terminé' : 'à lire'}`}>
                {isDone && <Icon name="check" size={16} color={colors.surface} />}
              </Pressable>
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/bible', params: { book: first.bookId, chapter: String(first.chapter) } })}>
                <Text style={T.caption}>Jour {d.day}</Text>
                <Text style={[T.h3, isDone && { color: colors.inkSoft }]}>{label}</Text>
              </Pressable>
              <Icon name="chevron-right" size={18} color={colors.muted} />
            </View>
          );
        })}
        <View style={styles.row}>
          <Chip label="← Précédents" onPress={from > 1 ? () => setFrom(Math.max(1, from - PAGE)) : undefined} />
          <View style={{ flex: 1 }} />
          <Chip label="Suivants →" onPress={from + PAGE <= plan.days.length ? () => setFrom(from + PAGE) : undefined} />
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.skySoft, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  day: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderWidth: 1, borderColor: colors.border },
  dayDone: { backgroundColor: colors.surfaceAlt },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: colors.success, borderColor: colors.success },
});
