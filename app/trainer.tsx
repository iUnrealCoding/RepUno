import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, TextInput, View, type TextInputProps } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Client = { client_id: string };

export default function TrainerScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (auth.role !== 'trainer' && auth.role !== 'admin') return;
    void supabase().from('trainer_clients').select('client_id').eq('trainer_id', auth.session?.user.id).then(({ data }) => setClients(data ?? []));
  }, [auth.role, auth.session?.user.id]);

  if (auth.role !== 'trainer' && auth.role !== 'admin' && Platform.OS !== 'web') {
    return (
      <>
        <Stack.Screen options={{ headerLargeTitle: false, title: '' }} />
        <AppText variant="body" style={{ padding: space.md }}>{t('trainerDenied')}</AppText>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerLargeTitle: false, title: '' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('trainer')} title={t('trainer')} detail={t('assignProgram')} />
        {clients.length === 0 ? (
          <Glass style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
            <AppText variant="largeTitle">👥</AppText>
            <AppText variant="title3">{t('noClients')}</AppText>
            <AppText variant="footnote" tone="secondary">{t('programNotes')}</AppText>
          </Glass>
        ) : null}
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
        <Glass style={{ gap: space.sm }}>
          <IconField icon="@" value={clientId} onChangeText={setClientId} placeholder={t('clientId')} autoCapitalize="none" />
          <IconField icon="✎" value={note} onChangeText={setNote} placeholder={t('programNotes')} />
          <Button
            label={t('assignProgram')}
            onPress={() => {
              const trainerId = auth.session?.user.id;
              if (!trainerId || !clientId.trim()) return;
              void supabase().from('assigned_programs').insert({ trainer_id: trainerId, client_id: clientId.trim(), title: 'Program', notes: note }).then(({ error: writeError }) => {
                setError(writeError?.message ?? null);
                setNote('');
              });
            }}
          />
        </Glass>
        {clients.map((client) => (
          <Glass key={client.client_id}>
            <AppText variant="body">{client.client_id}</AppText>
          </Glass>
        ))}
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
