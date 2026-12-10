import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, TextInput } from 'react-native';

import { createRoutine, deleteRoutine, listCustomExercises, routineExercises, type CustomExercise } from '@/db/train';
import { exerciseTitle } from '@/features/train/catalog';
import { useApp } from '@/features/state';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const routineId = id ? Number(id) : null;
  const { t, language } = useApp();
  const [name, setName] = useState('');
  const [keys, setKeys] = useState<string[]>([]);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void listCustomExercises().then(setCustom);
      if (routineId == null) return;
      void routineExercises(routineId).then(setKeys);
    }, [routineId]),
  );

  return (
    <>
      <Stack.Title large>{t('routines')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        {routineId == null ? (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('routineName')}
            placeholderTextColor={colors.textTertiary}
            style={{ color: colors.textPrimary, fontSize: 22, fontWeight: '700', minHeight: 44 }}
          />
        ) : null}
        <Glass>
          {keys.map((key) => (
            <AppText key={key} variant="body">
              {exerciseTitle(key, custom, language)}
            </AppText>
          ))}
          {routineId != null ? (
            <PressableScale haptic="selection" onPress={() => router.push({ pathname: '/library', params: { routineId: String(routineId) } })}>
              <AppText variant="body" tone="accent">
                {t('addExercise')}
              </AppText>
            </PressableScale>
          ) : null}
        </Glass>
        {error ? (
          <AppText variant="footnote" tone="move">
            {error}
          </AppText>
        ) : null}
        {routineId == null ? (
          <Button
            label={t('saveRoutine')}
            onPress={() => {
              if (!name.trim()) {
                setError(t('nameRequired'));
                return;
              }
              void createRoutine(name.trim(), []).then((created) => {
                router.replace({ pathname: '/routine', params: { id: String(created) } });
              });
            }}
          />
        ) : (
          <PressableScale
            haptic="medium"
            onPress={() => {
              void deleteRoutine(routineId).then(() => router.back());
            }}
          >
            <AppText variant="body" tone="secondary">
              {t('deleteRoutine')}
            </AppText>
          </PressableScale>
        )}
      </ScrollView>
    </>
  );
}
