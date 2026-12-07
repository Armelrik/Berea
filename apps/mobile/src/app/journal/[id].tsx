import { formatRef, parseRef, type JournalKind, type VerseRef } from '@berea/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { TopBar } from '@/components/TopBar';
import { Button, Chip, RefChip, Screen, T } from '@/components/ui';
import { confirmDelete } from '@/lib/confirm';
import { formatDate } from '@/lib/format';
import { JOURNAL_KINDS } from '@/lib/journal';
import { useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

export default function JournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useStore();
  const actions = useActions();
  const existing = state.journal.find((e) => e.id === id);

  const [kind, setKind] = useState<JournalKind>(existing?.kind ?? 'note');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [refs, setRefs] = useState<VerseRef[]>(existing?.references ?? []);
  const [refInput, setRefInput] = useState('');
  const parsed = parseRef(refInput);

  const save = () => {
    actions.saveJournal({
      id: existing?.id,
      kind,
      title: title.trim(),
      body: body.trim(),
      tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
      references: refs,
    });
    router.back();
  };

  return (
    <View style={{ flex: 1 }}>
      <TopBar title={existing ? 'Modifier l’entrée' : 'Nouvelle entrée'} left="back" />
      <Screen>
        {existing && <Text style={T.caption}>Créée le {formatDate(existing.createdAt)} · modifiée le {formatDate(existing.updatedAt)}</Text>}
        <View style={styles.wrap}>
          {JOURNAL_KINDS.map((k) => (
            <Chip key={k.id} label={k.label} icon={k.icon} active={kind === k.id} onPress={() => setKind(k.id)} />
          ))}
        </View>
        <TextInput value={title} onChangeText={setTitle} placeholder="Titre" placeholderTextColor={colors.muted} style={[styles.input, styles.title]} accessibilityLabel="Titre" />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Écrivez librement…"
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.input, styles.body]}
          accessibilityLabel="Contenu"
        />
        <TextInput value={tags} onChangeText={setTags} placeholder="Tags, séparés par des virgules" placeholderTextColor={colors.muted} style={styles.input} accessibilityLabel="Tags" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={refInput} onChangeText={setRefInput} placeholder="Lier un verset (Jean 3:16)" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} />
          <Button
            label="Lier"
            variant="secondary"
            disabled={!parsed || parsed.wholeChapter}
            onPress={() => {
              if (parsed) setRefs((r) => [...r, parsed]);
              setRefInput('');
            }}
          />
        </View>
        {refs.length > 0 && (
          <View style={styles.wrap}>
            {refs.map((r, i) => (
              <RefChip key={`${formatRef(r)}-${i}`} r={r} />
            ))}
            <Button variant="ghost" label="Retirer les versets" onPress={() => setRefs([])} />
          </View>
        )}
        <Button label="Enregistrer" icon="check" onPress={save} disabled={!title.trim() && !body.trim()} />
        {existing && (
          <Button
            variant="danger"
            label="Supprimer l’entrée"
            icon="trash-2"
            onPress={() =>
              confirmDelete(() => {
                actions.deleteJournal(existing.id);
                router.back();
              })
            }
          />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  input: { minHeight: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
  title: { fontSize: 18, fontWeight: '700' },
  body: { minHeight: 220, paddingTop: space.md, textAlignVertical: 'top', lineHeight: 22 },
});
