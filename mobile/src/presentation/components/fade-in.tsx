import { useEffect, useState, type ReactNode } from 'react';
import { Animated, type ViewStyle } from 'react-native';
import { motion } from '../theme';

interface FadeInProps {
  children: ReactNode;
  /** Rang de l'élément dans sa liste, pour décaler légèrement les apparitions. */
  index?: number;
  style?: ViewStyle;
}

/**
 * Apparition en fondu accompagnée d'une courte remontée. Le décalage est
 * plafonné : au-delà de quelques éléments, l'attente se verrait.
 */
export function FadeIn({ children, index = 0, style }: FadeInProps) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.base,
      delay: Math.min(index, motion.maxStaggered) * motion.stagger,
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [index, progress]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Apparition plus marquée, réservée aux moments qui comptent : le ressort
 * donne au contenu l'air de se poser.
 */
export function ScaleIn({ children, style }: Omit<FadeInProps, 'index'>) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.spring(progress, {
      toValue: 1,
      friction: 7,
      tension: 70,
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  );
}
