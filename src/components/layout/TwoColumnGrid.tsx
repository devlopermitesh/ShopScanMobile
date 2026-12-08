import React, { Children, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { spacing } from '@/theme';

export type TwoColumnGridProps = React.PropsWithChildren<{
  minColumnWidth?: number;
}>;

export function TwoColumnGrid({
  children,
  minColumnWidth = 145,
}: TwoColumnGridProps) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const twoColumns =
    width >= minColumnWidth * 2 * Math.max(1, fontScale) + spacing.sm;
  const cellWidth = twoColumns ? (width - spacing.sm) / 2 : '100%';

  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={styles.grid}
    >
      {Children.map(
        children,
        child => child && <View style={{ width: cellWidth }}>{child}</View>,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
