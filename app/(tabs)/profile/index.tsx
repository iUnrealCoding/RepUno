import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { useAppearance, type Appearance } from '@/ui/theme-context';
import { formatEnergy, formatNumber } from '@/features/units/convert';
import { DisplayHeader } from '@/ui/hero';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { useColors } from '@/ui/theme-context';

export default function SettingsScreen() {
  const { t, profile, language, saveProfile, setLanguage, foodKind } = useApp();
  const { preference, setAppearance } = useAppearance();
  const auth = useAuth();
  if (!profile) return null;
  const energy = profile.unitEnergy;
  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: 160, gap: space.lg }}
      >
        <DisplayHeader title={t('profile')} date={t('settings')} />
        <Glass>
          <Row label={t('account')} value={auth.email ?? t('guest')} onPress={() => router.push('/account')} />
          <Row label={t('coach')} onPress={() => router.push('/coach')} />
          <Row label={t('community')} onPress={() => router.push('/community')} />
          <Row label={t('plans')} onPress={() => router.push('/plans')} />
          {auth.role === 'trainer' || auth.role === 'admin' ? <Row label={t('trainer')} onPress={() => router.push('/trainer')} /> : null}
          {auth.role === 'admin' ? <Row label={t('admin')} onPress={() => router.push('/admin')} /> : null}
          <Row label={t('editGoals')} value={`${formatEnergy(profile.kcalTarget, energy, language)} ${energy === 'kj' ? t('kj') : t('kcal')}`} onPress={() => router.push('/goals')} />
          <Row label={t('meals')} onPress={() => router.push('/meals')} />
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
          <Row
            label={t('database')}
            value={foodKind === 'full' ? t('dbFull') : t('dbSample')}
            onPress={() => router.push('/database')}
          />
          <Row label={t('reminders')} onPress={() => router.push('/reminders')} />
          <Row label={t('privacy')} onPress={() => router.push('/privacy')} />
          <Row label={t('backup')} onPress={() => router.push('/backup')} />
          <Row label={t('healthImport')} onPress={() => router.push('/health-import')} />
          <Row label={t('csv')} onPress={() => router.push('/csv')} />
          <Row label={t('updates')} onPress={() => router.push('/updates')} />
          <Row label={t('academy')} onPress={() => router.push('/academy')} />
          <Row label={t('scoreTitle')} onPress={() => router.push('/score')} />
          <Row label={t('about')} onPress={() => router.push('/about')} />
        </Glass>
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

function Row({ label, value, onPress }: { label: string; value?: string; onPress: () => void }) {
  return (
    <PressableScale feedback="row" haptic="selection" onPress={onPress} style={{ paddingVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="body" tone="secondary">
          {value ?? ''}
        </AppText>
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
