import { STUDIES, type DoctrinalStudy } from '@berea/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Art } from '@/components/Art';
import { Icon, type IconName } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { EmptyState, Screen, Segmented, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, radius, shadow, space } from '@/theme';

const STUDY_ICONS: Record<DoctrinalStudy['icon'], IconName> = {
  trinity: 'triangle',
  cross: 'plus',
  book: 'bible',
  water: 'droplet',
  scroll: 'file-text',
};

export default function StudiesScreen() {
  const { state } = useStore();
  const [tab, setTab] = useState<'etudes' | 'favoris'>('etudes');
  const list = tab === 'etudes' ? STUDIES : STUDIES.filter((s) => state.savedStudies.includes(s.id));

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Études doctrinales" left="back" />
      <Screen contentStyle={{ paddingTop: 0, paddingHorizontal: 0 }}>
        <View style={styles.banner}>
          <Art variant="columns" />
        </View>
        <View style={{ paddingHorizontal: space.lg, gap: space.md, marginTop: -26 }}>
          <Segmented
            options={[
              { id: 'etudes', label: 'Études' },
              { id: 'favoris', label: 'Favoris' },
            ]}
            value={tab}
            onChange={setTab}
          />
          <Text style={T.small}>
            Chaque étude distingue le texte explicite, les déductions et les traditions d’interprétation, et présente arguments et contre-arguments.
          </Text>
          {list.length === 0 && <EmptyState icon="bookmark" title="Aucune étude en favori" text="Ajoutez une étude à vos favoris depuis sa page." />}
          {list.map((s) => (
            <Pressable key={s.id} onPress={() => router.push({ pathname: '/etudes/[id]', params: { id: s.id } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]} accessibilityRole="button">
              <View style={styles.thumb}>
                <Icon name={STUDY_ICONS[s.icon]} size={28} color={colors.gold} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.title}>{s.title}</Text>
                <Text style={T.small}>{s.subtitle}</Text>
                <Text style={T.caption}>
                  {s.positions.length} positions · {s.arguments.length + s.counterArguments.length} arguments
                </Text>
              </View>
              <Icon name="chevron-right" size={20} color={colors.ink} />
            </Pressable>
          ))}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 140 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border, ...shadow },
  thumb: { width: 60, height: 60, borderRadius: radius.md, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink },
});
