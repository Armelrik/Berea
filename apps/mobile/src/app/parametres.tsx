import { Share, StyleSheet, Switch, Text, View } from 'react-native';

import { TopBar } from '@/components/TopBar';
import { Button, Card, Chip, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { confirmDelete } from '@/lib/confirm';
import { useActions, useStore } from '@/lib/store';
import { colors, fonts, space } from '@/theme';

const SCALES = [0.9, 1, 1.15, 1.3];
const LINES = [1.4, 1.6, 1.8];

export default function SettingsScreen() {
  const { state } = useStore();
  const actions = useActions();
  const s = state.settings;

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Paramètres" left="back" />
      <Screen>
        <SectionTitle>Confort de lecture</SectionTitle>
        <Card style={{ gap: space.md }}>
          <Text style={T.h3}>Taille du texte</Text>
          <View style={styles.row}>
            {SCALES.map((x) => (
              <Chip key={x} label={`${Math.round(x * 100)} %`} active={Math.abs(s.fontScale - x) < 0.01} onPress={() => actions.updateSettings({ fontScale: x })} />
            ))}
          </View>
          <Text style={T.h3}>Interligne</Text>
          <View style={styles.row}>
            {LINES.map((x) => (
              <Chip key={x} label={x === 1.4 ? 'Serré' : x === 1.6 ? 'Normal' : 'Aéré'} active={s.lineHeight === x} onPress={() => actions.updateSettings({ lineHeight: x })} />
            ))}
          </View>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18 * s.fontScale, lineHeight: 18 * s.fontScale * s.lineHeight, color: colors.ink }}>
            « Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier. »
          </Text>
          <Text style={T.caption}>Le thème sombre est prévu dans le design system (phase UX/UI).</Text>
        </Card>

        <SectionTitle>Accompagnement</SectionTitle>
        <Card style={{ gap: space.md }}>
          <ToggleRow
            label="Suggestions de l’assistant pendant la méditation"
            hint="Toujours présentées comme des suggestions, jamais comme des instructions."
            value={s.aiAssistInMeditation}
            onChange={(v) => actions.updateSettings({ aiAssistInMeditation: v })}
          />
          <ToggleRow
            label="Rappels de lecture"
            hint="Doux et désactivables à tout moment — aucune notification culpabilisante."
            value={s.reminders}
            onChange={(v) => actions.updateSettings({ reminders: v })}
          />
        </Card>

        <SectionTitle>Confidentialité et données</SectionTitle>
        <Notice>
          Dans ce prototype, toutes vos données restent sur cet appareil. Aucune information sur vos convictions n’est demandée. Vos contenus privés ne servent jamais à entraîner un modèle sans consentement explicite.
        </Notice>
        <Button
          variant="secondary"
          icon="download"
          label="Exporter mes données"
          onPress={() => {
            const { journal, meditations, conversations, notes, highlights, bookmarks, memorization, myPosts } = state;
            Share.share({ title: 'Export BEREA', message: JSON.stringify({ exportedAt: new Date().toISOString(), journal, meditations, conversations, notes, highlights, bookmarks, memorization, myPosts }, null, 2) });
          }}
        />
        <Button variant="danger" icon="trash-2" label="Effacer toutes mes données" onPress={() => confirmDelete(actions.resetAll, 'Journal, méditations, conversations, notes et réglages seront effacés de cet appareil.')} />
        <Text style={[T.caption, { textAlign: 'center' }]}>BEREA · prototype mobile v0.1</Text>
      </Screen>
    </View>
  );
}

function ToggleRow({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={T.h3}>{label}</Text>
        <Text style={T.small}>{hint}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
