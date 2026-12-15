import { useCallback, useState } from 'react';
import { Animated } from 'react-native';

/**
 * Léger enfoncement à la pression. Le retour se fait au ressort, pour une
 * détente plus naturelle que l'aller.
 */
export function usePressScale(depth = 0.975) {
  const [scale] = useState(() => new Animated.Value(1));

  const pressIn = useCallback(() => {
    Animated.timing(scale, {
      toValue: depth,
      duration: 90,
      useNativeDriver: true,
    }).start();
  }, [depth, scale]);

  const pressOut = useCallback(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 160,
      useNativeDriver: true,
    }).start();
  }, [scale]);

  return { scale, pressIn, pressOut };
}
