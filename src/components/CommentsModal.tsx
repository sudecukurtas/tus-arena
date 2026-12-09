import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { listComments, addComment, deleteComment, reportComment, CommentItem } from '../lib/cloud';

interface Props {
  visible: boolean;
  questionId: string;
  title: string;
  onClose: () => void;
  onCountChange?: (n: number) => void;
}

const timeAgo = (iso: string) => {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'az önce';
  if (min < 60) return `${min} dk`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} sa`;
  return `${Math.floor(h / 24)} g`;
};

export const CommentsModal: React.FC<Props> = ({ visible, questionId, title, onClose, onCountChange }) => {
  const { theme } = useApp();
  const [items, setItems] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reported, setReported] = useState<number[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listComments(questionId);
      setItems(list);
      onCountChange?.(list.length);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [questionId]);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  const send = async () => {
    if (draft.trim().length < 2) return;
    setSending(true);
    setError(null);
    try {
      await addComment(questionId, draft);
      setDraft('');
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await deleteComment(id);
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const report = async (id: number) => {
    try {
      await reportComment(id);
      setReported(r => [...r, id]);
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: theme.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.top, { borderBottomColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>💬 Tartışma</Text>
            <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>{title}</Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          {loading && items.length === 0 ? (
            <ActivityIndicator color={theme.primary} style={{ marginTop: 30 }} />
          ) : items.length === 0 ? (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              Henüz yorum yok. Takıldığın noktayı, kodlamanı ya da kaynağını ilk sen paylaş.
            </Text>
          ) : (
            items.map(c => (
              <View key={c.id} style={[styles.item, { backgroundColor: theme.cardBackground, borderColor: c.mine ? theme.primary + '55' : theme.border }]}>
                <View style={styles.itemHead}>
                  <Text style={[styles.author, { color: c.mine ? theme.primaryLight : theme.textPrimary }]}>
                    {c.author}{c.mine ? ' (sen)' : ''}
                  </Text>
                  <Text style={[styles.time, { color: theme.textMuted }]}>{timeAgo(c.created_at)}</Text>
                </View>
                <Text style={[styles.body, { color: theme.textPrimary }]}>{c.body}</Text>
                <View style={styles.itemActions}>
                  {c.mine ? (
                    <TouchableOpacity onPress={() => remove(c.id)}>
                      <Text style={[styles.action, { color: theme.danger }]}>Sil</Text>
                    </TouchableOpacity>
                  ) : reported.includes(c.id) ? (
                    <Text style={[styles.action, { color: theme.textMuted }]}>Şikâyet edildi</Text>
                  ) : (
                    <TouchableOpacity onPress={() => report(c.id)}>
                      <Text style={[styles.action, { color: theme.textMuted }]}>Şikâyet et</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
          <Text style={[styles.rules, { color: theme.textMuted }]}>
            Saygılı ol, hasta bilgisi paylaşma. 3 kişinin şikâyet ettiği yorum otomatik gizlenir.
          </Text>
        </ScrollView>

        {error && <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>}
        <View style={[styles.composer, { borderTopColor: theme.border, backgroundColor: theme.cardBackground }]}>
          <TextInput
            style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            value={draft}
            onChangeText={setDraft}
            placeholder="Yorum yaz…"
            placeholderTextColor={theme.textMuted}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            onPress={send}
            disabled={sending || draft.trim().length < 2}
            style={[styles.sendBtn, { backgroundColor: theme.primary, opacity: sending || draft.trim().length < 2 ? 0.4 : 1 }]}
          >
            {sending ? <ActivityIndicator color="#FFF" size="small" /> : <Ionicons name="send" size={18} color="#FFF" />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: Platform.OS === 'ios' ? 50 : 16 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 18, fontWeight: '900' },
  sub: { fontSize: 11, marginTop: 2 },
  empty: { textAlign: 'center', marginTop: 30, fontSize: 13, lineHeight: 19 },
  item: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10 },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  author: { fontSize: 12, fontWeight: '900' },
  time: { fontSize: 11 },
  body: { fontSize: 13, lineHeight: 19 },
  itemActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 },
  action: { fontSize: 11, fontWeight: '800' },
  rules: { fontSize: 11, textAlign: 'center', marginTop: 10 },
  error: { fontSize: 12, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1 },
  input: { flex: 1, minHeight: 42, maxHeight: 120, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  sendBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
