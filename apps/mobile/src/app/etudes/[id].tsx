import { getStudy, type DoctrinalArgument } from '@berea/shared';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BarButton, TopBar } from '@/components/TopBar';
import { Button, Card, Chip, EmptyState, Notice, RefChip, Screen, T } from '@/components/ui';
import { useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

const NATURE: Record<DoctrinalArgument['nature'], { label: string; tone: 'soft' | 'gold' | 'default' }> = {
  explicite: { label: 'Texte explicite', tone: 'soft' },
  deduction: { label: 'Déduction', tone: 'default' },
  tradition: { label: 'Tradition / histoire', tone: 'gold' },
};

export default function StudyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useStore();
  const actions = useActions();
  const s = getStudy(id);
  if (!s)
    return (
      <View style={{ flex: 1 }}>
        <TopBar title="Étude" left="back" />
        <EmptyState icon="studies" title="Étude introuvable" />
      </View>
    );
  const saved = state.savedStudies.includes(s.id);

  return (
    <View style={{ flex: 1 }}>
      <TopBar
        title="Étude doctrinale"
        left="back"
        right={<BarButton icon={saved ? 'check' : 'bookmark'} label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'} onPress={() => actions.toggleSavedStudy(s.id)} />}
      />
      <Screen>
        <Text style={T.h1}>{s.title}</Text>
        <Card style={{ backgroundColor: colors.goldSoft, borderColor: '#EED9AE' }}>
          <Text style={styles.qLabel}>Question</Text>
          <Text style={[T.body, { fontSize: 16 }]}>{s.question}</Text>
        </Card>

        <Section title="Définitions">
          {s.definitions.map((d) => (
            <Text key={d.term} style={T.body}>
              <Text style={{ fontWeight: '700' }}>{d.term} : </Text>
              {d.definition}
            </Text>
          ))}
        </Section>

        <Section title="Contexte historique et littéraire">
          {s.context.map((c) => (
            <Bullet key={c}>{c}</Bullet>
          ))}
        </Section>

        <Section title="Positions recensées">
          {s.positions.map((p) => (
            <View key={p.tradition} style={styles.position}>
              <Text style={T.h3}>{p.tradition}</Text>
              <Text style={T.small}>{p.summary}</Text>
            </View>
          ))}
        </Section>

        <Section title="Arguments et passages favorables">
          {s.arguments.map((a) => (
            <ArgumentRow key={a.claim} a={a} />
          ))}
        </Section>

        <Section title="Contre-arguments et passages qui nuancent">
          {s.counterArguments.map((a) => (
            <ArgumentRow key={a.claim} a={a} />
          ))}
        </Section>

        {s.externalReferences && (
          <Section title="Autres sources citées">
            {s.externalReferences.map((e) => (
              <View key={e.label} style={styles.position}>
                <Text style={T.h3}>{e.label}</Text>
                <Text style={T.small}>{e.note}</Text>
              </View>
            ))}
          </Section>
        )}

        <Section title="Synthèse">
          <Text style={T.body}>{s.synthesis}</Text>
        </Section>

        <Section title="Questions encore ouvertes">
          {s.openQuestions.map((q) => (
            <Bullet key={q}>{q}</Bullet>
          ))}
        </Section>

        <Button variant="secondary" icon="assistant" label="Approfondir avec l’assistant" onPress={() => router.push({ pathname: '/assistant', params: { q: s.title } })} />
        <Notice>Cette étude ne présente aucune position comme unanimement admise. Contenu de démonstration, à valider éditorialement.</Notice>
      </Screen>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card style={{ gap: space.sm }}>
      <Text style={T.h2} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </Card>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <Text style={{ color: colors.primary, fontSize: 15, lineHeight: 22 }}>•</Text>
      <Text style={[T.body, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

function ArgumentRow({ a }: { a: DoctrinalArgument }) {
  const n = NATURE[a.nature];
  return (
    <View style={styles.argument}>
      <Chip label={n.label} tone={n.tone} />
      <Text style={T.body}>{a.claim}</Text>
      {a.references.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {a.references.map((r, i) => (
            <RefChip key={i} r={r} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  qLabel: { fontSize: 12, fontWeight: '800', color: '#8A6420', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  position: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md, gap: 2, borderWidth: 1, borderColor: colors.border },
  argument: { gap: 6, paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
