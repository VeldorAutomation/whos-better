import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface NutritionGoal {
  id: string;
  user_id: string;
  goal_type: 'bulk' | 'cut' | 'maintain' | 'custom';
  daily_calories: number;
  daily_protein: number;
  daily_carbs: number;
  daily_fat: number;
  created_at: string;
  updated_at: string;
}

interface BaselineData {
  age: number;
  height: number;
  weight: number;
}

export interface SuggestedGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function useNutritionGoals() {
  const { user, profile } = useAuth();
  const [goals, setGoals] = useState<NutritionGoal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      setGoals(data);
    } catch (err) {
      console.error('Error fetching nutrition goals:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch goals');
    } finally {
      setLoading(false);
    }
  };

  const updateGoals = async (
    goalData: Omit<NutritionGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setError(null);

      const { data, error: upsertError } = await supabase
        .from('nutrition_goals')
        .upsert({
          user_id: user.id,
          ...goalData,
        }, {
          onConflict: 'user_id',
        })
        .select()
        .single();

      if (upsertError) throw upsertError;

      setGoals(data);
      return true;
    } catch (err) {
      console.error('Error updating nutrition goals:', err);
      setError(err instanceof Error ? err.message : 'Failed to update goals');
      return false;
    }
  };

  const calculateBMR = (baseline: BaselineData): number => {
    const { age, height, weight } = baseline;
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  };

  const calculateTDEE = (bmr: number, activityMultiplier: number = 1.55): number => {
    return bmr * activityMultiplier;
  };

  const calculateSuggestedGoals = (
    goalType: 'bulk' | 'cut' | 'maintain' | 'custom',
    baseline: BaselineData
  ): SuggestedGoals => {
    const bmr = calculateBMR(baseline);
    const tdee = calculateTDEE(bmr);

    let targetCalories: number;
    let proteinRatio: number;
    let carbsRatio: number;
    let fatRatio: number;

    switch (goalType) {
      case 'cut':
        targetCalories = tdee - 500;
        proteinRatio = 0.40;
        carbsRatio = 0.30;
        fatRatio = 0.30;
        break;
      case 'maintain':
        targetCalories = tdee;
        proteinRatio = 0.30;
        carbsRatio = 0.40;
        fatRatio = 0.30;
        break;
      case 'bulk':
        targetCalories = tdee + 300;
        proteinRatio = 0.30;
        carbsRatio = 0.45;
        fatRatio = 0.25;
        break;
      default:
        targetCalories = tdee;
        proteinRatio = 0.30;
        carbsRatio = 0.40;
        fatRatio = 0.30;
    }

    const protein = Math.round((targetCalories * proteinRatio) / 4);
    const carbs = Math.round((targetCalories * carbsRatio) / 4);
    const fat = Math.round((targetCalories * fatRatio) / 9);

    return {
      calories: Math.round(targetCalories),
      protein,
      carbs,
      fat,
    };
  };

  const getBaselineFromProfile = (): BaselineData | null => {
    if (!profile?.settings?.baseline) return null;

    const baseline = profile.settings.baseline;
    return {
      age: parseInt(baseline.age, 10) || 25,
      height: parseInt(baseline.height, 10) || 175,
      weight: parseInt(baseline.weight, 10) || 75,
    };
  };

  useEffect(() => {
    fetchGoals();
  }, [user?.id]);

  return {
    goals,
    loading,
    error,
    updateGoals,
    refreshGoals: fetchGoals,
    calculateSuggestedGoals,
    getBaselineFromProfile,
  };
}
