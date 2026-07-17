import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

export function SymbolIcon({
  name,
  color,
  size = 24,
  weight = 'regular',
  style,
}: {
  name: SFSymbol;
  color: ColorValue;
  size?: number;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SymbolView
      name={name}
      tintColor={color}
      size={size}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={style}
    />
  );
}
