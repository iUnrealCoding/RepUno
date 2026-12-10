import { Stack } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

type Phase = 'idle' | 'checking' | 'available' | 'current' | 'downloading' | 'error';

export default function UpdatesScreen() {
  const { t } = useApp();
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const created = Updates.createdAt ? formatStamp(Updates.createdAt) : t('embeddedBundle');

  async function check() {
    if (!Updates.isEnabled) {
      setPhase('error');
      setMessage(t('updatesUnavailable'));
      return;
    }
    setPhase('checking');
    setMessage(t('updatesChecking'));
    try {
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        setPhase('available');
        setMessage(t('updatesAvailable'));
        return;
      }
      setPhase('current');
      setMessage(t('updatesCurrent'));
    } catch {
      setPhase('error');
      setMessage(t('updatesFailed'));
    }
  }

  async function download() {
    setPhase('downloading');
    setMessage(t('updatesDownloading'));
    try {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch {
      setPhase('error');
      setMessage(t('updatesFailed'));
    }
  }

  return (
    <>
      <Stack.Title large>{t('updates')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <View style={card}>
          <Fact label={t('runtime')} value={Updates.runtimeVersion ?? '1'} />
          <Fact label={t('channel')} value={Updates.channel ?? 'production'} />
          <Fact label={t('updateId')} value={Updates.updateId ?? t('embeddedBundle')} />
          <Fact label={t('published')} value={created} />
        </View>
        <AppText variant="body" tone="secondary">
          {t('updatesBody')}
        </AppText>
        {message ? (
          <AppText variant="footnote" tone={phase === 'error' ? 'move' : 'secondary'}>
            {message}
          </AppText>
        ) : null}
        <Button
          label={phase === 'checking' ? t('updatesChecking') : t('checkForUpdate')}
          onPress={() => {
            if (phase === 'checking' || phase === 'downloading') return;
            void check();
          }}
        />
        {phase === 'available' || phase === 'downloading' ? (
          <Button
            label={phase === 'downloading' ? t('updatesDownloading') : t('downloadAndReload')}
            variant="secondary"
            onPress={() => {
              if (phase === 'downloading') return;
              void download();
            }}
          />
        ) : null}
      </ScrollView>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 }}>
      <AppText variant="body">{label}</AppText>
      <AppText variant="body" tone="secondary" style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </AppText>
    </View>
  );
}

function formatStamp(date: Date): string {
  return date.toISOString().replace('T', ' ').slice(0, 16);
}

const card = {
  backgroundColor: colors.surface,
  borderRadius: radius.card,
  borderCurve: 'continuous' as const,
  padding: space.md,
  gap: 4,
};
