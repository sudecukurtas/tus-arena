// Tanıtımdan sonra gelen giriş / kayıt ekranı. Hesapsız devam etmek de mümkün.
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useCloud } from '../context/CloudContext';

interface Props {
  onContinueAsGuest: () => void;
}

export const AuthScreen: React.FC<Props> = ({ onContinueAsGuest }) => {
  const { theme, userStats, updateUserProfile } = useApp();
  const cloud = useCloud();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [name, setName] = useState(userStats.name === 'Dr. Aday' ? '' : userStats.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async () => {
    if (mode === 'signup' && name.trim().length < 2) {
      setNote({ ok: false, text: 'Adını yaz (yorumlarda bu ad görünür).' });
      return;
    }
    if (!email.includes('@') || password.length < 6) {
      setNote({ ok: false, text: 'Geçerli bir e-posta ve en az 6 karakterli şifre gir.' });
      return;
    }
    setBusy(true);
    setNote(null);
    let err: string | null;
    if (mode === 'signup') {
      const display = name.trim().slice(0, 40);
      updateUserProfile(display, userStats.targetScore, userStats.targetBranch);
      err = await cloud.signUp(email, password, display);
    } else {
      err = await cloud.signIn(email, password);
    }
    setBusy(false);
    if (err) {
      const ok = err.startsWith('Kayıt tamam');
      setNote({ ok, text: err });
      if (ok) {
        setMode('signin');
        setPassword('');
      }
    }
    // Başarılı girişte oturum açılır; üst bileşen ana sayfaya geçer.
  };

  const input = [styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.cardBackground }];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Image source={require('../../assets/icon.png')} style={styles.logo} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {mode === 'signup' ? 'Hesabını oluştur' : 'Tekrar hoş geldin'}
          </Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            {mode === 'signup'
              ? 'İlerlemen telefon, tablet ve bilgisayarında eşitlensin; sıralamaya ve tartışmalara katıl.'
              : 'Kaldığın yerden devam et.'}
          </Text>

          <View style={[styles.segment, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
            {(['signup', 'signin'] as const).map(m => (
              <TouchableOpacity
                key={m}
                style={[styles.segBtn, mode === m && { backgroundColor: theme.primary }]}
                onPress={() => {
                  setMode(m);
                  setNote(null);
                }}
              >
                <Text style={[styles.segText, { color: mode === m ? '#FFF' : theme.textSecondary }]}>
                  {m === 'signup' ? 'Kayıt ol' : 'Giriş yap'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === 'signup' && (
            <View>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Adın</Text>
              <TextInput
                style={input}
                value={name}
                onChangeText={setName}
                placeholder="Örn: Dr. Ayşe"
                placeholderTextColor={theme.textMuted}
                maxLength={40}
                textContentType="name"
              />
            </View>
          )}

          <Text style={[styles.label, { color: theme.textSecondary }]}>E-posta</Text>
          <TextInput
            style={input}
            value={email}
            onChangeText={setEmail}
            placeholder="ornek@mail.com"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>Şifre</Text>
          <View>
            <TextInput
              style={[...input, { paddingRight: 44 }]}
              value={password}
              onChangeText={setPassword}
              placeholder="En az 6 karakter"
              placeholderTextColor={theme.textMuted}
              secureTextEntry={!showPass}
              textContentType={mode === 'signup' ? 'newPassword' : 'password'}
              onSubmitEditing={submit}
            />
            <TouchableOpacity style={styles.eye} onPress={() => setShowPass(s => !s)} hitSlop={8}>
              <Ionicons name={showPass ? 'eye-off' : 'eye'} size={20} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {note && <Text style={[styles.note, { color: note.ok ? theme.accent : theme.danger }]}>{note.text}</Text>}

          <TouchableOpacity activeOpacity={0.9} onPress={submit} disabled={busy} style={styles.ctaWrap}>
            <LinearGradient colors={[theme.primary, '#7A5CFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
              {busy ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.ctaText}>{mode === 'signup' ? 'Kayıt ol' : 'Giriş yap'}</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {mode === 'signup' && (
            <Text style={[styles.terms, { color: theme.textMuted }]}>
              Kayıt olarak, yorumlarda saygılı olmayı ve hasta bilgisi paylaşmamayı kabul edersin.
            </Text>
          )}

          <TouchableOpacity onPress={onContinueAsGuest} style={styles.guest} hitSlop={8}>
            <Text style={[styles.guestText, { color: theme.textSecondary }]}>Hesapsız devam et</Text>
            <Text style={[styles.guestSub, { color: theme.textMuted }]}>
              İlerlemen sadece bu cihazda kalır. Sonra Profil'den giriş yapabilirsin.
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  inner: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  logo: { width: 72, height: 72, borderRadius: 20, marginBottom: 18 },
  title: { fontSize: 28, fontWeight: '900' },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 20 },
  segment: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, marginBottom: 16 },
  segBtn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  segText: { fontSize: 14, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6, marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 50, fontSize: 15, marginBottom: 10 },
  eye: { position: 'absolute', right: 14, top: 15 },
  note: { fontSize: 13, fontWeight: '700', marginVertical: 6, lineHeight: 18 },
  ctaWrap: { borderRadius: 16, overflow: 'hidden', marginTop: 8 },
  cta: { paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  terms: { fontSize: 11, textAlign: 'center', marginTop: 10, lineHeight: 16 },
  guest: { alignItems: 'center', marginTop: 26 },
  guestText: { fontSize: 14, fontWeight: '800', textDecorationLine: 'underline' },
  guestSub: { fontSize: 11, marginTop: 4, textAlign: 'center' },
});
