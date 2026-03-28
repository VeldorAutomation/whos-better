import { View, Text, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';

interface MacroProgressBarProps {
  label: string;
  current: number;
  target: number;
  unit: string;
}

export default function MacroProgressBar({ label, current, target, unit }: MacroProgressBarProps) {
  const animatedWidth = useRef(new Animated.Value(0)).current;
  const percentage = Math.min((current / target) * 100, 100);
  const isOver = current > target;
  const isNearTarget = percentage >= 80 && percentage < 100;

  useEffect(() => {
    Animated.spring(animatedWidth, {
      toValue: percentage,
      useNativeDriver: false,
      tension: 40,
      friction: 8,
    }).start();
  }, [percentage]);

  const getBarColor = () => {
    if (isOver) return '#ef4444';
    if (isNearTarget) return '#fbbf24';
    return '#4ade80';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          <Text style={[styles.current, isOver && styles.overValue]}>{Math.round(current)}</Text>
          <Text style={styles.separator}> / </Text>
          <Text style={styles.target}>{target}</Text>
          <Text style={styles.unit}> {unit}</Text>
        </Text>
      </View>

      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: animatedWidth.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0%', '100%'],
                }),
                backgroundColor: getBarColor()
              }
            ]}
          />
        </View>
        <Text style={[styles.percentage, isOver && styles.overValue]}>
          {Math.round(percentage)}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  values: {
    fontSize: 13,
  },
  current: {
    color: '#fff',
    fontWeight: '600',
  },
  separator: {
    color: '#666',
  },
  target: {
    color: '#999',
  },
  unit: {
    color: '#666',
    fontSize: 12,
  },
  overValue: {
    color: '#ef4444',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentage: {
    fontSize: 13,
    fontWeight: '600',
    color: '#999',
    minWidth: 40,
    textAlign: 'right',
  },
});
