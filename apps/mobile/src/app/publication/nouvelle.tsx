import {
  CATEGORY_LABELS,
  KIND_LABELS,
  formatRef,
  parseRef,
  type ArtVariant,
  type CommunityCategory,
  type CommunityKind,
  type VerseRef,
  type Visibility,
} from '@berea/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { TopBar } from '@/components/TopBar';
import { Button, Chip, Notice, RefChip, Screen, Segmented, T } from '@/components/ui';
import { isRefAvailable } from '@/lib/bible';
import { now, uid, useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

const ART_BY_CATEGORY: Partial<Record<CommunityCategory, ArtVariant>> = {
  'bible-coran': 'mosque',
  transformation: 'open-arms',
  priere: 'sunrise',
  decouverte: 'book',
  question: 'columns',
};

const VISIBILITY: { id: Visibility; label: string }[] = [
  { id: 'public', label: 'Nom public' },
  { id: 'pseudonyme', label: 'Pseudonyme' },
  { id: 'anonyme', label: 'Anonyme' },
];

export default function NewPost() {
  const params = useLocalSearchParams<{ type?: CommunityKind }>();
  const { state } = useStore();
  const actions = useActions();
  const [kind, setKind] = useState<CommunityKind>(params.type && params.type in KIND_LABELS ? params.type : 'temoignage');
  const [category, setCategory] = useState<CommunityCategory>('temoignage');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [refInput, setRefInput] = useState('');
  const [refs, setRefs] = useState<VerseRef[]>([]);
  const [coran, setCoran] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('pseudonyme');
  const [author, setAuthor] = useState(state.settings.displayName);

  const parsed = parseRef(refInput);
  const canAddRef = parsed && !parsed.wholeChapter;
  const valid = title.trim().length >= 5 && body.trim().length >= 20 && (visibility === 'anonyme' || author.trim());

  const publish = () => {
    const paragraphs = body.trim().split(/\n{2,}/);
    const id = uid();
    actions.publishPost({
      id,
      kind,
      category,
      title: title.trim(),
      excerpt: paragraphs[0].slice(0, 110) + (paragraphs[0].length > 110 ? '…' : ''),
      body: paragraphs,
      author: visibility === 'anonyme' ? 'Anonyme' : author.trim(),
      visibility,
      references: refs,
      externalReferences: coran.trim() ? coran.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      tags: [],
      reactions: 0,
      comments: [],
      createdAt: now(),
      art: ART_BY_CATEGORY[category] ?? 'people',
    });
    router.replace({ pathname: '/publication/[id]', params: { id } });
  };

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Partager" left="back" />
      <Screen>
        <Segmented options={(Object.keys(KIND_LABELS) as CommunityKind[]).map((k) => ({ id: k, label: KIND_LABELS[k] }))} value={kind} onChange={setKind} />

        <Field label="Catégorie">
          <View style={styles.wrap}>
            {(Object.keys(CATEGORY_LABELS) as CommunityCategory[]).map((c) => (
              <Chip key={c} label={CATEGORY_LABELS[c]} active={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </Field>

        <Field label="Titre">
          <TextInput value={title} onChangeText={setTitle} placeholder="Un titre clair" placeholderTextColor={colors.muted} style={styles.input} maxLength={120} />
        </Field>

        <Field label={kind === 'temoignage' ? 'Votre témoignage (contexte, expérience, enseignements)' : 'Votre message'}>
          <TextInput value={body} onChangeText={setBody} multiline placeholder="Séparez les paragraphes par une ligne vide." placeholderTextColor={colors.muted} style={[styles.input, styles.area]} />
        </Field>

        <Field label="Références bibliques">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={refInput} onChangeText={setRefInput} placeholder="Ex. Jean 3:16" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} />
            <Button
              label="Ajouter"
              variant="secondary"
              disabled={!canAddRef}
              onPress={() => {
                if (parsed) setRefs((r) => [...r, parsed]);
                setRefInput('');
              }}
            />
          </View>
          {refInput.length > 2 && !parsed && <Text style={T.caption}>Référence non reconnue.</Text>}
          <View style={styles.wrap}>
            {refs.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <RefChip r={r} onPress={() => setRefs((x) => x.filter((_, j) => j !== i))} />
                {!isRefAvailable(r) && <Text style={T.caption}>(référence introuvable)</Text>}
              </View>
            ))}
          </View>
          {refs.length > 0 && <Text style={T.caption}>Touchez une référence pour la retirer.</Text>}
        </Field>

        {category === 'bible-coran' && (
          <Field label="Références coraniques (optionnel, séparées par des virgules)">
            <TextInput value={coran} onChangeText={setCoran} placeholder="Ex. Coran 3:45, Coran 4:157" placeholderTextColor={colors.muted} style={styles.input} />
          </Field>
        )}

        <Field label="Publier sous">
          <Segmented options={VISIBILITY} value={visibility} onChange={setVisibility} />
          {visibility !== 'anonyme' && (
            <TextInput
              value={author}
              onChangeText={setAuthor}
              placeholder={visibility === 'public' ? 'Votre nom public' : 'Votre pseudonyme'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          )}
        </Field>

        <Notice tone="gold">
          Règles communautaires : respect des personnes et des convictions, aucune donnée personnelle d’un tiers (nom, coordonnées) sans son consentement. Les publications peuvent être modérées.
        </Notice>
        <Button label={`Publier ${refs.length ? `(${refs.map((r) => formatRef(r, { abbr: true })).join(', ')})` : ''}`} icon="send" disabled={!valid} onPress={publish} />
        {!valid && <Text style={[T.caption, { textAlign: 'center' }]}>Titre (5 caractères min.) et texte (20 caractères min.) requis.</Text>}
      </Screen>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  input: { minHeight: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
  area: { minHeight: 160, paddingTop: space.md, textAlignVertical: 'top' },
});
