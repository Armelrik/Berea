import { formatRef, type JournalKind } from '@berea/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { BarButton, TopBar } from '@/components/TopBar';
import { Button, Card, Chip, EmptyState, Notice, Screen, T } from '@/components/ui';
import { formatDate, normalize } from '@/lib/format';
import { JOURNAL_KINDS, kindIcon, kindLabel } from '@/lib/journal';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme';

export default function JournalScreen() {
  const { state } = useStore();
  const [kind, setKind] = useState<'tous' | JournalKind>('tous');
  const [q, setQ] = useState('');

  const entries = state.journal.filter(
    (e) => (kind === 'tous' || e.kind === kind) && (!q || normalize(`${e.title} ${e.body} ${e.tags.join(' ')}`).includes(normalize(q))),
  );

  const exportAll = () =>
    Share.share({
      title: 'Mon journal BEREA',
      message: state.journal
        .map((e) => `# ${e.title}\n${kindLabel(e.kind)} · ${formatDate(e.createdAt)}${e.references.length ? ` · ${e.references.map((r) => formatRef(r)).join(', ')}` : ''}\n\n${e.body}`)
        .join('\n\n---\n\n'),
    });

  return (
    <View style={{ flex: 1 }}>
      <TopBar
        title="Journal personnel"
        left="back"
        right={
          <>
            {state.journal.length > 0 && <BarButton icon="download" label="Exporter le journal" onPress={exportAll} />}
            <BarButton icon="plus" label="Nouvelle entrée" onPress={() => router.push({ pathname: '/journal/[id]', params: { id: 'nouveau' } })} />
          </>
        }
      />
      <Screen>
        <Notice>Votre journal est privé : il n’est ni indexé, ni visible par les autres membres, ni consultable librement par les administrateurs.</Notice>
        <View style={styles.search}>
          <Icon name="search" size={17} color={colors.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher dans le journal" placeholderTextColor={colors.muted} style={styles.searchInput} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          <Chip label="Tout" active={kind === 'tous'} onPress={() => setKind('tous')} />
          {JOURNAL_KINDS.map((k) => (
            <Chip key={k.id} label={k.label} icon={k.icon} active={kind === k.id} onPress={() => setKind(k.id)} />
          ))}
        </ScrollView>

        {entries.length === 0 ? (
          <EmptyState
            icon="journal"
            title={state.journal.length ? 'Aucune entrée trouvée' : 'Votre journal est vide'}
            text="Notez vos prières, réflexions et découvertes. Les méditations terminées s’y ajoutent automatiquement."
            action={<Button label="Nouvelle entrée" icon="plus" onPress={() => router.push({ pathname: '/journal/[id]', params: { id: 'nouveau' } })} />}
          />
        ) : (
          entries.map((e) => (
            <Card key={e.id} onPress={() => router.push({ pathname: '/journal/[id]', params: { id: e.id } })} style={{ gap: 6 }}>
              <View style={styles.head}>
                <View style={styles.kind}>
                  <Icon name={kindIcon(e.kind)} size={14} color={colors.primary} />
                  <Text style={styles.kindText}>{kindLabel(e.kind)}</Text>
                </View>
                <Text style={T.caption}>{formatDate(e.updatedAt)}</Text>
              </View>
              <Text style={T.h3}>{e.title || 'Sans titre'}</Text>
              <Text style={T.small} numberOfLines={3}>
                {e.body}
              </Text>
              {(e.references.length > 0 || e.tags.length > 0) && (
                <Text style={styles.tags}>
                  {[...e.references.map((r) => formatRef(r)), ...e.tags.map((t) => `#${t}`)].join('  ·  ')}
                </Text>
              )}
            </Card>
          ))
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: colors.ink },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.skySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  kindText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  tags: { fontSize: 12, color: colors.primary, fontWeight: '600' },
});
