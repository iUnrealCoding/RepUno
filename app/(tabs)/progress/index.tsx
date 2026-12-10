import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { addMeasurement, addPhoto, addWeight, listMeasurements, listPhotos, listWeights, type Measurement, type ProgressPhoto, type WeightPoint } from '@/db/body';
import { listFinishedWorkouts } from '@/db/train';
import { addDays, todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { formatNumber, parseDecimal } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { LineChart } from '@/ui/line-chart';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { useChromeInset } from '@/ui/chrome';
import { colors, space } from '@/ui/theme';

export default function ProgressScreen() {
  const { t, language } = useApp();
  const bottom = useChromeInset();
  const [weights, setWeights] = useState<WeightPoint[]>([]);
  const [measures, setMeasures] = useState<Measurement[]>([]);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [span, setSpan] = useState<7 | 30 | 90 | 180 | 365>(90);
  const [volume, setVolume] = useState(0);
  const [sessions, setSessions] = useState(0);

  const load = useCallback(() => {
    setError(null);
    void Promise.all([listWeights(), listMeasurements(), listPhotos(), listFinishedWorkouts()])
      .then(([weightRows, measureRows, photoRows, workouts]) => {
        setWeights(weightRows);
        setMeasures(measureRows);
        setPhotos(photoRows);
        setVolume(workouts.reduce((sum, workout) => sum + workout.volume, 0));
        setSessions(workouts.length);
        if (photoRows.some((photo) => photo.path.startsWith('demo'))) setSelected(photoRows.slice(-2).map((photo) => photo.id));
        setLoading(false);
      })
      .catch(() => {
        setError(t('couldNotOpen'));
        setLoading(false);
      });
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  async function saveWeight() {
    const value = parseDecimal(kg);
    if (value == null || value <= 0) {
      setError(t('weightRange'));
      return;
    }
    setError(null);
    await addWeight(todayISO(), value);
    setKg('');
    load();
  }

  async function saveMeasure() {
    const num = (raw: string) => {
      const value = parseDecimal(raw);
      return value != null && value > 0 ? value : null;
    };
    await addMeasurement({
      date: todayISO(),
      waistCm: num(waist),
      chestCm: num(chest),
      hipsCm: null,
      armCm: num(arm),
      thighCm: null,
      neckCm: null,
    });
    setWaist('');
    setChest('');
    setArm('');
    load();
  }

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(t('photoDenied'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (picked.canceled || !picked.assets[0]) return;
    const folder = new Directory(Paths.document, 'progress-photos');
    if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
    const dest = new File(folder, `${Date.now()}.jpg`);
    await new File(picked.assets[0].uri).copy(dest);
    await addPhoto(todayISO(), dest.uri);
    load();
  }

  function togglePhoto(id: number) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      return [...current, id].slice(-2);
    });
  }

  const compared = photos.filter((photo) => selected.includes(photo.id));
  const cutoff = addDays(todayISO(), -span);
  const shownWeights = weights.filter((point) => point.date >= cutoff);
  const latest = measures[0];

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: bottom, gap: space.lg }}
      >
        <AppText variant="kicker" tone="secondary">UnoRep</AppText>
        <AppText variant="largeTitle">Progress</AppText>
        {loading ? <ActivityIndicator color={colors.textSecondary} /> : null}
        {error ? (
          <Glass>
            <AppText variant="body">{error}</AppText>
            <Button label={t('retry')} onPress={load} />
          </Glass>
        ) : null}

        <Glass style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <AppText variant="metric">{formatNumber(shownWeights.at(-1)?.kg ?? 0, 1, language)}</AppText>
            <AppText variant="title3">kg</AppText>
            <View style={{ marginBottom: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(250,17,79,0.16)' }}>
              <AppText variant="footnote" tone="move">{formatNumber((shownWeights.at(-1)?.kg ?? 0) - (shownWeights[0]?.kg ?? 0), 1, language)} kg</AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([['1W', 7], ['1M', 30], ['3M', 90], ['6M', 180], ['1Y', 365]] as const).map(([label, days]) => {
              const selected = span === days;
              return (
                <PressableScale key={label} haptic="selection" onPress={() => setSpan(days)}>
                  <View style={{ minWidth: 52, minHeight: 32, paddingHorizontal: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: selected ? 1 : 0, borderColor: colors.accent }}>
                    <AppText variant="footnote" tone={selected ? 'primary' : 'secondary'}>{label}</AppText>
                  </View>
                </PressableScale>
              );
            })}
          </View>
          {shownWeights.length < 2 ? (
            <AppText variant="body" tone="secondary">{t('weightEmpty')}</AppText>
          ) : (
            <LineChart values={shownWeights.map((point) => point.kg)} color={colors.accent} />
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[
              ['Bench PR', '42.5 kg'],
              [t('weeklyVolume'), formatNumber(volume, 0, language)],
              [t('train'), String(sessions)],
              ['Streak', String(sessions)],
            ].map(([label, value]) => (
              <View key={label} style={{ width: '47%' }}>
                <Glass>
                  <AppText variant="caption2" tone="tertiary">{label}</AppText>
                  <AppText variant="title3">{value}</AppText>
                </Glass>
              </View>
            ))}
          </View>
          <AppText variant="headline">Personal records</AppText>
          {([['Bench press', '42.5'], ['Barbell row', '50'], ['Squat', '80']] as const).map(([name, value]) => (
            <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.hairline }}>
              <View style={{ flex: 1 }}>
                <AppText variant="body">{name}</AppText>
                <AppText variant="footnote" tone="secondary">{value} kg</AppText>
              </View>
              <MiniSpark values={shownWeights.map((point) => point.kg)} />
            </View>
          ))}
          <TextInput value={kg} onChangeText={setKg} placeholder={t('kgLabel')} placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" style={field} />
          <Button label={t('dashWeighIn')} onPress={() => void saveWeight()} />
        </Glass>

        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('measurements')}</AppText>
          {latest ? (
            <AppText variant="footnote" tone="secondary">
              {latest.date} · {t('waist')} {latest.waistCm ?? '—'} · {t('chest')} {latest.chestCm ?? '—'} · {t('arm')} {latest.armCm ?? '—'}
            </AppText>
          ) : (
            <AppText variant="body" tone="secondary">
              {t('measureEmpty')}
            </AppText>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={waist} onChangeText={setWaist} placeholder={t('waist')} placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" style={[field, { flex: 1 }]} />
            <TextInput value={chest} onChangeText={setChest} placeholder={t('chest')} placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" style={[field, { flex: 1 }]} />
            <TextInput value={arm} onChangeText={setArm} placeholder={t('arm')} placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" style={[field, { flex: 1 }]} />
          </View>
          <Button label={t('save')} onPress={() => void saveMeasure()} />
        </Glass>

        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('photos')}</AppText>
          {photos.length === 0 ? (
            <AppText variant="body" tone="secondary">
              {t('photoEmpty')}
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {photos.map((photo) => (
              <PressableScale key={photo.id} haptic="selection" onPress={() => togglePhoto(photo.id)}>
                {photo.path.startsWith('demo') ? <View style={{ width: 96, height: 128, borderRadius: 12, backgroundColor: photo.path.endsWith('a') ? '#3A1020' : '#0E2A28' }} /> : <Image
                  source={{ uri: photo.path }}
                  cachePolicy="memory-disk"
                  style={{
                    width: 96,
                    height: 128,
                    borderRadius: 12,
                    borderWidth: selected.includes(photo.id) ? 2 : 0,
                    borderColor: colors.accent,
                  }}
                />}
              </PressableScale>
            ))}
          </View>
          {compared.length === 2 ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {compared.map((photo) => (
                photo.path.startsWith('demo')
                  ? <View key={photo.id} style={{ flex: 1, height: 220, borderRadius: 16, backgroundColor: photo.path.endsWith('a') ? '#3A1020' : '#0E2A28' }} />
                  : <Image key={photo.id} source={{ uri: photo.path }} cachePolicy="memory-disk" style={{ flex: 1, height: 220, borderRadius: 16 }} contentFit="cover" />
              ))}
            </View>
          ) : (
            <AppText variant="caption1" tone="tertiary">
              {t('photoCompare')}
            </AppText>
          )}
          <Button label={t('addPhoto')} onPress={() => void pickPhoto()} />
        </Glass>
      </ScrollView>
    </>
  );
}

function MiniSpark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const width = 72;
  const height = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <Svg width={width} height={height}>
      <Polyline points={points} fill="none" stroke="#1EE4E1" strokeWidth={1.5} />
    </Svg>
  );
}

const field = {
  color: colors.textPrimary,
  fontSize: 17,
  minHeight: 44,
};
