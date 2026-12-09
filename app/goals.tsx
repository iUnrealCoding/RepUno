import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { planTargets, type ActivityLevel, type Goal, type Sex } from '@/features/goals/tdee';
import { useApp } from '@/features/state';
import { displayEnergy, displayMass, parseDecimal, storageEnergy, storageMass } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, radius, space } from '@/ui/theme';

export default function GoalsScreen() {
  const { t, profile, saveProfile, language } = useApp();
  const [sex, setSex] = useState<Sex>(profile?.sex ?? 'female');
  const [age, setAge] = useState(String(profile?.age ?? 30));
  const [height, setHeight] = useState(String(profile?.heightCm ?? 170));
  const [weight, setWeight] = useState(
    profile ? String(Math.round(displayMass(profile.weightKg, profile.unitMass) * 10) / 10) : '70',
  );
  const [activity, setActivity] = useState<ActivityLevel>(profile?.activity ?? 'moderate');
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? 'maintain');
  const energyUnit = profile?.unitEnergy ?? 'kcal';
  const massUnit = profile?.unitMass ?? 'kg';
  const [kcal, setKcal] = useState(profile ? String(Math.round(displayEnergy(profile.kcalTarget, energyUnit))) : '');
  const [protein, setProtein] = useState(profile ? String(profile.proteinG) : '');
  const [fat, setFat] = useState(profile ? String(profile.fatG) : '');
  const [carbs, setCarbs] = useState(profile ? String(profile.carbsG) : '');
  const [message, setMessage] = useState<string | null>(null);

  function recalculate() {
    const ageN = parseDecimal(age);
    const heightN = parseDecimal(height);
    const weightDisplay = parseDecimal(weight);
    if (ageN == null || heightN == null || weightDisplay == null) {
      setMessage(t('required'));
      return;
    }
    const plan = planTargets({
      sex,
      age: ageN,
      heightCm: heightN,
      weightKg: storageMass(weightDisplay, massUnit),
      activity,
      goal,
    });
    setKcal(String(Math.round(displayEnergy(plan.kcal, energyUnit))));
    setProtein(String(plan.proteinG));
    setFat(String(plan.fatG));
    setCarbs(String(plan.carbsG));
    setMessage(null);
  }

  async function save() {
    if (!profile) return;
    const ageN = parseDecimal(age);
    const heightN = parseDecimal(height);
    const weightDisplay = parseDecimal(weight);
    const kcalN = parseDecimal(kcal);
    const proteinN = parseDecimal(protein);
    const fatN = parseDecimal(fat);
    const carbsN = parseDecimal(carbs);
    if (ageN == null || heightN == null || weightDisplay == null || kcalN == null || proteinN == null || fatN == null || carbsN == null) {
      setMessage(t('required'));
      return;
    }
    await saveProfile({
      ...profile,
      sex,
      age: Math.round(ageN),
      heightCm: heightN,
      weightKg: storageMass(weightDisplay, massUnit),
      activity,
      goal,
      kcalTarget: Math.round(storageEnergy(kcalN, energyUnit)),
      proteinG: proteinN,
      fatG: fatN,
      carbsG: carbsN,
    });
    setMessage(t('savedOnDevice'));
  }

  return (
    <>
      <Stack.Title large>{t('editGoals')}</Stack.Title>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}
      >
        <AppText variant="footnote" tone="secondary">
          {t('goalsHint')}
        </AppText>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Mini label={t('female')} selected={sex === 'female'} onPress={() => setSex('female')} />
          <Mini label={t('male')} selected={sex === 'male'} onPress={() => setSex('male')} />
        </View>
        <Num label={t('age')} value={age} onChange={setAge} />
        <Num label={`${t('height')} (${t('cm')})`} value={height} onChange={setHeight} />
        <Num label={`${t('weight')} (${massUnit === 'lb' ? t('lb') : t('kg')})`} value={weight} onChange={setWeight} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['sedentary', 'light', 'moderate', 'high', 'very_high'] as const).map((item) => (
            <Mini key={item} label={t(item === 'very_high' ? 'veryHigh' : item)} selected={activity === item} onPress={() => setActivity(item)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Mini label={t('cut')} selected={goal === 'cut'} onPress={() => setGoal('cut')} />
          <Mini label={t('maintain')} selected={goal === 'maintain'} onPress={() => setGoal('maintain')} />
          <Mini label={t('bulk')} selected={goal === 'bulk'} onPress={() => setGoal('bulk')} />
        </View>
        <Button label={t('recalculate')} variant="secondary" onPress={recalculate} />
        <Num label={`${t('goalKcal')} (${energyUnit === 'kj' ? t('kj') : t('kcal')})`} value={kcal} onChange={setKcal} />
        <Num label={t('protein')} value={protein} onChange={setProtein} />
        <Num label={t('fat')} value={fat} onChange={setFat} />
        <Num label={t('carbs')} value={carbs} onChange={setCarbs} />
        {message ? <AppText variant="footnote" tone="secondary">{message}</AppText> : null}
        <Button label={t('save')} onPress={() => void save()} />
        <AppText variant="caption2" tone="tertiary">
          {language === 'de' ? 'Mifflin–St Jeor' : 'Mifflin–St Jeor'}
        </AppText>
      </ScrollView>
    </>
  );
}

function Num({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <View>
      <AppText variant="footnote" tone="secondary">{label}</AppText>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: 4 }}
      />
    </View>
  );
}

function Mini({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale haptic="selection" onPress={onPress} style={{ flexGrow: 1 }}>
      <View
        style={{
          minHeight: 44,
          paddingHorizontal: 12,
          borderRadius: radius.control,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? colors.accent : colors.surface,
        }}
      >
        <AppText variant="subheadline" tone={selected ? 'onAccent' : 'primary'}>
          {label}
        </AppText>
      </View>
    </PressableScale>
  );
}
