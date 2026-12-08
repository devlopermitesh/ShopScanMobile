import React, {useEffect, useRef} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BootSplash from 'react-native-bootsplash';
import {StoreScanLogo} from '@/components/branding';
import {brand, colors, typography} from '@/theme';

type SplashScreenProps = {
  onComplete: () => void;
};

const LOGO_SIZE = 120;
const HOLD_DURATION_MS = 350;

export function SplashScreen({onComplete}: SplashScreenProps) {
  const logoScale = useRef(new Animated.Value(0.94)).current;
  const logoOpacity = useRef(new Animated.Value(1)).current;
  const brandOpacity = useRef(new Animated.Value(0)).current;
  const brandTranslateY = useRef(new Animated.Value(10)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const hasCompleted = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const complete = () => {
      if (hasCompleted.current) {
        return;
      }
      hasCompleted.current = true;
      onComplete();
    };

    const run = async () => {
      let reduceMotion = false;
      try {
        reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      } catch {
        reduceMotion = false;
      }

      if (!isMounted) {
        return;
      }

      // Reveal the React Native screen that matches the native splash exactly.
      try {
        await BootSplash.hide({fade: false});
      } catch {
        // If hide fails, continue with the in-app animation.
      }

      if (!isMounted) {
        return;
      }

      if (reduceMotion) {
        logoScale.setValue(1);
        logoOpacity.setValue(1);
        brandOpacity.setValue(1);
        brandTranslateY.setValue(0);
        let fade: Animated.CompositeAnimation | undefined;
        const timer = setTimeout(() => {
          if (!isMounted) return;
          fade = Animated.timing(screenOpacity, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          });
          fade.start(({finished}) => {
            if (finished && isMounted) {
              complete();
            }
          });
        }, 700);
        return () => {
          clearTimeout(timer);
          fade?.stop();
        };
      }

      const sequence = Animated.sequence([
        Animated.parallel([
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 520,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(brandOpacity, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(brandTranslateY, {
            toValue: 0,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(HOLD_DURATION_MS),
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: 320,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]);

      sequence.start(({finished}) => {
        if (finished && isMounted) {
          complete();
        }
      });

      return () => {
        sequence.stop();
      };
    };

    const cleanupPromise = run();

    return () => {
      isMounted = false;
      cleanupPromise.then(cleanup => {
        if (typeof cleanup === 'function') {
          cleanup();
        }
      });
    };
  }, [
    brandOpacity,
    brandTranslateY,
    logoOpacity,
    logoScale,
    onComplete,
    screenOpacity,
  ]);

  useEffect(() => {
    StatusBar.setBarStyle('light-content', true);
  }, []);

  return (
    <Animated.View style={[styles.container, {opacity: screenOpacity}]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.content} accessible accessibilityLabel="StoreScan loading screen">
        <Animated.View
          style={[
            styles.logoWrap,
            {
              opacity: logoOpacity,
              transform: [{scale: logoScale}],
            },
          ]}>
          <StoreScanLogo size={LOGO_SIZE} variant="white" />
        </Animated.View>
        <Animated.View
          style={{
            opacity: brandOpacity,
            transform: [{translateY: brandTranslateY}],
          }}>
          <Text style={styles.brandName}>{brand.name}</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.brandBackground,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoWrap: {
    marginBottom: 22,
  },
  brandName: {
    ...typography.brandName,
    color: colors.textOnBrand,
    textAlign: 'center',
  },
});
