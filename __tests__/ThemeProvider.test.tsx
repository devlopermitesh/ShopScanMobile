import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useAppTheme } from '@/providers/ThemeProvider';
import { useThemeStore } from '@/store/theme.store';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  default: () => 'dark',
  __esModule: true,
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function ThemeProbe() {
  const { ready, theme, preference } = useAppTheme();
  return <Text>{ready ? `${preference}:${theme.mode}` : 'Loading theme'}</Text>;
}

test('hydrates an explicit theme, switches, and persists system mode', async () => {
  await AsyncStorage.setItem(
    'storescan.theme',
    JSON.stringify({ state: { preference: 'light' }, version: 0 }),
  );
  const create = () =>
    ReactTestRenderer.create(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
  let renderer: ReturnType<typeof create> | undefined;

  await ReactTestRenderer.act(async () => {
    renderer = create();
  });
  expect(JSON.stringify(renderer?.toJSON())).toContain('light:light');

  await ReactTestRenderer.act(async () =>
    useThemeStore.getState().setPreference('dark'),
  );
  expect(JSON.stringify(renderer?.toJSON())).toContain('dark:dark');

  await ReactTestRenderer.act(async () =>
    useThemeStore.getState().setPreference('system'),
  );
  expect(JSON.stringify(renderer?.toJSON())).toContain('system:dark');
  expect(
    JSON.parse((await AsyncStorage.getItem('storescan.theme')) ?? '{}').state,
  ).toEqual({ preference: 'system' });

  await ReactTestRenderer.act(async () => renderer?.unmount());
});
