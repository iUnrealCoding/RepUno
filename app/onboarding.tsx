import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { planTargets, type ActivityLevel, type Goal, type Sex } from '@/features/goals/tdee';
import { useApp } from '@/features/state';
import { parseDecimal } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { ActivityRings } from '@/ui/glow-ring';
import { PhotoCard, photos } from '@/ui/photo';
import { NavHeader } from '@/ui/system';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, rings, space } from '@/ui/theme';

const ACTIVITIES: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'high', 'very_high'];
const ACTIVITY_HINT = {
  sedentary: 'sedentaryHint',
  light: 'lightHint',
  moderate: 'moderateHint',
  high: 'highHint',
  very_high: 'veryHighHint',
} as const;
const ACTIVITY_LABEL = {
  sedentary: 'sedentary',
  light: 'light',
  moderate: 'moderate',
  high: 'high',
  very_high: 'veryHigh',
} as const;

export default function OnboardingScreen() {
  const { t, language, saveProfile } = useApp();
  const insets = useSafeAreaInsets();
  const [intro, setIntro] = useState(true);
  const [step, setStep] = useState(0);
  const [sex, setSex] = useState<Sex>('female');
  const [age, setAge] = useState('30');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('70');
  const [activity, setActivity] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<Goal>('maintain');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const ageN = parseDecimal(age);
    const heightN = parseDecimal(height);
    const weightN = parseDecimal(weight);
    if (ageN == null || heightN == null || weightN == null) return null;
    if (ageN < 10 || ageN > 100 || heightN < 120 || heightN > 230 || weightN < 30 || weightN > 300) return null;
    return planTargets({ sex, age: ageN, heightCm: heightN, weightKg: weightN, activity, goal });
  }, [activity, age, goal, height, sex, weight]);

  function next() {
    setError(null);
    if (step === 1 && (parseDecimal(age) == null || (parseDecimal(age) ?? 0) < 10 || (parseDecimal(age) ?? 0) > 100)) {
      setError(t('ageRange'));
      return;
    }
    if (step === 2 && (parseDecimal(height) == null || (parseDecimal(height) ?? 0) < 120 || (parseDecimal(height) ?? 0) > 230)) {
      setError(t('heightRange'));
      return;
    }
    if (step === 3 && (parseDecimal(weight) == null || (parseDecimal(weight) ?? 0) < 30 || (parseDecimal(weight) ?? 0) > 300)) {
      setError(t('weightRange'));
      return;
    }
    if (step === 5 && parsed) {
      setKcal(String(parsed.kcal));
      setProtein(String(parsed.proteinG));
      setFat(String(parsed.fatG));
      setCarbs(String(parsed.carbsG));
    }
    setStep((value) => value + 1);
  }

  async function finish() {
    const plan = parsed;
    const kcalN = parseDecimal(kcal) ?? plan?.kcal;
    const proteinN = parseDecimal(protein) ?? plan?.proteinG;
    const fatN = parseDecimal(fat) ?? plan?.fatG;
    const carbsN = parseDecimal(carbs) ?? plan?.carbsG;
    const ageN = parseDecimal(age);
    const heightN = parseDecimal(height);
    const weightN = parseDecimal(weight);
    if (!plan || kcalN == null || proteinN == null || fatN == null || carbsN == null || ageN == null || heightN == null || weightN == null) {
      setError(t('required'));
      return;
    }
    await saveProfile({
      sex,
      age: Math.round(ageN),
      heightCm: heightN,
      weightKg: weightN,
      activity,
      goal,
      kcalTarget: Math.round(kcalN),
      proteinG: proteinN,
      fatG: fatN,
      carbsG: carbsN,
      unitMass: 'kg',
      unitEnergy: 'kcal',
      language,
      onboarded: true,
    });
    router.replace('/(tabs)/home');
  }

  const titles = [t('questionSex'), t('questionAge'), t('questionHeight'), t('questionWeight'), t('questionActivity'), t('questionGoal'), t('yourPlan')];

  if (intro) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <PhotoCard source={photos.onboarding} height={852} radius={0}>
          <AppText variant="kicker" style={{ position: 'absolute', top: insets.top + 12, alignSelf: 'center' }}>UnoRep</AppText>
          <View style={{ gap: 16, paddingBottom: insets.bottom + 12 }}>
            <AppText variant="hero">Every rep.{'\n'}Every meal.{'\n'}One plan.</AppText>
            <AppText variant="body" tone="secondary">Training, nutrition and recovery — coached by AI.</AppText>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
              <View style={{ width: 18, height: 6, borderRadius: 99, backgroundColor: colors.accent }} />
              <View style={{ width: 6, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.35)' }} />
              <View style={{ width: 6, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.35)' }} />
            </View>
            <Button label="Get started" onPress={() => setIntro(false)} />
            <PressableScale haptic="selection" onPress={() => router.push('/account')}>
              <AppText variant="footnote" tone="secondary" style={{ textAlign: 'center' }}>I already have an account</AppText>
            </PressableScale>
          </View>
        </PhotoCard>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingTop: insets.top + space.xl,
        paddingHorizontal: space.lg,
        paddingBottom: insets.bottom + space.lg,
        gap: space.lg,
        flexGrow: 1,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {titles.map((title, index) => (
          <View
            key={title}
            style={{
              height: 4,
              flex: 1,
              borderRadius: 99,
              backgroundColor: index <= step ? colors.textPrimary : 'rgba(255,255,255,0.16)',
            }}
          />
        ))}
      </View>
      <Animated.View key={step} entering={FadeInDown.duration(320)} style={{ gap: space.lg }}>
      <NavHeader title={titles[step] ?? ''} subtitle="UnoRep" />

      {step === 0 ? (
        <View style={{ gap: space.sm }}>
          <Choice icon="♀" label={t('female')} selected={sex === 'female'} onPress={() => setSex('female')} />
          <Choice icon="♂" label={t('male')} selected={sex === 'male'} onPress={() => setSex('male')} />
        </View>
      ) : null}
      {step === 1 ? <BigField value={age} onChange={setAge} suffix={t('years')} /> : null}
      {step === 2 ? <BigField value={height} onChange={setHeight} suffix={t('cm')} /> : null}
      {step === 3 ? <BigField value={weight} onChange={setWeight} suffix={t('kg')} /> : null}
      {step === 4 ? (
        <View style={{ gap: space.sm }}>
          {ACTIVITIES.map((item) => (
            <Choice
              key={item}
              icon={item === 'sedentary' ? '○' : item === 'light' ? '🚶' : item === 'moderate' ? '🏃' : item === 'high' ? '💪' : '⚡'}
              label={t(ACTIVITY_LABEL[item])}
              hint={t(ACTIVITY_HINT[item])}
              selected={activity === item}
              onPress={() => setActivity(item)}
            />
          ))}
        </View>
      ) : null}
      {step === 5 ? (
        <View style={{ gap: space.sm }}>
          <Choice icon="↓" label={t('cut')} hint={t('cutHint')} selected={goal === 'cut'} onPress={() => setGoal('cut')} />
          <Choice icon="→" label={t('maintain')} hint={t('maintainHint')} selected={goal === 'maintain'} onPress={() => setGoal('maintain')} />
          <Choice icon="↑" label={t('bulk')} hint={t('bulkHint')} selected={goal === 'bulk'} onPress={() => setGoal('bulk')} />
        </View>
      ) : null}
      {step === 6 ? (
        <Glass>
        <View style={{ gap: space.md, alignItems: 'center' }}>
          <ActivityRings
            size={180}
            tracks={[
              { progress: 0.86, color: rings.calories, label: t('calories') },
              { progress: 0.7, color: rings.protein, label: t('protein') },
              { progress: 0.55, color: rings.carbs, label: t('carbs') },
            ]}
          >
            <AppText variant="title1">{kcal || String(parsed?.kcal ?? '')}</AppText>
            <AppText variant="caption1" tone="secondary">{t('kcal')}</AppText>
          </ActivityRings>
          <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="exercise">{t('protein')}</AppText><AppText variant="title3">{protein || parsed?.proteinG} g</AppText></Glass>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="stand">{t('carbs')}</AppText><AppText variant="title3">{carbs || parsed?.carbsG} g</AppText></Glass>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="accent">{t('fat')}</AppText><AppText variant="title3">{fat || parsed?.fatG} g</AppText></Glass>
          </View>
          <AppText variant="footnote" tone="secondary">
            {t('targetsReady')}
          </AppText>
          <BigField value={kcal} onChange={setKcal} suffix={t('kcal')} label={t('goalKcal')} />
          <BigField value={protein} onChange={setProtein} suffix="g" label={t('protein')} />
          <BigField value={fat} onChange={setFat} suffix="g" label={t('fat')} />
          <BigField value={carbs} onChange={setCarbs} suffix="g" label={t('carbs')} />
        </View>
        </Glass>
      ) : null}

      {error ? (
        <AppText variant="footnote" tone="move">
          {error}
        </AppText>
      ) : null}
      </Animated.View>
      <View style={{ flex: 1 }} />
      <Button
        label={step === 6 ? t('start') : t('continue')}
        onPress={() => {
          if (step === 6) void finish();
          else next();
        }}
      />
    </ScrollView>
  );
}

function Choice({
  icon,
  label,
  hint,
  selected,
  onPress,
}: {
  icon: string;
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale haptic="selection" onPress={onPress}>
      <Glass highlighted={selected} style={{ minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: selected ? colors.accent : colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="title3" tone={selected ? 'onAccent' : 'primary'}>{icon}</AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title3">{label}</AppText>
          {hint ? <AppText variant="footnote" tone="secondary">{hint}</AppText> : null}
        </View>
      </Glass>
    </PressableScale>
  );
}

function BigField({
  value,
  onChange,
  suffix,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  suffix: string;
  label?: string;
}) {
  return (
    <View>
      {label ? (
        <AppText variant="footnote" tone="secondary" style={{ marginBottom: 4 }}>
          {label}
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          placeholderTextColor={colors.textTertiary}
          style={{
            color: colors.textPrimary,
            fontSize: 48,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
            minWidth: 120,
          }}
        />
        <AppText variant="title3" tone="secondary">
          {suffix}
        </AppText>
      </View>
    </View>
  );
}
