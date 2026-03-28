import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { X, Plus, Trash2 } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface Goal {
  id: string;
  type: string;
  target_value: number;
  target_unit: string;
  category: string;
  active: boolean;
}

interface EditGoalsModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
}

const CATEGORIES = [
  { value: 'physical', label: 'Physical' },
  { value: 'nutrition', label: 'Nutrition' },
  { value: 'discipline', label: 'Discipline' },
  { value: 'custom', label: 'Custom' },
];

const COMMON_GOALS = {
  physical: [
    { type: 'Push-ups', unit: 'reps' },
    { type: 'Run', unit: 'km' },
    { type: 'Workout', unit: 'minutes' },
    { type: 'Steps', unit: 'steps' },
  ],
  nutrition: [
    { type: 'Calories', unit: 'kcal' },
    { type: 'Protein', unit: 'g' },
    { type: 'Water', unit: 'L' },
    { type: 'Fruits & Vegetables', unit: 'servings' },
  ],
  discipline: [
    { type: 'Read', unit: 'minutes' },
    { type: 'Meditate', unit: 'minutes' },
    { type: 'Journal', unit: 'entries' },
    { type: 'No social media', unit: 'hours' },
  ],
  custom: [],
};

export default function EditGoalsModal({ visible, onClose, onSave }: EditGoalsModalProps) {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newGoal, setNewGoal] = useState({
    category: 'physical',
    type: '',
    target_value: '',
    target_unit: '',
  });

  useEffect(() => {
    if (visible) {
      loadGoals();
    }
  }, [visible]);

  const loadGoals = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .eq('active', true)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setGoals(data || []);
    } catch (error) {
      console.error('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGoal = async () => {
    if (!user || !newGoal.type || !newGoal.target_value || !newGoal.target_unit) {
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase.from('goals').insert({
        user_id: user.id,
        category: newGoal.category,
        type: newGoal.type,
        target_value: parseFloat(newGoal.target_value),
        target_unit: newGoal.target_unit,
        requires_proof: false,
        active: true,
      });

      if (error) throw error;

      setNewGoal({
        category: 'physical',
        type: '',
        target_value: '',
        target_unit: '',
      });
      setShowAddForm(false);
      await loadGoals();
    } catch (error) {
      console.error('Error adding goal:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveGoal = async (goalId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('goals')
        .update({ active: false })
        .eq('id', goalId)
        .eq('user_id', user.id);

      if (error) throw error;
      await loadGoals();
    } catch (error) {
      console.error('Error removing goal:', error);
    }
  };

  const handleQuickAdd = (category: string, goalTemplate: { type: string; unit: string }) => {
    setNewGoal({
      category,
      type: goalTemplate.type,
      target_value: '',
      target_unit: goalTemplate.unit,
    });
    setShowAddForm(true);
  };

  const handleClose = () => {
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Edit Goals</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#fff" />
            </View>
          ) : (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Current Goals</Text>
                {goals.length === 0 ? (
                  <Text style={styles.emptyText}>No goals yet. Add your first goal below!</Text>
                ) : (
                  goals.map((goal) => (
                    <View key={goal.id} style={styles.goalItem}>
                      <View style={styles.goalItemInfo}>
                        <Text style={styles.goalItemType}>{goal.type}</Text>
                        <Text style={styles.goalItemTarget}>
                          {goal.target_value} {goal.target_unit}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => handleRemoveGoal(goal.id)}
                      >
                        <Trash2 size={20} color="#ff4444" strokeWidth={2} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>

              {!showAddForm ? (
                <>
                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setShowAddForm(true)}
                  >
                    <Plus size={20} color="#fff" strokeWidth={2} />
                    <Text style={styles.addButtonText}>Add Custom Goal</Text>
                  </TouchableOpacity>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Quick Add</Text>
                    {CATEGORIES.filter(c => c.value !== 'custom').map((category) => (
                      <View key={category.value} style={styles.categorySection}>
                        <Text style={styles.categoryTitle}>{category.label}</Text>
                        <View style={styles.quickAddGrid}>
                          {COMMON_GOALS[category.value as keyof typeof COMMON_GOALS].map((goal) => (
                            <TouchableOpacity
                              key={goal.type}
                              style={styles.quickAddButton}
                              onPress={() => handleQuickAdd(category.value, goal)}
                            >
                              <Text style={styles.quickAddButtonText}>{goal.type}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Add New Goal</Text>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Category</Text>
                    <View style={styles.categoryPicker}>
                      {CATEGORIES.map((cat) => (
                        <TouchableOpacity
                          key={cat.value}
                          style={[
                            styles.categoryOption,
                            newGoal.category === cat.value && styles.categoryOptionSelected,
                          ]}
                          onPress={() => setNewGoal({ ...newGoal, category: cat.value })}
                        >
                          <Text
                            style={[
                              styles.categoryOptionText,
                              newGoal.category === cat.value && styles.categoryOptionTextSelected,
                            ]}
                          >
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Goal Type</Text>
                    <TextInput
                      style={styles.input}
                      value={newGoal.type}
                      onChangeText={(text) => setNewGoal({ ...newGoal, type: text })}
                      placeholder="e.g., Push-ups, Run, Read"
                      placeholderTextColor="#666"
                    />
                  </View>

                  <View style={styles.formRow}>
                    <View style={[styles.formGroup, styles.formGroupHalf]}>
                      <Text style={styles.label}>Target Value</Text>
                      <TextInput
                        style={styles.input}
                        value={newGoal.target_value}
                        onChangeText={(text) => setNewGoal({ ...newGoal, target_value: text })}
                        placeholder="e.g., 30"
                        placeholderTextColor="#666"
                        keyboardType="numeric"
                      />
                    </View>

                    <View style={[styles.formGroup, styles.formGroupHalf]}>
                      <Text style={styles.label}>Unit</Text>
                      <TextInput
                        style={styles.input}
                        value={newGoal.target_unit}
                        onChangeText={(text) => setNewGoal({ ...newGoal, target_unit: text })}
                        placeholder="e.g., reps, km, minutes"
                        placeholderTextColor="#666"
                      />
                    </View>
                  </View>

                  <View style={styles.formActions}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setShowAddForm(false);
                        setNewGoal({
                          category: 'physical',
                          type: '',
                          target_value: '',
                          target_unit: '',
                        });
                      }}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.saveButton,
                        (!newGoal.type || !newGoal.target_value || !newGoal.target_unit) &&
                          styles.saveButtonDisabled,
                      ]}
                      onPress={handleAddGoal}
                      disabled={
                        saving || !newGoal.type || !newGoal.target_value || !newGoal.target_unit
                      }
                    >
                      {saving ? (
                        <ActivityIndicator color="#000" />
                      ) : (
                        <Text style={styles.saveButtonText}>Add Goal</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  emptyText: {
    color: '#666',
    fontSize: 14,
    fontStyle: 'italic',
  },
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  goalItemInfo: {
    flex: 1,
  },
  goalItemType: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  goalItemTarget: {
    color: '#888',
    fontSize: 14,
  },
  removeButton: {
    padding: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
    gap: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryTitle: {
    color: '#999',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  quickAddGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAddButton: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  quickAddButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  formGroup: {
    marginBottom: 20,
  },
  formGroupHalf: {
    flex: 1,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
  },
  categoryPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#333',
  },
  categoryOptionSelected: {
    borderColor: '#4ade80',
    backgroundColor: '#0d1f0d',
  },
  categoryOptionText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '600',
  },
  categoryOptionTextSelected: {
    color: '#4ade80',
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#4ade80',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
