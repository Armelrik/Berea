import { MODE_LABELS, formatRef, type AiConversation, type AiMessage, type AssistantAnswer, type AssistantMode } from '@berea/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { Sheet } from '@/components/Sheet';
import { BarButton, TopBar } from '@/components/TopBar';
import { Card, Chip, EmptyState, Notice, RefChip, T } from '@/components/ui';
import { assistant } from '@/lib/assistant';
import { confirmDelete } from '@/lib/confirm';
import { useSession } from '@/lib/session';
import { now, uid, useActions, useStore } from '@/lib/store';
import { colors, MAX_WIDTH, radius, space } from '@/theme';

const SUGGESTIONS = ['Que signifie Jean 1:1 ?', 'Qui étaient les Béréens ?', 'Le salut est-il par la foi seule ?', 'Que dit la Bible sur le baptême ?'];

const CERTAINTY: Record<AssistantAnswer['certainty'], { label: string; tone: 'soft' | 'gold' }> = {
  'texte-explicite': { label: 'Texte explicite', tone: 'soft' },
  debattu: { label: 'Sujet débattu', tone: 'gold' },
  incertain: { label: 'Réponse limitée', tone: 'gold' },
};

const newConversation = (): AiConversation => ({ id: uid(), title: 'Nouvelle conversation', messages: [], createdAt: now(), updatedAt: now() });

export default function AssistantScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { state } = useStore();
  const session = useSession();
  const [quota, setQuota] = useState<{ remaining: number; limit: number } | null>(null);
  const actions = useActions();
  const [conv, setConv] = useState<AiConversation>(newConversation);
  const [mode, setMode] = useState<AssistantMode>('expliquer');
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streaming, setStreaming] = useState<{ id: string; shown: number } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const lastQ = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (params.q && params.q !== lastQ.current) {
      lastQ.current = params.q;
      send(params.q, newConversation());
    }
  }, [params.q]); // eslint-disable-line react-hooks/exhaustive-deps

  // Affichage progressif (streaming simulé) : une section après l'autre.
  useEffect(() => {
    if (!streaming) return;
    const msg = conv.messages.find((m) => m.id === streaming.id);
    const total = (msg?.answer?.sections.length ?? 0) + 2;
    const t = setTimeout(() => setStreaming(streaming.shown + 1 >= total ? null : { ...streaming, shown: streaming.shown + 1 }), 260);
    scroll.current?.scrollToEnd({ animated: true });
    return () => clearTimeout(t);
  }, [streaming, conv.messages]);

  async function send(text: string, base: AiConversation = conv) {
    const q = text.trim();
    if (!q || pending) return;
    setError(null);
    const userMsg: AiMessage = { id: uid(), role: 'user', text: q, mode, createdAt: now() };
    let next: AiConversation = {
      ...base,
      title: base.messages.length ? base.title : q.slice(0, 60),
      messages: [...base.messages, userMsg],
      updatedAt: now(),
    };
    setConv(next);
    setInput('');
    setPending(true);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    try {
      const answer = await assistant.ask({ question: q, mode, conversationId: next.id, token: session.token });
      if (answer.meta?.quota) setQuota(answer.meta.quota);
      const aMsg: AiMessage = { id: uid(), role: 'assistant', text: answer.summary, answer, createdAt: now() };
      next = { ...next, messages: [...next.messages, aMsg], updatedAt: now() };
      setConv(next);
      setStreaming({ id: aMsg.id, shown: 1 });
      actions.upsertConversation(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        title="Assistant IA"
        right={
          <>
            <BarButton icon="clock" label="Historique des conversations" onPress={() => setHistoryOpen(true)} />
            <BarButton icon="edit" label="Nouvelle conversation" onPress={() => setConv(newConversation())} />
          </>
        }
      />
      <View style={styles.modes}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modesInner}>
          {(Object.keys(MODE_LABELS) as AssistantMode[]).map((m) => (
            <Chip key={m} label={MODE_LABELS[m]} active={mode === m} onPress={() => setMode(m)} />
          ))}
        </ScrollView>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={styles.thread}>
          <View style={styles.threadInner}>
            {conv.messages.length === 0 && (
              <>
                <EmptyState
                  icon="assistant"
                  title="Posez votre question biblique"
                  text="L’assistant explique, organise et questionne. Il distingue le texte, le contexte et les interprétations, et ne revendique aucune autorité spirituelle."
                />
                <View style={styles.suggestions}>
                  {SUGGESTIONS.map((s) => (
                    <Chip key={s} label={s} tone="soft" onPress={() => send(s)} />
                  ))}
                </View>
              </>
            )}
            {conv.messages.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={styles.userBubble}>
                  <Text style={styles.userText}>{m.text}</Text>
                </View>
              ) : (
                <AnswerView key={m.id} answer={m.answer!} shown={streaming?.id === m.id ? streaming.shown : Infinity} />
              ),
            )}
            {pending && (
              <View style={styles.typing}>
                <LogoMark size={22} />
                <Text style={T.small}>Recherche dans les textes…</Text>
              </View>
            )}
            {error && <Notice tone="gold">{error}</Notice>}
          </View>
        </ScrollView>
        <View style={styles.inputBar}>
          <View style={styles.inputInner}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Poser une question…"
              placeholderTextColor={colors.muted}
              style={styles.input}
              onSubmitEditing={() => send(input)}
              returnKeyType="send"
              accessibilityLabel="Votre question"
            />
            <Pressable
              onPress={() => send(input)}
              disabled={!input.trim() || pending}
              style={[styles.send, (!input.trim() || pending) && { opacity: 0.45 }]}
              accessibilityRole="button"
              accessibilityLabel="Envoyer">
              <Icon name="send" size={18} color={colors.surface} />
            </Pressable>
          </View>
          <Text style={styles.disclaimer}>
            {assistant.simulated
              ? 'Prototype : réponses simulées hors ligne. Vérifiez toujours les références dans le texte.'
              : `Réponses générées par une IA, qui peut se tromper : vérifiez toujours dans le texte.${quota ? ` Questions restantes aujourd’hui : ${quota.remaining}/${quota.limit}.` : ''}${session.user ? '' : ' Connectez-vous pour retrouver vos conversations.'}`}
          </Text>
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={historyOpen} onClose={() => setHistoryOpen(false)} title="Conversations">
        {state.conversations.length === 0 && <Text style={T.small}>Aucune conversation enregistrée.</Text>}
        {state.conversations.map((c) => (
          <Card
            key={c.id}
            onPress={() => {
              setConv(c);
              setHistoryOpen(false);
            }}
            style={styles.convRow}>
            <View style={{ flex: 1 }}>
              <Text style={T.h3} numberOfLines={1}>
                {c.title}
              </Text>
              <Text style={T.caption}>
                {c.messages.length} messages · {new Date(c.updatedAt).toLocaleDateString('fr-FR')}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                confirmDelete(() => {
                  actions.deleteConversation(c.id);
                  if (c.id === conv.id) setConv(newConversation());
                })
              }
              hitSlop={10}
              accessibilityLabel="Supprimer la conversation">
              <Icon name="trash-2" size={18} color={colors.muted} />
            </Pressable>
          </Card>
        ))}
        <Notice>Vos conversations sont privées et ne sont jamais utilisées pour entraîner un modèle sans votre consentement explicite.</Notice>
      </Sheet>
    </View>
  );
}

