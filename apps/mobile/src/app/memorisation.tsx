import { formatRef, parseRef, verseKey, type MemorizationCard } from '@berea/shared';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PassageText } from '@/components/PassageText';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Chip, EmptyState, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { isRefAvailable } from '@/lib/bible';
import { confirmDelete } from '@/lib/confirm';
import { useActions, useStore } from '@/lib/store';
import { colors, fonts, radius, space } from '@/theme';

const LEVELS = [0, 0.3, 0.6, 1];

/** Masque progressivement les mots (déterministe pour un même verset et un même niveau). */
function mask(text: string, ratio: number): string {
  if (ratio === 0) return text;
  const words = text.split(' ');
  return words
    .map((w, i) => {
      const hide = ratio >= 1 || ((i * 7919) % 100) / 100 < ratio;
      return hide ? w.replace(/[\p{L}\p{N}]/gu, '_') : w;
    })
    .join(' ');
}

export default function MemorizationScreen() {
  const { state } = useStore();
  const actions = useActions();
  const [practice, setPractice] = useState<MemorizationCard | null>(null);
  const [level, setLevel] = useState(0);
  const [input, setInput] = useState('');

  const due = useMemo(() => state.memorization.filter((m) => new Date(m.nextReview) <= new Date()), [state.memorization]);
  const parsed = parseRef(input);
  const canAdd = parsed && !parsed.wholeChapter && isRefAvailable(parsed);

  if (practice) {
    return (
      <View style={{ flex: 1 }}>
        <TopBar title="Mémorisation" left="none" right={<Button variant="ghost" label="Fermer" onPress={() => setPractice(null)} style={{ minHeight: 36 }} />} />
        <Screen>
          <Text style={T.h2}>{formatRef(practice.ref)}</Text>
          <Card>
            <PassageText r={practice.ref} style={styles.verse} transform={(t) => mask(t, LEVELS[level])} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            {LEVELS.map((_, i) => (
              <Chip key={i} label={i === 0 ? 'Texte' : `Niveau ${i}`} active={level === i} onPress={() => setLevel(i)} />
            ))}
          </View>
          <Text style={[T.small, { textAlign: 'center' }]}>Récitez le verset, puis évaluez-vous honnêtement — sans pression.</Text>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              label="À revoir"
              icon="rotate-ccw"
              onPress={() => {
                actions.reviewMemorization(practice.key, false);
                setPractice(null);
              }}
            />
            <Button
              style={{ flex: 1 }}
              label="Je le connais"
              icon="check"
              onPress={() => {
                actions.reviewMemorization(practice.key, true);
                setPractice(null);
              }}
            />
          </View>
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Mémorisation" left="back" />
      <Screen>
        <Notice>Masquage progressif des mots et répétition espacée : chaque réussite espace la prochaine révision (1, 2, 4, 8… jours).</Notice>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={input} onChangeText={setInput} placeholder="Ajouter un verset (Psaumes 119:105)" placeholderTextColor={colors.muted} style={styles.input} />
          <Button
            label="Ajouter"
            variant="secondary"
            disabled={!canAdd}
            onPress={() => {
              if (parsed) actions.addMemorization(verseKey(parsed.bookId, parsed.chapter, parsed.verse) + (parsed.verseEnd ? `-${parsed.verseEnd}` : ''), parsed);
              setInput('');
            }}
          />
        </View>
        {input.length > 2 && !canAdd && <Text style={T.caption}>Référence introuvable. Exemple : Jean 3:16.</Text>}

        {state.memorization.length === 0 ? (
          <EmptyState icon="target" title="Aucun verset à mémoriser" text="Ajoutez-en un ci-dessus, ou depuis la Bible (sélection d’un verset → Mémoriser)." />
        ) : (
          <>
            <SectionTitle>À réviser aujourd’hui ({due.length})</SectionTitle>
            {due.length === 0 && <Text style={T.small}>Rien à réviser pour l’instant. Revenez plus tard !</Text>}
            {[...due, ...state.memorization.filter((m) => !due.includes(m))].map((m) => {
              const isDue = due.includes(m);
              return (
                <Card key={m.key} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[T.h3, { flex: 1 }]}>{formatRef(m.ref)}</Text>
                    <Chip label={`Boîte ${m.box}/5`} tone="soft" />
                  </View>
                  <PassageText r={m.ref} style={T.small} numberOfLines={2} />
                  <Text style={T.caption}>{isDue ? 'À réviser maintenant' : `Prochaine révision : ${new Date(m.nextReview).toLocaleDateString('fr-FR')}`}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      label="S’entraîner"
                      icon="play"
                      onPress={() => {
                        setLevel(Math.min(3, m.box));
                        setPractice(m);
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button variant="danger" label="Retirer" onPress={() => confirmDelete(() => actions.removeMemorization(m.key))} />
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, minHeight: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
  verse: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 32, color: colors.ink, textAlign: 'center' },
});
