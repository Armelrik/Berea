import { formatRef, getBook, getPlan, verseOfTheDay, type ArtVariant } from '@berea/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Art } from '@/components/Art';
import { useDrawer } from '@/components/Drawer';
import { PassageText } from '@/components/PassageText';
import { Icon, type IconName } from '@/components/Icon';
import { LogoLockup } from '@/components/Logo';
import { ModuleTile } from '@/components/ModuleTile';
import { BarButton } from '@/components/TopBar';
import { Card, openRef } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, fonts, MAX_WIDTH, radius, space } from '@/theme';

const MODULES: { title: string; description: string; icon: IconName; art: ArtVariant; href: Href }[] = [
  { title: 'Bible', description: 'Lire, rechercher et explorer les Écritures.', icon: 'bible', art: 'book', href: '/bible' },
  { title: 'Méditation', description: 'Réfléchir, comprendre et appliquer la Parole à ma vie.', icon: 'meditation', art: 'path', href: '/meditation' },
  { title: 'Assistant IA', description: 'Poser mes questions, obtenir des explications et approfondir un sujet biblique.', icon: 'assistant', art: 'network', href: '/assistant' },
  { title: 'Études doctrinales', description: 'Analyser les grandes questions de la foi avec rigueur et contextes.', icon: 'studies', art: 'columns', href: '/etudes' },
  { title: 'Communauté', description: 'Témoignages, partages et dialogues (dont Bible & Coran) dans un esprit de respect et de vérité.', icon: 'community', art: 'people', href: '/communaute' },
  { title: 'Journal', description: 'Mes notes, prières, réflexions et cheminement spirituel.', icon: 'journal', art: 'desk', href: '/journal' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawer = useDrawer();
  const { state } = useStore();

  const contentWidth = Math.min(width, MAX_WIDTH) - space.lg * 2;
  // Deux colonnes sur smartphone, trois seulement si la largeur le permet (§4.3).
  const cols = contentWidth >= 560 ? 3 : 2;
  const rows = Array.from({ length: Math.ceil(MODULES.length / cols) }, (_, i) => MODULES.slice(i * cols, i * cols + cols));
  const wide = contentWidth >= 520;

  const vod = verseOfTheDay();
  const plan = getPlan(state.activePlan)!;
  const done = state.planProgress[plan.id] ?? [];
  const pct = Math.round((done.length / plan.days.length) * 100);
  const nextDay = plan.days.find((d) => !done.includes(d.day)) ?? plan.days[plan.days.length - 1];
  const first = nextDay.readings[0];
  const readingLabel = nextDay.readings
    .map((r, i) => (i === 0 ? `${getBook(r.bookId)?.name} ${r.chapter}` : String(r.chapter)))
    .join(', ');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      {/* En-tête illustré */}
      <View style={[styles.hero, { paddingTop: insets.top + 6 }]}>
        <View style={StyleSheet.absoluteFill}>
          <Art variant="sunrise" />
        </View>
        <LinearGradient colors={['rgba(11,40,80,0.92)', 'rgba(11,40,80,0.55)', 'rgba(234,244,253,0)']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <View style={styles.heroInner}>
          <View style={styles.heroBar}>
            <BarButton icon="menu" label="Ouvrir le menu" onPress={drawer.open} />
            <LogoLockup size={28} tagline />
            <View style={{ flexDirection: 'row' }}>
              <BarButton icon="bell" label="Notifications" onPress={() => router.push('/parametres')} badge />
              <BarButton icon="user" label="Mon compte" onPress={() => router.push('/compte')} />
            </View>
          </View>
          <Text style={styles.welcome}>
            Bienvenue sur <Text style={{ color: colors.sky }}>BEREA</Text>
          </Text>
          <Text style={styles.welcomeSub}>Votre compagnon d’étude biblique et de méditation, enrichi par l’IA.</Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* Verset du jour + lecture du jour */}
        <Card style={[styles.dayCard, wide && { flexDirection: 'row' }]}>
          <Pressable style={styles.dayCol} onPress={() => openRef(vod)} accessibilityRole="button">
            <View style={styles.dayHead}>
              <Icon name="bible" size={20} color={colors.primary} />
              <Text style={styles.dayTitle}>Verset du jour</Text>
            </View>
            <PassageText r={vod} style={styles.verse} quoted />
            <View style={styles.refPill}>
              <Text style={styles.refPillText}>{formatRef(vod)} (LSG)</Text>
            </View>
          </Pressable>
          <View style={wide ? styles.vDivider : styles.hDivider} />
          <View style={styles.dayCol}>
            <View style={styles.dayHead}>
              <Icon name="target" size={20} color={colors.primary} />
              <Text style={styles.dayTitle}>Ma lecture du jour</Text>
            </View>
            <Text style={styles.readingTitle}>{readingLabel}</Text>
            <Text style={styles.readingSub}>
              {plan.title} · jour {nextDay.day}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.readBtn, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/bible', params: { book: first.bookId, chapter: String(first.chapter) } })}>
              <Icon name="bible" size={18} color={colors.surface} />
              <Text style={styles.readBtnText}>Lire maintenant</Text>
              <Icon name="chevron-right" size={16} color={colors.surface} />
            </Pressable>
          </View>
        </Card>

        {/* Tuiles des modules */}
        <View style={{ gap: space.md }}>
          {rows.map((row, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
              {row.map((m) => (
                <ModuleTile key={m.title} {...m} onPress={() => router.push(m.href)} />
              ))}
              {row.length < cols && Array.from({ length: cols - row.length }, (_, k) => <View key={k} style={{ flex: 1 }} />)}
            </View>
          ))}
        </View>

        {/* Plan de lecture */}
        <Card onPress={() => router.push('/plans')} style={styles.planCard}>
          <Icon name="bible" size={28} color={colors.primary} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.planTitle}>Mon plan de lecture</Text>
            <Text style={styles.planSub}>{plan.title}</Text>
            <View style={styles.progressRow}>
              <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
                <LinearGradient colors={[colors.primaryDark, '#2E8BD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${pct}%` }]} />
              </View>
              <Text style={styles.pct}>{pct} %</Text>
            </View>
          </View>
          <Icon name="chevron-right" size={22} color={colors.ink} />
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: 70 },
  heroInner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 8 },
  heroBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  welcome: { color: colors.surface, fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', marginTop: 18, paddingHorizontal: 12 },
  welcomeSub: { color: '#E6F0FB', fontSize: 15, lineHeight: 21, marginTop: 6, paddingHorizontal: 12, maxWidth: 340 },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.lg, marginTop: -54, gap: space.lg },
  dayCard: { padding: space.lg, gap: space.md },
  dayCol: { flex: 1, gap: 8 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  verse: { fontFamily: fonts.serif, fontStyle: 'italic', fontSize: 16, lineHeight: 23, color: colors.ink, textAlign: 'center' },
  refPill: { alignSelf: 'center', backgroundColor: colors.background, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 5, borderWidth: 1, borderColor: colors.border },
  refPillText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  vDivider: { width: 1, backgroundColor: colors.border, marginHorizontal: space.sm },
  hDivider: { height: 1, backgroundColor: colors.border },
  readingTitle: { fontSize: 22, fontWeight: '800', color: colors.ink },
  readingSub: { fontSize: 14, color: colors.inkSoft },
  readBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    minHeight: 46,
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
  },
  readBtnText: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  planTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  planSub: { fontSize: 14, color: colors.inkSoft },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.skySoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  pct: { fontSize: 14, fontWeight: '600', color: colors.ink, minWidth: 40, textAlign: 'right' },
});
