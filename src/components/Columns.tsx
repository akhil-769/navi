import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useWide } from '@/hooks/useAppWidth';

/** Two columns on a laptop; on phones the second simply follows the first. */
export function Columns({ children }: { children: [ReactNode, ReactNode] }) {
  const wide = useWide();
  return (
    <View style={wide && styles.row}>
      <View style={wide && styles.column}>{children[0]}</View>
      <View style={wide && styles.column}>{children[1]}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xxl },
  column: { flex: 1, minWidth: 0 },
});
