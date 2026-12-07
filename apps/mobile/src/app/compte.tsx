import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Chip, Notice, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { ApiRequestError } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useSync } from '@/lib/sync';
import { useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

export default function AccountScreen() {
  const { state } = useStore();
  const actions = useActions();
  const session = useSession();
  const [name, setName] = useState(state.settings.displayName);
  const saved = name.trim() === state.settings.displayName;
  const shownName = session.user?.displayName || state.settings.displayName || 'Invité';

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Mon compte" left="back" />
      <Screen>
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Icon name="user" size={36} color={colors.navy} />
          </View>
          <Text style={T.h2}>{shownName}</Text>
          {session.user ? <Text style={T.small}>{session.user.email}</Text> : null}
          <Chip label={session.user ? 'Membre gratuit · connecté' : 'Non connecté'} tone="soft" />
        </View>

        <SectionTitle>Connexion</SectionTitle>
        {!session.enabled ? (
          <Card style={{ gap: space.sm }}>
            <Text style={T.body}>
              Mode hors ligne : aucune API configurée. Vos données restent sur cet appareil. Définissez EXPO_PUBLIC_BEREA_API_URL pour activer les comptes.
            </Text>
          </Card>
        ) : session.user ? (
          <Card style={{ gap: space.sm }}>
            <Text style={T.body}>
              Votre journal, vos méditations et vos conversations avec l’assistant sont enregistrés sur votre compte et restent privés.
            </Text>
            <SyncPanel />
            <Button variant="secondary" icon="log-out" label="Se déconnecter" onPress={() => session.logout()} />
            <Button variant="ghost" label="Déconnecter tous mes appareils" onPress={() => session.logout(true)} />
          </Card>
        ) : (
          <AuthForm />
        )}

        <SectionTitle>Profil sur cet appareil</SectionTitle>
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
        <Button variant="secondary" icon="settings" label="Paramètres et données" onPress={() => router.push('/parametres')} />
      </Screen>
    </View>
  );
}

function SyncPanel() {
  const sync = useSync();
  const label =
    sync.status === 'syncing'
      ? 'Synchronisation…'
      : sync.lastSyncAt
        ? `Dernière synchronisation : ${timeAgo(sync.lastSyncAt).toLowerCase()}`
        : 'Jamais synchronisé';
  return (
    <View style={styles.sync}>
      <View style={styles.line}>
        <Text style={T.body}>{label}</Text>
        {sync.pendingCount > 0 && sync.status !== 'syncing' ? <Chip label={`${sync.pendingCount} en attente`} tone="soft" /> : null}
      </View>
      {sync.error ? <Notice tone="gold">{sync.error}</Notice> : null}
      <Button variant="secondary" icon="refresh-cw" label="Synchroniser maintenant" disabled={sync.status === 'syncing'} onPress={() => void sync.syncNow()} />
    </View>
  );
}

function AuthForm() {
  const session = useSession();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await session.login(email.trim(), password);
      else await session.register(email.trim(), password, displayName.trim());
    } catch (e) {
      if (e instanceof ApiRequestError) {
        const details = Array.isArray(e.details) ? (e.details as { message: string }[]).map((d) => d.message).join(' ') : '';
        setError(`${e.message}${details ? ` ${details}` : ''}`);
      } else setError('Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: space.md }}>
      <Segmented
        options={[
          { id: 'login', label: 'Se connecter' },
          { id: 'register', label: 'Créer un compte' },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError(null);
        }}
      />
      {mode === 'register' && (
        <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Nom d’affichage (facultatif)" placeholderTextColor={colors.muted} style={styles.input} maxLength={40} />
      )}
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Adresse e-mail"
        placeholderTextColor={colors.muted}
        style={styles.input}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        accessibilityLabel="Adresse e-mail"
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder={mode === 'register' ? 'Mot de passe (10 caractères minimum)' : 'Mot de passe'}
        placeholderTextColor={colors.muted}
        style={styles.input}
        secureTextEntry
        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        accessibilityLabel="Mot de passe"
      />
      {error && <Notice tone="gold">{error}</Notice>}
      <Button label={busy ? 'Patientez…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'} icon="log-in" disabled={busy || !email || !password} onPress={submit} />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 46, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, fontSize: 15, color: colors.ink },
  sync: { gap: space.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm },
});
