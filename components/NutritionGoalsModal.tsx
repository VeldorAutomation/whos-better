import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useNutritionGoals } from '@/hooks/useNutritionGoals';

interface NutritionGoalsModalProps {
  visible: boolean;
  onClose: () => void;
  onSave?: () => void;
}

type GoalType = 'bulk' | 'cut' | 'maintain' | 'custom';

interface PresetOption {
  label: string;
  type: GoalType;
  calorieAdjustment: number;
}

const presetOptions: PresetOption[] = [
  { label: 'Aggressive Cut', type: 'cut', calorieAdjustment: -750 },
  { label: 'Moderate Cut', type: 'cut', calorieAdjustment: -500 },
  { label: 'Maintain', type: 'maintain', calorieAdjustment: 0 },
  { label: 'Lean Bulk', type: 'bulk', calorieAdjustment: 300 },
  { label: 'Aggressive Bulk', type: 'bulk', calorieAdjustment: 500 },
];

export default function NutritionGoalsModal({ visible, onClose, onSave }: NutritionGoalsModalProps) {
  const { goals, updateGoals, calculateSuggestedGoals, getBaselineFromProfile } = useNutritionGoals();
  const [goalType, setGoalType] = useState<GoalType>('maintain');
  const [calories, setCalories] = useState('2000');
  const [protein, setProtein] = useState('150');
  const [carbs, setCarbs] = useState('200');
  const [fat, setFat] = useState('67');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (goals) {
      setGoalType(goals.goal_type);
      setCalories(goals.daily_calories.toString());
      setProtein(goals.daily_protein.toString());
      setCarbs(goals.daily_carbs.toString());
      setFat(goals.daily_fat.toString());
    }
  }, [goals]);

  const handleCalculateForMe = () => {
    const baseline = getBaselineFromProfile();
    if (!baseline) {
      setError('Please complete your baseline information in settings');
      return;
    }

    const suggested = calculateSuggestedGoals(goalType, baseline);
    setCalories(suggested.calories.toString());
    setProtein(suggested.protein.toString());
    setCarbs(suggested.carbs.toString());
    setFat(suggested.fat.toString());
  };

  const handlePresetSelect = (preset: PresetOption) => {
    const baseline = getBaselineFromProfile();
    if (!baseline) {
      setError('Please complete your baseline information in settings');
      return;
    }

    setGoalType(preset.type);
    const suggested = calculateSuggestedGoals(preset.type, baseline);

    const adjustedCalories = suggested.calories + (preset.calorieAdjustment - (
      preset.type === 'cut' ? -500 :
      preset.type === 'bulk' ? 300 : 0
    ));

    setCalories(adjustedCalories.toString());

    const proteinCals = parseInt(protein) * 4;
    const carbsCals = (adjustedCalories - proteinCals - (parseInt(fat) * 9)) / 4;
    setCarbs(Math.round(carbsCals).toString());
  };

  const handleSave = async () => {
    const cal = parseInt(calories);
    const pro = parseInt(protein);
    const car = parseInt(carbs);
    const f = parseInt(fat);

    if (isNaN(cal) || isNaN(pro) || isNaN(car) || isNaN(f)) {
      setError('Please enter valid numbers for all fields');
      return;
    }

    if (cal <= 0 || pro <= 0 || car <= 0 || f <= 0) {
      setError('All values must be greater than 0');
      return;
    }

    setSaving(true);
    setError(null);

    const success = await updateGoals({
      goal_type: goalType,
      daily_calories: cal,
      daily_protein: pro,
      daily_carbs: car,
      daily_fat: f,
    });

    setSaving(false);

    if (success) {
      onSave?.();
      onClose();
    } else {
      setError('Failed to save goals. Please try again.');
    }
  };

  const calculateMacroPercentages = () => {
    const cal = parseInt(calories) || 1;
    const pro = parseInt(protein) || 0;
    const car = parseInt(carbs) || 0;
    const f = parseInt(fat) || 0;

    const totalCals = (pro * 4) + (car * 4) + (f * 9);

    return {
      protein: Math.round(((pro * 4) / totalCals) * 100) || 0,
      carbs: Math.round(((car * 4) / totalCals) * 100) || 0,
      fat: Math.round(((f * 9) / totalCals) * 100) || 0,
    };
  };

  const percentages = calculateMacroPercentages();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Nutrition Goals</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Goal Type</Text>
            <View style={styles.goalTypeContainer}>
              {(['cut', 'maintain', 'bulk', 'custom'] as GoalType[]).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.goalTypeButton,
                    goalType === type && styles.goalTypeButtonActive
                  ]}
                  onPress={() => setGoalType(type)}
                >
                  <Text style={[
                    styles.goalTypeText,
                    goalType === type && styles.goalTypeTextActive
                  ]}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Quick Presets</Text>
            <View style={styles.presetsContainer}>
              {presetOptions.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={styles.presetButton}
                  onPress={() => handlePresetSelect(preset)}
                >
                  <Text style={styles.presetText}>{preset.label}</Text>
                  <Text style={styles.presetSubtext}>
                    {preset.calorieAdjustment > 0 ? '+' : ''}{preset.calorieAdjustment} kcal
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.calculateButton} onPress={handleCalculateForMe}>
              <Text style={styles.calculateButtonText}>Calculate for Me</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Daily Targets</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Calories</Text>
              <TextInput
                style={styles.input}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
                placeholder="2000"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                value={protein}
                onChangeText={setProtein}
                keyboardType="numeric"
                placeholder="150"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="numeric"
                placeholder="200"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                value={fat}
                onChangeText={setFat}
                keyboardType="numeric"
                placeholder="67"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.macroDistribution}>
              <Text style={styles.distributionTitle}>Macro Distribution</Text>
              <Text style={styles.distributionText}>
                {percentages.protein}% Protein • {percentages.carbs}% Carbs • {percentages.fat}% Fat
              </Text>
            </View>

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#0a0a0a" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Goals</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#0a0a0a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    marginBottom: 12,
  },
  goalTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  goalTypeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  goalTypeButtonActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  goalTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  goalTypeTextActive: {
    color: '#0a0a0a',
  },
  presetsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  presetButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  presetSubtext: {
    fontSize: 11,
    color: '#666',
  },
  calculateButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#4ade80',
    alignItems: 'center',
    marginBottom: 8,
  },
  calculateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4ade80',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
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
  macroDistribution: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  distributionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  distributionText: {
    fontSize: 13,
    color: '#999',
  },
  errorContainer: {
    backgroundColor: '#ef4444',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0a0a0a',
  },
});
