import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { QUESTIONS_DATA } from '../data/questionsData';
import { QuestionCard } from '../components/QuestionCard';
import { MockExamModal } from '../components/MockExamModal';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { CategoryType, QuestionSource } from '../types';
import { Ionicons } from '@expo/vector-icons';

type SourceFilter = 'all' | QuestionSource | 'starred' | 'noted';
type SolvedStatusFilter = 'all' | 'unsolved' | 'errors';

export const QuestionsScreen: React.FC = () => {
  const { recordQuestionAnswer, userStats, isQuestionSolved } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryType>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<SolvedStatusFilter>('all');
  const [examModalVisible, setExamModalVisible] = useState(false);

  // Available subjects
  const subjects = useMemo(() => {
    const list = Array.from(new Set(QUESTIONS_DATA.map((q) => q.subjectName)));
    return ['Tümü', ...list];
  }, []);

  // Filter logic
  const filteredQuestions = useMemo(() => {
    return QUESTIONS_DATA.filter((q) => {
      // Source / Starred filter
      if (sourceFilter === 'starred') {
        if (!userStats.starredQuestionIds.includes(q.id)) return false;
      } else if (sourceFilter === 'noted') {
        if (!userStats.questionNotes[q.id]) return false;
      } else if (sourceFilter !== 'all' && q.source !== sourceFilter) {
        return false;
      }

      // Category filter
      if (categoryFilter !== 'all' && q.category !== categoryFilter) {
        return false;
      }

      // Subject filter
      if (selectedSubject !== 'all' && selectedSubject !== 'Tümü' && q.subjectName !== selectedSubject) {
        return false;
      }

      // Solved status filter
      if (statusFilter === 'unsolved') {
        if (isQuestionSolved(q.id)) return false;
      } else if (statusFilter === 'errors') {
        if (!userStats.errorNotebookIds.includes(q.id)) return false;
      }

      // Search query
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const inText = q.questionText.toLowerCase().includes(query);
        const inVignette = q.clinicalVignette?.toLowerCase().includes(query) || false;
        const inSubject = q.subjectName.toLowerCase().includes(query);
        const inExplanation = q.explanation.toLowerCase().includes(query);
        const inTip = q.highYieldTip?.toLowerCase().includes(query) || false;
        const inNote = userStats.questionNotes[q.id]?.toLowerCase().includes(query) || false;
        if (!inText && !inVignette && !inSubject && !inExplanation && !inTip && !inNote) {
          return false;
        }
      }

      return true;
    });
  }, [
    sourceFilter,
    categoryFilter,
    selectedSubject,
    statusFilter,
    searchQuery,
    userStats.starredQuestionIds,
    userStats.errorNotebookIds,
    userStats.solvedQuestionIds,
    userStats.questionNotes,
  ]);

  const noteCount = Object.keys(userStats.questionNotes).length;

  return (
    <View style={styles.container}>
      {/* Top Search Bar with Fast Mock Exam Button */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Soru, hastalık, ilaç veya bulgu ara..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.mockExamQuickBtn}
          onPress={() => setExamModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="timer" size={16} color="#FFFFFF" />
          <Text style={styles.mockExamQuickBtnText}>Deneme</Text>
        </TouchableOpacity>
      </View>

      {/* Main Source Tabs */}
      <View style={styles.sourceTabs}>
        <TouchableOpacity
          style={[styles.sourceTab, sourceFilter === 'all' && styles.sourceTabActive]}
          onPress={() => setSourceFilter('all')}
        >
          <Text style={[styles.sourceTabText, sourceFilter === 'all' && styles.sourceTabTextActive]}>
            Tüm Sorular
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sourceTab, sourceFilter === 'ornek_vaka' && styles.sourceTabActive]}
          onPress={() => setSourceFilter('ornek_vaka')}
        >
          <Text style={[styles.sourceTabText, sourceFilter === 'ornek_vaka' && styles.sourceTabTextActive]}>
            🧪 Vaka
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sourceTab, sourceFilter === 'starred' && styles.sourceTabActive]}
          onPress={() => setSourceFilter('starred')}
        >
          <Text style={[styles.sourceTabText, sourceFilter === 'starred' && styles.sourceTabTextActive]}>
            ⭐ Yıldızlı ({userStats.starredQuestionIds.length})
          </Text>
        </TouchableOpacity>

        {noteCount > 0 && (
          <TouchableOpacity
            style={[styles.sourceTab, sourceFilter === 'noted' && styles.sourceTabActive]}
            onPress={() => setSourceFilter('noted')}
          >
            <Text style={[styles.sourceTabText, sourceFilter === 'noted' && styles.sourceTabTextActive]}>
              📝 Notlu ({noteCount})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Category Pills (Temel vs Klinik) & Status Filters */}
      <View style={styles.filterRow}>
        <View style={styles.categoryRow}>
          <TouchableOpacity
            style={[styles.catPill, categoryFilter === 'all' && styles.catPillActive]}
            onPress={() => setCategoryFilter('all')}
          >
            <Text style={[styles.catPillText, categoryFilter === 'all' && styles.catPillTextActive]}>
              Karma
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.catPill, categoryFilter === 'temel' && styles.catPillActive]}
            onPress={() => setCategoryFilter('temel')}
          >
            <Text style={[styles.catPillText, categoryFilter === 'temel' && styles.catPillTextActive]}>
              🧬 Temel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.catPill, categoryFilter === 'klinik' && styles.catPillActive]}
            onPress={() => setCategoryFilter('klinik')}
          >
            <Text style={[styles.catPillText, categoryFilter === 'klinik' && styles.catPillTextActive]}>
              🏥 Klinik
            </Text>
          </TouchableOpacity>
        </View>

        {/* Solved / Unsolved Quick Toggle */}
        <View style={styles.statusToggleRow}>
          <TouchableOpacity
            style={[styles.statusPill, statusFilter === 'all' && styles.statusPillActive]}
            onPress={() => setStatusFilter('all')}
          >
            <Text style={[styles.statusPillText, statusFilter === 'all' && styles.statusPillTextActive]}>Tümü</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.statusPill, statusFilter === 'unsolved' && styles.statusPillActive]}
            onPress={() => setStatusFilter('unsolved')}
          >
            <Text style={[styles.statusPillText, statusFilter === 'unsolved' && styles.statusPillTextActive]}>Çözülmeyen</Text>
          </TouchableOpacity>
          {userStats.errorNotebookIds.length > 0 && (
            <TouchableOpacity
              style={[styles.statusPill, statusFilter === 'errors' && styles.statusPillActiveErrors]}
              onPress={() => setStatusFilter('errors')}
            >
              <Text style={[styles.statusPillText, statusFilter === 'errors' && styles.statusPillTextActiveErrors]}>
                Hatalar ({userStats.errorNotebookIds.length})
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Subject Horizontal Filter */}
      <View style={styles.subjectsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectsScroll}>
          {subjects.map((subj) => {
            const isSelected = selectedSubject === subj;
            return (
              <TouchableOpacity
                key={subj}
                style={[styles.subjPill, isSelected && styles.subjPillActive]}
                onPress={() => setSelectedSubject(subj)}
              >
                <Text style={[styles.subjPillText, isSelected && styles.subjPillTextActive]}>
                  {subj}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Question Results Count */}
      <View style={styles.resultBar}>
        <Text style={styles.resultCountText}>{filteredQuestions.length} soru listelendi</Text>
      </View>

      {/* Questions List */}
      <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
        {filteredQuestions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>Soru Bulunamadı</Text>
            <Text style={styles.emptySubtitle}>
              Seçtiğiniz filtrelere veya aramaya uygun soru bulunamadı. Filtreleri temizlemeyi deneyin.
            </Text>
          </View>
        ) : (
          filteredQuestions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              mode="study"
              onAnswer={(opt, isCorrect, sec) => recordQuestionAnswer(question.id, isCorrect, sec)}
            />
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Mock Exam Modal */}
      <MockExamModal visible={examModalVisible} onClose={() => setExamModalVisible(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1629',
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  mockExamQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
  },
  mockExamQuickBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
  },
  sourceTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#0F1629',
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sourceTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(66,153,240,0.14)',
  },
  sourceTabActive: {
    backgroundColor: '#1E3A8A',
  },
  sourceTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  sourceTabTextActive: {
    color: '#FFFFFF',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#0F1629',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(66,153,240,0.35)',
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 4,
  },
  catPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(66,153,240,0.14)',
  },
  catPillActive: {
    backgroundColor: 'rgba(66,141,240,0.14)',
  },
  catPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catPillTextActive: {
    color: COLORS.primary,
  },
  statusToggleRow: {
    flexDirection: 'row',
    gap: 4,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  statusPillActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  statusPillActiveErrors: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statusPillTextActive: {
    color: '#FFF',
  },
  statusPillTextActiveErrors: {
    color: '#FFF',
  },
  subjectsContainer: {
    backgroundColor: '#0F1629',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  subjectsScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  subjPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(66,153,240,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(66,141,240,0.35)',
  },
  subjPillActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  subjPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  subjPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultBar: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  resultCountText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F1629',
    borderRadius: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});
