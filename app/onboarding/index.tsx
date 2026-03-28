import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { ChevronLeft } from 'lucide-react-native';
import { getRandomQuote } from '@/lib/quotes';

type OnboardingStep =
  | 'intro1'
  | 'intro2'
  | 'dedication1'
  | 'dedication2'
  | 'dedication3'
  | 'dedication4'
  | 'baseline'
  | 'goalType'
  | 'nutritionGoals'
  | 'final';

interface DedicationAnswers {
  discipline: string;
  responsibility: string;
  commitment: string;
  futureself: string;
}

interface Baseline {
  age: string;
  height: string;
  weight: string;
}

type GoalType = 'bulk' | 'cut' | 'maintain' | 'custom';

interface NutritionGoals {
  goalType: GoalType;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

export default function Onboarding() {
  const router = useRouter();
  const { user, session, refreshProfile, loading: authLoading, profile } = useAuth();
  const [step, setStep] = useState<OnboardingStep>('intro1');
  const [username, setUsername] = useState('');
  const [dedication, setDedication] = useState<DedicationAnswers>({
    discipline: '',
    responsibility: '',
    commitment: '',
    futureself: '',
  });
  const [baseline, setBaseline] = useState<Baseline>({
    age: '',
    height: '',
    weight: '',
  });
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>({
    goalType: 'maintain',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading) {
      if (!session) {
        router.replace('/auth/sign-up');
      } else if (profile) {
        router.replace('/(tabs)');
      }
    }
  }, [session, profile, authLoading]);

