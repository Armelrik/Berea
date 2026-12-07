import type { ArtVariant } from '@berea/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow } from '@/theme';
import { Art } from './Art';
import { Icon, type IconName } from './Icon';

/** Grande tuile verticale illustrée (cahier des charges §4.2–4.3). */
export function ModuleTile({
  title,
  description,
  icon,
  art,
  onPress,
}: {
  title: string;
  description: string;
  icon: IconName;
  art: ArtVariant;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 }]}>
      <View style={styles.art}>
        <Art variant={art} />
      </View>
      <LinearGradient
        colors={['rgba(11,40,80,0)', 'rgba(16,62,120,0.88)', '#0F4886']}
        locations={[0.2, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <Icon name={icon} size={30} color={colors.surface} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc} numberOfLines={4}>
          {description}
        </Text>
        <View style={styles.go}>
          <Icon name="chevron-right" size={16} color={colors.surface} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 230,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.navy,
    borderWidth: 1,
    borderColor: 'rgba(140,203,250,0.45)',
    ...shadow,
  },
  art: { position: 'absolute', top: 0, left: 0, right: 0, height: '58%' },
  content: { flex: 1, justifyContent: 'flex-end', padding: 14, paddingBottom: 14, gap: 4 },
  title: { color: colors.surface, fontSize: 19, fontWeight: '800', marginTop: 4 },
  desc: { color: '#E1EEFB', fontSize: 13, lineHeight: 18, paddingRight: 26 },
  go: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
