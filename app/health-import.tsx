import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { unzipSync } from 'fflate';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { healthCounts, importHealthSamples } from '@/db/health-log';
import { parseHealthXml } from '@/features/health/parse-export';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function HealthImportScreen() {
  const { t, refresh } = useApp();
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    setError(null);
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: ['application/zip', 'text/xml', 'application/xml', '*/*'] });
    if (picked.canceled || !picked.assets[0]) return;
    try {
      const file = new File(picked.assets[0].uri);
      const name = picked.assets[0].name.toLowerCase();
      const xml = name.endsWith('.zip') ? xmlFromZip(await file.bytes()) : await file.text();
      const samples = parseHealthXml(xml);
      const result = await importHealthSamples(samples);
      const counts = await healthCounts();
      setSummary(`${t('imported')} ${result.stored}. ${JSON.stringify(counts)}`);
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('importInvalid'));
    }
  }

  return (
    <>
      <Stack.Title large>{t('healthImport')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="body" tone="secondary">{t('healthImportNote')}</AppText>
        <Glass>
          <AppText variant="footnote" tone="secondary">{t('healthKitBlocked')}</AppText>
        </Glass>
        <Button label={t('chooseExport')} onPress={() => void pick()} />
        {summary ? <AppText variant="body">{summary}</AppText> : null}
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
      </ScrollView>
    </>
  );
}

function xmlFromZip(bytes: Uint8Array): string {
  const files = unzipSync(bytes);
  const name = Object.keys(files).find((entry) => entry.endsWith('export.xml'));
  if (!name) throw new Error('export.xml');
  return new TextDecoder().decode(files[name]);
}
