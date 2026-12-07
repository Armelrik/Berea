import {
  DEFAULT_MEDITATION_PASSAGE,
  formatRef,
  getBook,
  MEDITATION_STEPS,
  MEDITATION_SUGGESTIONS,
  parseRef,
  type Meditation,
  type MeditationStepId,
  type VerseRef,
} from '@berea/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Art } from '@/components/Art';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { isRefAvailable, useChapter } from '@/lib/bible';
import { BarButton, TopBar } from '@/components/TopBar';
import { Button, Card, Chip, Notice, RefChip, Screen, SectionTitle, T } from '@/components/ui';
import { confirmDelete } from '@/lib/confirm';
import { now, uid, useActions, useStore } from '@/lib/store';
import { colors, fonts, radius, space } from '@/theme';

const blank = (passage: VerseRef): Meditation => ({
  id: uid(),
  passage,
  answers: {},
  references: [],
  tags: [],
  status: 'draft',
  createdAt: now(),
  updatedAt: now(),
});

export default function MeditationScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string; verse?: string; verseEnd?: string }>();
  const { state } = useStore();
  const actions = useActions();
  const [med, setMed] = useState<Meditation>(() => blank(DEFAULT_MEDITATION_PASSAGE));
  const [open, setOpen] = useState<MeditationStepId | null>('observation');
  const [showSuggestion, setShowSuggestion] = useState<Partial<Record<MeditationStepId, boolean>>>({});
  const [passageOpen, setPassageOpen] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const [finished, setFinished] = useState(false);

  const startNew = (passage: VerseRef) => {
    setMed(blank(passage));
    setOpen('observation');
    setShowSuggestion({});
    setFinished(false);
  };

  // Passage reçu depuis la Bible (« Méditer ») — synchronisé pendant le rendu.
  const paramSig = `${params.book}|${params.chapter}|${params.verse}|${params.verseEnd}`;
  const [seenParams, setSeenParams] = useState<string | null>(null);
  if (paramSig !== seenParams) {
    setSeenParams(paramSig);
    if (params.book && params.chapter && params.verse && getBook(params.book)) {
      const v = Number(params.verse);
      const ve = Number(params.verseEnd) || v;
      startNew({ bookId: params.book, chapter: Number(params.chapter), verse: v, verseEnd: ve !== v ? ve : undefined });
    }
  }

  const update = (id: MeditationStepId, text: string) => {
    const next = { ...med, answers: { ...med.answers, [id]: text } };
    setMed(next);
    // Brouillon enregistré automatiquement dès qu'une réponse existe (§5.3 : reprendre plus tard).
    if (Object.values(next.answers).some((a) => a?.trim())) actions.saveMeditation(next);
  };

  const finish = () => {
    const completed: Meditation = { ...med, status: 'completed' };
    actions.saveMeditation(completed);
    const body = MEDITATION_STEPS.filter((s) => med.answers[s.id]?.trim())
      .map((s) => `${s.index}. ${s.title}\n${med.answers[s.id]!.trim()}`)
      .join('\n\n');
    actions.saveJournal({ kind: 'meditation', title: `Méditation — ${formatRef(med.passage)}`, body, tags: ['méditation'], references: [med.passage] });
    setMed(completed);
    setFinished(true);
  };

  const answered = (id: MeditationStepId) => !!med.answers[id]?.trim();
  const { text: chapterText, status: passageStatus } = useChapter(med.passage.bookId, med.passage.chapter);
  const passage = chapterText?.verses.filter((v) => v.verse >= med.passage.verse && v.verse <= (med.passage.verseEnd ?? med.passage.verse)) ?? [];
  const isDefault = formatRef(med.passage) === formatRef(DEFAULT_MEDITATION_PASSAGE);
  const history = state.meditations.filter((m) => m.id !== med.id);

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Méditation" right={<BarButton icon="plus" label="Nouvelle méditation" onPress={() => setChoosing(true)} />} />
      <Screen contentStyle={{ paddingTop: 0, paddingHorizontal: 0 }}>
        <View style={styles.banner}>
          <Art variant="path" />
        </View>
        <View style={{ paddingHorizontal: space.lg, gap: space.md, marginTop: -40 }}>
          <Card style={{ gap: 4 }}>
            <Text style={T.h2}>Méditation guidée</Text>
            <Pressable onPress={() => setChoosing(true)} style={styles.passageRow} accessibilityRole="button" accessibilityLabel="Changer de passage">
              <Text style={styles.passageRef}>· {formatRef(med.passage)}</Text>
              <Icon name="edit-2" size={14} color={colors.primary} />
            </Pressable>
            {med.status === 'completed' && <Chip label="Terminée" tone="soft" icon="check" />}
          </Card>

          <Card style={{ gap: space.sm }}>
            <Pressable onPress={() => setPassageOpen((o) => !o)} style={styles.passageHead} accessibilityRole="button">
              <Text style={T.h3}>Le texte</Text>
              <Icon name={passageOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.inkSoft} />
            </Pressable>
            {passageOpen && !passage.length && (
              <Text style={T.small}>{passageStatus === 'loading' ? 'Chargement du texte…' : 'Texte indisponible hors connexion.'}</Text>
            )}
            {passageOpen &&
              passage.map((v) => (
                <Text key={v.verse} style={styles.verse}>
                  <Text style={styles.num}>{v.verse} </Text>
                  {v.text}
                </Text>
              ))}
          </Card>

          {MEDITATION_STEPS.map((s) => {
            const active = open === s.id;
            const done = answered(s.id);
            return (
              <View key={s.id} style={[styles.step, active && styles.stepActive]}>
                <Pressable onPress={() => setOpen(active ? null : s.id)} style={styles.stepHead} accessibilityRole="button" accessibilityState={{ expanded: active }}>
                  <View style={[styles.stepNum, done && styles.stepNumDone, active && styles.stepNumActive]}>
                    <Text style={[styles.stepNumText, (done || active) && { color: colors.surface }]}>{s.index}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>{s.title}</Text>
                    <Text style={styles.stepQ}>{s.question}</Text>
                  </View>
                  {done && !active ? (
                    <View style={styles.check}>
                      <Icon name="check" size={14} color={colors.surface} />
                    </View>
                  ) : (
                    <Icon name={active ? 'chevron-up' : 'chevron-right'} size={20} color={colors.ink} />
                  )}
                </Pressable>
                {active && (
                  <View style={styles.stepBody}>
                    {s.prompts.map((p) => (
                      <Text key={p} style={styles.prompt}>
                        • {p}
                      </Text>
                    ))}
                    <TextInput
                      value={med.answers[s.id] ?? ''}
                      onChangeText={(t) => update(s.id, t)}
                      multiline
                      placeholder="Écrivez votre réflexion…"
                      placeholderTextColor={colors.muted}
                      style={styles.input}
                      accessibilityLabel={`${s.title} : ${s.question}`}
                    />
                    {state.settings.aiAssistInMeditation && (
                      <>
                        {showSuggestion[s.id] ? (
                          <View style={styles.suggestion}>
                            <View style={styles.sugHead}>
                              <Icon name="assistant" size={15} color="#7A5A1B" />
                              <Text style={styles.sugLabel}>Suggestion de l’assistant — à examiner</Text>
                            </View>
                            <Text style={styles.sugText}>
                              {isDefault
                                ? MEDITATION_SUGGESTIONS[s.id]
                                : 'Pour ce passage, la version connectée proposera des pistes fondées sur le texte et son contexte. Dans le prototype, les suggestions détaillées concernent Jean 1:1–5.'}
                            </Text>
                          </View>
                        ) : (
                          <Button variant="ghost" icon="assistant" label="Voir une suggestion" onPress={() => setShowSuggestion((x) => ({ ...x, [s.id]: true }))} />
                        )}
                      </>
                    )}
                    {s.index < MEDITATION_STEPS.length && (
                      <Button variant="secondary" label="Étape suivante" icon="arrow-right" onPress={() => setOpen(MEDITATION_STEPS[s.index].id)} />
                    )}
                  </View>
                )}
              </View>
            );
          })}

          {finished ? (
            <Notice>Méditation terminée et ajoutée à votre journal personnel (privé).</Notice>
          ) : (
            <Button label="Terminer et ajouter au journal" icon="check" onPress={finish} disabled={!MEDITATION_STEPS.some((s) => answered(s.id))} />
          )}
          <Text style={[T.caption, { textAlign: 'center' }]}>Brouillon enregistré automatiquement sur cet appareil.</Text>

          {history.length > 0 && (
            <>
              <SectionTitle>Mes méditations</SectionTitle>
              {history.map((m) => (
                <Card
                  key={m.id}
                  onPress={() => {
                    setMed(m);
                    setOpen(MEDITATION_STEPS.find((s) => !m.answers[s.id]?.trim())?.id ?? 'application');
                    setFinished(m.status === 'completed');
                  }}
                  style={styles.histRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={T.h3}>{formatRef(m.passage)}</Text>
                    <Text style={T.caption}>
                      {m.status === 'completed' ? 'Terminée' : `Brouillon · ${MEDITATION_STEPS.filter((s) => m.answers[s.id]?.trim()).length}/5 étapes`} ·{' '}
                      {new Date(m.updatedAt).toLocaleDateString('fr-FR')}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => confirmDelete(() => actions.deleteMeditation(m.id))}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Supprimer cette méditation">
                    <Icon name="trash-2" size={18} color={colors.muted} />
                  </Pressable>
                </Card>
              ))}
            </>
          )}
        </View>
      </Screen>
      <PassagePicker
        visible={choosing}
        onClose={() => setChoosing(false)}
        onPick={(r) => {
          startNew(r);
          setChoosing(false);
        }}
      />
    </View>
  );
}

