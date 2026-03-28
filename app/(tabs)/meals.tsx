import { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { Plus, Sunrise, Sun, Sunset, Cookie, Settings, BarChart3, Zap, BookOpen, Scan } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import PhotoLoggingModal from '@/components/PhotoLoggingModal';
import MacroProgressBar from '@/components/MacroProgressBar';
import NutritionGoalsModal from '@/components/NutritionGoalsModal';
import MealDetailModal from '@/components/MealDetailModal';
import DateNavigator from '@/components/DateNavigator';
import WaterTracker from '@/components/WaterTracker';
import WaterGoalModal from '@/components/WaterGoalModal';
import QuickAddModal from '@/components/QuickAddModal';
import WeeklyStatsModal from '@/components/WeeklyStatsModal';
import RecipeBuilderModal from '@/components/RecipeBuilderModal';
import BarcodeScannerModal from '@/components/BarcodeScannerModal';
import { useNutritionGoals } from '@/hooks/useNutritionGoals';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { getRandomQuote } from '@/lib/quotes';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

interface Meal {
  id: string;
  meal_type: MealType;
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
}

export default function Meals() {
  const { user } = useAuth();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType | undefined>();
  const [goalsModalVisible, setGoalsModalVisible] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [mealDetailVisible, setMealDetailVisible] = useState(false);
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const [recipeBuilderVisible, setRecipeBuilderVisible] = useState(false);
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);
  const [productLoading, setProductLoading] = useState(false);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [isScannerOpening, setIsScannerOpening] = useState(false);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [waterGoalVisible, setWaterGoalVisible] = useState(false);
  const [waterGoal, setWaterGoal] = useState(2000);
  const [waterKey, setWaterKey] = useState(0);
  const { goals, loading: goalsLoading, refreshGoals } = useNutritionGoals();
  const isShowingAlertRef = useRef(false);
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  useEffect(() => {
    loadCurrentWaterGoal();
  }, [user]);

  const loadCurrentWaterGoal = async () => {
    if (!user) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('water_intake')
        .select('goal_ml')
        .eq('user_id', user.id)
        .eq('logged_date', today)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setWaterGoal(data.goal_ml);
      }
    } catch (error) {
      console.error('Error loading water goal:', error);
    }
  };

  const loadMeals = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const dateStr = selectedDate.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('user_id', user.id)
        .gte('logged_at', `${dateStr}T00:00:00`)
        .lte('logged_at', `${dateStr}T23:59:59`)
        .order('logged_at', { ascending: false });

      if (error) throw error;
      setMeals(data || []);
    } catch (error) {
      console.error('Error loading meals:', error);
    } finally {
      setLoading(false);
    }
  }, [user, selectedDate]);

  useEffect(() => {
    loadMeals();
  }, [loadMeals]);

  const calculateTotals = () => {
    return meals.reduce(
      (acc, meal) => {
        const macros = meal.edited_macros?.total || { kcal: 0, protein: 0, carbs: 0, fat: 0 };
        return {
          kcal: acc.kcal + macros.kcal,
          protein: acc.protein + macros.protein,
          carbs: acc.carbs + macros.carbs,
          fat: acc.fat + macros.fat,
        };
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  };

  const handleLogMeal = (mealType?: MealType) => {
    setSelectedMealType(mealType);
    setModalVisible(true);
  };

  const handleSaveMeal = async (data: {
    mealType: MealType;
    photoUrl: string;
    aiMacros: any;
    editedMacros: any;
  }) => {
    try {
      const { error } = await supabase.from('meals').insert({
        user_id: user?.id,
        meal_type: data.mealType,
        photo_url: data.photoUrl || null,
        ai_macros: data.aiMacros,
        edited_macros: data.editedMacros,
        logged_at: selectedDate.toISOString(),
      });

      if (error) throw error;
      await loadMeals();
    } catch (error) {
      console.error('Error saving meal:', error);
      throw error;
    }
  };

  const handleQuickAdd = async (data: {
    mealType: string;
    name: string;
    macros: any;
    photoUrl?: string;
  }) => {
    try {
      const { error } = await supabase.from('meals').insert({
        user_id: user?.id,
        meal_type: data.mealType,
        photo_url: data.photoUrl || null,
        ai_macros: { items: [{ name: data.name, macros: data.macros }] },
        edited_macros: { total: data.macros },
        notes: `Quick added: ${data.name}`,
        logged_at: selectedDate.toISOString(),
      });

      if (error) throw error;
      await loadMeals();
    } catch (error) {
      console.error('Error quick adding meal:', error);
    }
  };

  const handleMealPress = (meal: Meal) => {
    setSelectedMeal(meal);
    setMealDetailVisible(true);
  };

  const handleOpenBarcodeScanner = () => {
    if (isScannerOpening || barcodeScannerVisible || isProcessingScan) {
      return;
    }

    setIsScannerOpening(true);
    setBarcodeScannerVisible(true);

    setTimeout(() => {
      setIsScannerOpening(false);
    }, 500);
  };

  const handleBarcodeScanned = async (barcode: string) => {
    if (isProcessingScan || isShowingAlertRef.current) {
      return;
    }

    setIsProcessingScan(true);
    setProductLoading(true);
    setBarcodeScannerVisible(false);
    setIsScannerOpening(false);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/lookup-product`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ barcode }),
        }
      );

      if (!response.ok) {
        throw new Error('Product not found');
      }

      const productData = await response.json();
      setProductLoading(false);

      if (isShowingAlertRef.current) {
        return;
      }

      isShowingAlertRef.current = true;

      Alert.alert(
        productData.name,
        `${productData.brand ? productData.brand + '\n' : ''}${productData.servingSize}\n\n` +
        `Calories: ${productData.macros.kcal} kcal\n` +
        `Protein: ${productData.macros.protein}g\n` +
        `Carbs: ${productData.macros.carbs}g\n` +
        `Fat: ${productData.macros.fat}g\n\n` +
        `Which meal would you like to add this to?`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              isShowingAlertRef.current = false;
              setIsProcessingScan(false);
            },
          },
          {
            text: 'Breakfast',
            onPress: () => {
              isShowingAlertRef.current = false;
              addScannedProduct(productData, 'breakfast');
            },
          },
          {
            text: 'Lunch',
            onPress: () => {
              isShowingAlertRef.current = false;
              addScannedProduct(productData, 'lunch');
            },
          },
          {
            text: 'Dinner',
            onPress: () => {
              isShowingAlertRef.current = false;
              addScannedProduct(productData, 'dinner');
            },
          },
          {
            text: 'Snack',
            onPress: () => {
              isShowingAlertRef.current = false;
              addScannedProduct(productData, 'snack');
            },
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      setProductLoading(false);
      setIsProcessingScan(false);

      if (isShowingAlertRef.current) {
        return;
      }

      isShowingAlertRef.current = true;
      Alert.alert(
        'Product Not Found',
        'We couldn\'t find this product in our database. Would you like to add it manually?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              isShowingAlertRef.current = false;
            },
          },
          {
            text: 'Add Manually',
            onPress: () => {
              isShowingAlertRef.current = false;
              setQuickAddVisible(true);
            },
          },
        ]
      );
    }
  };

  const addScannedProduct = async (
    productData: any,
    mealType: MealType
  ) => {
    if (isAddingProduct) {
      return;
    }

    setIsAddingProduct(true);

    try {
      const { error } = await supabase.from('meals').insert({
        user_id: user?.id,
        meal_type: mealType,
        photo_url: productData.imageUrl,
        ai_macros: {
          items: [{
            name: productData.name,
            brand: productData.brand,
            serving_size: productData.servingSize,
            macros: productData.macros,
          }],
        },
        edited_macros: { total: productData.macros },
        notes: `Scanned: ${productData.name}${productData.brand ? ' - ' + productData.brand : ''}`,
        logged_at: selectedDate.toISOString(),
      });

      if (error) throw error;

      await loadMeals();
    } catch (error) {
      console.error('Error adding scanned product:', error);
      Alert.alert('Error', 'Failed to add product to meal log');
    } finally {
      setIsAddingProduct(false);
      setIsProcessingScan(false);
    }
  };

  const totals = calculateTotals();
  const mealsByType = {
    breakfast: meals.filter((m) => m.meal_type === 'breakfast'),
    lunch: meals.filter((m) => m.meal_type === 'lunch'),
    dinner: meals.filter((m) => m.meal_type === 'dinner'),
    snack: meals.filter((m) => m.meal_type === 'snack'),
  };

  if (loading && meals.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Meals</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading meals...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Meals</Text>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => setGoalsModalVisible(true)}
          >
            <Settings size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.dateSection}>
          <DateNavigator
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
          />
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setQuickAddVisible(true)}
          >
            <Zap size={18} color={theme.success} strokeWidth={2} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>Quick Add</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setStatsVisible(true)}
          >
            <BarChart3 size={18} color={theme.info} strokeWidth={2} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>Stats</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setRecipeBuilderVisible(true)}
          >
            <BookOpen size={18} color={theme.warning} strokeWidth={2} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>Recipes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleOpenBarcodeScanner}
            disabled={isScannerOpening || barcodeScannerVisible || isProcessingScan}
            activeOpacity={0.7}
          >
            <Scan size={18} color={theme.text} strokeWidth={2} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>Scan</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.waterSection}>
          <WaterTracker
            key={waterKey}
            onSettingsPress={() => setWaterGoalVisible(true)}
          />
        </View>

        <View style={[styles.quoteContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Text style={[styles.quoteText, { color: theme.textSecondary }]}>
            {getRandomQuote('nutrition')}
          </Text>
        </View>

        {goals ? (
          <View style={[styles.progressSection, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.progressTitle, { color: theme.text }]}>Today's Goals</Text>
            <MacroProgressBar
              label="Calories"
              current={totals.kcal}
              target={goals.daily_calories}
              unit="kcal"
            />
            <MacroProgressBar
              label="Protein"
              current={totals.protein}
              target={goals.daily_protein}
              unit="g"
            />
            <MacroProgressBar
              label="Carbs"
              current={totals.carbs}
              target={goals.daily_carbs}
              unit="g"
            />
            <MacroProgressBar
              label="Fat"
              current={totals.fat}
              target={goals.daily_fat}
              unit="g"
            />
          </View>
        ) : !goalsLoading ? (
          <View style={[styles.noGoalsContainer, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.noGoalsText, { color: theme.textSecondary }]}>Set your nutrition goals to track progress</Text>
            <TouchableOpacity
              style={[styles.setGoalsButton, { backgroundColor: theme.text }]}
              onPress={() => setGoalsModalVisible(true)}
            >
              <Text style={[styles.setGoalsButtonText, { color: theme.background }]}>Set Goals</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={[styles.summary, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Calories</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>{Math.round(totals.kcal)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Protein</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>{Math.round(totals.protein)}g</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Carbs</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>{Math.round(totals.carbs)}g</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Fats</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>{Math.round(totals.fat)}g</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <View style={styles.mealTitleRow}>
                <Sunrise size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.mealTitle, { color: theme.text }]}>Breakfast</Text>
              </View>
              <TouchableOpacity
                style={[styles.logButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => handleLogMeal('breakfast')}
              >
                <Plus size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.logButtonText, { color: theme.text }]}>Log</Text>
              </TouchableOpacity>
            </View>
            {mealsByType.breakfast.length === 0 ? (
              <Text style={[styles.emptyMealText, { color: theme.textSecondary }]}>No breakfast logged</Text>
            ) : (
              mealsByType.breakfast.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={[styles.mealCard, { backgroundColor: theme.backgroundSecondary }]}
                  onPress={() => handleMealPress(meal)}
                >
                  {meal.photo_url && (
                    <Image source={{ uri: meal.photo_url }} style={styles.mealImage} />
                  )}
                  <Text style={[styles.mealMacros, { color: theme.text }]}>
                    {Math.round(meal.edited_macros.total.kcal)} cal
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>

          <View style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <View style={styles.mealTitleRow}>
                <Sun size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.mealTitle, { color: theme.text }]}>Lunch</Text>
              </View>
              <TouchableOpacity
                style={[styles.logButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => handleLogMeal('lunch')}
              >
                <Plus size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.logButtonText, { color: theme.text }]}>Log</Text>
              </TouchableOpacity>
            </View>
            {mealsByType.lunch.length === 0 ? (
              <Text style={[styles.emptyMealText, { color: theme.textSecondary }]}>No lunch logged</Text>
            ) : (
              mealsByType.lunch.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={[styles.mealCard, { backgroundColor: theme.backgroundSecondary }]}
                  onPress={() => handleMealPress(meal)}
                >
                  {meal.photo_url && (
                    <Image source={{ uri: meal.photo_url }} style={styles.mealImage} />
                  )}
                  <Text style={[styles.mealMacros, { color: theme.text }]}>
                    {Math.round(meal.edited_macros.total.kcal)} cal
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>

          <View style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <View style={styles.mealTitleRow}>
                <Sunset size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.mealTitle, { color: theme.text }]}>Dinner</Text>
              </View>
              <TouchableOpacity
                style={[styles.logButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => handleLogMeal('dinner')}
              >
                <Plus size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.logButtonText, { color: theme.text }]}>Log</Text>
              </TouchableOpacity>
            </View>
            {mealsByType.dinner.length === 0 ? (
              <Text style={[styles.emptyMealText, { color: theme.textSecondary }]}>No dinner logged</Text>
            ) : (
              mealsByType.dinner.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={[styles.mealCard, { backgroundColor: theme.backgroundSecondary }]}
                  onPress={() => handleMealPress(meal)}
                >
                  {meal.photo_url && (
                    <Image source={{ uri: meal.photo_url }} style={styles.mealImage} />
                  )}
                  <Text style={[styles.mealMacros, { color: theme.text }]}>
                    {Math.round(meal.edited_macros.total.kcal)} cal
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>

          <View style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <View style={styles.mealTitleRow}>
                <Cookie size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.mealTitle, { color: theme.text }]}>Snacks</Text>
              </View>
              <TouchableOpacity
                style={[styles.logButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => handleLogMeal('snack')}
              >
                <Plus size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.logButtonText, { color: theme.text }]}>Log</Text>
              </TouchableOpacity>
            </View>
            {mealsByType.snack.length === 0 ? (
              <Text style={[styles.emptyMealText, { color: theme.textSecondary }]}>No snacks logged</Text>
            ) : (
              mealsByType.snack.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={[styles.mealCard, { backgroundColor: theme.backgroundSecondary }]}
                  onPress={() => handleMealPress(meal)}
                >
                  {meal.photo_url && (
                    <Image source={{ uri: meal.photo_url }} style={styles.mealImage} />
                  )}
                  <Text style={[styles.mealMacros, { color: theme.text }]}>
                    {Math.round(meal.edited_macros.total.kcal)} cal
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[styles.floatingButton, { backgroundColor: theme.success }]}
        onPress={() => handleLogMeal()}
      >
        <Plus size={24} color="#000" strokeWidth={2} />
        <Text style={styles.floatingButtonText}>Log Meal</Text>
      </TouchableOpacity>

      <PhotoLoggingModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedMealType(undefined);
        }}
        preselectedMealType={selectedMealType}
        onSave={handleSaveMeal}
        user={user}
      />

      <NutritionGoalsModal
        visible={goalsModalVisible}
        onClose={() => setGoalsModalVisible(false)}
        onSave={() => {
          refreshGoals();
          setGoalsModalVisible(false);
        }}
      />

      <MealDetailModal
        visible={mealDetailVisible}
        onClose={() => {
          setMealDetailVisible(false);
          setSelectedMeal(null);
        }}
        meal={selectedMeal}
        onUpdate={loadMeals}
      />

      <QuickAddModal
        visible={quickAddVisible}
        onClose={() => setQuickAddVisible(false)}
        preselectedMealType={selectedMealType}
        onAdd={handleQuickAdd}
      />

      <WeeklyStatsModal
        visible={statsVisible}
        onClose={() => setStatsVisible(false)}
      />

      <RecipeBuilderModal
        visible={recipeBuilderVisible}
        onClose={() => setRecipeBuilderVisible(false)}
        onSave={loadMeals}
      />

      <BarcodeScannerModal
        visible={barcodeScannerVisible}
        onClose={() => {
          setBarcodeScannerVisible(false);
          setIsScannerOpening(false);
        }}
        onBarcodeScanned={handleBarcodeScanned}
      />

      <WaterGoalModal
        visible={waterGoalVisible}
        onClose={() => setWaterGoalVisible(false)}
        currentGoal={waterGoal}
        onUpdate={() => {
          loadCurrentWaterGoal();
          setWaterKey((prev) => prev + 1);
        }}
      />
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
  quoteContainer: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  quoteText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  progressSection: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  noGoalsContainer: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  noGoalsText: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  setGoalsButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  setGoalsButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  mealSection: {
    marginBottom: 24,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mealTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  logButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  logButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyMealText: {
    fontSize: 14,
    fontStyle: 'italic',
    marginLeft: 28,
  },
  mealCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  mealImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginBottom: 8,
  },
  mealMacros: {
    fontSize: 14,
    fontWeight: '600',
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
  dateSection: {
    marginHorizontal: 20,
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  waterSection: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
});
