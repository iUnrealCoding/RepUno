import Svg, { Polyline } from 'react-native-svg';

export function LineChart({ values, color, height = 140 }: { values: number[]; color: string; height?: number }) {
  if (values.length < 2) return null;
  const width = 320;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * (width - 12) + 6;
      const y = height - 10 - ((value - min) / span) * (height - 20);
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Polyline points={points} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
