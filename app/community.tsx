import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Dumbbell, Heart, MessageCircle } from 'lucide-react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Post = { id: string; body: string; author_id: string };

export default function CommunityScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const [posts, setPosts] = useState<Post[]>(Platform.OS === 'web' ? [{ id: '1', body: 'Bench 42.5 for 8. Smooth.', author_id: 'ada' }, { id: '2', body: 'Easy run, 5k, legs still from squats.', author_id: 'kai' }] : []);
  const [body, setBody] = useState('');
  const [board, setBoard] = useState<{ username: string; workouts: number }[]>(Platform.OS === 'web' ? [{ username: 'Ada', workouts: 18 }, { username: 'Kai', workouts: 14 }, { username: 'Noor', workouts: 11 }] : []);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const { data, error: readError } = await supabase().from('posts').select('id, body, author_id').eq('hidden', false).order('created_at', { ascending: false }).limit(30);
    if (readError) setError(readError.message);
    setPosts(data ?? []);
    const leaders = await supabase().from('leaderboard').select('username, workouts').order('workouts', { ascending: false }).limit(10);
    setBoard(leaders.data ?? []);
  }

  useFocusEffect(
    useCallback(() => {
      if (!auth.session) return;
      void load();
    }, [auth.session]),
  );

  async function publish() {
    if (!auth.session || !body.trim()) return;
    const { error: writeError } = await supabase().from('posts').insert({ author_id: auth.session.user.id, body: body.trim() });
    if (writeError) setError(writeError.message);
    setBody('');
    await load();
  }

  return (
    <>
      <Stack.Title large>{t('community')}</Stack.Title>
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl, gap: space.md }}>
        {!auth.session && posts.length === 0 ? <AppText variant="body">{t('signInRequired')}</AppText> : null}
        {error ? <AppText variant="footnote" tone="move">{error}</AppText> : null}
        {auth.session ? (
          <Glass style={{ gap: space.sm }}>
            <TextInput value={body} onChangeText={setBody} placeholder={t('postPlaceholder')} placeholderTextColor={colors.textTertiary} style={field} />
            <Button label={t('post')} onPress={() => void publish()} />
          </Glass>
        ) : null}
        {posts.length === 0 ? <AppText variant="body" tone="secondary">{t('noPosts')}</AppText> : null}
        {posts.map((post) => (
          <Glass key={post.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.hairlineStrong, alignItems: 'center', justifyContent: 'center' }}>
                <AppText variant="headline">{post.author_id.slice(0, 1).toUpperCase()}</AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="headline">{post.author_id}</AppText>
                <AppText variant="caption1" tone="tertiary">{t('today')}</AppText>
              </View>
            </View>
            <AppText variant="body">{post.body}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Dumbbell color={colors.textSecondary} size={16} strokeWidth={1.75} />
              <AppText variant="footnote" tone="secondary">{t('train')}</AppText>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Heart color="#FFFFFF" size={18} strokeWidth={1.75} />
                <AppText variant="footnote">{t('like')}</AppText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MessageCircle color={colors.textSecondary} size={18} strokeWidth={1.75} />
                <AppText variant="footnote" tone="secondary">0</AppText>
              </View>
            </View>
          </Glass>
        ))}
        <Glass style={{ gap: 12 }}>
          <AppText variant="headline">{t('leaderboard')}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 16 }}>
            {[board[1], board[0], board[2]].filter((row): row is { username: string; workouts: number } => row != null).map((row) => {
              const place = board.findIndex((item) => item.username === row.username);
              const metal = place === 0 ? ['#F6E27A', '#A67C2D'] : place === 1 ? ['#F4F4F5', '#8E8E93'] : ['#E7B48A', '#8C5A3C'];
              const size = place === 0 ? 72 : 56;
              return (
                <View key={row.username} style={{ alignItems: 'center', gap: 6 }}>
                  <LinearGradient colors={metal as [string, string]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
                    <AppText variant="headline" tone="ink">{row.username.slice(0, 1)}</AppText>
                  </LinearGradient>
                  <AppText variant="caption1">{row.username}</AppText>
                  <AppText variant="caption2" tone="tertiary">{row.workouts}</AppText>
                </View>
              );
            })}
          </View>
        </Glass>
      </ScrollView>
    </>
  );
}

const field = { color: colors.textPrimary, fontSize: 17, minHeight: 72 };
