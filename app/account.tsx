import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, TextInput, View, type TextInputProps } from 'react-native';

import { exportBackup, importBackup, parseBackup } from '@/db/backup';
import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function AccountScreen() {
  const { t, retry } = useApp();
  const auth = useAuth();
  const [mode, setMode] = useState<'email' | 'username'>('email');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function syncNow() {
    const backup = await exportBackup();
    const userId = auth.session?.user.id;
    if (!userId) return;
    const { error } = await supabase().from('user_snapshots').upsert({ user_id: userId, payload: backup, updated_at: new Date().toISOString() });
    setMessage(error ? error.message : t('exported'));
  }

  async function pullNow() {
    const userId = auth.session?.user.id;
    if (!userId) return;
    const { data, error } = await supabase().from('user_snapshots').select('payload').eq('user_id', userId).maybeSingle();
    if (error || !data?.payload) {
      setMessage(error?.message ?? t('noResults'));
      return;
    }
    const backup = parseBackup(data.payload);
    if (!backup) {
      setMessage(t('importInvalid'));
      return;
    }
    Alert.alert(t('backup'), t('importConfirm'), [
      { text: t('close'), style: 'cancel' },
      { text: t('importData'), style: 'destructive', onPress: () => { void importBackup(backup).then(() => { retry(); setMessage(t('importDone')); }); } },
    ]);
  }

  return (
    <>
      <Stack.Title large>{t('account')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('profile')} title={t('account')} detail={auth.email ?? t('guest')} />
        {auth.session ? (
          <>
            <Button label={t('syncUp')} onPress={() => void syncNow()} />
            <Button label={t('syncDown')} variant="secondary" onPress={() => void pullNow()} />
            <Button label={t('signOut')} variant="secondary" onPress={() => void auth.signOut()} />
            <Button label={t('deleteAccount')} variant="secondary" onPress={() => void auth.deleteAccount().then((error) => setMessage(error))} />
          </>
        ) : (
          <>
            {mode === 'email' ? (
              <IconField icon="✉" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder={t('email')} />
            ) : (
              <IconField icon="@" value={username} onChangeText={setUsername} autoCapitalize="none" placeholder={t('username')} />
            )}
            <IconField icon="●" value={password} onChangeText={setPassword} secureTextEntry placeholder={t('password')} />
            <Button
              label={t('signIn')}
              onPress={() => {
                const run = mode === 'email' ? auth.signIn(email, password) : auth.signInUsername(username, password);
                void run.then((error) => setMessage(error));
              }}
            />
            <Button label={t('guest')} variant="plain" onPress={() => router.back()} />
            <Button
              label={t('signUp')}
              variant="secondary"
              onPress={() => void auth.signUp(email, password, username).then((error) => setMessage(error ?? t('verifyEmail')))}
            />
            <Button label={t('forgotPassword')} variant="secondary" onPress={() => void auth.resetPassword(email).then((error) => setMessage(error ?? t('resetSent')))} />
            <Button label={mode === 'email' ? t('useUsername') : t('useEmail')} variant="secondary" onPress={() => setMode(mode === 'email' ? 'username' : 'email')} />
          </>
        )}
        {message ? <AppText variant="footnote" tone="secondary">{message}</AppText> : null}
      </ScrollView>
    </>
  );
}

function IconField({ icon, ...props }: TextInputProps & { icon: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 14, minHeight: 52, borderWidth: 1, borderColor: colors.separator }}>
      <AppText variant="body" tone="accent">{icon}</AppText>
      <TextInput {...props} placeholderTextColor={colors.textTertiary} style={{ flex: 1, color: colors.textPrimary, fontSize: 17, height: 44 }} />
    </View>
  );
}