function AnswerView({ answer, shown }: { answer: AssistantAnswer; shown: number }) {
  const c = CERTAINTY[answer.certainty];
  return (
    <View style={styles.answerRow}>
      <LogoMark size={26} />
      <View style={styles.answer}>
        <Chip label={c.label} tone={c.tone} />
        <Text style={T.body}>{answer.summary}</Text>
        {answer.sections.slice(0, Math.max(0, shown - 1)).map((s) => (
          <View key={s.title} style={{ gap: 4 }}>
            <Text style={styles.secTitle}>{s.title}</Text>
            {s.body.map((b) => (
              <View key={b} style={styles.bulletRow}>
                <Text style={styles.bullet}>•</Text>
                <Text style={[T.body, { flex: 1 }]}>{b}</Text>
              </View>
            ))}
          </View>
        ))}
        {shown > answer.sections.length && answer.references.length > 0 && (
          <View style={styles.refs}>
            <Text style={styles.secTitle}>Références bibliques vérifiées</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {answer.references.map((r) => (
                <RefChip key={formatRef(r)} r={r} />
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modes: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  modesInner: { paddingHorizontal: space.md, paddingVertical: space.sm, gap: 8 },
  thread: { padding: space.lg, paddingBottom: space.xl },
  threadInner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', gap: space.lg },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: colors.skySoft, borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '85%' },
  userText: { fontSize: 15, color: colors.ink, fontWeight: '500' },
  answerRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  answer: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderTopLeftRadius: 4, padding: space.md, gap: space.sm, borderWidth: 1, borderColor: colors.border },
  secTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, marginTop: 4 },
  bulletRow: { flexDirection: 'row', gap: 6 },
  bullet: { fontSize: 15, color: colors.primary, lineHeight: 22 },
  refs: { gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm, marginTop: 4 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputBar: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, padding: space.sm, paddingHorizontal: space.md },
  inputInner: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  input: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, paddingHorizontal: 16, fontSize: 15, color: colors.ink },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  disclaimer: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 6 },
  convRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
});
