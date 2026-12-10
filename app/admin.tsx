import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, TextInput } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Settings = { provider: string; model: string; compat_base_url: string | null };

export default function AdminScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const [settings, setSettings] = useState<Settings>({ provider: 'gemini', model: 'gemini-2.5-flash', compat_base_url: '' });
  const [reports, setReports] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (auth.role !== 'admin') return;
    void supabase().from('ai_settings').select('provider, model, compat_base_url').eq('id', 1).maybeSingle().then(({ data }) => {
      if (data) setSettings({ provider: data.provider, model: data.model, compat_base_url: data.compat_base_url ?? '' });
    });
    void supabase().from('reports').select('id', { count: 'exact', head: true }).then(({ count }) => setReports(count ?? 0));
  }, [auth.role]);

  async function save() {
    const { error } = await supabase().from('ai_settings').update({
      provider: settings.provider,
      model: settings.model,
      compat_base_url: settings.compat_base_url || null,
      updated_at: new Date().toISOString(),
    }).eq('id', 1);
    setMessage(error ? error.message : t('savedOnDevice'));
  }

  if (auth.role !== 'admin') {
    return (
      <>
        <Stack.Title large>{t('admin')}</Stack.Title>
        <AppText variant="body" style={{ padding: space.md }}>{t('adminDenied')}</AppText>
      </>
    );
  }

  return (
    <>
      <Stack.Title large>{t('admin')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('aiSettings')}</AppText>
          <AppText variant="footnote" tone="secondary">{t('aiSettingsNote')}</AppText>
          <TextInput value={settings.provider} onChangeText={(provider) => setSettings({ ...settings, provider })} placeholder="gemini" placeholderTextColor={colors.textTertiary} autoCapitalize="none" style={field} />
          <TextInput value={settings.model} onChangeText={(model) => setSettings({ ...settings, model })} placeholder="gemini-2.5-flash" placeholderTextColor={colors.textTertiary} autoCapitalize="none" style={field} />
          <TextInput value={settings.compat_base_url ?? ''} onChangeText={(compat_base_url) => setSettings({ ...settings, compat_base_url })} placeholder={t('compatUrl')} placeholderTextColor={colors.textTertiary} autoCapitalize="none" style={field} />
          <Button label={t('save')} onPress={() => void save()} />
        </Glass>
        <Glass>
          <AppText variant="body">{t('openReports')} {reports}</AppText>
        </Glass>
        {message ? <AppText variant="footnote" tone="secondary">{message}</AppText> : null}
      </ScrollView>
    </>
  );
}

const field = { color: colors.textPrimary, fontSize: 17, minHeight: 44 };
