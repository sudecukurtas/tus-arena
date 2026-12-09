import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppProvider, useApp } from './src/context/AppContext';
import { CloudProvider, useCloud } from './src/context/CloudContext';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { Header } from './src/components/Header';
import { TabBar, TabKey } from './src/components/TabBar';
import { LeaderboardModal } from './src/components/LeaderboardModal';

import { HomeScreen } from './src/screens/HomeScreen';
import { DuelArenaScreen } from './src/screens/DuelArenaScreen';
import { QuestionsScreen } from './src/screens/QuestionsScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { StatsScreen } from './src/screens/StatsScreen';

/** Tanıtım + giriş akışı bir kez tamamlandı mı */
const INTRO_DONE_KEY = '@tus_arena_intro_done_v1';
const MIN_SPLASH_MS = 900;

type Stage = 'loading' | 'intro' | 'auth' | 'app';

/** Açılış ekranı → (ilk sefer) tanıtım → giriş → ana uygulama; geçişler yumuşak. */
function Root() {
  const { theme, loaded } = useApp();
  const cloud = useCloud();
  const [stage, setStage] = useState<Stage>('loading');
  const [introDone, setIntroDone] = useState<boolean | null>(null);
  const [splashMin, setSplashMin] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const t = setTimeout(() => setSplashMin(true), MIN_SPLASH_MS);
    AsyncStorage.getItem(INTRO_DONE_KEY)
      .then(v => setIntroDone(v === '1'))
      .catch(() => setIntroDone(false));
    return () => clearTimeout(t);
  }, []);

  // Açılış ekranından çıkış
  useEffect(() => {
    if (stage === 'loading' && loaded && splashMin && introDone !== null) {
      setStage(introDone ? 'app' : 'intro');
    }
  }, [stage, loaded, splashMin, introDone]);

  // Her aşama değişiminde içeriği yumuşakça göster
  useEffect(() => {
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 380, useNativeDriver: true }).start();
  }, [stage]);

  const finish = () => {
    AsyncStorage.setItem(INTRO_DONE_KEY, '1').catch(() => {});
    setStage('app');
  };

  // Giriş ekranındayken oturum açılırsa ana sayfaya geç
  useEffect(() => {
    if (stage === 'auth' && cloud.session) finish();
  }, [stage, cloud.session]);

  const afterIntro = () => (cloud.enabled && !cloud.session ? setStage('auth') : finish());

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Animated.View style={{ flex: 1, opacity }}>
        {stage === 'loading' && <SplashView />}
        {stage === 'intro' && (
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
            <StatusBar style="light" />
            <OnboardingScreen onDone={afterIntro} />
          </SafeAreaView>
        )}
        {stage === 'auth' && (
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
            <StatusBar style="light" />
            <AuthScreen onContinueAsGuest={finish} />
          </SafeAreaView>
        )}
        {stage === 'app' && <MainApp />}
      </Animated.View>
    </View>
  );
}

function SplashView() {
  const { theme } = useApp();
  const scale = useRef(new Animated.Value(0.85)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  }, []);
  return (
    <View style={styles.splash}>
      <StatusBar style="light" />
      <Animated.View style={{ alignItems: 'center', transform: [{ scale }] }}>
        <Image source={require('./assets/icon.png')} style={styles.splashLogo} />
        <Text style={[styles.splashTitle, { color: theme.textPrimary }]}>TUS ARENA</Text>
        <Text style={[styles.splashSub, { color: theme.textMuted }]}>Soru • Deneme • Tekrar</Text>
      </Animated.View>
    </View>
  );
}

function MainApp() {
  const { userStats, isDarkMode, theme } = useApp();
  const [currentTab, setCurrentTab] = useState<TabKey>('home');
  const [leaderboardVisible, setLeaderboardVisible] = useState<boolean>(false);

  const getHeaderTitle = () => {
    switch (currentTab) {
      case 'home':
        return 'ARENA';
      case 'duel':
        return '1v1 DÜELLO';
      case 'questions':
        return 'SORU BANKASI';
      case 'notes':
        return 'SPOT & KARTLAR';
      case 'stats':
        return 'ANALİZ';
      case 'profile':
        return 'PROFİL & HATA';
      default:
        return 'ARENA';
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />

      {/* Top Header */}
      <Header
        title={getHeaderTitle()}
        onOpenLeaderboard={() => setLeaderboardVisible(true)}
      />

      {/* Main Content Area */}
      <View style={[styles.screenContainer, { backgroundColor: theme.background }]}>
        {currentTab === 'home' && (
          <HomeScreen
            onNavigateTab={(tab) => setCurrentTab(tab)}
            onOpenLeaderboard={() => setLeaderboardVisible(true)}
          />
        )}
        {currentTab === 'duel' && <DuelArenaScreen />}
        {currentTab === 'questions' && <QuestionsScreen />}
        {currentTab === 'notes' && <NotesScreen />}
        {currentTab === 'stats' && <StatsScreen />}
        {currentTab === 'profile' && <ProfileScreen />}
      </View>

      {/* Bottom Tab Bar */}
      <TabBar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        errorCount={userStats.errorNotebookIds.length}
      />

      {/* Leaderboard & League Modal */}
      <LeaderboardModal
        visible={leaderboardVisible}
        onClose={() => setLeaderboardVisible(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <CloudProvider>
          <Root />
        </CloudProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F1629',
  },
  screenContainer: {
    flex: 1,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070B16',
  },
  splashLogo: {
    width: 96,
    height: 96,
    borderRadius: 26,
    marginBottom: 18,
  },
  splashTitle: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 4,
  },
  splashSub: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 1,
  },
});
