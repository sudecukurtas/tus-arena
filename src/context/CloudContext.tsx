// Hesap (Supabase Auth) + ilerlemenin cihazlar arası otomatik senkronu.
//
// Senkron kuralı: "en son değişen kazanır". Her cihaz ilerlemenin son değişiklik
// zamanını (userStats.updatedAt) tutar. Giriş yapılınca, uygulama öne gelince ve
// periyodik olarak buluttaki kopyayla karşılaştırılır; yeni olan diğerinin yerine geçer.
// Bir cihazda İLK kez giriş yapıldığında iki tarafta da ilerleme varsa hangisinin
// kalacağını kullanıcı seçer (sessizce veri kaybı olmasın diye).
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase, cloudEnabled } from '../lib/supabase';
import { useApp } from './AppContext';
import { UserStats } from '../types';

const SYNCED_USER_KEY = '@tus_arena_synced_user_v1';
const PUSH_DELAY_MS = 4000;
const PULL_EVERY_MS = 5 * 60 * 1000;

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'ok' | 'error' | 'conflict';

export interface SyncConflict {
  remote: UserStats;
  remoteUpdatedAt: number;
}

interface CloudContextType {
  enabled: boolean;
  session: Session | null;
  email: string | null;
  status: SyncStatus;
  lastSyncedAt: number | null;
  message: string | null;
  conflict: SyncConflict | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, displayName?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  resolveConflict: (keep: 'remote' | 'local') => Promise<void>;
}

const CloudContext = createContext<CloudContextType | undefined>(undefined);

const hasProgress = (s: UserStats) =>
  s.totalQuestionsSolved > 0 || s.mockExamsHistory.length > 0 || Object.keys(s.cardSrs).length > 0 || s.duelsPlayed > 0;

function authErrorTr(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'E-posta ya da şifre hatalı.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Bu e-posta zaten kayıtlı, giriş yap.';
  if (m.includes('email not confirmed')) return 'E-postanı onaylaman gerekiyor; gelen kutunu kontrol et.';
  if (m.includes('password')) return 'Şifre en az 6 karakter olmalı.';
  if (m.includes('rate limit')) return 'Çok fazla deneme yapıldı, biraz sonra tekrar dene.';
  return 'İşlem yapılamadı: ' + msg;
}

