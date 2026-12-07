import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/** Monogramme « B » de BEREA, avec étincelle (examen éclairé). */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo BEREA">
      <Defs>
        <LinearGradient id="bereaB" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7B5CF0" />
          <Stop offset="0.5" stopColor="#3F7FE8" />
          <Stop offset="1" stopColor="#45D3F0" />
        </LinearGradient>
      </Defs>
      <Path
        fillRule="evenodd"
        fill="url(#bereaB)"
        d="M28 8 H66 C86 8 94 20 91 33 C89 42 83 47 76 49 C87 52 93 61 90 73 C87 86 75 92 58 92 H8 Z
           M40 24 L35 42 H60 C68 42 73 38 74 33 C75 28 71 24 64 24 Z
           M31 57 L26 76 H55 C63 76 68 72 69 66 C70 60 66 57 59 57 Z"
      />
      <Path
        fill="#FFFFFF"
        d="M50 33 C51.5 41 53 43 60 44.5 C53 46 51.5 48 50 56 C48.5 48 47 46 40 44.5 C47 43 48.5 41 50 33 Z"
        transform="translate(-2 4) scale(0.95)"
      />
    </Svg>
  );
}

export function LogoLockup({ size = 30, tagline = false }: { size?: number; tagline?: boolean }) {
  return (
    <View style={styles.lockup}>
      <View style={styles.row}>
        <LogoMark size={size * 1.15} />
        <Text style={[styles.word, { fontSize: size * 0.82 }]}>BEREA</Text>
      </View>
      {tagline && <Text style={styles.tagline}>Lire · Examiner · Comprendre · Vivre</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  word: { color: colors.surface, fontWeight: '800', letterSpacing: 1 },
  tagline: { color: colors.skySoft, fontSize: 12, marginTop: 2, letterSpacing: 0.3 },
});
