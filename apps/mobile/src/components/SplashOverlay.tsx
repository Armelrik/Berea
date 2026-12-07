import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';
import { Art } from './Art';
import { LogoMark } from './Logo';

/** Écran d'ouverture BEREA (maquette 1), affiché brièvement au lancement. */
export function SplashOverlay({ ready }: { ready: boolean }) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => setDone(true));
    }, 1100);
    return () => clearTimeout(t);
  }, [ready, opacity]);

  if (done) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity }]} pointerEvents="none">
      <View style={StyleSheet.absoluteFill}>
        <Art variant="sunrise" />
      </View>
      <View style={styles.veil} />
      <View style={styles.content}>
        <LogoMark size={110} />
        <Text style={styles.word}>BEREA</Text>
        <Text style={styles.tagline}>Lire · Examiner · Comprendre · Vivre</Text>
        <Text style={styles.ref}>Actes 17:11</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.navy, zIndex: 100 },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,40,80,0.35)' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 },
  word: { color: colors.surface, fontSize: 52, fontWeight: '800', letterSpacing: 3, marginTop: 8 },
  tagline: { color: colors.skySoft, fontSize: 16, marginTop: 6 },
  ref: { color: colors.surface, fontSize: 17, fontWeight: '600', marginTop: 28 },
});
