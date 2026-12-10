import { Stack, router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { FlatList, Image, ScrollView, TextInput, View } from 'react-native';

import { addCustomExercise, addRoutineExercise, addWorkoutExercise, listCustomExercises, type CustomExercise } from '@/db/train';
import {
  CATALOG,
  EQUIPMENT,
  EQUIPMENT_LABEL,
  MUSCLES,
  MUSCLE_LABEL,
  exerciseTitle,
  type Equipment,
  type Muscle,
} from '@/features/train/catalog';
import { useApp } from '@/features/state';
import { foldSearch } from '@/features/search/normalize';
import { photos } from '@/ui/photo';
import { Glass } from '@/ui/glass';
import { HeroBanner } from '@/ui/hero';
import { MuscleMap } from '@/ui/muscle-map';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

export default function LibraryScreen() {
  const { workoutId, routineId } = useLocalSearchParams<{ workoutId?: string; routineId?: string }>();
  const { t, language } = useApp();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [custom, setCustom] = useState<CustomExercise[]>([]);
  const [name, setName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<Muscle>('chest');
  const [customEquipment, setCustomEquipment] = useState<Equipment>('barbell');

  useEffect(() => {
    void listCustomExercises().then(setCustom);
  }, []);

  const needle = foldSearch(query);
  const results = useMemo(() => {
    return CATALOG.filter((item) => {
      if (muscle && item.muscle !== muscle) return false;
      if (equipment && item.equipment !== equipment) return false;
      if (!needle) return true;
      return foldSearch(`${item.nameEn} ${item.nameDe}`).includes(needle);
    });
  }, [equipment, muscle, needle]);

  const customShown = custom.filter((item) => {
    if (muscle && item.muscle !== muscle) return false;
    if (equipment && item.equipment !== equipment) return false;
    if (!needle) return true;
    return foldSearch(item.name).includes(needle);
  });

  async function choose(key: string) {
    if (workoutId) {
      await addWorkoutExercise(Number(workoutId), key);
      router.back();
      return;
    }
    if (routineId) {
      await addRoutineExercise(Number(routineId), key);
      router.back();
      return;
    }
    router.push({ pathname: '/exercise', params: { key } });
  }

  async function createCustom() {
    if (!name.trim()) return;
    const key = await addCustomExercise(name.trim(), customMuscle, customEquipment);
    setName('');
    setCustom(await listCustomExercises());
    if (workoutId || routineId) await choose(key);
  }

  const rows = useMemo(() => {
    const customRows = customShown.map((item) => ({
      id: `c:${item.id}`,
      name: item.name,
      muscle: item.muscle,
      detail: MUSCLE_LABEL[language][item.muscle as Muscle] ?? item.muscle,
    }));
    const catalogRows = results.map((item) => ({
      id: item.id,
      name: exerciseTitle(item.id, [], language),
      muscle: item.muscle,
      detail: `${MUSCLE_LABEL[language][item.muscle]} · ${EQUIPMENT_LABEL[language][item.equipment]}`,
    }));
    return [...customRows, ...catalogRows];
  }, [customShown, language, results]);

  return (
    <>
      <Stack.Title large>{t('library')}</Stack.Title>
      <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.sm }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchExercises')}
          placeholderTextColor={colors.textTertiary}
          autoCapitalize="none"
          accessibilityLabel={t('searchExercises')}
          style={[field, { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 16 }]}
        />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl }}
        ItemSeparatorComponent={Separator}
        renderItem={({ item }) => <ExerciseLine name={item.name} detail={item.detail} muscle={item.muscle} onPress={() => void choose(item.id)} />}
        ListHeaderComponent={
      <View style={{ gap: space.md, marginBottom: space.md }}>
        <HeroBanner kicker={t('train')} title={t('library')} detail={t('searchExercises')} />
        <MuscleMap />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={language === 'de' ? 'Alle' : 'All'} selected={muscle == null} onPress={() => setMuscle(null)} />
          {MUSCLES.map((item) => (
            <Chip key={item} label={MUSCLE_LABEL[language][item]} selected={muscle === item} onPress={() => setMuscle(item)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={language === 'de' ? 'Alles' : 'Any'} selected={equipment == null} onPress={() => setEquipment(null)} />
          {EQUIPMENT.map((item) => (
            <Chip
              key={item}
              label={EQUIPMENT_LABEL[language][item]}
              selected={equipment === item}
              onPress={() => setEquipment(item)}
            />
          ))}
        </ScrollView>

        <Glass>
          <AppText variant="footnote" tone="secondary">
            {t('customExercise')}
          </AppText>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('name')}
            placeholderTextColor={colors.textTertiary}
            style={field}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {MUSCLES.map((item) => (
              <Chip
                key={item}
                label={MUSCLE_LABEL[language][item]}
                selected={customMuscle === item}
                onPress={() => setCustomMuscle(item)}
              />
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {EQUIPMENT.map((item) => (
              <Chip
                key={item}
                label={EQUIPMENT_LABEL[language][item]}
                selected={customEquipment === item}
                onPress={() => setCustomEquipment(item)}
              />
            ))}
          </ScrollView>
          <PressableScale haptic="light" onPress={() => void createCustom()}>
            <AppText variant="body" tone="accent">
              {t('customExercise')}
            </AppText>
          </PressableScale>
        </Glass>
        </View>
        }
      />
      </View>
    </>
  );
}

function musclePhoto(muscle: string) {
  if (muscle === 'back' || muscle === 'biceps') return photos.pull;
  if (muscle === 'quads' || muscle === 'hamstrings' || muscle === 'glutes' || muscle === 'calves') return photos.legs;
  if (muscle === 'shoulders') return photos.upper;
  if (muscle === 'core') return photos.conditioning;
  return photos.push;
}

const ExerciseLine = memo(function ExerciseLine({ name, detail, muscle, onPress }: { name: string; detail: string; muscle: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" accessibilityLabel={name} onPress={onPress}>
      <Glass>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={musclePhoto(muscle)} style={{ width: 52, height: 52, borderRadius: 12 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headline">{name}</AppText>
            <AppText variant="caption1" tone="secondary">{detail}</AppText>
          </View>
        </View>
      </Glass>
    </PressableScale>
  );
});

function Separator() {
  return <View style={{ height: space.md }} />;
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress}>
      <View
        style={{
          minHeight: 36,
          paddingHorizontal: 12,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? '#FFFFFF' : colors.surfaceElevated,
        }}
      >
        <AppText variant="footnote" tone={selected ? 'ink' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}

const field = {
  color: colors.textPrimary,
  fontSize: 17,
  minHeight: 44,
};
