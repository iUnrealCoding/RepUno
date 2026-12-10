import { useVideoPlayer, VideoView } from 'expo-video';

export function ExerciseDemo({ url }: { url: string | null }) {
  if (!url) return null;
  return <Clip url={url} />;
}

function Clip({ url }: { url: string }) {
  const player = useVideoPlayer(url, (instance) => {
    instance.loop = true;
  });
  return <VideoView player={player} style={{ height: 220, borderRadius: 16 }} nativeControls contentFit="contain" />;
}
