import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';

import { exportBackup, importBackup, parseBackup } from '@/db/backup';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function BackupScreen() {
  const { t, retry } = useApp();
  const [message, setMessage] = useState<string | null>(null);

  async function exportFile() {
    const backup = await exportBackup();
    const file = new File(Paths.cache, 'UnoRep-backup.json');
    if (file.exists) file.delete();
    file.create();
    await file.write(JSON.stringify(backup));
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
    setMessage(t('exported'));
  }

  async function importFile() {
    const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets[0]) return;
    const text = await new File(picked.assets[0].uri).text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setMessage(t('importInvalid'));
      return;
    }
    const backup = parseBackup(parsed);
    if (!backup) {
      setMessage(t('importInvalid'));
      return;
    }
    Alert.alert(t('backup'), t('importConfirm'), [
      { text: t('close'), style: 'cancel' },
      {
        text: t('importData'),
        style: 'destructive',
        onPress: () => {
          void importBackup(backup).then(() => {
            setMessage(t('importDone'));
            retry();
          });
        },
      },
    ]);
  }

  return (
    <>
      <Stack.Title large>{t('backup')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}
      >
        <AppText variant="body" tone="secondary">
          {t('aboutLead')}
        </AppText>
        <Button label={t('exportData')} onPress={() => void exportFile()} />
        <Button label={t('importData')} variant="secondary" onPress={() => void importFile()} />
        {message ? (
          <AppText variant="footnote" tone="secondary">
            {message}
          </AppText>
        ) : null}
      </ScrollView>
    </>
  );
}
