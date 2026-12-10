import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function TabGlyph({ name, color, filled }: { name: string; color: string; filled: boolean }) {
  const fill = filled ? color : 'none';
  const stroke = color;
  if (name === 'home') {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" fill={fill} stroke={stroke} strokeWidth={1.6} />
      </Svg>
    );
  }
  if (name === 'train') {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Rect x={2} y={9} width={5} height={6} rx={1} fill={fill} stroke={stroke} strokeWidth={1.6} />
        <Rect x={17} y={9} width={5} height={6} rx={1} fill={fill} stroke={stroke} strokeWidth={1.6} />
        <Path d="M7 12h10" stroke={stroke} strokeWidth={1.6} />
      </Svg>
    );
  }
  if (name === 'progress') {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M4 18V6M4 18h16" stroke={stroke} strokeWidth={1.6} />
        <Path d="M7 14l4-4 3 3 5-6" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        {filled ? <Circle cx={19} cy={7} r={2} fill={color} /> : null}
      </Svg>
    );
  }
  if (name === 'nutrition') {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M8 3v8a3 3 0 0 0 6 0V3M11 3v18M18 3c1.5 4 1.5 8 0 12v6" fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={3.2} fill={fill} stroke={stroke} strokeWidth={1.6} />
      <Path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function MealGlyph({ name }: { name: string }) {
  const color = name === 'breakfast' ? '#FFD60A' : name === 'lunch' ? '#92E82A' : name === 'dinner' ? '#FA114F' : '#1EE4E1';
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={13} fill={color} opacity={0.2} />
      <Path d="M9 8v12M12 8v5a2 2 0 0 1-4 0V8M18 8c2 3 2 6 0 9v3" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
