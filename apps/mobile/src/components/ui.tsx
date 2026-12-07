import { formatRef, type VerseRef } from '@berea/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, MAX_WIDTH, radius, shadow, space } from '@/theme';
import { Icon, type IconName } from './Icon';

export function Screen({
  children,
  contentStyle,
  ...props
}: ScrollViewProps & { children: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.screenContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      {...props}>
      <View style={styles.inner}>{children}</View>
    </ScrollView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && styles.pressed]} accessibilityRole="button">
        {children}
      </Pressable>
    );
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {children}
      </Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  tone = 'default',
  icon,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tone?: 'default' | 'gold' | 'soft';
  icon?: IconName;
}) {
  const bg = active ? colors.primary : tone === 'gold' ? colors.goldSoft : tone === 'soft' ? colors.skySoft : colors.surface;
  const fg = active ? colors.surface : tone === 'gold' ? '#8A6420' : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [styles.chip, { backgroundColor: bg, borderColor: active ? colors.primary : colors.border }, pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={13} color={fg} />}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = BUTTON_VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, { backgroundColor: v.bg, borderColor: v.border }, disabled && { opacity: 0.5 }, pressed && styles.pressed, style]}>
      {icon && <Icon name={icon} size={18} color={v.fg} />}
      <Text style={[styles.buttonText, { color: v.fg }]}>{label}</Text>
    </Pressable>
  );
}

const BUTTON_VARIANTS = {
  primary: { bg: colors.primary, fg: colors.surface, border: colors.primary },
  secondary: { bg: colors.surface, fg: colors.primary, border: colors.border },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.surface, fg: colors.danger, border: '#F0C9C5' },
};

export function RefChip({ r, onPress }: { r: VerseRef; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress ?? (() => openRef(r))}
      accessibilityRole="link"
      accessibilityLabel={`Ouvrir ${formatRef(r)}`}
      style={({ pressed }) => [styles.refChip, pressed && styles.pressed]}>
      <Icon name="bible" size={13} color={colors.primary} />
      <Text style={styles.refChipText}>{formatRef(r)}</Text>
    </Pressable>
  );
}

export function openRef(r: VerseRef) {
  router.push({ pathname: '/bible', params: { book: r.bookId, chapter: String(r.chapter), verse: String(r.verse) } });
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={26} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text && <Text style={styles.emptyText}>{text}</Text>}
      {action}
    </View>
  );
}

export function Notice({ children, tone = 'info', style }: { children: ReactNode; tone?: 'info' | 'gold'; style?: StyleProp<ViewStyle> }) {
  const gold = tone === 'gold';
  return (
    <View style={[styles.notice, gold && { backgroundColor: colors.goldSoft, borderColor: '#EED9AE' }, style]}>
      <Icon name="info" size={15} color={gold ? '#8A6420' : colors.primary} />
      <Text style={[styles.noticeText, gold && { color: '#6E521C' }]}>{children}</Text>
    </View>
  );
}

export const T = {
  h1: { fontSize: 24, fontWeight: '800', color: colors.ink } as TextStyle,
  h2: { fontSize: 19, fontWeight: '700', color: colors.ink } as TextStyle,
  h3: { fontSize: 16, fontWeight: '700', color: colors.ink } as TextStyle,
  body: { fontSize: 15, lineHeight: 22, color: colors.ink } as TextStyle,
  small: { fontSize: 13, lineHeight: 18, color: colors.inkSoft } as TextStyle,
  caption: { fontSize: 12, color: colors.muted } as TextStyle,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: space.lg, paddingBottom: space.xxl * 2 },
  inner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', gap: space.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  pressed: { opacity: 0.75 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  sectionAction: { fontSize: 14, fontWeight: '600', color: colors.primary },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.inkSoft },
  segmentTextActive: { color: colors.surface },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  buttonText: { fontSize: 15, fontWeight: '700' },
  refChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  refChipText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  empty: { alignItems: 'center', paddingVertical: space.xxl, gap: space.sm },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  emptyText: { fontSize: 14, color: colors.inkSoft, textAlign: 'center', maxWidth: 320, lineHeight: 20 },
  notice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
  },
  noticeText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: colors.inkSoft },
});
