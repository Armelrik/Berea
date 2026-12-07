import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MAX_WIDTH } from '@/theme';
import { useDrawer } from './Drawer';
import { Icon, type IconName } from './Icon';
import { LogoLockup } from './Logo';

export function TopBar({
  title,
  left = 'menu',
  right,
  logo,
  children,
}: {
  title?: string;
  left?: 'menu' | 'back' | 'none';
  right?: ReactNode;
  logo?: boolean;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const drawer = useDrawer();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <View style={styles.row}>
        <View style={styles.side}>
          {left === 'menu' && <BarButton icon="menu" label="Ouvrir le menu" onPress={drawer.open} />}
          {left === 'back' && (
            <BarButton icon="arrow-left" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          )}
        </View>
        <View style={styles.center}>
          {logo ? <LogoLockup size={24} /> : <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>}
        </View>
        <View style={[styles.side, styles.right]}>{right}</View>
      </View>
      {children}
    </View>
  );
}

export function BarButton({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress: () => void; badge?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={22} color={colors.surface} />
      {badge && <View style={styles.badge} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.navy, paddingHorizontal: 8, paddingBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  side: { width: 88, flexDirection: 'row', alignItems: 'center' },
  right: { justifyContent: 'flex-end' },
  center: { flex: 1, alignItems: 'center' },
  title: { color: colors.surface, fontSize: 18, fontWeight: '700' },
  btn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D' },
});
