import { router, usePathname, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { colors } from '@/theme';
import { Icon, type IconName } from './Icon';
import { LogoMark } from './Logo';

interface DrawerCtx {
  open: () => void;
  close: () => void;
}
const Ctx = createContext<DrawerCtx>({ open: () => {}, close: () => {} });
export const useDrawer = () => useContext(Ctx);

type Item = { label: string; icon: IconName; href: Href; match: string; children?: { label: string; href: Href }[] };

/** Arborescence complète (cahier des charges §4.4) — la barre inférieure n'en expose qu'une partie. */
const ITEMS: Item[] = [
  { label: 'Accueil', icon: 'home', href: '/', match: '/' },
  { label: 'Bible', icon: 'bible', href: '/bible', match: '/bible' },
  { label: 'Méditation', icon: 'meditation', href: '/meditation', match: '/meditation' },
  { label: 'Assistant IA', icon: 'assistant', href: '/assistant', match: '/assistant' },
  { label: 'Études doctrinales', icon: 'studies', href: '/etudes', match: '/etudes' },
  {
    label: 'Communauté',
    icon: 'community',
    href: '/communaute',
    match: '/communaute',
    children: [
      { label: 'Témoignages', href: { pathname: '/communaute', params: { onglet: 'temoignage' } } },
      { label: 'Dialogue Bible & Coran', href: { pathname: '/communaute', params: { onglet: 'temoignage', filtre: 'bible-coran' } } },
      { label: 'Discussions', href: { pathname: '/communaute', params: { onglet: 'discussion' } } },
      { label: 'Questions / réponses', href: { pathname: '/communaute', params: { onglet: 'question' } } },
    ],
  },
  { label: 'Journal personnel', icon: 'journal', href: '/journal', match: '/journal' },
  { label: 'Plans de lecture', icon: 'calendar', href: '/plans', match: '/plans' },
  { label: 'Mémorisation', icon: 'target', href: '/memorisation', match: '/memorisation' },
  { label: 'Progression', icon: 'bar-chart-2', href: '/progression', match: '/progression' },
  { label: 'Paramètres', icon: 'settings', href: '/parametres', match: '/parametres' },
];

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [anim] = useState(() => new Animated.Value(0));

  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => {
    Animated.timing(anim, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => setVisible(false));
  }, [anim]);

  useEffect(() => {
    if (visible) Animated.timing(anim, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [visible, anim]);

  const value = useMemo(() => ({ open, close }), [open, close]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {visible && <DrawerPanel anim={anim} close={close} />}
    </Ctx.Provider>
  );
}

function DrawerPanel({ anim, close }: { anim: Animated.Value; close: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { state } = useStore();
  const [expanded, setExpanded] = useState(pathname.startsWith('/communaute'));
  const panelWidth = Math.min(320, width * 0.84);

  const go = (href: Href) => {
    close();
    router.navigate(href);
  };

  const isActive = (m: string) => (m === '/' ? pathname === '/' : pathname.startsWith(m));
  const name = state.settings.displayName.trim() || 'Mon compte';

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]} accessibilityViewIsModal>
      <Animated.View style={[styles.backdrop, { opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fermer le menu" />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          { width: panelWidth, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 },
          { transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] }) }] },
        ]}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <LogoMark size={34} />
            <Text style={styles.brandText}>BEREA</Text>
          </View>
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer le menu" style={styles.close}>
            <Icon name="x" size={20} color={colors.surface} />
          </Pressable>
        </View>
        <Text style={styles.tagline}>Lire · Examiner · Comprendre · Vivre</Text>

        <Pressable style={styles.account} onPress={() => go('/compte')} accessibilityRole="button">
          <View style={styles.avatar}>
            <Icon name="user" size={22} color={colors.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.accountName}>{name}</Text>
            <Text style={styles.accountSub}>Voir mon profil</Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.skySoft} />
        </Pressable>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
          {ITEMS.map((item) => {
            const active = isActive(item.match);
            return (
              <View key={item.label}>
                <Pressable
                  onPress={() => (item.children ? setExpanded((e) => !e) : go(item.href))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, expanded: item.children ? expanded : undefined }}
                  style={({ pressed }) => [styles.item, active && styles.itemActive, pressed && { opacity: 0.7 }]}>
                  <Icon name={item.icon} size={20} color={colors.surface} />
                  <Text style={styles.itemText}>{item.label}</Text>
                  {item.children && <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.skySoft} />}
                </Pressable>
                {item.children && expanded && (
                  <View style={styles.sub}>
                    <Pressable onPress={() => go(item.href)} style={styles.subItem}>
                      <Text style={styles.subText}>Tout voir</Text>
                    </Pressable>
                    {item.children.map((c) => (
                      <Pressable key={c.label} onPress={() => go(c.href)} style={styles.subItem}>
                        <Text style={styles.subText}>{c.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
        <Text style={styles.footer}>« La technologie accompagne la recherche. Les Écritures demeurent au centre. »</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(7, 28, 58, 0.55)' },
  panel: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.navy, paddingHorizontal: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandText: { color: colors.surface, fontSize: 24, fontWeight: '800', letterSpacing: 1 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  tagline: { color: colors.sky, fontSize: 12, marginTop: 4, marginBottom: 14 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.12)', marginBottom: 8 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  accountName: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  accountSub: { color: colors.skySoft, fontSize: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, minHeight: 46 },
  itemActive: { backgroundColor: colors.primary },
  itemText: { color: colors.surface, fontSize: 15, flex: 1, fontWeight: '500' },
  sub: { marginLeft: 46, marginBottom: 4 },
  subItem: { paddingVertical: 9 },
  subText: { color: colors.skySoft, fontSize: 14 },
  footer: { color: 'rgba(207,231,251,0.7)', fontSize: 11, fontStyle: 'italic', lineHeight: 15, paddingTop: 8 },
});
