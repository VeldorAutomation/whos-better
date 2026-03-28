import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal, ActivityIndicator } from 'react-native';
import { Plus, Dumbbell, Activity, StretchHorizontal, Settings, TrendingUp, Edit3, X } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { TrainingSession, WorkoutType } from '@/types/database';
import TrainingLoggingModal from '@/components/TrainingLoggingModal';
import { calculateLevelFromXP, calculateLeague } from '@/lib/xp';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { useSubscription } from '@/hooks/useSubscription';
import { getDistanceUnit, convertDistance, calculatePace, formatDistance } from '@/lib/units';

export default function Training() {
  const { user, profile, refreshProfile } = useAuth();
  const { isPremium } = useSubscription();
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [workoutTypes, setWorkoutTypes] = useState<WorkoutType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'strength' | 'cardio' | 'mobility'>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingSession, setEditingSession] = useState<TrainingSession | null>(null);
  const [editReps, setEditReps] = useState('');
  const [editSets, setEditSets] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editDistance, setEditDistance] = useState('');
  const [editCalories, setEditCalories] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const loadTrainingSessions = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', user.id)
        .gte('session_date', today)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error loading training sessions:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadWorkoutTypes = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('workout_types')
        .select('*')
        .order('name');

      if (error) throw error;
      setWorkoutTypes(data || []);
    } catch (error) {
      console.error('Error loading workout types:', error);
    }
  }, []);

  useEffect(() => {
    loadTrainingSessions();
    loadWorkoutTypes();
  }, [loadTrainingSessions, loadWorkoutTypes]);

  const calculateStats = () => {
    const totalSessions = sessions.length;
    const totalXP = sessions.reduce((sum, s) => sum + s.xp_earned, 0);
    const totalReps = sessions.reduce((sum, s) => sum + (s.reps || 0), 0);
    const totalDistanceKm = sessions.reduce((sum, s) => sum + (s.distance || 0), 0);
    const totalDistance = preferences.units === 'imperial'
      ? convertDistance(totalDistanceKm, 'metric', 'imperial')
      : totalDistanceKm;

    return { totalSessions, totalXP, totalReps, totalDistance };
  };

  const getFilteredSessions = () => {
    if (selectedCategory === 'all') return sessions;
    return sessions.filter(s => s.category === selectedCategory);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'strength':
        return <Dumbbell size={20} color={theme.text} strokeWidth={2} />;
      case 'cardio':
        return <Activity size={20} color={theme.text} strokeWidth={2} />;
      case 'mobility':
        return <StretchHorizontal size={20} color={theme.text} strokeWidth={2} />;
      default:
        return <Dumbbell size={20} color={theme.text} strokeWidth={2} />;
    }
  };

  const handleSaveWorkout = async (data: {
    workoutType: WorkoutType;
    mediaUrl: string;
    mediaType: 'photo' | 'video' | 'strava_screenshot';
    analysisResult: any;
    editedData: any;
  }) => {
    try {
      console.log('=== Saving Workout ===');
      console.log('User ID:', user?.id);
      console.log('Workout Type:', data.workoutType.name);
      console.log('Media URL:', data.mediaUrl ? data.mediaUrl.substring(0, 50) + '...' : '(none)');

      const today = new Date().toISOString().split('T')[0];
      let xpEarned = calculateWorkoutXP(data.editedData, data.workoutType.category);

      if (isPremium) {
        xpEarned = Math.round(xpEarned * 1.2);
      }

      const calculatedPace = data.editedData.distance && data.editedData.duration
        ? calculatePace(data.editedData.distance, data.editedData.duration, preferences.units)
        : null;

      const sessionData = {
        user_id: user?.id,
        workout_type_id: data.workoutType.id,
        workout_type_name: data.workoutType.name,
        category: data.workoutType.category,
        session_date: today,
        reps: data.editedData.reps || null,
        sets: data.editedData.sets || null,
        duration_minutes: data.editedData.duration || null,
        distance: data.editedData.distance || null,
        pace: data.editedData.pace || calculatedPace || null,
        calories: data.editedData.calories || null,
        media_url: data.mediaUrl || null,
        media_type: data.mediaType,
        ai_analysis: data.analysisResult,
        form_notes: null,
        user_notes: data.editedData.notes || null,
        xp_earned: xpEarned,
        is_strava_import: data.mediaType === 'strava_screenshot',
      };

      const { error } = await supabase.from('training_sessions').insert(sessionData);

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      const { error: xpEventError } = await supabase.from('xp_events').insert({
        user_id: user?.id,
        source: 'proof',
        amount: xpEarned,
        meta: {
          workout_type: data.workoutType.name,
          category: data.workoutType.category,
          session_type: 'training',
        },
      });

      if (xpEventError) {
        console.error('❌ Error creating XP event:', xpEventError);
      }

      if (profile) {
        const newTotalXP = (profile.total_xp || 0) + xpEarned;
        const newLevel = calculateLevelFromXP(newTotalXP);
        const newLeague = calculateLeague(newLevel);

        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            total_xp: newTotalXP,
            level: newLevel,
            league: newLeague,
          })
          .eq('user_id', user?.id);

        if (profileError) {
          console.error('❌ Error updating profile:', profileError);
        } else {
          await refreshProfile();
        }
      }

      console.log('✅ Workout saved successfully!');
      await loadTrainingSessions();
    } catch (error) {
      console.error('❌ Error saving workout:', error);
      throw error;
    }
  };

  const calculateWorkoutXP = (data: any, category: string): number => {
    let xp = 0;

    if (category === 'strength') {
      const totalReps = (data.reps || 0) * (data.sets || 1);
      xp = 30 + Math.floor(totalReps / 5) * 3;
    } else if (category === 'cardio') {
      const distance = data.distance || 0;
      const duration = data.duration || 0;

      if (distance > 0) {
        xp = 20 + Math.floor(distance * 8);
      } else if (duration > 0) {
        xp = 20 + Math.floor(duration / 5) * 4;
      } else {
        xp = 30;
      }
    } else {
      const duration = data.duration || 0;
      xp = 25 + Math.floor(duration / 5) * 3;
    }

    return Math.max(20, Math.min(500, xp));
  };

  const handleEditSession = (session: TrainingSession) => {
    setEditingSession(session);
    setEditReps(session.reps?.toString() || '');
    setEditSets(session.sets?.toString() || '');
    setEditDuration(session.duration_minutes?.toString() || '');
    const distanceInKm = session.distance || 0;
    const displayDistance = preferences.units === 'imperial'
      ? convertDistance(distanceInKm, 'metric', 'imperial')
      : distanceInKm;
    setEditDistance(displayDistance ? displayDistance.toFixed(2) : '');
    setEditCalories(session.calories?.toString() || '');
    setEditNotes(session.user_notes || '');
    setEditModalVisible(true);
  };

  const handleUpdateSession = async () => {
    if (!editingSession) return;

    setSaving(true);
    try {
      const distanceInKm = editDistance
        ? (preferences.units === 'imperial'
          ? convertDistance(parseFloat(editDistance), 'imperial', 'metric')
          : parseFloat(editDistance))
        : null;

      const durationMinutes = editDuration ? parseInt(editDuration) : null;

      const calculatedPace = distanceInKm && durationMinutes
        ? calculatePace(distanceInKm, durationMinutes, preferences.units)
        : null;

      const updatedData = {
        reps: editReps ? parseInt(editReps) : null,
        sets: editSets ? parseInt(editSets) : null,
        duration_minutes: durationMinutes,
        distance: distanceInKm,
        pace: calculatedPace,
        calories: editCalories ? parseInt(editCalories) : null,
        user_notes: editNotes || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('training_sessions')
        .update(updatedData)
        .eq('id', editingSession.id);

      if (error) throw error;

      setEditModalVisible(false);
      setEditingSession(null);
      await loadTrainingSessions();
    } catch (error) {
      console.error('Error updating session:', error);
      alert('Failed to update workout. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const stats = calculateStats();
  const filteredSessions = getFilteredSessions();

  if (loading && sessions.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Training</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading workouts...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Training</Text>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => {}}
          >
            <Settings size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={[styles.statsSection, { backgroundColor: theme.backgroundSecondary }]}>
          <Text style={[styles.statsTitle, { color: theme.text }]}>Today's Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: theme.success }]}>{stats.totalSessions}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Sessions</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: theme.success }]}>{stats.totalXP}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>XP</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: theme.success }]}>{stats.totalReps}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Reps</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: theme.success }]}>{stats.totalDistance.toFixed(1)}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{getDistanceUnit(preferences.units)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.categoryFilter}>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: selectedCategory === 'all' ? theme.success : theme.backgroundSecondary }]}
            onPress={() => setSelectedCategory('all')}
          >
            <Text style={[styles.filterButtonText, { color: selectedCategory === 'all' ? '#000' : theme.text }]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: selectedCategory === 'strength' ? theme.success : theme.backgroundSecondary }]}
            onPress={() => setSelectedCategory('strength')}
          >
            <Dumbbell size={16} color={selectedCategory === 'strength' ? '#000' : theme.text} strokeWidth={2} />
            <Text style={[styles.filterButtonText, { color: selectedCategory === 'strength' ? '#000' : theme.text }]}>
              Strength
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: selectedCategory === 'cardio' ? theme.success : theme.backgroundSecondary }]}
            onPress={() => setSelectedCategory('cardio')}
          >
            <Activity size={16} color={selectedCategory === 'cardio' ? '#000' : theme.text} strokeWidth={2} />
            <Text style={[styles.filterButtonText, { color: selectedCategory === 'cardio' ? '#000' : theme.text }]}>
              Cardio
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: selectedCategory === 'mobility' ? theme.success : theme.backgroundSecondary }]}
            onPress={() => setSelectedCategory('mobility')}
          >
            <StretchHorizontal size={16} color={selectedCategory === 'mobility' ? '#000' : theme.text} strokeWidth={2} />
            <Text style={[styles.filterButtonText, { color: selectedCategory === 'mobility' ? '#000' : theme.text }]}>
              Mobility
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {filteredSessions.length === 0 ? (
            <View style={styles.emptyState}>
              <TrendingUp size={48} color={theme.backgroundTertiary} strokeWidth={2} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No workouts yet today</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                Start tracking your training by logging your first workout
              </Text>
            </View>
          ) : (
            <View style={styles.sessionsContainer}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Sessions</Text>
              {filteredSessions.map((session) => {
                const displayDistance = session.distance
                  ? formatDistance(
                      preferences.units === 'imperial'
                        ? convertDistance(session.distance, 'metric', 'imperial')
                        : session.distance,
                      preferences.units
                    )
                  : null;

                const displayPace = session.pace || (session.distance && session.duration_minutes
                  ? calculatePace(session.distance, session.duration_minutes, preferences.units)
                  : null);

                return (
                  <View key={session.id} style={[styles.sessionCard, { backgroundColor: theme.backgroundSecondary }]}>
                    <View style={styles.sessionHeader}>
                      <View style={styles.sessionTitleRow}>
                        {getCategoryIcon(session.category)}
                        <Text style={[styles.sessionTitle, { color: theme.text }]}>{session.workout_type_name}</Text>
                      </View>
                      <View style={styles.sessionHeaderActions}>
                        <Text style={[styles.sessionXP, { color: theme.success }]}>+{session.xp_earned} XP</Text>
                        <TouchableOpacity
                          style={[styles.editButton, { backgroundColor: theme.backgroundTertiary }]}
                          onPress={() => handleEditSession(session)}
                        >
                          <Edit3 size={16} color={theme.success} strokeWidth={2} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {session.media_url && (
                      <Image source={{ uri: session.media_url }} style={styles.sessionImage} />
                    )}

                    <View style={styles.sessionStatsGrid}>
                      {session.reps && session.sets && (
                        <View style={[styles.statBox, { backgroundColor: theme.background }]}>
                          <Text style={[styles.statBoxValue, { color: theme.text }]}>{session.sets} × {session.reps}</Text>
                          <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Reps</Text>
                        </View>
                      )}
                      {displayDistance && (
                        <View style={[styles.statBox, { backgroundColor: theme.background }]}>
                          <Text style={[styles.statBoxValue, { color: theme.text }]}>{displayDistance}</Text>
                          <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Distance</Text>
                        </View>
                      )}
                      {session.duration_minutes && (
                        <View style={[styles.statBox, { backgroundColor: theme.background }]}>
                          <Text style={[styles.statBoxValue, { color: theme.text }]}>{session.duration_minutes}</Text>
                          <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Minutes</Text>
                        </View>
                      )}
                      {displayPace && (
                        <View style={[styles.statBox, { backgroundColor: theme.background }]}>
                          <Text style={[styles.statBoxValue, { color: theme.text }]}>{displayPace}</Text>
                          <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Pace</Text>
                        </View>
                      )}
                      {session.calories && (
                        <View style={[styles.statBox, { backgroundColor: theme.background }]}>
                          <Text style={[styles.statBoxValue, { color: theme.text }]}>{session.calories}</Text>
                          <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Calories</Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[styles.floatingButton, { backgroundColor: theme.success }]}
        onPress={() => setModalVisible(true)}
      >
        <Plus size={24} color="#000" strokeWidth={2} />
        <Text style={styles.floatingButtonText}>Log Workout</Text>
      </TouchableOpacity>

      <TrainingLoggingModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveWorkout}
        workoutTypes={workoutTypes}
        user={user}
      />

      <Modal visible={editModalVisible} animationType="slide" onRequestClose={() => setEditModalVisible(false)}>
        <View style={[styles.editModalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.editModalHeader, { borderBottomColor: theme.backgroundSecondary }]}>
            <Text style={[styles.editModalTitle, { color: theme.text }]}>Edit Workout</Text>
            <TouchableOpacity onPress={() => setEditModalVisible(false)} style={styles.editModalClose}>
              <X size={24} color={theme.text} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.editModalContent}>
            <Text style={[styles.editModalWorkoutName, { color: theme.success }]}>{editingSession?.workout_type_name}</Text>

            <View style={styles.editInputRow}>
              <View style={styles.editInputHalf}>
                <Text style={[styles.editInputLabel, { color: theme.text }]}>Reps</Text>
                <TextInput
                  style={[styles.editInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                  value={editReps}
                  onChangeText={setEditReps}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
              <View style={styles.editInputHalf}>
                <Text style={[styles.editInputLabel, { color: theme.text }]}>Sets</Text>
                <TextInput
                  style={[styles.editInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                  value={editSets}
                  onChangeText={setEditSets}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
            </View>

            <View style={styles.editInputRow}>
              <View style={styles.editInputHalf}>
                <Text style={[styles.editInputLabel, { color: theme.text }]}>Duration (min)</Text>
                <TextInput
                  style={[styles.editInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                  value={editDuration}
                  onChangeText={setEditDuration}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
              <View style={styles.editInputHalf}>
                <Text style={[styles.editInputLabel, { color: theme.text }]}>Distance ({getDistanceUnit(preferences.units)})</Text>
                <TextInput
                  style={[styles.editInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                  value={editDistance}
                  onChangeText={setEditDistance}
                  keyboardType="decimal-pad"
                  placeholder="0.0"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
            </View>

            <View style={styles.editInputContainer}>
              <Text style={[styles.editInputLabel, { color: theme.text }]}>Calories</Text>
              <TextInput
                style={[styles.editInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                value={editCalories}
                onChangeText={setEditCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.editInputContainer}>
              <Text style={[styles.editInputLabel, { color: theme.text }]}>Notes</Text>
              <TextInput
                style={[styles.editInput, styles.editNotesInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary, color: theme.text }]}
                value={editNotes}
                onChangeText={setEditNotes}
                placeholder="Add any notes..."
                placeholderTextColor={theme.textSecondary}
                multiline
              />
            </View>
          </ScrollView>

          <View style={[styles.editModalActions, { borderTopColor: theme.backgroundSecondary }]}>
            <TouchableOpacity
              style={[styles.editModalSaveButton, { backgroundColor: theme.success }]}
              onPress={handleUpdateSession}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.editModalSaveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.editModalCancelButton}
              onPress={() => setEditModalVisible(false)}
            >
              <Text style={[styles.editModalCancelButtonText, { color: theme.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  settingsButton: {
    padding: 8,
  },
  statsSection: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  categoryFilter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterButtonActive: {
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterButtonTextActive: {
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  sessionsContainer: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  sessionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sessionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  sessionHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sessionXP: {
    fontSize: 14,
    fontWeight: '600',
  },
  editButton: {
    padding: 8,
    borderRadius: 8,
  },
  sessionImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  sessionStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  statBox: {
    flex: 1,
    minWidth: '30%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  statBoxValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statBoxLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 24,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  floatingButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
  },
  editModalContainer: {
    flex: 1,
  },
  editModalHeader: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  editModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  editModalClose: {
    padding: 8,
  },
  editModalContent: {
    flex: 1,
    padding: 20,
  },
  editModalWorkoutName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 24,
    textTransform: 'capitalize',
  },
  editInputContainer: {
    marginBottom: 16,
  },
  editInputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  editInputHalf: {
    flex: 1,
  },
  editInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  editNotesInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  editModalActions: {
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
  },
  editModalSaveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  editModalSaveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  editModalCancelButton: {
    padding: 16,
    alignItems: 'center',
  },
  editModalCancelButtonText: {
    fontSize: 16,
  },
});
