import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { Ionicons } from '@expo/vector-icons';

interface AddFriendModalProps {
  visible: boolean;
  onClose: () => void;
}

const AVATAR_OPTIONS = ['👨‍⚕️', '👩‍⚕️', '🩺', '🔬', '🧠', '💉', '⭐', '🏆'];
const TITLE_OPTIONS = ['İntörn Doktor', 'Pratisyen Hekim', 'Asistan Doktor', 'Tıp Öğrencisi'];

export const AddFriendModal: React.FC<AddFriendModalProps> = ({ visible, onClose }) => {
  const { addFriend } = useApp();

  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [title, setTitle] = useState(TITLE_OPTIONS[0]);
  const [targetBranch, setTargetBranch] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[0]);
  const [rating, setRating] = useState('1300');

  const handleSave = () => {
    if (!name.trim()) {
      alert('Lütfen arkadaşınızın adını giriniz.');
      return;
    }

    addFriend({
      name: name.trim().startsWith('Dr.') ? name.trim() : `Dr. ${name.trim()}`,
      university: university.trim() || 'Tıp Fakültesi',
      title: title,
      rating: parseInt(rating) || 1300,
      avatar: selectedAvatar,
      targetBranch: targetBranch.trim() || 'Genel TUS',
      status: 'online',
    });

    // Reset form
    setName('');
    setUniversity('');
    setTargetBranch('');
    setRating('1300');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>👥 TUS Arkadaşı Ekle</Text>
              <Text style={styles.subtitle}>Çalışma arkadaşını ekle ve hemen düelloya davet et</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.formScroll}>
            {/* Avatar Selector */}
            <Text style={styles.label}>Avatar Seçin</Text>
            <View style={styles.avatarRow}>
              {AVATAR_OPTIONS.map((av) => (
                <TouchableOpacity
                  key={av}
                  style={[styles.avatarChoice, selectedAvatar === av && styles.avatarChoiceActive]}
                  onPress={() => setSelectedAvatar(av)}
                >
                  <Text style={styles.avatarEmoji}>{av}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Friend Name */}
            <Text style={styles.label}>Meslektaş / Arkadaş Adı *</Text>
            <TextInput
              style={styles.input}
              placeholder="Örn: Dr. Ahmet Yılmaz"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={setName}
            />

            {/* University / Faculty */}
            <Text style={styles.label}>Tıp Fakültesi / Kurum</Text>
            <TextInput
              style={styles.input}
              placeholder="Örn: Hacettepe Üniversitesi Tıp Fakültesi"
              placeholderTextColor={COLORS.textMuted}
              value={university}
              onChangeText={setUniversity}
            />

            {/* Title Pills */}
            <Text style={styles.label}>Ünvan</Text>
            <View style={styles.titleRow}>
              {TITLE_OPTIONS.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.titlePill, title === t && styles.titlePillActive]}
                  onPress={() => setTitle(t)}
                >
                  <Text style={[styles.titlePillText, title === t && styles.titlePillTextActive]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Target Branch */}
            <Text style={styles.label}>Hedef Uzmanlık Branşı</Text>
            <TextInput
              style={styles.input}
              placeholder="Örn: Radyoloji, Dermatoloji, Dahiliye"
              placeholderTextColor={COLORS.textMuted}
              value={targetBranch}
              onChangeText={setTargetBranch}
            />

            {/* Starting Rating */}
            <Text style={styles.label}>Tahmini TUS Puanı / RP (Başlangıç: 1300)</Text>
            <TextInput
              style={styles.input}
              placeholder="1300"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
              value={rating}
              onChangeText={setRating}
            />
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>İptal</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Ionicons name="person-add" size={16} color="#FFF" />
              <Text style={styles.saveText}>Arkadaşı Ekle</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  dialog: {
    backgroundColor: '#0F1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderRadius: 20,
  },
  formScroll: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  avatarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  avatarChoice: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChoiceActive: {
    borderColor: COLORS.primaryLight,
    backgroundColor: 'rgba(66,142,240,0.14)',
    transform: [{ scale: 1.05 }],
  },
  avatarEmoji: {
    fontSize: 20,
  },
  input: {
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  titlePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  titlePillActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  titlePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  titlePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
