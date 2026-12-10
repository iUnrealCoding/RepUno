import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, TextInput } from 'react-native';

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
        <Stack.Title large>{t('trainer')}</Stack.Title>
        <AppText variant="body" style={{ padding: space.md }}>{t('trainerDenied')}</AppText>
      </>
    );
  }

  return (
    <>
      <Stack.Title large>{t('trainer')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <HeroBanner kicker={t('trainer')} title={t('assignProgram')} detail={t('noClients')} />
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
        <Glass style={{ gap: space.sm }}>
          <TextInput value={clientId} onChangeText={setClientId} placeholder={t('clientId')} placeholderTextColor={colors.textTertiary} autoCapitalize="none" style={field} />
          <TextInput value={note} onChangeText={setNote} placeholder={t('programNotes')} placeholderTextColor={colors.textTertiary} style={field} />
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
        {clients.length === 0 ? <AppText variant="body" tone="secondary">{t('noClients')}</AppText> : null}
        {clients.map((client) => (
          <Glass key={client.client_id}>
            <AppText variant="body">{client.client_id}</AppText>
          </Glass>
        ))}
      </ScrollView>
    </>
  );
}

const field = { color: colors.textPrimary, fontSize: 17, minHeight: 44 };
