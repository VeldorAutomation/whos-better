import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { X, Plus, Trash2, Save } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface RecipeBuilderModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
}

interface Ingredient {
  name: string;
  amount: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
}

export default function RecipeBuilderModal({
  visible,
  onClose,
  onSave,
}: RecipeBuilderModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('1');
  const [instructions, setInstructions] = useState('');
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: '', amount: '', kcal: '0', protein: '0', carbs: '0', fat: '0' },
  ]);
  const [saving, setSaving] = useState(false);

  const addIngredient = () => {
    setIngredients([
      ...ingredients,
      { name: '', amount: '', kcal: '0', protein: '0', carbs: '0', fat: '0' },
    ]);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const updateIngredient = (index: number, field: keyof Ingredient, value: string) => {
    const updated = [...ingredients];
    updated[index][field] = value;
    setIngredients(updated);
  };

  const calculateTotalMacros = () => {
    return ingredients.reduce(
      (total, ing) => ({
        kcal: total.kcal + (Number(ing.kcal) || 0),
        protein: total.protein + (Number(ing.protein) || 0),
        carbs: total.carbs + (Number(ing.carbs) || 0),
        fat: total.fat + (Number(ing.fat) || 0),
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  };

  const handleSave = async () => {
    if (!user || !name.trim()) {
      Alert.alert('Error', 'Please enter a recipe name');
      return;
    }

    if (ingredients.every((ing) => !ing.name.trim())) {
      Alert.alert('Error', 'Please add at least one ingredient');
      return;
    }

    try {
      setSaving(true);

      const totalMacros = calculateTotalMacros();

      const { data: recipe, error: recipeError } = await supabase
        .from('recipes')
        .insert({
          user_id: user.id,
          name: name.trim(),
          description: description.trim() || null,
          servings: Number(servings) || 1,
          instructions: instructions.trim() || null,
          total_macros: totalMacros,
          is_public: false,
        })
        .select()
        .single();

      if (recipeError) throw recipeError;

      const validIngredients = ingredients
        .filter((ing) => ing.name.trim())
        .map((ing, index) => ({
          recipe_id: recipe.id,
          name: ing.name.trim(),
          amount: ing.amount.trim() || '1 serving',
          macros: {
            kcal: Number(ing.kcal) || 0,
            protein: Number(ing.protein) || 0,
            carbs: Number(ing.carbs) || 0,
            fat: Number(ing.fat) || 0,
          },
          order_index: index,
        }));

      if (validIngredients.length > 0) {
        const { error: ingredientsError } = await supabase
          .from('recipe_ingredients')
          .insert(validIngredients);

        if (ingredientsError) throw ingredientsError;
      }

      Alert.alert('Success', 'Recipe created successfully!');
      onSave();
      handleClose();
    } catch (error) {
      console.error('Error creating recipe:', error);
      Alert.alert('Error', 'Failed to create recipe');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setServings('1');
    setInstructions('');
    setIngredients([
      { name: '', amount: '', kcal: '0', protein: '0', carbs: '0', fat: '0' },
    ]);
    onClose();
  };

  const totals = calculateTotalMacros();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={handleClose}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Create Recipe</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Save size={24} color={theme.success} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Recipe Name *</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g., Protein Pancakes"
              placeholderTextColor={theme.textSecondary}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Description</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Brief description"
              placeholderTextColor={theme.textSecondary}
              multiline
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Servings</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              value={servings}
              onChangeText={setServings}
              keyboardType="numeric"
              placeholderTextColor={theme.textSecondary}
            />
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Ingredients</Text>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.success }]}
                onPress={addIngredient}
              >
                <Plus size={16} color="#000" strokeWidth={2} />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>

            {ingredients.map((ing, index) => (
              <View
                key={index}
                style={[styles.ingredientCard, { backgroundColor: theme.background }]}
              >
                <View style={styles.ingredientHeader}>
                  <Text style={[styles.ingredientNumber, { color: theme.textSecondary }]}>
                    #{index + 1}
                  </Text>
                  {ingredients.length > 1 && (
                    <TouchableOpacity onPress={() => removeIngredient(index)}>
                      <Trash2 size={18} color={theme.error} strokeWidth={2} />
                    </TouchableOpacity>
                  )}
                </View>

                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                  value={ing.name}
                  onChangeText={(value) => updateIngredient(index, 'name', value)}
                  placeholder="Ingredient name"
                  placeholderTextColor={theme.textSecondary}
                />

                <TextInput
                  style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                  value={ing.amount}
                  onChangeText={(value) => updateIngredient(index, 'amount', value)}
                  placeholder="Amount (e.g., 100g, 1 cup)"
                  placeholderTextColor={theme.textSecondary}
                />

                <View style={styles.macrosRow}>
                  <View style={styles.macroInput}>
                    <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                      Cal
                    </Text>
                    <TextInput
                      style={[
                        styles.macroField,
                        { color: theme.text, borderColor: theme.border },
                      ]}
                      value={ing.kcal}
                      onChangeText={(value) => updateIngredient(index, 'kcal', value)}
                      keyboardType="numeric"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>

                  <View style={styles.macroInput}>
                    <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                      P(g)
                    </Text>
                    <TextInput
                      style={[
                        styles.macroField,
                        { color: theme.text, borderColor: theme.border },
                      ]}
                      value={ing.protein}
                      onChangeText={(value) => updateIngredient(index, 'protein', value)}
                      keyboardType="numeric"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>

                  <View style={styles.macroInput}>
                    <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                      C(g)
                    </Text>
                    <TextInput
                      style={[
                        styles.macroField,
                        { color: theme.text, borderColor: theme.border },
                      ]}
                      value={ing.carbs}
                      onChangeText={(value) => updateIngredient(index, 'carbs', value)}
                      keyboardType="numeric"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>

                  <View style={styles.macroInput}>
                    <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                      F(g)
                    </Text>
                    <TextInput
                      style={[
                        styles.macroField,
                        { color: theme.text, borderColor: theme.border },
                      ]}
                      value={ing.fat}
                      onChangeText={(value) => updateIngredient(index, 'fat', value)}
                      keyboardType="numeric"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Total Macros (All Servings)
            </Text>
            <View style={styles.totalsRow}>
              <View style={styles.totalItem}>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  Calories
                </Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>
                  {Math.round(totals.kcal)}
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  Protein
                </Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>
                  {Math.round(totals.protein)}g
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>Carbs</Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>
                  {Math.round(totals.carbs)}g
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>Fat</Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>
                  {Math.round(totals.fat)}g
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Instructions</Text>
            <TextInput
              style={[
                styles.textArea,
                { color: theme.text, borderColor: theme.border },
              ]}
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Cooking instructions..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={6}
            />
          </View>
        </ScrollView>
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
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  ingredientCard: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  ingredientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ingredientNumber: {
    fontSize: 12,
    fontWeight: '600',
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 8,
  },
  macroInput: {
    flex: 1,
  },
  macroLabel: {
    fontSize: 10,
    marginBottom: 4,
  },
  macroField: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
    fontSize: 12,
    textAlign: 'center',
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  totalItem: {
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});
