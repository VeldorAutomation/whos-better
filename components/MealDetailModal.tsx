import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { X, Save, Trash2, Star } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface MealDetailModalProps {
  visible: boolean;
  onClose: () => void;
  meal: {
    id: string;
    meal_type: string;
    photo_url: string;
    edited_macros: {
      total: {
        kcal: number;
        protein: number;
        carbs: number;
        fat: number;
      };
    };
    notes?: string;
    logged_at: string;
  } | null;
  onUpdate: () => void;
}

export default function MealDetailModal({
  visible,
  onClose,
  meal,
  onUpdate,
}: MealDetailModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (meal) {
      setKcal(String(Math.round(meal.edited_macros.total.kcal)));
      setProtein(String(Math.round(meal.edited_macros.total.protein)));
      setCarbs(String(Math.round(meal.edited_macros.total.carbs)));
      setFat(String(Math.round(meal.edited_macros.total.fat)));
      setNotes(meal.notes || '');
    }
  }, [meal]);

  const handleSave = async () => {
    if (!meal) return;

    try {
      setSaving(true);

      const updatedMacros = {
        ...meal.edited_macros,
        total: {
          kcal: Number(kcal) || 0,
          protein: Number(protein) || 0,
          carbs: Number(carbs) || 0,
          fat: Number(fat) || 0,
        },
      };

      const { error } = await supabase
        .from('meals')
        .update({
          edited_macros: updatedMacros,
          notes: notes.trim() || null,
        })
        .eq('id', meal.id);

      if (error) throw error;

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating meal:', error);
      Alert.alert('Error', 'Failed to update meal');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Meal', 'Are you sure you want to delete this meal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (!meal) return;

          try {
            const { error } = await supabase.from('meals').delete().eq('id', meal.id);

            if (error) throw error;

            onUpdate();
            onClose();
          } catch (error) {
            console.error('Error deleting meal:', error);
            Alert.alert('Error', 'Failed to delete meal');
          }
        },
      },
    ]);
  };

  const handleSaveAsFavorite = async () => {
    if (!meal || !user) return;

    Alert.prompt(
      'Save as Favorite',
      'Enter a name for this meal',
      async (name) => {
        if (!name || !name.trim()) return;

        try {
          const { error } = await supabase.from('favorite_meals').insert({
            user_id: user.id,
            name: name.trim(),
            photo_url: meal.photo_url,
            macros: meal.edited_macros.total,
          });

          if (error) throw error;

          Alert.alert('Success', 'Meal saved to favorites!');
        } catch (error) {
          console.error('Error saving favorite:', error);
          Alert.alert('Error', 'Failed to save meal to favorites');
        }
      },
      'plain-text'
    );
  };

  if (!meal) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity style={styles.headerButton} onPress={onClose}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Meal Details</Text>
          <TouchableOpacity style={styles.headerButton} onPress={handleDelete}>
            <Trash2 size={24} color={theme.error} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {meal.photo_url && (
            <Image source={{ uri: meal.photo_url }} style={styles.mealImage} />
          )}

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Macros</Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Calories</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                value={kcal}
                onChangeText={setKcal}
                keyboardType="numeric"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Protein (g)</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                value={protein}
                onChangeText={setProtein}
                keyboardType="numeric"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Carbs (g)</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="numeric"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Fat (g)</Text>
              <TextInput
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                value={fat}
                onChangeText={setFat}
                keyboardType="numeric"
                placeholderTextColor={theme.textSecondary}
              />
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Notes</Text>
            <TextInput
              style={[
                styles.textArea,
                { color: theme.text, borderColor: theme.border },
              ]}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
              placeholder="Add notes about this meal..."
              placeholderTextColor={theme.textSecondary}
            />
          </View>

          <TouchableOpacity
            style={[styles.favoriteButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleSaveAsFavorite}
          >
            <Star size={20} color={theme.warning} strokeWidth={2} />
            <Text style={[styles.favoriteButtonText, { color: theme.text }]}>
              Save as Favorite
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: theme.success }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Save size={20} color="#000" strokeWidth={2} />
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Text>
          </TouchableOpacity>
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
  headerButton: {
    padding: 8,
    width: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  mealImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginBottom: 20,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  favoriteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  favoriteButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
