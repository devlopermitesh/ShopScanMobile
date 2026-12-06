import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn().mockResolvedValue(undefined),
  isVisible: jest.fn().mockReturnValue(true),
  useHideAnimation: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => {
  const mockReact = require('react');
  const {View} = require('react-native');
  return {
    SafeAreaProvider: ({children}: {children: React.ReactNode}) =>
      mockReact.createElement(View, null, children),
    SafeAreaView: ({children}: {children: React.ReactNode}) =>
      mockReact.createElement(View, null, children),
    useSafeAreaInsets: () => ({top: 0, right: 0, bottom: 0, left: 0}),
  };
});

describe('App', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test('renders branded splash then transitions to home', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
    });

    const initialOutput = JSON.stringify(renderer!.toJSON());
    expect(initialOutput).toContain('StoreScan loading screen');
    expect(initialOutput).toContain('Welcome to StoreScan');

    await ReactTestRenderer.act(async () => {
      jest.advanceTimersByTime(2000);
    });

    const finalOutput = JSON.stringify(renderer!.toJSON());
    expect(finalOutput).toContain('Welcome to StoreScan');
    expect(finalOutput).toContain('Your business. At a glance.');
    expect(finalOutput).not.toContain('StoreScan loading screen');
  });
});
