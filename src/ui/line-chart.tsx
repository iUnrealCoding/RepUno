import Svg, { Polygon, Polyline } from 'react-native-svg';

export function LineChart({ values, color, height = 140 }: { values: number[]; color: string; height?: number }) {
  if (values.length < 2) return null;
  const width = 320;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = values.map((value, index) => {
    const x = (index / (values.length - 1)) * (width - 12) + 6;
    const y = height - 10 - ((value - min) / span) * (height - 20);
    return { x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `${coords[0]?.x},${height - 8} ${line} ${coords[coords.length - 1]?.x},${height - 8}`;
  const average = values.map((_, index) => {
    const slice = values.slice(Math.max(0, index - 6), index + 1);
    return slice.reduce((sum, value) => sum + value, 0) / slice.length;
  });
  const averageLine = average.map((value, index) => {
    const x = (index / (values.length - 1)) * (width - 12) + 6;
    const y = height - 10 - ((value - min) / span) * (height - 20);
    return `${x},${y}`;
  }).join(' ');
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Polygon points={area} fill="#FA114F" opacity={0.35} />
      <Polyline points={line} fill="none" stroke="#FA114F" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <Polyline points={averageLine} fill="none" stroke="#1EE4E1" strokeWidth={1.5} strokeDasharray="5 4" />
    </Svg>
  );
}
