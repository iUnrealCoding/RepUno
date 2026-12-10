import { Stack, router } from 'expo-router';
import { ScrollView } from 'react-native';

import { createRoutine, startWorkout } from '@/db/train';
import { useApp } from '@/features/state';
import { PROGRAMS } from '@/features/train/programs';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { space } from '@/ui/theme';

export default function ProgramsScreen() {
  const { t, language } = useApp();

  async function install(programId: string, dayIndex: number) {
    const program = PROGRAMS.find((item) => item.id === programId);
    const day = program?.days[dayIndex];
    if (!program || !day) return;
    const name = `${language === 'de' ? program.nameDe : program.nameEn} · ${language === 'de' ? day.nameDe : day.nameEn}`;
    await createRoutine(name, day.exerciseIds);
    const workoutId = await startWorkout(null);
    const { addWorkoutExercise } = await import('@/db/train');
    for (const exerciseId of day.exerciseIds) await addWorkoutExercise(workoutId, exerciseId);
    router.push({ pathname: '/workout', params: { id: String(workoutId) } });
  }

  return (
    <>
      <Stack.Title large>{t('programs')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.lg }}>
        {PROGRAMS.map((program) => (
          <Glass key={program.id} style={{ gap: space.sm }}>
            <AppText variant="headline">{language === 'de' ? program.nameDe : program.nameEn}</AppText>
            {program.days.map((day, index) => (
              <PressableScale key={day.nameEn} haptic="selection" onPress={() => void install(program.id, index)}>
                <AppText variant="body" tone="accent">
                  {language === 'de' ? day.nameDe : day.nameEn} · {day.exerciseIds.length}
                </AppText>
              </PressableScale>
            ))}
          </Glass>
        ))}
      </ScrollView>
    </>
  );
}
