import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { useAppearance, type Appearance } from '@/ui/theme-context';
import { formatEnergy, formatNumber } from '@/features/units/convert';
import { LogoMark } from '@/ui/brand';
import { DisplayHeader } from '@/ui/hero';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { radius, space, tabClearance } from '@/ui/theme';
import { useColors } from '@/ui/theme-context';

export default function SettingsScreen() {
  const { t, profile, language, saveProfile, setLanguage, foodKind } = useApp();
  const { preference, setAppearance } = useAppearance();
  const colors = useColors();
  const auth = useAuth();
  if (!profile) return null;
  const energy = profile.unitEnergy;
  const initial = (auth.email ?? 'A').slice(0, 1).toUpperCase();
  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabClearance, gap: space.lg }}
      >
        <DisplayHeader title={t('profile')} date={t('settings')} />
        <Glass>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                <AppText variant="title2" tone="onAccent">{initial}</AppText>
              </View>
            </View>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <AppText variant="title3">{formatEnergy(profile.kcalTarget, energy, language)}</AppText>
                <AppText variant="caption2" tone="tertiary">{energy === 'kj' ? t('kj') : t('kcal')}</AppText>
              </View>
              <View>
                <AppText variant="title3">{formatNumber(profile.weightKg, 1, language)}</AppText>
                <AppText variant="caption2" tone="tertiary">{t('kg')}</AppText>
              </View>
              <View>
                <AppText variant="title3">{profile.age}</AppText>
                <AppText variant="caption2" tone="tertiary">{t('years')}</AppText>
              </View>
            </View>
          </View>
        </Glass>
        <Glass>
          <Row icon="👤" tint={colors.accent} label={t('account')} value={auth.email ?? t('guest')} onPress={() => router.push('/account')} />
          <Row icon="✦" tint={colors.move} label={t('coach')} onPress={() => router.push('/coach')} />
          <Row icon="◎" tint={colors.stand} label={t('community')} onPress={() => router.push('/community')} />
          <Row icon="◈" tint={colors.exercise} label={t('plans')} onPress={() => router.push('/plans')} />
          {auth.role === 'trainer' || auth.role === 'admin' ? <Row icon="👥" tint={colors.stand} label={t('trainer')} onPress={() => router.push('/trainer')} /> : null}
          {auth.role === 'admin' ? <Row icon="⚙" tint={colors.move} label={t('admin')} onPress={() => router.push('/admin')} /> : null}
          <Row icon="◎" tint="#FFD60A" label={t('editGoals')} value={`${formatEnergy(profile.kcalTarget, energy, language)} ${energy === 'kj' ? t('kj') : t('kcal')}`} onPress={() => router.push('/goals')} />
          <Row icon="🍴" tint={colors.accent} label={t('meals')} onPress={() => router.push('/meals')} />
        </Glass>

        <View style={{ gap: space.sm }}>
          <AppText variant="footnote" tone="secondary">
            {t('units')}
          </AppText>
          <Glass>
            <AppText variant="subheadline" tone="secondary">
              {t('massUnit')}
            </AppText>
            <Choice
              options={[
                { id: 'kg', label: t('kg') },
                { id: 'lb', label: t('lb') },
              ]}
              value={profile.unitMass}
              onChange={(unitMass) => void saveProfile({ ...profile, unitMass: unitMass as 'kg' | 'lb' })}
            />
            <AppText variant="subheadline" tone="secondary" style={{ marginTop: space.md }}>
              {t('energyUnit')}
            </AppText>
            <Choice
              options={[
                { id: 'kcal', label: t('kcal') },
                { id: 'kj', label: t('kj') },
              ]}
              value={profile.unitEnergy}
              onChange={(unitEnergy) => void saveProfile({ ...profile, unitEnergy: unitEnergy as 'kcal' | 'kj' })}
            />
          </Glass>
        </View>

        <View style={{ gap: space.sm }}>
          <AppText variant="footnote" tone="secondary">
            {t('appearance')}
          </AppText>
          <Glass>
            <Choice
              options={[
                { id: 'system', label: t('appearanceSystem') },
                { id: 'dark', label: t('appearanceDark') },
                { id: 'light', label: t('appearanceLight') },
              ]}
              value={preference}
              onChange={(value) => setAppearance(value as Appearance)}
            />
          </Glass>
        </View>

        <View style={{ gap: space.sm }}>
          <AppText variant="footnote" tone="secondary">
            {t('language')}
          </AppText>
          <Glass>
            <Choice
              options={[
                { id: 'en', label: t('english') },
                { id: 'de', label: t('german') },
              ]}
              value={language}
              onChange={(lang) => void setLanguage(lang as 'en' | 'de')}
            />
          </Glass>
        </View>

        <Glass>
          <Row icon="▤" tint={colors.stand} label={t('database')} value={foodKind === 'full' ? t('dbFull') : t('dbSample')} onPress={() => router.push('/database')} />
          <Row icon="◷" tint={colors.accent} label={t('reminders')} onPress={() => router.push('/reminders')} />
          <Row icon="⚑" tint={colors.move} label={t('privacy')} onPress={() => router.push('/privacy')} />
          <Row icon="⬇" tint={colors.exercise} label={t('backup')} onPress={() => router.push('/backup')} />
          <Row icon="♡" tint={colors.move} label={t('healthImport')} onPress={() => router.push('/health-import')} />
          <Row icon="≡" tint={colors.stand} label={t('csv')} onPress={() => router.push('/csv')} />
          <Row icon="↻" tint={colors.accent} label={t('updates')} onPress={() => router.push('/updates')} />
          <Row icon="☰" tint="#FFD60A" label={t('academy')} onPress={() => router.push('/academy')} />
          <Row icon="★" tint={colors.exercise} label={t('scoreTitle')} onPress={() => router.push('/score')} />
          <Row icon="i" tint={colors.stand} label={t('about')} onPress={() => router.push('/about')} />
        </Glass>
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
          <LogoMark size={32} />
          <AppText variant="headline">{t('appMark')}</AppText>
          <AppText variant="caption1" tone="tertiary">{Constants.expoConfig?.version ?? '1.0.0'}</AppText>
        </View>
        <AppText variant="caption1" tone="tertiary">
          {t('disclaimer')}
        </AppText>
        <AppText variant="caption2" tone="tertiary">
          {formatNumber(profile.weightKg, 1, language)} kg · {profile.age} {t('years')}
        </AppText>
      </ScrollView>
    </>
  );
}

function Row({ icon, tint, label, value, onPress }: { icon: string; tint: string; label: string; value?: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="caption1" tone="onAccent">{icon}</AppText>
        </View>
        <AppText variant="body" style={{ flex: 1 }}>{label}</AppText>
        <AppText variant="footnote" tone="secondary">{value ?? ''}</AppText>
        <AppText variant="title3" tone="tertiary">›</AppText>
      </View>
    </PressableScale>
  );
}

function Choice({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: space.sm }}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <PressableScale key={option.id} haptic="selection" onPress={() => onChange(option.id)} style={{ flex: 1 }}>
            <View
              style={{
                minHeight: 44,
                borderRadius: radius.control,
                borderCurve: 'continuous',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? colors.accent : colors.surfaceElevated,
              }}
            >
              <AppText variant="headline" tone={selected ? 'onAccent' : 'primary'}>
                {option.label}
              </AppText>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}
