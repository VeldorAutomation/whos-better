import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { X, Crown } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { useSubscription } from '@/hooks/useSubscription';
import { useRouter } from 'expo-router';

interface CreateChallengeModalProps {
  visible: boolean;
  onClose: () => void;
  chatId: string;
  chatType: 'friend' | 'group';
  friendUserId?: string;
}

const COMMON_EXERCISES = [
  { name: 'Push-ups', unit: 'reps' },
  { name: 'Squats', unit: 'reps' },
  { name: 'Pull-ups', unit: 'reps' },
  { name: 'Run', unit: 'km' },
  { name: 'Burpees', unit: 'reps' },
  { name: 'Plank', unit: 'minutes' },
  { name: 'Jump Rope', unit: 'minutes' },
  { name: 'Sit-ups', unit: 'reps' },
];

const DURATION_OPTIONS = [
  { label: '6 hours', value: 6 },
  { label: '12 hours', value: 12 },
  { label: '24 hours', value: 24 },
  { label: '48 hours', value: 48 },
  { label: '3 days', value: 72 },
  { label: '1 week', value: 168 },
];

export default function CreateChallengeModal({
  visible,
  onClose,
  chatId,
  chatType,
  friendUserId,
}: CreateChallengeModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const { isPremium } = useSubscription();
  const router = useRouter();

  const [exerciseName, setExerciseName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetUnit, setTargetUnit] = useState('');
  const [durationHours, setDurationHours] = useState(24);
  const [creating, setCreating] = useState(false);

  const handleQuickSelect = (exercise: { name: string; unit: string }) => {
    setExerciseName(exercise.name);
    setTargetUnit(exercise.unit);
  };

  const handleCreate = async () => {
    if (!user || !exerciseName || !targetAmount || !targetUnit) return;

    try {
      setCreating(true);

      if (chatType === 'group' && !isPremium) {
        Alert.alert(
          'Premium Required',
          'Group challenges are a premium feature. Upgrade to create group challenges!',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Upgrade',
              onPress: () => {
                onClose();
                router.push('/settings/subscription');
              },
            },
          ]
        );
        setCreating(false);
        return;
      }

      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);

      const title = `${targetAmount} ${exerciseName} in ${
        durationHours >= 24 ? `${durationHours / 24} day${durationHours / 24 > 1 ? 's' : ''}` : `${durationHours} hours`
      }`;

      const { data: challenge, error: challengeError } = await supabase
        .from('challenges')
        .insert({
          chat_id: chatId,
          chat_type: chatType,
          created_by: user.id,
          title,
          exercise_name: exerciseName,
          target_amount: parseFloat(targetAmount),
          target_unit: targetUnit,
          duration_hours: durationHours,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          status: 'active',
        })
        .select()
        .single();

      if (challengeError) throw challengeError;

      const participantIds = chatType === 'friend' ? [user.id, friendUserId] : [user.id];

      const participantsToInsert = participantIds.filter(Boolean).map((userId) => ({
        challenge_id: challenge.id,
        user_id: userId,
        current_progress: 0,
        completed: false,
      }));

      const { error: participantsError } = await supabase
        .from('challenge_participants')
        .insert(participantsToInsert);

      if (participantsError) throw participantsError;

      setExerciseName('');
      setTargetAmount('');
      setTargetUnit('');
      setDurationHours(24);
      onClose();
    } catch (error) {
      console.error('Error creating challenge:', error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={[styles.header, { borderBottomColor: theme.backgroundSecondary }]}>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.headerTitle, { color: theme.text }]}>Create Challenge</Text>
              {chatType === 'group' && !isPremium && (
                <View style={styles.premiumBadge}>
                  <Crown size={14} color="#FFD700" strokeWidth={2} />
                  <Text style={styles.premiumText}>Premium</Text>
                </View>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={theme.text} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Select</Text>
              <View style={styles.quickSelectGrid}>
                {COMMON_EXERCISES.map((exercise) => (
                  <TouchableOpacity
                    key={exercise.name}
                    style={[
                      styles.quickSelectButton,
                      { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary },
                      exerciseName === exercise.name && { borderColor: theme.primary, backgroundColor: theme.primary + '20' },
                    ]}
                    onPress={() => handleQuickSelect(exercise)}
                  >
                    <Text
                      style={[
                        styles.quickSelectText,
                        { color: theme.text },
                        exerciseName === exercise.name && { color: theme.primary, fontWeight: '600' },
                      ]}
                    >
                      {exercise.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.text }]}>Exercise Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.backgroundTertiary }]}
                placeholder="e.g., Push-ups"
                placeholderTextColor={theme.textSecondary}
                value={exerciseName}
                onChangeText={setExerciseName}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.section, styles.halfWidth]}>
                <Text style={[styles.label, { color: theme.text }]}>Target Amount</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.backgroundTertiary }]}
                  placeholder="200"
                  placeholderTextColor={theme.textSecondary}
                  value={targetAmount}
                  onChangeText={setTargetAmount}
                  keyboardType="numeric"
                />
              </View>

              <View style={[styles.section, styles.halfWidth]}>
                <Text style={[styles.label, { color: theme.text }]}>Unit</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.backgroundTertiary }]}
                  placeholder="reps"
                  placeholderTextColor={theme.textSecondary}
                  value={targetUnit}
                  onChangeText={setTargetUnit}
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.text }]}>Duration</Text>
              <View style={styles.durationGrid}>
                {DURATION_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.durationButton,
                      { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary },
                      durationHours === option.value && { borderColor: theme.primary, backgroundColor: theme.primary + '20' },
                    ]}
                    onPress={() => setDurationHours(option.value)}
                  >
                    <Text
                      style={[
                        styles.durationText,
                        { color: theme.text },
                        durationHours === option.value && { color: theme.primary, fontWeight: '600' },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.createButton,
                { backgroundColor: theme.primary },
                (!exerciseName || !targetAmount || !targetUnit || creating) && styles.createButtonDisabled,
              ]}
              onPress={handleCreate}
              disabled={!exerciseName || !targetAmount || !targetUnit || creating}
            >
              {creating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.createButtonText}>Create Challenge</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    height: '85%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFD700' + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  premiumText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFD700',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  quickSelectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickSelectButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickSelectText: {
    fontSize: 14,
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  durationText: {
    fontSize: 14,
  },
  createButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
