import {
  adjacentChapter,
  availableChapters,
  BOOKS,
  formatRef,
  getBook,
  parseRef,
  ref,
  TRANSLATIONS,
  verseKey,
  type HighlightColor,
  type VerseRef,
} from '@berea/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { BarButton, TopBar } from '@/components/TopBar';
import { Button, Chip, EmptyState, Notice, Segmented, T } from '@/components/ui';
import { fullBible, READABLE_TRANSLATIONS, useBibleSearch, useChapter, type TranslationId } from '@/lib/bible';
import { useActions, useStore } from '@/lib/store';
import { colors, fonts, MAX_WIDTH, radius, shadow, space } from '@/theme';

const HL_COLORS: HighlightColor[] = ['yellow', 'blue', 'green', 'rose'];

export default function BibleScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string; verse?: string }>();
  const { state } = useStore();
  const actions = useActions();

  const [bookId, setBookId] = useState(state.lastRead.bookId);
  const [chapter, setChapter] = useState(state.lastRead.chapter);
  const [selected, setSelected] = useState<number[]>([]);
  const [focusVerse, setFocusVerse] = useState<number | undefined>();
  const [picker, setPicker] = useState(false);
  const [search, setSearch] = useState(false);
  const [translations, setTranslations] = useState(false);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [hlPicker, setHlPicker] = useState(false);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef<Record<number, number>>({});

  // Navigation entrante : /bible?book=JHN&chapter=1&verse=2 (synchronisé pendant le rendu).
  const paramSig = `${params.book}|${params.chapter}|${params.verse}`;
  const [seenParams, setSeenParams] = useState<string | null>(null);
  if (paramSig !== seenParams) {
    setSeenParams(paramSig);
    if (params.book && getBook(params.book)) {
      setBookId(params.book);
      setChapter(Number(params.chapter) || 1);
      setFocusVerse(params.verse ? Number(params.verse) : undefined);
      setSelected([]);
    }
  }

  useEffect(() => {
    actions.markRead(bookId, chapter);
    positions.current = {};
    if (!focusVerse) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [bookId, chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  const book = getBook(bookId)!;
  const translation: TranslationId = state.settings.translation ?? 'LSG';
  const compareWith = state.settings.compareWith && state.settings.compareWith !== translation ? state.settings.compareWith : null;
  const otherOf = (t: TranslationId): TranslationId => (t === 'LSG' ? 'KJF' : 'LSG');
  const { text, status } = useChapter(bookId, chapter, translation);
  // Sans comparaison, le second appel lit le même chapitre déjà en mémoire (aucune requête).
  const { text: cmpText, status: cmpStatus } = useChapter(bookId, chapter, compareWith ?? translation);
  const cmpVerses = useMemo(() => new Map((compareWith ? cmpText?.verses : [])?.map((v) => [v.verse, v.text])), [compareWith, cmpText]);
  const { fontScale, lineHeight } = state.settings;
  const fontSize = 18 * fontScale;

  const selectedKeys = selected.map((v) => verseKey(bookId, chapter, v));
  const selRange: VerseRef | undefined = selected.length
    ? ref(bookId, chapter, Math.min(...selected), selected.length > 1 ? Math.max(...selected) : undefined)
    : undefined;

  const goTo = (b: string, c: number, v?: number) => {
    setBookId(b);
    setChapter(c);
    setSelected([]);
    setFocusVerse(v);
  };

  const toggleVerse = (v: number) => setSelected((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v].sort((a, b) => a - b)));

  const selectionText = () =>
    text!.verses
      .filter((v) => selected.includes(v.verse))
      .map((v) => `${v.verse} ${v.text}`)
      .join(' ');

  const share = async () => {
    if (!selRange) return;
    await Share.share({ message: `« ${selectionText()} »\n— ${formatRef(selRange)} (${translation})\n\nPartagé depuis BEREA` });
  };

  const prev = adjacentChapter(bookId, chapter, -1);
  const next = adjacentChapter(bookId, chapter, 1);

  const ACTIONS: { icon: IconName; label: string; onPress: () => void; active?: boolean }[] = [
    { icon: 'edit-2', label: 'Surligner', onPress: () => setHlPicker(true), active: selectedKeys.every((k) => state.highlights[k]) },
    { icon: 'file-text', label: 'Note', onPress: () => setNoteFor(selectedKeys[0]) },
    { icon: 'heart', label: 'Favori', onPress: () => actions.toggleBookmark(selectedKeys), active: selectedKeys.every((k) => state.bookmarks.includes(k)) },
    { icon: 'share', label: 'Partager', onPress: share },
    {
      icon: 'meditation',
      label: 'Méditer',
      onPress: () =>
        selRange &&
        router.push({ pathname: '/meditation', params: { book: bookId, chapter: String(chapter), verse: String(selRange.verse), verseEnd: String(selRange.verseEnd ?? selRange.verse) } }),
    },
    { icon: 'assistant', label: 'Demander à l’IA', onPress: () => selRange && router.push({ pathname: '/assistant', params: { q: `Que signifie ${formatRef(selRange)} ?` } }) },
    {
      icon: 'target',
      label: 'Mémoriser',
      onPress: () => {
        selected.forEach((v) => actions.addMemorization(verseKey(bookId, chapter, v), ref(bookId, chapter, v)));
        setSelected([]);
      },
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Bible" right={<BarButton icon="search" label="Rechercher" onPress={() => setSearch(true)} />} />

      <View style={styles.toolbar}>
        <View style={styles.toolbarInner}>
          <Pressable
            style={styles.tool}
            onPress={() => setTranslations(true)}
            accessibilityRole="button"
            accessibilityLabel={`Traduction : ${READABLE_TRANSLATIONS.find((t) => t.id === translation)?.name}`}>
            <Text style={styles.toolText}>{translation}</Text>
            <Icon name="chevron-down" size={14} color={colors.ink} />
          </Pressable>
          <Pressable
            style={[styles.iconTool, compareWith && styles.iconToolActive]}
            onPress={() => actions.updateSettings({ compareWith: compareWith ? null : otherOf(translation) })}
            accessibilityRole="button"
            accessibilityState={{ selected: !!compareWith }}
            accessibilityLabel={compareWith ? 'Désactiver la comparaison' : `Comparer avec la ${otherOf(translation)}`}>
            <Icon name="columns" size={17} color={compareWith ? colors.surface : colors.ink} />
          </Pressable>
          <Pressable style={[styles.tool, { flex: 1 }]} onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel="Choisir le livre et le chapitre">
            <Icon name="bible" size={15} color={colors.primary} />
            <Text style={styles.toolText} numberOfLines={1}>
              {book.name} {chapter}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.ink} />
          </Pressable>
          <Pressable style={styles.iconTool} onPress={() => actions.updateSettings({ fontScale: Math.max(0.8, +(fontScale - 0.1).toFixed(1)) })} accessibilityLabel="Réduire le texte">
            <Text style={[styles.toolText, { fontSize: 13 }]}>A−</Text>
          </Pressable>
          <Pressable style={styles.iconTool} onPress={() => actions.updateSettings({ fontScale: Math.min(1.6, +(fontScale + 0.1).toFixed(1)) })} accessibilityLabel="Agrandir le texte">
            <Text style={[styles.toolText, { fontSize: 17 }]}>A+</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.scroll}>
        <View style={styles.page}>
          <Text style={styles.chapterTitle} accessibilityRole="header">
            {book.name} {chapter}
          </Text>

          {compareWith && (
            <View style={styles.cmpLegend}>
              <Text style={styles.cmpLegendMain}>{translation}</Text>
              <Text style={T.caption}>comparée à</Text>
              <Text style={styles.cmpLegendOther}>{compareWith}</Text>
              {cmpStatus === 'loading' && <ActivityIndicator size="small" color={colors.gold} />}
            </View>
          )}
          {compareWith && cmpStatus === 'missing' && (
            <Notice tone="gold">La {compareWith} n’est pas disponible pour ce chapitre (hors connexion ou API indisponible).</Notice>
          )}

          {text ? (
            <>
              {text.partial && <Notice>Extrait du prototype : seuls certains versets de ce chapitre sont disponibles.</Notice>}
              {text.verses.map((v) => {
                const key = verseKey(bookId, chapter, v.verse);
                const hl = state.highlights[key];
                const isSel = selected.includes(v.verse);
                return (
                  <Pressable
                    key={v.verse}
                    onLayout={(e) => {
                      positions.current[v.verse] = e.nativeEvent.layout.y;
                      if (focusVerse === v.verse) {
                        scrollRef.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 20), animated: true });
                        setSelected([v.verse]);
                        setFocusVerse(undefined);
                      }
                    }}
                    onPress={() => toggleVerse(v.verse)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                    accessibilityLabel={`Verset ${v.verse}. ${v.text}${compareWith && cmpVerses.has(v.verse) ? `. ${compareWith} : ${cmpVerses.get(v.verse)}` : ''}`}
                    style={[styles.verse, hl && { backgroundColor: colors.highlight[hl] }, isSel && styles.verseSel]}>
                    <Text style={{ fontFamily: fonts.serif, fontSize, lineHeight: fontSize * lineHeight, color: colors.ink }}>
                      <Text style={[styles.num, { fontSize: fontSize * 0.7 }]}>{v.verse} </Text>
                      {v.text}
                    </Text>
                    {compareWith && cmpVerses.has(v.verse) && (
                      <View style={styles.cmpVerse}>
                        <Text style={styles.cmpTag}>{compareWith}</Text>
                        <Text style={{ flex: 1, fontFamily: fonts.serif, fontSize: fontSize * 0.88, lineHeight: fontSize * 0.88 * lineHeight, color: colors.inkSoft }}>
                          {cmpVerses.get(v.verse)}
                        </Text>
                      </View>
                    )}
                    {(state.bookmarks.includes(key) || state.notes[key]) && (
                      <View style={styles.marks}>
                        {state.bookmarks.includes(key) && <Icon name="heart" size={13} color={colors.danger} />}
                        {state.notes[key] && (
                          <Pressable onPress={() => setNoteFor(key)} hitSlop={8} accessibilityLabel="Voir la note">
                            <Icon name="file-text" size={13} color={colors.primary} />
                          </Pressable>
                        )}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </>
          ) : status === 'loading' ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.primary} />
              <Text style={T.small}>Chargement du chapitre…</Text>
            </View>
          ) : fullBible ? (
            <EmptyState
              icon="bible"
              title="Chapitre indisponible hors connexion"
              text="Ce chapitre n’a pas encore été lu sur cet appareil. Il sera conservé pour la lecture hors ligne dès qu’il aura été chargé une fois."
            />
          ) : (
            <EmptyState
              icon="bible"
              title="Texte non disponible hors ligne"
              text={translation === 'LSG' ? 'Le texte intégral (Louis Segond 1910) est servi par l’API BEREA. Passages disponibles sans connexion :' : 'La King James Française est servie par l’API BEREA. Passages Louis Segond disponibles sans connexion :'}
              action={
                <View style={styles.availWrap}>
                  {availableChapters().map((c) => (
                    <Chip key={`${c.bookId}.${c.chapter}`} label={`${getBook(c.bookId)!.name} ${c.chapter}`} onPress={() => goTo(c.bookId, c.chapter)} />
                  ))}
                </View>
              }
            />
          )}

          <View style={styles.navRow}>
            {prev ? (
              <Button variant="secondary" icon="chevron-left" label={`${getBook(prev.bookId)!.abbr} ${prev.chapter}`} onPress={() => goTo(prev.bookId, prev.chapter)} />
            ) : (
              <View />
            )}
            {next && <Button variant="secondary" label={`${getBook(next.bookId)!.abbr} ${next.chapter}`} icon="chevron-right" onPress={() => goTo(next.bookId, next.chapter)} />}
          </View>
        </View>
      </ScrollView>

      {selected.length > 0 && (
        <View style={styles.actionBar}>
          <View style={styles.actionHead}>
            <Text style={styles.actionRef}>{selRange && formatRef(selRange)}</Text>
            <Pressable onPress={() => setSelected([])} hitSlop={8} accessibilityLabel="Annuler la sélection">
              <Icon name="x" size={18} color={colors.inkSoft} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actions}>
            {ACTIONS.map((a) => (
              <Pressable key={a.label} onPress={a.onPress} style={[styles.action, a.active && styles.actionActive]} accessibilityRole="button" accessibilityLabel={a.label}>
                <Icon name={a.icon} size={20} color={a.active ? colors.primaryDark : colors.ink} />
                <Text style={styles.actionText}>{a.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <BookPicker
        visible={picker}
        onClose={() => setPicker(false)}
        current={{ bookId, chapter }}
        onPick={(b, c) => {
          goTo(b, c);
          setPicker(false);
        }}
      />
      <SearchSheet
        visible={search}
        onClose={() => setSearch(false)}
        onGo={(r) => {
          goTo(r.bookId, r.chapter, r.verse);
          setSearch(false);
        }}
      />
      <Sheet visible={translations} onClose={() => setTranslations(false)} title="Traductions">
        <Text style={T.caption}>Lire dans</Text>
        {TRANSLATIONS.map((t) => {
          const readable = t.license !== 'pending' && READABLE_TRANSLATIONS.some((r) => r.id === t.id);
          const active = t.id === translation;
          return (
            <Pressable
              key={t.id}
              disabled={!readable}
              onPress={() => {
                const id = t.id as TranslationId;
                actions.updateSettings({ translation: id, compareWith: compareWith ? otherOf(id) : null });
                setTranslations(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !readable }}
              style={[styles.trRow, active && styles.trRowActive]}>
              <View style={{ flex: 1 }}>
                <Text style={T.h3}>
                  {t.shortName} — {t.name}
                </Text>
                <Text style={T.small}>{t.note}</Text>
              </View>
              <Chip label={!readable ? 'Droits en cours' : active ? 'Active' : 'Lire'} tone={!readable ? 'gold' : 'soft'} active={active} />
            </Pressable>
          );
        })}
        <Text style={T.caption}>Comparer</Text>
        <Segmented
          options={[
            { id: 'none', label: 'Sans comparaison' },
            { id: 'on', label: `Avec la ${otherOf(translation)}` },
          ]}
          value={compareWith ? 'on' : 'none'}
          onChange={(v) => actions.updateSettings({ compareWith: v === 'on' ? otherOf(translation) : null })}
        />
        <Notice>Aucune traduction n’est affichée sans vérification préalable de son édition et de ses droits de diffusion.</Notice>
      </Sheet>
      <Sheet visible={hlPicker} onClose={() => setHlPicker(false)} title="Surligner">
        <View style={{ flexDirection: 'row', gap: space.md, justifyContent: 'center' }}>
          {HL_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                actions.toggleHighlight(selectedKeys, c);
                setHlPicker(false);
                setSelected([]);
              }}
              accessibilityLabel={`Couleur ${c}`}
              style={[styles.swatch, { backgroundColor: colors.highlight[c] }]}
            />
          ))}
        </View>
        <Text style={[T.small, { textAlign: 'center' }]}>Choisir la même couleur retire le surlignage.</Text>
      </Sheet>
      <NoteSheet keyId={noteFor} onClose={() => setNoteFor(null)} />
    </View>
  );
}

function BookPicker({
  visible,
  onClose,
  current,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  current: { bookId: string; chapter: number };
  onPick: (bookId: string, chapter: number) => void;
}) {
  const [testament, setTestament] = useState<'AT' | 'NT'>(getBook(current.bookId)?.testament ?? 'NT');
  const [book, setBook] = useState<string | null>(null);
  const avail = useMemo(() => new Set(availableChapters().map((c) => `${c.bookId}.${c.chapter}`)), []);
  const availBooks = useMemo(() => new Set(availableChapters().map((c) => c.bookId)), []);
  const b = book ? getBook(book) : undefined;

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        setBook(null);
        onClose();
      }}
      title={b ? b.name : 'Livres'}>
      {b ? (
        <>
          <Pressable onPress={() => setBook(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="chevron-left" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Tous les livres</Text>
          </Pressable>
          <View style={styles.grid}>
            {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => {
              const has = !fullBible && avail.has(`${b.id}.${c}`);
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setBook(null);
                    onPick(b.id, c);
                  }}
                  style={[styles.cell, has && styles.cellAvail, current.bookId === b.id && current.chapter === c && styles.cellCurrent]}>
                  <Text style={[styles.cellText, current.bookId === b.id && current.chapter === c && { color: colors.surface }]}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
          {!fullBible && <Text style={T.caption}>Sans connexion à l’API, seuls les chapitres encadrés sont disponibles.</Text>}
        </>
      ) : (
        <>
          <Segmented
            options={[
              { id: 'AT', label: 'Ancien Testament' },
              { id: 'NT', label: 'Nouveau Testament' },
            ]}
            value={testament}
            onChange={setTestament}
          />
          <View style={styles.bookGrid}>
            {BOOKS.filter((x) => x.testament === testament).map((x) => (
              <Pressable key={x.id} onPress={() => setBook(x.id)} style={[styles.bookCell, !fullBible && availBooks.has(x.id) && styles.cellAvail]}>
                <Text style={styles.bookText} numberOfLines={1}>
                  {x.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Sheet>
  );
}

function SearchSheet({ visible, onClose, onGo }: { visible: boolean; onClose: () => void; onGo: (r: VerseRef) => void }) {
  const [q, setQ] = useState('');
  const parsed = parseRef(q);
  const { hits, loading, scope } = useBibleSearch(q);
  return (
    <Sheet visible={visible} onClose={onClose} title="Rechercher">
      <View style={styles.searchBox}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Référence (Jean 3:16) ou mot (lumière)"
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          autoFocus
          accessibilityLabel="Rechercher dans la Bible"
        />
      </View>
      {parsed && (
        <Button variant="secondary" icon="arrow-right" label={`Aller à ${formatRef(parsed)}`} onPress={() => onGo(parsed)} />
      )}
      {q.trim().length >= 2 && (
        <Text style={T.caption}>
          {loading
            ? 'Recherche…'
            : `${hits.length}${hits.length === 50 ? '+' : ''} résultat${hits.length > 1 ? 's' : ''} ${scope === 'bible' ? 'dans la Bible (LSG 1910)' : 'dans l’échantillon hors ligne'}`}
        </Text>
      )}
      {hits.map((h) => (
        <Pressable key={verseKey(h.ref.bookId, h.ref.chapter, h.ref.verse)} onPress={() => onGo(h.ref)} style={styles.hit}>
          <Text style={styles.hitRef}>{formatRef(h.ref)}</Text>
          <Text style={T.small} numberOfLines={3}>
            {h.verse.text}
          </Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

function NoteSheet({ keyId, onClose }: { keyId: string | null; onClose: () => void }) {
  const { state } = useStore();
  const actions = useActions();
  const [text, setText] = useState('');
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  if (keyId !== loadedFor) {
    setLoadedFor(keyId);
    if (keyId) setText(state.notes[keyId] ?? '');
  }
  const [b, c, v] = (keyId ?? '..').split('.');
  return (
    <Sheet visible={!!keyId} onClose={onClose} title={keyId ? `Note — ${formatRef(ref(b, Number(c), Number(v)))}` : 'Note'}>
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        placeholder="Votre note personnelle (privée)…"
        placeholderTextColor={colors.muted}
        style={styles.noteInput}
        accessibilityLabel="Texte de la note"
      />
      <Button
        label="Enregistrer"
        icon="check"
        onPress={() => {
          if (keyId) actions.setNote(keyId, text);
          onClose();
        }}
      />
      {keyId && state.notes[keyId] && (
        <Button
          variant="danger"
          label="Supprimer la note"
          icon="trash-2"
          onPress={() => {
            actions.setNote(keyId, '');
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  toolbar: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: space.md, paddingVertical: space.sm },
  toolbarInner: { flexDirection: 'row', gap: space.sm, alignItems: 'center', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconTool: { width: 40, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  iconToolActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  cmpLegend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  cmpLegendMain: { fontSize: 12, fontWeight: '800', color: colors.primary },
  cmpLegendOther: { fontSize: 12, fontWeight: '800', color: '#8A6420' },
  cmpVerse: { flexDirection: 'row', gap: 8, marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.border },
  cmpTag: { fontSize: 10, fontWeight: '800', color: '#8A6420', backgroundColor: colors.goldSoft, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, alignSelf: 'flex-start', overflow: 'hidden', marginTop: 2 },
  trRowActive: { borderColor: colors.primary, borderWidth: 1.5 },
  toolText: { fontSize: 15, fontWeight: '700', color: colors.ink, flexShrink: 1 },
  loading: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
  scroll: { padding: space.lg, paddingBottom: 180 },
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 6 },
  chapterTitle: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.ink, marginBottom: space.sm },
  verse: { paddingVertical: 6, paddingHorizontal: 8, borderRadius: radius.sm, borderWidth: 1.5, borderColor: 'transparent' },
  verseSel: { borderColor: colors.primary, borderStyle: 'dashed' },
  num: { fontWeight: '700', color: colors.primary, fontFamily: fonts.sans },
  marks: { flexDirection: 'row', gap: 8, marginTop: 4 },
  availWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: space.sm },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xl },
  actionBar: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    bottom: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: space.sm,
    maxWidth: 720,
    alignSelf: 'center',
    ...shadow,
  },
  actionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: 4 },
  actionRef: { fontSize: 13, fontWeight: '700', color: colors.primary },
  actions: { paddingHorizontal: space.sm, gap: 2 },
  action: { alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, minWidth: 64 },
  actionActive: { backgroundColor: colors.goldSoft },
  actionText: { fontSize: 11.5, color: colors.ink, fontWeight: '500' },
  trRow: { flexDirection: 'row', gap: space.md, alignItems: 'center', backgroundColor: colors.surface, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  swatch: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.border },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 48, height: 44, borderRadius: radius.sm, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  cellAvail: { borderColor: colors.primary, borderWidth: 1.5 },
  cellCurrent: { backgroundColor: colors.primary },
  cellText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  bookGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bookCell: { width: '48%', paddingVertical: 11, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  bookText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 },
  searchInput: { flex: 1, height: 46, fontSize: 15, color: colors.ink },
  hit: { backgroundColor: colors.surface, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 4 },
  hitRef: { fontSize: 13, fontWeight: '700', color: colors.primary },
  noteInput: { minHeight: 140, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
});
