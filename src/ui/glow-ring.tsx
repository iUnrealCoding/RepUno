import { BlurMask, Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { ReduceMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const SPRING = { mass: 0.6, damping: 11, stiffness: 78, reduceMotion: ReduceMotion.System };

function skiaReady(): boolean {
  try {
    return Boolean(Skia?.PathBuilder?.Make?.());
  } catch {
    return false;
  }
}

function arcPath(origin: number, side: number) {
  try {
    if (!Skia?.PathBuilder?.Make) return null;
    const drawn = Skia.PathBuilder.Make();
    drawn.addArc(Skia.XYWHRect(origin, origin, side, side), -90, 359.4);
    return drawn.build();
  } catch {
    return null;
  }
}

function SvgRing({
  progress,
  color,
  size,
  stroke,
  label,
  children,
}: {
  progress: number;
  color: string;
  size: number;
  stroke: number;
  label: string;
  children?: ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeOpacity={0.16} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeOpacity={0.45} strokeWidth={stroke + 8} fill="none" strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={offset} />
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={offset} />
      </Svg>
      {children}
    </View>
  );
}

export function GlowRing({
  progress,
  color,
  size,
  stroke,
  delayMs = 0,
  label,
  children,
}: {
  progress: number;
  color: string;
  size: number;
  stroke: number;
  delayMs?: number;
  label: string;
  children?: ReactNode;
}) {
  const end = useSharedValue(0);
  const pad = Math.ceil(stroke * 1.4);
  const canvas = size + pad * 2;
  const clamped = Math.max(0, Math.min(progress, 1));

  useEffect(() => {
    const spring = withSpring(clamped, SPRING);
    end.set(delayMs > 0 ? withDelay(delayMs, spring) : spring);
  }, [clamped, delayMs, end]);

  const path = useMemo(() => arcPath(pad + stroke / 2, size - stroke), [pad, size, stroke]);
  if (!path) return <SvgRing progress={clamped} color={color} size={size} stroke={stroke} label={label}>{children}</SvgRing>;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Canvas style={{ position: 'absolute', width: canvas, height: canvas, left: -pad, top: -pad }}>
        <Path path={path} style="stroke" strokeWidth={stroke} color={color} opacity={0.16} />
        {clamped > 0 ? (
          <>
            <Path path={path} style="stroke" strokeWidth={stroke} color={color} opacity={0.85} start={0} end={end} strokeCap="round">
              <BlurMask blur={stroke * 0.72} style="normal" />
            </Path>
            <Path path={path} style="stroke" strokeWidth={stroke} color={color} start={0} end={end} strokeCap="round" />
          </>
        ) : null}
      </Canvas>
      {children}
    </View>
  );
}

export function ActivityRings({
  size,
  tracks,
  children,
}: {
  size: number;
  tracks: { progress: number; color: string; label: string; delayMs?: number }[];
  children?: ReactNode;
}) {
  const stroke = Math.round(size * 0.052);
  const gap = Math.round(stroke * 0.72);
  const pad = Math.ceil(stroke * 1.5);
  const canvas = size + pad * 2;

  if (!skiaReady()) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {tracks.map((track, index) => {
          const ringSize = size - index * (stroke + gap) * 2;
          const offset = (size - ringSize) / 2;
          return (
            <View key={track.label} style={{ position: 'absolute', left: offset, top: offset }}>
              <SvgRing
                progress={Math.max(0, Math.min(track.progress, 1))}
                color={track.color}
                size={ringSize}
                stroke={stroke}
                label={track.label}
              />
            </View>
          );
        })}
        {children}
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Canvas style={{ position: 'absolute', width: canvas, height: canvas, left: -pad, top: -pad }}>
        {tracks.map((track, index) => (
          <RingArc
            key={track.label}
            progress={track.progress}
            color={track.color}
            delayMs={track.delayMs ?? index * 70}
            stroke={stroke}
            diameter={size - index * (stroke + gap) * 2}
            canvas={canvas}
          />
        ))}
      </Canvas>
      {children}
    </View>
  );
}

function RingArc({
  progress,
  color,
  delayMs,
  stroke,
  diameter,
  canvas,
}: {
  progress: number;
  color: string;
  delayMs: number;
  stroke: number;
  diameter: number;
  canvas: number;
}) {
  const end = useSharedValue(0);
  const clamped = Math.max(0, Math.min(progress, 1));

  useEffect(() => {
    const spring = withSpring(clamped, SPRING);
    end.set(withDelay(delayMs, spring));
  }, [clamped, delayMs, end]);

  const path = useMemo(() => arcPath((canvas - diameter) / 2 + stroke / 2, diameter - stroke), [canvas, diameter, stroke]);
  if (!path) return null;

  return (
    <>
      <Path path={path} style="stroke" strokeWidth={stroke} color={color} opacity={0.16} />
      {clamped > 0 ? (
        <>
          <Path path={path} style="stroke" strokeWidth={stroke} color={color} opacity={0.8} start={0} end={end} strokeCap="round">
            <BlurMask blur={stroke * 0.65} style="normal" />
          </Path>
          <Path path={path} style="stroke" strokeWidth={stroke} color={color} start={0} end={end} strokeCap="round" />
        </>
      ) : null}
    </>
  );
}
