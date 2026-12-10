import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, TextInput, View, type TextInputProps } from 'react-native';

import { saveMediaUrl } from '@/db/media';
import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { SectionHeader } from '@/ui/brand';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Settings = { provider: string; model: string; compat_base_url: string | null };

export default function AdminScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const [settings, setSettings] = useState<Settings>({ provider: 'gemini', model: 'gemini-3.5-flash-lite', compat_base_url: '' });
  const [exerciseId, setExerciseId] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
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

  if (auth.role !== 'admin' && Platform.OS !== 'web') {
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
        <HeroBanner kicker={t('admin')} title={t('aiSettings')} detail={t('aiSettingsNote')} />
        <SectionHeader title={t('aiSettings')} />
        <Glass>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center' }}>
            <AppText variant="body">{t('provider')}</AppText>
            <AppText variant="body" tone="secondary">{settings.provider}</AppText>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center' }}>
            <AppText variant="body">{t('model')}</AppText>
            <AppText variant="footnote" tone="secondary">{settings.model}</AppText>
          </View>
        </Glass>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('aiSettings')}</AppText>
          <AppText variant="footnote" tone="secondary">{t('aiSettingsNote')}</AppText>
          <IconField icon="✦" value={settings.provider} onChangeText={(provider) => setSettings({ ...settings, provider })} placeholder="gemini" autoCapitalize="none" />
          <IconField icon="◇" value={settings.model} onChangeText={(model) => setSettings({ ...settings, model })} placeholder="gemini-3.5-flash-lite" autoCapitalize="none" />
          <IconField icon="⎘" value={settings.compat_base_url ?? ''} onChangeText={(compat_base_url) => setSettings({ ...settings, compat_base_url })} placeholder={t('compatUrl')} autoCapitalize="none" />
          <Button label={t('save')} onPress={() => void save()} />
        </Glass>
        <SectionHeader title={t('openReports')} />
        <Glass>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center' }}>
            <AppText variant="body">{t('openReports')}</AppText>
            <AppText variant="title3">{reports}</AppText>
          </View>
        </Glass>
        <SectionHeader title={t('exerciseMedia')} />
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('exerciseMedia')}</AppText>
          <AppText variant="footnote" tone="secondary">{t('exerciseMediaNote')}</AppText>
          <IconField icon="▣" value={exerciseId} onChangeText={setExerciseId} placeholder={t('exerciseId')} autoCapitalize="none" />
          <IconField icon="▶" value={mediaUrl} onChangeText={setMediaUrl} placeholder="https://" autoCapitalize="none" />
          <Button
            label={t('save')}
            onPress={() => {
              const id = exerciseId.trim();
              const url = mediaUrl.trim();
              if (!id || !url) return;
              void supabase().from('exercise_media').upsert({ exercise_id: id, media_url: url, updated_at: new Date().toISOString() }).then(async ({ error }) => {
                if (!error) await saveMediaUrl(id, url);
                setMessage(error ? error.message : t('savedOnDevice'));
              });
            }}
          />
        </Glass>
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
