import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { X, Save, Droplet } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface WaterGoalModalProps {
  visible: boolean;
  onClose: () => void;
  currentGoal: number;
  onUpdate: () => void;
}

export default function WaterGoalModal({
  visible,
  onClose,
  currentGoal,
  onUpdate,
}: WaterGoalModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [goal, setGoal] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setGoal(String(currentGoal));
    }
  }, [visible, currentGoal]);

  const handleSave = async () => {
    if (!user) return;

    const goalValue = Number(goal);

    if (!goalValue || goalValue <= 0) {
      Alert.alert('Invalid Goal', 'Please enter a valid water goal');
      return;
    }

    try {
      setSaving(true);
      const today = new Date().toISOString().split('T')[0];

      const { error } = await supabase.from('water_intake').upsert(
        {
          user_id: user.id,
          logged_date: today,
          goal_ml: goalValue,
          amount_ml: 0,
        },
        {
          onConflict: 'user_id,logged_date',
        }
      );

      if (error) throw error;

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating water goal:', error);
      Alert.alert('Error', 'Failed to update water goal');
    } finally {
      setSaving(false);
    }
  };

  const presetGoals = [
    { label: '1.5L', value: 1500 },
    { label: '2L', value: 2000 },
    { label: '2.5L', value: 2500 },
    { label: '3L', value: 3000 },
    { label: '3.5L', value: 3500 },
    { label: '4L', value: 4000 },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Water Goal</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Save size={24} color={theme.success} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Droplet size={48} color={theme.info} strokeWidth={2} fill={theme.info} />
          </View>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            Set your daily water intake goal
          </Text>

          <View style={[styles.inputSection, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Daily Goal (ml)
            </Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              value={goal}
              onChangeText={setGoal}
              keyboardType="numeric"
              placeholder="2000"
              placeholderTextColor={theme.textSecondary}
            />
          </View>

          <View style={styles.presetsSection}>
            <Text style={[styles.presetsTitle, { color: theme.text }]}>Quick Select</Text>
            <View style={styles.presetsGrid}>
              {presetGoals.map((preset) => (
                <TouchableOpacity
                  key={preset.value}
                  style={[
                    styles.presetButton,
                    {
                      backgroundColor:
                        Number(goal) === preset.value
                          ? theme.info
                          : theme.backgroundSecondary,
                    },
                  ]}
                  onPress={() => setGoal(String(preset.value))}
                >
                  <Text
                    style={[
                      styles.presetText,
                      {
                        color: Number(goal) === preset.value ? '#fff' : theme.text,
                      },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.tipBox, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.tipTitle, { color: theme.text }]}>Tip</Text>
            <Text style={[styles.tipText, { color: theme.textSecondary }]}>
              The recommended daily water intake is typically 2-3 liters (2000-3000ml) for
              adults, but this can vary based on activity level, climate, and individual
              needs.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  iconContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  inputSection: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    marginBottom: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  presetsSection: {
    marginBottom: 24,
  },
  presetsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  presetButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tipBox: {
    borderRadius: 12,
    padding: 16,
    marginTop: 'auto',
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
