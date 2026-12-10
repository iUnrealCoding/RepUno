import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, TextInput, View, type TextInputProps } from 'react-native';

import { exportBackup, importBackup, parseBackup } from '@/db/backup';
import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PhotoCard, photos } from '@/ui/photo';
import { PressableScale } from '@/ui/pressable';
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
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <PhotoCard source={photos.coach} height={280}>
          <AppText variant="kicker">UnoRep</AppText>
          <AppText variant="title1">{t('account')}</AppText>
          <AppText variant="footnote">{auth.email ?? t('guest')}</AppText>
        </PhotoCard>
        {auth.session ? (
          <Glass style={{ gap: 4 }}>
            <AppText variant="headline">{auth.email}</AppText>
            <Button label={t('syncUp')} onPress={() => void syncNow()} />
            <TextLink label={t('syncDown')} onPress={() => void pullNow()} />
            <TextLink label={t('signOut')} onPress={() => void auth.signOut()} />
            <TextLink label={t('deleteAccount')} onPress={() => void auth.deleteAccount().then((error) => setMessage(error))} />
          </Glass>
        ) : (
          <View style={{ gap: space.md }}>
            {mode === 'email' ? (
              <Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder={t('email')} />
            ) : (
              <Field value={username} onChangeText={setUsername} autoCapitalize="none" placeholder={t('username')} />
            )}
            <Field value={password} onChangeText={setPassword} secureTextEntry placeholder={t('password')} />
            <Button
              label={t('signIn')}
              onPress={() => {
                const run = mode === 'email' ? auth.signIn(email, password) : auth.signInUsername(username, password);
                void run.then((error) => setMessage(error));
              }}
            />
            <TextLink label={t('signUp')} onPress={() => void auth.signUp(email, password, username).then((error) => setMessage(error ?? t('verifyEmail')))} />
            <TextLink label={t('forgotPassword')} onPress={() => void auth.resetPassword(email).then((error) => setMessage(error ?? t('resetSent')))} />
            <TextLink label={mode === 'email' ? t('useUsername') : t('useEmail')} onPress={() => setMode(mode === 'email' ? 'username' : 'email')} />
            <TextLink label={t('guest')} onPress={() => router.back()} />
          </View>
        )}
        {message ? <AppText variant="footnote" tone="secondary">{message}</AppText> : null}
      </ScrollView>
    </>
  );
}

function Field(props: TextInputProps) {
  return (
    <TextInput
      {...props}
      placeholderTextColor={colors.textTertiary}
      style={{ color: colors.textPrimary, fontSize: 17, minHeight: 52, borderRadius: 16, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.06)' }}
    />
  );
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      <AppText variant="body" tone="secondary" style={{ textAlign: 'center' }}>{label}</AppText>
    </PressableScale>
  );
}
