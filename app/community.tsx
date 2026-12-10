import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, TextInput } from 'react-native';

import { useAuth } from '@/features/auth/session';
import { useApp } from '@/features/state';
import { supabase } from '@/features/supabase/client';
import { Button } from '@/ui/button';
import { Glass } from '@/ui/glass';
import { PressableScale } from '@/ui/pressable';
import { AppText } from '@/ui/text';
import { colors, space } from '@/ui/theme';

type Post = { id: string; body: string; author_id: string };

export default function CommunityScreen() {
  const { t } = useApp();
  const auth = useAuth();
  const [posts, setPosts] = useState<Post[]>(Platform.OS === 'web' ? [{ id: '1', body: 'Bench 42.5 for 8. Smooth.', author_id: 'ada' }, { id: '2', body: 'Easy run, 5k, legs still from squats.', author_id: 'kai' }] : []);
  const [body, setBody] = useState('');
  const [board, setBoard] = useState<{ username: string; workouts: number }[]>([]);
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
        {!auth.session ? <AppText variant="body">{t('signInRequired')}</AppText> : null}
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
            <AppText variant="body">{post.body}</AppText>
            {auth.session ? (
              <PressableScale haptic="light" onPress={() => void supabase().from('likes').insert({ post_id: post.id, user_id: auth.session?.user.id })}>
                <AppText variant="footnote" tone="accent">{t('like')}</AppText>
              </PressableScale>
            ) : null}
          </Glass>
        ))}
        <Glass>
          <AppText variant="headline">{t('leaderboard')}</AppText>
          {board.map((row) => (
            <AppText key={row.username} variant="body">{row.username} · {row.workouts}</AppText>
          ))}
        </Glass>
      </ScrollView>
    </>
  );
}

const field = { color: colors.textPrimary, fontSize: 17, minHeight: 72 };
