import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';

import { addMeasurement, addPhoto, addWeight, listMeasurements, listPhotos, listWeights, type Measurement, type ProgressPhoto, type WeightPoint } from '@/db/body';
import { addDays, todayISO } from '@/features/dates';
import { useApp } from '@/features/state';
import { formatNumber, parseDecimal } from '@/features/units/convert';
import { Button } from '@/ui/button';
import { DisplayHeader } from '@/ui/hero';
import { Glass } from '@/ui/glass';
import { LineChart } from '@/ui/line-chart';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space, tabClearance } from '@/ui/theme';

export default function ProgressScreen() {
  const { t, language } = useApp();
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
  const [span, setSpan] = useState<30 | 90 | 180 | 365>(90);

  const load = useCallback(() => {
    setError(null);
    void Promise.all([listWeights(), listMeasurements(), listPhotos()])
      .then(([weightRows, measureRows, photoRows]) => {
        setWeights(weightRows);
        setMeasures(measureRows);
        setPhotos(photoRows);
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
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabClearance, gap: space.lg }}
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

        <PressableScale haptic="selection" onPress={() => router.push('/analytics')}>
          <Glass>
            <AppText variant="headline">{t('analytics')}</AppText>
            <AppText variant="footnote" tone="secondary">
              {t('weeklyVolume')}
            </AppText>
          </Glass>
        </PressableScale>
        <PressableScale haptic="selection" onPress={() => router.push('/recover')}>
          <Glass>
            <AppText variant="headline">{t('recover')}</AppText>
            <AppText variant="footnote" tone="secondary">
              {t('checkIn')}
            </AppText>
          </Glass>
        </PressableScale>
        <Glass style={{ gap: space.sm }}>
          <AppText variant="headline">{t('bodyWeight')}</AppText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([['1M', 30], ['3M', 90], ['6M', 180], ['1Y', 365]] as const).map(([label, days]) => {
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
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">{t('bodyWeight')}</AppText><AppText variant="title3">{formatNumber(shownWeights.at(-1)?.kg ?? 0, 1, language)}</AppText></Glass>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">{t('delta')}</AppText><AppText variant="title3">{formatNumber((shownWeights.at(-1)?.kg ?? 0) - (shownWeights[0]?.kg ?? 0), 1, language)}</AppText></Glass>
            <Glass style={{ flex: 1 }}><AppText variant="caption2" tone="tertiary">{t('goal')}</AppText><AppText variant="title3">62</AppText></Glass>
          </View>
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

const field = {
  color: colors.textPrimary,
  fontSize: 17,
  minHeight: 44,
};
