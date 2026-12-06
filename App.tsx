import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {HomeScreen} from './src/screens/home';
import {SplashScreen} from './src/screens/splash';
import {colors} from './src/theme';

type AppStage = 'splash' | 'home';

function App() {
  const [stage, setStage] = useState<AppStage>('splash');

  const handleSplashComplete = useCallback(() => {
    setStage('home');
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <HomeScreen />
        {stage === 'splash' ? (
          <SplashScreen onComplete={handleSplashComplete} />
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
});

export default App;
