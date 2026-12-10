import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { addWeight } from '@/db/body';
import { insertEntry, listMeals, userDatabase } from '@/db/user';
import { parseCsv, toCsv } from '@/features/csv/table';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function CsvScreen() {
  const { t, refresh } = useApp();
  const [message, setMessage] = useState<string | null>(null);

  async function exportFile() {
    const db = await userDatabase();
    const weights = await db.getAllAsync<{ date: string; kg: number }>('SELECT date, kg FROM body_weight ORDER BY date');
    const entries = await db.getAllAsync<{ date: string; name: string; grams: number | null; kcal: number | null }>(
      'SELECT date, name, grams, kcal FROM entries ORDER BY date, id',
    );
    const text = [
      toCsv(['date', 'kg'], weights.map((row) => [row.date, row.kg])),
      '',
      toCsv(['date', 'name', 'grams', 'kcal'], entries.map((row) => [row.date, row.name, row.grams, row.kcal])),
    ].join('\n');
    const file = new File(Paths.cache, 'unorep.csv');
    file.write(text);
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
    setMessage(t('exported'));
  }

  async function importFile() {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: ['text/csv', 'text/comma-separated-values', '*/*'] });
    if (picked.canceled || !picked.assets[0]) return;
    const text = await new File(picked.assets[0].uri).text();
    const rows = parseCsv(text);
    const header = rows[0] ?? [];
    const dateIndex = header.indexOf('date');
    const kgIndex = header.indexOf('kg');
    const nameIndex = header.indexOf('name');
    const kcalIndex = header.indexOf('kcal');
    if (dateIndex < 0) {
      setMessage(t('importInvalid'));
      return;
    }
    const meals = await listMeals();
    const mealId = meals[0]?.id;
    for (const row of rows.slice(1)) {
      if (kgIndex >= 0 && row[kgIndex]) await addWeight(row[dateIndex] ?? '', Number(row[kgIndex]));
      if (nameIndex >= 0 && mealId && row[nameIndex]) {
        await insertEntry({
          date: row[dateIndex] ?? '',
          mealId,
          source: 'quick',
          foodRef: null,
          name: row[nameIndex] ?? 'Food',
          brand: null,
          grams: null,
          amountLabel: null,
          values: { kcal: Number(row[kcalIndex] ?? 0) || 0 },
        });
      }
    }
    refresh();
    setMessage(t('importDone'));
  }

  return (
    <>
      <Stack.Title large>{t('csv')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        <AppText variant="footnote" tone="secondary">{t('csvNote')}</AppText>
        <Button label={t('exportCsv')} onPress={() => void exportFile()} />
        <Button label={t('importCsv')} variant="secondary" onPress={() => void importFile()} />
        {message ? <AppText variant="body">{message}</AppText> : null}
      </ScrollView>
    </>
  );
}