export const CloudProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userStats, replaceUserStats, loaded } = useApp();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<SyncStatus>(cloudEnabled ? 'idle' : 'off');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SyncConflict | null>(null);

  // Senkron hazır mı (ilk karşılaştırma bitti ve çakışma yok) → ancak o zaman otomatik gönder.
  const readyRef = useRef(false);
  const statsRef = useRef(userStats);
  statsRef.current = userStats;
  const lastPushedRef = useRef<number>(0);
  const busyRef = useRef(false);

  // --- Oturum ---
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  const push = useCallback(async () => {
    if (!supabase || !userId) return;
    const s = statsRef.current;
    const ts = s.updatedAt || Date.now();
    setStatus('syncing');
    const { error } = await supabase
      .from('user_progress')
      .upsert({ user_id: userId, data: s, client_updated_at: ts });
    if (error) {
      setStatus('error');
      setMessage('Buluta gönderilemedi. İnternet gelince tekrar denenecek.');
      return;
    }
    // Yorumlarda görünen ad profildeki adla aynı kalsın
    supabase.from('profiles').update({ display_name: (s.name || 'Dr. Aday').slice(0, 40) }).eq('id', userId).then(() => {}, () => {});
    lastPushedRef.current = ts;
    setLastSyncedAt(Date.now());
    setStatus('ok');
    setMessage(null);
  }, [userId]);

  /** Buluttakiyle karşılaştırır; ilk girişte çakışma varsa kullanıcıya sorar. */
  const reconcile = useCallback(async () => {
    if (!supabase || !userId || busyRef.current) return;
    busyRef.current = true;
    try {
      setStatus('syncing');
      const { data, error } = await supabase
        .from('user_progress')
        .select('data, client_updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) {
        setStatus('error');
        setMessage('Bulut ile bağlantı kurulamadı.');
        return;
      }
      const local = statsRef.current;
      const localTs = local.updatedAt || 0;
      const syncedUser = await AsyncStorage.getItem(SYNCED_USER_KEY);
      const firstTimeHere = syncedUser !== userId;

      if (!data) {
        // Bulutta hiç kayıt yok → bu cihazdakini yükle
        await AsyncStorage.setItem(SYNCED_USER_KEY, userId);
        readyRef.current = true;
        await push();
        return;
      }

      const remoteTs = Number(data.client_updated_at) || 0;
      const remote = data.data as UserStats;

      if (firstTimeHere && hasProgress(local) && hasProgress(remote) && remoteTs !== localTs) {
        readyRef.current = false;
        setConflict({ remote, remoteUpdatedAt: remoteTs });
        setStatus('conflict');
        return;
      }

      await AsyncStorage.setItem(SYNCED_USER_KEY, userId);
      readyRef.current = true;
      if (remoteTs > localTs || (firstTimeHere && !hasProgress(local))) {
        replaceUserStats(remote);
        lastPushedRef.current = remoteTs;
        setLastSyncedAt(Date.now());
        setStatus('ok');
        setMessage(null);
      } else if (localTs > remoteTs) {
        await push();
      } else {
        lastPushedRef.current = localTs;
        setLastSyncedAt(Date.now());
        setStatus('ok');
      }
    } finally {
      busyRef.current = false;
    }
  }, [userId, push, replaceUserStats]);

  // Giriş yapılınca / uygulama açılınca ilk karşılaştırma
  useEffect(() => {
    readyRef.current = false;
    setConflict(null);
    if (!userId) {
      setStatus(cloudEnabled ? 'idle' : 'off');
      return;
    }
    if (loaded) reconcile();
  }, [userId, loaded, reconcile]);

  // Yerel değişiklikleri kısa bir gecikmeyle gönder
  useEffect(() => {
    if (!userId || !readyRef.current) return;
    const ts = userStats.updatedAt || 0;
    if (ts <= lastPushedRef.current) return;
    const t = setTimeout(() => push(), PUSH_DELAY_MS);
    return () => clearTimeout(t);
  }, [userStats.updatedAt, userId, push]);

  // Öne gelince ve periyodik olarak diğer cihazlardaki değişiklikleri çek
  useEffect(() => {
    if (!userId) return;
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active' && readyRef.current) reconcile();
    });
    const iv = setInterval(() => {
      if (readyRef.current) reconcile();
    }, PULL_EVERY_MS);
    return () => {
      sub.remove();
      clearInterval(iv);
    };
  }, [userId, reconcile]);

  const resolveConflict = async (keep: 'remote' | 'local') => {
    if (!conflict || !userId) return;
    await AsyncStorage.setItem(SYNCED_USER_KEY, userId);
    if (keep === 'remote') {
      replaceUserStats(conflict.remote);
      lastPushedRef.current = conflict.remoteUpdatedAt;
      setConflict(null);
      readyRef.current = true;
      setLastSyncedAt(Date.now());
      setStatus('ok');
    } else {
      setConflict(null);
      readyRef.current = true;
      statsRef.current = { ...statsRef.current, updatedAt: Date.now() };
      await push();
    }
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) return 'Bulut yapılandırılmamış.';
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? authErrorTr(error.message) : null;
  };

  const signUp = async (email: string, password: string, displayName?: string) => {
    if (!supabase) return 'Bulut yapılandırılmamış.';
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: (displayName || statsRef.current.name || 'Dr. Aday').slice(0, 40) } },
    });
    if (error) return authErrorTr(error.message);
    if (!data.session) return 'Kayıt tamam! E-postana gelen onay bağlantısına tıkla, sonra giriş yap.';
    return null;
  };

  const signOut = async () => {
    if (!supabase) return;
    // Son değişiklikler gitsin
    if (readyRef.current && (statsRef.current.updatedAt || 0) > lastPushedRef.current) await push();
    await supabase.auth.signOut();
    readyRef.current = false;
    setLastSyncedAt(null);
    setMessage(null);
  };

  return (
    <CloudContext.Provider
      value={{
        enabled: cloudEnabled,
        session,
        email: session?.user.email ?? null,
        status,
        lastSyncedAt,
        message,
        conflict,
        signIn,
        signUp,
        signOut,
        syncNow: reconcile,
        resolveConflict,
      }}
    >
      {children}
    </CloudContext.Provider>
  );
};

export const useCloud = () => {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error('useCloud must be used within a CloudProvider');
  return ctx;
};
