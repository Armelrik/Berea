import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Chip, Notice, Screen, SectionTitle, T } from '@/components/ui';
import { useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

export default function AccountScreen() {
  const { state } = useStore();
  const actions = useActions();
  const [name, setName] = useState(state.settings.displayName);
  const saved = name.trim() === state.settings.displayName;

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Mon compte" left="back" />
      <Screen>
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Icon name="user" size={36} color={colors.navy} />
          </View>
          <Text style={T.h2}>{state.settings.displayName || 'Invité'}</Text>
          <Chip label="Membre gratuit · prototype" tone="soft" />
        </View>

        <SectionTitle>Profil</SectionTitle>
        <Card style={{ gap: space.md }}>
          <Text style={T.h3}>Nom d’affichage</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Votre nom ou pseudonyme" placeholderTextColor={colors.muted} style={styles.input} maxLength={40} />
          <Button label={saved ? 'Enregistré' : 'Enregistrer'} icon="check" disabled={saved} onPress={() => actions.updateSettings({ displayName: name.trim() })} />
          <View style={styles.line}>
            <Text style={T.body}>Langue</Text>
            <Text style={T.small}>Français</Text>
          </View>
          <View style={styles.line}>
            <Text style={T.body}>Fuseau horaire</Text>
            <Text style={T.small}>{Intl.DateTimeFormat().resolvedOptions().timeZone}</Text>
          </View>
        </Card>
        <Notice>
          BEREA ne vous demandera jamais votre confession, votre appartenance religieuse ou vos pratiques. Ces informations ne sont pas nécessaires pour utiliser l’application.
        </Notice>

        <SectionTitle>Connexion</SectionTitle>
        <Card style={{ gap: space.sm }}>
          <Text style={T.body}>
            La création de compte (e-mail, puis Google / Apple) et la synchronisation entre appareils arriveront avec l’API BEREA. En attendant, vos données restent sur cet appareil.
          </Text>
        </Card>
        <Button variant="secondary" icon="settings" label="Paramètres et données" onPress={() => router.push('/parametres')} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm },
});