const SUGGESTED: string[] = ['Jean 1:1-5', 'Psaumes 23:1-6', 'Matthieu 11:28-30', 'Philippiens 4:6-7', 'Actes 17:10-12', 'Genèse 1:1-5'];

function PassagePicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (r: VerseRef) => void }) {
  const [q, setQ] = useState('');
  const parsed = parseRef(q);
  const valid = parsed && !parsed.wholeChapter && isRefAvailable(parsed);
  return (
    <Sheet visible={visible} onClose={onClose} title="Choisir un passage">
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Ex. Jean 3:16-17"
        placeholderTextColor={colors.muted}
        style={styles.refInput}
        accessibilityLabel="Référence du passage"
      />
      {q.length > 2 && !valid && <Text style={T.small}>Référence introuvable. Exemple : Jean 3:16-17.</Text>}
      {valid && <Button label={`Méditer ${formatRef(parsed)}`} icon="meditation" onPress={() => onPick(parsed)} />}
      <Text style={T.h3}>Suggestions</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SUGGESTED.map((s) => {
          const r = parseRef(s)!;
          return <RefChip key={s} r={r} onPress={() => onPick(r)} />;
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  banner: { height: 150, overflow: 'hidden' },
  passageRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passageRef: { fontSize: 16, fontWeight: '600', color: colors.ink },
  passageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  verse: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 24, color: colors.ink },
  num: { fontFamily: fonts.sans, fontWeight: '700', color: colors.primary, fontSize: 12 },
  step: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  stepActive: { borderColor: colors.primary, borderWidth: 1.5 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 64 },
  stepNum: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  stepNumDone: { backgroundColor: colors.success, borderColor: colors.success },
  stepNumActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNumText: { fontWeight: '700', color: colors.inkSoft },
  stepTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  stepQ: { fontSize: 13.5, color: colors.inkSoft },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  stepBody: { paddingHorizontal: space.md, paddingBottom: space.md, gap: space.sm },
  prompt: { fontSize: 14, color: colors.inkSoft, lineHeight: 20 },
  input: { minHeight: 110, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
  suggestion: { backgroundColor: colors.goldSoft, borderRadius: radius.md, padding: space.md, gap: 6, borderWidth: 1, borderColor: '#EED9AE' },
  sugHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sugLabel: { fontSize: 12, fontWeight: '700', color: '#7A5A1B', textTransform: 'uppercase', letterSpacing: 0.3 },
  sugText: { fontSize: 14, lineHeight: 20, color: '#4F3B12' },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  refInput: { height: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
});
