import React, { useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useCloud } from '../context/CloudContext';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const STATUS_TEXT: Record<string, string> = {
  off: 'Bulut kapalı',
  idle: 'Bekliyor',
  syncing: 'Eşitleniyor…',
  ok: 'Eşitlendi',
  error: 'Eşitlenemedi',
  conflict: 'Seçim bekliyor',
};

export const AccountModal: React.FC<Props> = ({ visible, onClose }) => {
  const { theme, userStats } = useApp();
  const cloud = useCloud();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async () => {
    if (!email.includes('@') || password.length < 6) {
      setNote({ ok: false, text: 'Geçerli bir e-posta ve en az 6 karakterli şifre gir.' });
      return;
    }
    setBusy(true);
    setNote(null);
    const err = mode === 'signin' ? await cloud.signIn(email, password) : await cloud.signUp(email, password);
    setBusy(false);
    if (err) setNote({ ok: err.startsWith('Kayıt tamam'), text: err });
    else setPassword('');
  };

  const inputStyle = [styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surface2 }];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>☁️ Hesap & Senkron</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {!cloud.enabled ? (
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                Bu sürümde bulut bağlantısı yapılandırılmamış. Uygulama çevrimdışı çalışmaya devam eder; ilerlemeni
                Profil → "Yedekle & Cihaz Değiştir" ile taşıyabilirsin.
              </Text>
            ) : !cloud.session ? (
              <>
                <Text style={[styles.body, { color: theme.textSecondary, marginBottom: 12 }]}>
                  Giriş yapınca ilerlemen telefon, tablet ve bilgisayar arasında otomatik eşitlenir; Türkiye geneli
                  sıralama, "çözenlerin doğru oranı" ve soru yorumları açılır.
                </Text>
                <View style={[styles.segment, { backgroundColor: theme.surface2 }]}>
                  {(['signin', 'signup'] as const).map(m => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.segBtn, mode === m && { backgroundColor: theme.primary }]}
                      onPress={() => {
                        setMode(m);
                        setNote(null);
                      }}
                    >
                      <Text style={[styles.segText, { color: mode === m ? '#FFF' : theme.textSecondary }]}>
                        {m === 'signin' ? 'Giriş yap' : 'Kayıt ol'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={inputStyle}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="E-posta"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                />
                <TextInput
                  style={inputStyle}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Şifre (en az 6 karakter)"
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry
                  textContentType={mode === 'signup' ? 'newPassword' : 'password'}
                  onSubmitEditing={submit}
                />
                {mode === 'signup' && (
                  <Text style={[styles.hint, { color: theme.textMuted }]}>
                    Yorumlarda adın "{userStats.name}" olarak görünür (Profil'den değiştirebilirsin).
                  </Text>
                )}
                {note && <Text style={[styles.note, { color: note.ok ? theme.accent : theme.danger }]}>{note.text}</Text>}
                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.primary }]} onPress={submit} disabled={busy}>
                  {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryText}>{mode === 'signin' ? 'Giriş yap' : 'Hesap oluştur'}</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={[styles.row, { borderColor: theme.border }]}>
                  <Ionicons name="person-circle" size={22} color={theme.primary} />
                  <Text style={[styles.rowText, { color: theme.textPrimary }]} numberOfLines={1}>{cloud.email}</Text>
                </View>
                <View style={[styles.row, { borderColor: theme.border }]}>
                  <Ionicons
                    name={cloud.status === 'ok' ? 'cloud-done' : cloud.status === 'error' ? 'cloud-offline' : 'cloud'}
                    size={20}
                    color={cloud.status === 'ok' ? theme.accent : cloud.status === 'error' ? theme.danger : theme.textSecondary}
                  />
                  <Text style={[styles.rowText, { color: theme.textPrimary }]}>
                    {STATUS_TEXT[cloud.status]}
                    {cloud.lastSyncedAt ? ` • ${new Date(cloud.lastSyncedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </Text>
                  <TouchableOpacity onPress={cloud.syncNow} disabled={cloud.status === 'syncing' || cloud.status === 'conflict'}>
                    <Text style={[styles.link, { color: theme.primaryLight }]}>Şimdi eşitle</Text>
                  </TouchableOpacity>
                </View>
                {cloud.message && <Text style={[styles.note, { color: theme.danger }]}>{cloud.message}</Text>}

                {cloud.conflict && (
                  <View style={[styles.conflict, { borderColor: theme.accentGold + '88' }]}>
                    <Text style={[styles.conflictTitle, { color: theme.accentGold }]}>Hangi ilerleme kalsın?</Text>
                    <Text style={[styles.body, { color: theme.textSecondary }]}>
                      Hem bu cihazda hem hesabında kayıtlı ilerleme var. Seçmediğin taraf silinir.
                    </Text>
                    <TouchableOpacity
                      style={[styles.choice, { borderColor: theme.border }]}
                      onPress={() => cloud.resolveConflict('remote')}
                    >
                      <Text style={[styles.choiceTitle, { color: theme.textPrimary }]}>☁️ Hesabımdaki</Text>
                      <Text style={[styles.choiceSub, { color: theme.textSecondary }]}>
                        {cloud.conflict.remote.totalQuestionsSolved} soru • {cloud.conflict.remote.mockExamsHistory?.length || 0} deneme
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.choice, { borderColor: theme.border }]}
                      onPress={() => cloud.resolveConflict('local')}
                    >
                      <Text style={[styles.choiceTitle, { color: theme.textPrimary }]}>📱 Bu cihazdaki</Text>
                      <Text style={[styles.choiceSub, { color: theme.textSecondary }]}>
                        {userStats.totalQuestionsSolved} soru • {userStats.mockExamsHistory.length} deneme
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <Text style={[styles.hint, { color: theme.textMuted, marginTop: 10 }]}>
                  Aynı anda iki cihazda çalışırsan en son değişiklik yapılan cihazın kaydı geçerli olur.
                </Text>
                <TouchableOpacity style={[styles.ghostBtn, { borderColor: theme.border }]} onPress={cloud.signOut}>
                  <Text style={[styles.ghostText, { color: theme.textSecondary }]}>Çıkış yap</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '900' },
  body: { fontSize: 12, lineHeight: 18 },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 3, marginBottom: 12 },
  segBtn: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  segText: { fontSize: 13, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 14, marginBottom: 10 },
  hint: { fontSize: 11, lineHeight: 16 },
  note: { fontSize: 12, fontWeight: '700', marginVertical: 6 },
  primaryBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  primaryText: { color: '#FFF', fontSize: 15, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1 },
  rowText: { flex: 1, fontSize: 13, fontWeight: '700' },
  link: { fontSize: 12, fontWeight: '800' },
  conflict: { borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 12, gap: 8 },
  conflictTitle: { fontSize: 14, fontWeight: '900' },
  choice: { borderWidth: 1, borderRadius: 12, padding: 12 },
  choiceTitle: { fontSize: 14, fontWeight: '900' },
  choiceSub: { fontSize: 11, marginTop: 2 },
  ghostBtn: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  ghostText: { fontSize: 14, fontWeight: '800' },
});
