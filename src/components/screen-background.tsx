import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export function ScreenBackground({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <LinearGradient
      colors={['#F3FAFF', '#FFFFFF', '#F8FCFF']}
      locations={[0, 0.5, 1]}
      style={[{ flex: 1 }, style]}
    >
      {children}
    </LinearGradient>
  );
}