  const getPreviousStep = (currentStep: OnboardingStep): OnboardingStep | null => {
    const stepOrder: OnboardingStep[] = [
      'intro1', 'intro2', 'dedication1', 'dedication2',
      'dedication3', 'dedication4', 'baseline', 'goalType', 'nutritionGoals', 'final'
    ];
    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex <= 0) return null;
    return stepOrder[currentIndex - 1];
  };

  const calculateBMR = (age: number, height: number, weight: number): number => {
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  };

  const calculateSuggestedGoals = (goalType: GoalType) => {
    const age = parseInt(baseline.age) || 25;
    const height = parseInt(baseline.height) || 175;
    const weight = parseInt(baseline.weight) || 75;

    const bmr = calculateBMR(age, height, weight);
    const tdee = bmr * 1.55;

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

    return {
      calories: Math.round(targetCalories).toString(),
      protein: Math.round((targetCalories * proteinRatio) / 4).toString(),
      carbs: Math.round((targetCalories * carbsRatio) / 4).toString(),
      fat: Math.round((targetCalories * fatRatio) / 9).toString(),
    };
  };

  const handleBack = () => {
    if (loading) return;

    const previousStep = getPreviousStep(step);
    if (previousStep) {
      setStep(previousStep);
    } else {
      router.push('/auth/sign-up');
    }
  };

  const handleComplete = async () => {
    if (!user || !session) {
      setError('You must be signed in to complete onboarding');
      return;
    }

    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      // First, ensure user record exists
      const { error: userError } = await supabase
        .from('users')
        .upsert([{
          id: user.id,
          email: session.user.email || '',
          email_verified: session.user.email_confirmed_at ? true : false,
        }], { onConflict: 'id' });

      if (userError) {
        console.error('User creation error:', userError);
        throw new Error('Failed to create user record');
      }

      // Check if profile already exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingProfile) {
        setError('You have already completed onboarding');
        await refreshProfile();
        router.replace('/(tabs)');
        return;
      }

      // Check if username is taken
      const { data: usernameCheck } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username.trim())
        .maybeSingle();

      if (usernameCheck) {
        setError('This username is already taken. Please choose another.');
        setLoading(false);
        return;
      }

      // Create new profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          user_id: user.id,
          username: username.trim(),
          league: 'Rookie',
          level: 1,
          total_xp: 0,
          streak_days: 0,
          streak_boost: 0,
          timezone,
          settings: {
            dedicationAnswers: dedication,
            baseline,
            lastSeenDate: new Date().toISOString().split('T')[0],
          },
        }]);

      if (profileError) {
        console.error('Profile creation error:', profileError);
        if (profileError.message.includes('duplicate')) {
          setError('This username is already taken. Please choose another.');
        } else {
          setError('Failed to create profile. Please try again.');
        }
        setLoading(false);
        return;
      }

      // Create nutrition goals
      const { error: nutritionError } = await supabase
        .from('nutrition_goals')
        .insert([{
          user_id: user.id,
          goal_type: nutritionGoals.goalType,
          daily_calories: parseInt(nutritionGoals.calories) || 2000,
          daily_protein: parseInt(nutritionGoals.protein) || 150,
          daily_carbs: parseInt(nutritionGoals.carbs) || 200,
          daily_fat: parseInt(nutritionGoals.fat) || 67,
        }]);

      if (nutritionError) {
        console.error('Nutrition goals creation error:', nutritionError);
      }

      // Refresh profile in context
      await refreshProfile();

      router.replace('/(tabs)');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      setError(error instanceof Error ? error.message : 'Failed to complete onboarding. Please try again.');
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 'intro1':
        return (
          <View style={styles.content}>
            <Text style={styles.quoteText}>
              {getRandomQuote('onboarding')}
            </Text>
            <Text style={styles.mainText}>
              This is your winter. The season where you stop negotiating with yourself.
            </Text>
            <TouchableOpacity
              style={styles.button}
              onPress={() => setStep('intro2')}>
              <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        );

      case 'intro2':
        return (
          <View style={styles.content}>
            <Text style={styles.quoteText}>
              {getRandomQuote('onboarding')}
            </Text>
            <Text style={styles.mainText}>
              Most people stay the same. You came here because you're not "most people."
            </Text>
            <TouchableOpacity
              style={styles.button}
              onPress={() => setStep('dedication1')}>
              <Text style={styles.buttonText}>I'm Ready</Text>
            </TouchableOpacity>
          </View>
        );

      case 'dedication1':
        return (
          <View style={styles.content}>
            <Text style={styles.quoteText}>
              {getRandomQuote('onboarding')}
            </Text>
            <Text style={styles.question}>
              When you say you'll do something… do you actually follow through?
            </Text>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, discipline: 'Yes. Even when it\'s hard.' });
                setStep('dedication2');
              }}>
              <Text style={styles.optionText}>Yes. Even when it's hard.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, discipline: 'Sometimes. I want to change that.' });
                setStep('dedication2');
              }}>
              <Text style={styles.optionText}>Sometimes. I want to change that.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, discipline: 'No, I\'m weak.' });
                setStep('dedication2');
              }}>
              <Text style={styles.optionText}>No, I'm weak.</Text>
            </TouchableOpacity>
          </View>
        );

      case 'dedication2':
        return (
          <View style={styles.content}>
            <Text style={styles.question}>
              If you fail your own goals, who do you blame?
            </Text>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, responsibility: 'Me. No one else.' });
                setStep('dedication3');
              }}>
              <Text style={styles.optionText}>Me. No one else.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, responsibility: 'I make excuses.' });
                setStep('dedication3');
              }}>
              <Text style={styles.optionText}>I make excuses.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, responsibility: 'Others… even though deep down I know it\'s on me.' });
                setStep('dedication3');
              }}>
              <Text style={styles.optionText}>Others… even though deep down I know it's on me.</Text>
            </TouchableOpacity>
          </View>
        );

      case 'dedication3':
        return (
          <View style={styles.content}>
            <Text style={styles.question}>
              Are you prepared to show up even when no one is watching?
            </Text>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, commitment: 'Yes.' });
                setStep('dedication4');
              }}>
              <Text style={styles.optionText}>Yes.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, commitment: 'I will learn to.' });
                setStep('dedication4');
              }}>
              <Text style={styles.optionText}>I will learn to.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, commitment: 'No. I rely on validation.' });
                setStep('dedication4');
              }}>
              <Text style={styles.optionText}>No. I rely on validation.</Text>
            </TouchableOpacity>
          </View>
        );

      case 'dedication4':
        return (
          <View style={styles.content}>
            <Text style={styles.question}>
              In 6 months, will your future self thank you or hate you?
            </Text>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, futureself: 'Thank me.' });
                setStep('baseline');
              }}>
              <Text style={styles.optionText}>Thank me.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, futureself: 'Depends on my actions.' });
                setStep('baseline');
              }}>
              <Text style={styles.optionText}>Depends on my actions.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setDedication({ ...dedication, futureself: 'He\'ll hate me if I keep acting like this.' });
                setStep('baseline');
              }}>
              <Text style={styles.optionText}>He'll hate me if I keep acting like this.</Text>
            </TouchableOpacity>
          </View>
        );

      case 'baseline':
        return (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.mainText}>
              To build the future you want, we need to understand your starting point.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor="#666"
              value={username}
              onChangeText={setUsername}
            />
            <TextInput
              style={styles.input}
              placeholder="Age"
              placeholderTextColor="#666"
              keyboardType="numeric"
              value={baseline.age}
              onChangeText={(text) => setBaseline({ ...baseline, age: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Height (cm)"
              placeholderTextColor="#666"
              keyboardType="numeric"
              value={baseline.height}
              onChangeText={(text) => setBaseline({ ...baseline, height: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Weight (kg)"
              placeholderTextColor="#666"
              keyboardType="numeric"
              value={baseline.weight}
              onChangeText={(text) => setBaseline({ ...baseline, weight: text })}
            />
            <TouchableOpacity
              style={styles.button}
              onPress={() => setStep('goalType')}>
              <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>
          </ScrollView>
        );

      case 'goalType':
        return (
          <View style={styles.content}>
            <Text style={styles.mainText}>
              What's your fitness goal?
            </Text>
            <Text style={styles.subText}>
              Choose your primary objective for this winter arc.
            </Text>
            <TouchableOpacity
              style={styles.goalCard}
              onPress={() => {
                setNutritionGoals({ ...nutritionGoals, goalType: 'bulk' });
                const suggested = calculateSuggestedGoals('bulk');
                setNutritionGoals({ goalType: 'bulk', ...suggested });
                setStep('nutritionGoals');
              }}>
              <Text style={styles.goalTitle}>Bulk</Text>
              <Text style={styles.goalDescription}>Build muscle mass and gain weight</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.goalCard}
              onPress={() => {
                setNutritionGoals({ ...nutritionGoals, goalType: 'cut' });
                const suggested = calculateSuggestedGoals('cut');
                setNutritionGoals({ goalType: 'cut', ...suggested });
                setStep('nutritionGoals');
              }}>
              <Text style={styles.goalTitle}>Cut</Text>
              <Text style={styles.goalDescription}>Lose fat and reveal muscle definition</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.goalCard}
              onPress={() => {
                setNutritionGoals({ ...nutritionGoals, goalType: 'maintain' });
                const suggested = calculateSuggestedGoals('maintain');
                setNutritionGoals({ goalType: 'maintain', ...suggested });
                setStep('nutritionGoals');
              }}>
              <Text style={styles.goalTitle}>Maintain</Text>
              <Text style={styles.goalDescription}>Maintain current weight and composition</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.goalCard}
              onPress={() => {
                setNutritionGoals({ ...nutritionGoals, goalType: 'custom' });
                const suggested = calculateSuggestedGoals('maintain');
                setNutritionGoals({ goalType: 'custom', ...suggested });
                setStep('nutritionGoals');
              }}>
              <Text style={styles.goalTitle}>Custom</Text>
              <Text style={styles.goalDescription}>Set your own custom targets</Text>
            </TouchableOpacity>
          </View>
        );

      case 'nutritionGoals':
        return (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.mainText}>
              Set your daily nutrition targets
            </Text>
            <Text style={styles.subText}>
              We've calculated these based on your baseline. You can adjust them anytime.
            </Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Calories</Text>
              <TextInput
                style={styles.input}
                placeholder="2000"
                placeholderTextColor="#666"
                keyboardType="numeric"
                value={nutritionGoals.calories}
                onChangeText={(text) => setNutritionGoals({ ...nutritionGoals, calories: text })}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="150"
                placeholderTextColor="#666"
                keyboardType="numeric"
                value={nutritionGoals.protein}
                onChangeText={(text) => setNutritionGoals({ ...nutritionGoals, protein: text })}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="200"
                placeholderTextColor="#666"
                keyboardType="numeric"
                value={nutritionGoals.carbs}
                onChangeText={(text) => setNutritionGoals({ ...nutritionGoals, carbs: text })}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="67"
                placeholderTextColor="#666"
                keyboardType="numeric"
                value={nutritionGoals.fat}
                onChangeText={(text) => setNutritionGoals({ ...nutritionGoals, fat: text })}
              />
            </View>
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.button}
              onPress={() => {
                if (!nutritionGoals.calories || !nutritionGoals.protein || !nutritionGoals.carbs || !nutritionGoals.fat) {
                  setError('Please fill in all nutrition fields');
                  return;
                }
                setError(null);
                setStep('final');
              }}>
              <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>
          </ScrollView>
        );

      case 'final':
        return (
          <View style={styles.content}>
            <Text style={styles.mainText}>Your winter starts now.</Text>

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleComplete}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#0a0a0a" />
              ) : (
                <Text style={styles.buttonText}>Enter App</Text>
              )}
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBack}
        disabled={loading}
      >
        <ChevronLeft size={24} color="#fff" />
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
      <View style={styles.progressBar}>
        <View style={[styles.progress, { width: `${(getStepNumber(step) / 10) * 100}%` }]} />
      </View>
      {renderStep()}
    </View>
  );
}

function getStepNumber(step: OnboardingStep): number {
  const steps: OnboardingStep[] = [
    'intro1', 'intro2', 'dedication1', 'dedication2',
    'dedication3', 'dedication4', 'baseline', 'goalType', 'nutritionGoals', 'final'
  ];
  return steps.indexOf(step) + 1;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 4,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#1a1a1a',
  },
  progress: {
    height: '100%',
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 32,
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 32,
    justifyContent: 'center',
  },
  mainText: {
    fontSize: 24,
    color: '#fff',
    lineHeight: 36,
    marginBottom: 48,
    textAlign: 'center',
  },
  quoteText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 24,
  },
  question: {
    fontSize: 20,
    color: '#fff',
    lineHeight: 30,
    marginBottom: 32,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0a0a0a',
  },
  errorContainer: {
    backgroundColor: '#ff4444',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
  },
  optionButton: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  optionText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
  },
  subText: {
    fontSize: 16,
    color: '#999',
    lineHeight: 24,
    marginBottom: 32,
    textAlign: 'center',
  },
  goalCard: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  goalDescription: {
    fontSize: 14,
    color: '#999',
    lineHeight: 20,
  },
});
