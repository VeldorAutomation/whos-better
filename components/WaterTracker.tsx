import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Droplet, Plus, Minus, Settings } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface WaterTrackerProps {
  onSettingsPress?: () => void;
}

export default function WaterTracker({ onSettingsPress }: WaterTrackerProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [amount, setAmount] = useState(0);
  const [goal, setGoal] = useState(2000);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWaterIntake();
  }, [user]);

  const loadWaterIntake = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('water_intake')
        .select('*')
        .eq('user_id', user.id)
        .eq('logged_date', today)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setAmount(data.amount_ml);
        setGoal(data.goal_ml);
      }
    } catch (error) {
      console.error('Error loading water intake:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateWaterIntake = async (newAmount: number) => {
    if (!user) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const { error } = await supabase.from('water_intake').upsert(
        {
          user_id: user.id,
          logged_date: today,
          amount_ml: newAmount,
          goal_ml: goal,
        },
        {
          onConflict: 'user_id,logged_date',
        }
      );

      if (error) throw error;

      setAmount(newAmount);
    } catch (error) {
      console.error('Error updating water intake:', error);
    }
  };

  const handleAdd = (ml: number) => {
    const newAmount = Math.max(0, amount + ml);
    updateWaterIntake(newAmount);
  };

  const percentage = Math.min((amount / goal) * 100, 100);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundSecondary }]}>
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Droplet size={20} color={theme.info} strokeWidth={2} fill={theme.info} />
          <Text style={[styles.title, { color: theme.text }]}>Water</Text>
        </View>
        {onSettingsPress && (
          <TouchableOpacity onPress={onSettingsPress}>
            <Settings size={18} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.progressContainer}>
        <View style={[styles.progressBg, { backgroundColor: theme.border }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: theme.info, width: `${percentage}%` },
            ]}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <Text style={[styles.statsText, { color: theme.text }]}>
          {amount} / {goal} ml
        </Text>
        <Text style={[styles.percentageText, { color: theme.info }]}>
          {Math.round(percentage)}%
        </Text>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.background }]}
          onPress={() => handleAdd(-250)}
        >
          <Minus size={16} color={theme.text} strokeWidth={2} />
          <Text style={[styles.buttonText, { color: theme.text }]}>250ml</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.info }]}
          onPress={() => handleAdd(250)}
        >
          <Plus size={16} color="#fff" strokeWidth={2} />
          <Text style={[styles.buttonText, { color: '#fff' }]}>250ml</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.background }]}
          onPress={() => handleAdd(500)}
        >
          <Plus size={16} color={theme.text} strokeWidth={2} />
          <Text style={[styles.buttonText, { color: theme.text }]}>500ml</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 14,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressBg: {
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsText: {
    fontSize: 14,
    fontWeight: '600',
  },
  percentageText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 4,
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
