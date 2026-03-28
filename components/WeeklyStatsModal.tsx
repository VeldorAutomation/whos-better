import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { X, TrendingUp, TrendingDown, Minus } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface WeeklyStatsModalProps {
  visible: boolean;
  onClose: () => void;
}

interface DayStats {
  date: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  mealCount: number;
}

export default function WeeklyStatsModal({ visible, onClose }: WeeklyStatsModalProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [weekStats, setWeekStats] = useState<DayStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible && user) {
      loadWeeklyStats();
    }
  }, [visible, user]);

  const loadWeeklyStats = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const today = new Date();
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(today.getDate() - 6);

      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('user_id', user.id)
        .gte('logged_at', sevenDaysAgo.toISOString())
        .lte('logged_at', today.toISOString());

      if (error) throw error;

      const statsByDay = new Map<string, DayStats>();

      for (let i = 0; i < 7; i++) {
        const date = new Date(sevenDaysAgo);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        statsByDay.set(dateStr, {
          date: dateStr,
          kcal: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          mealCount: 0,
        });
      }

      data?.forEach((meal) => {
        const dateStr = meal.logged_at.split('T')[0];
        const stats = statsByDay.get(dateStr);

        if (stats) {
          const macros = meal.edited_macros?.total || {
            kcal: 0,
            protein: 0,
            carbs: 0,
            fat: 0,
          };

          stats.kcal += macros.kcal;
          stats.protein += macros.protein;
          stats.carbs += macros.carbs;
          stats.fat += macros.fat;
          stats.mealCount += 1;
        }
      });

      setWeekStats(Array.from(statsByDay.values()));
    } catch (error) {
      console.error('Error loading weekly stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAverages = () => {
    const daysWithData = weekStats.filter((day) => day.mealCount > 0);
    if (daysWithData.length === 0)
      return { kcal: 0, protein: 0, carbs: 0, fat: 0 };

    return {
      kcal: daysWithData.reduce((sum, day) => sum + day.kcal, 0) / daysWithData.length,
      protein:
        daysWithData.reduce((sum, day) => sum + day.protein, 0) / daysWithData.length,
      carbs: daysWithData.reduce((sum, day) => sum + day.carbs, 0) / daysWithData.length,
      fat: daysWithData.reduce((sum, day) => sum + day.fat, 0) / daysWithData.length,
    };
  };

  const getTrend = (currentValue: number, previousValue: number) => {
    if (previousValue === 0) return 'neutral';
    const change = ((currentValue - previousValue) / previousValue) * 100;
    if (Math.abs(change) < 5) return 'neutral';
    return change > 0 ? 'up' : 'down';
  };

  const averages = calculateAverages();
  const yesterday = weekStats[weekStats.length - 2];
  const today = weekStats[weekStats.length - 1];

  const trends = {
    kcal: getTrend(today?.kcal || 0, yesterday?.kcal || 0),
    protein: getTrend(today?.protein || 0, yesterday?.protein || 0),
    carbs: getTrend(today?.carbs || 0, yesterday?.carbs || 0),
    fat: getTrend(today?.fat || 0, yesterday?.fat || 0),
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();

    if (date.toDateString() === today.toDateString()) return 'Today';

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const TrendIcon = ({ trend }: { trend: string }) => {
    if (trend === 'up')
      return <TrendingUp size={16} color={theme.success} strokeWidth={2} />;
    if (trend === 'down')
      return <TrendingDown size={16} color={theme.error} strokeWidth={2} />;
    return <Minus size={16} color={theme.textSecondary} strokeWidth={2} />;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>Weekly Stats</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              7-Day Averages
            </Text>

            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                  Calories
                </Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.text }]}>
                    {Math.round(averages.kcal)}
                  </Text>
                  <TrendIcon trend={trends.kcal} />
                </View>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                  Protein
                </Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.text }]}>
                    {Math.round(averages.protein)}g
                  </Text>
                  <TrendIcon trend={trends.protein} />
                </View>
              </View>
            </View>

            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                  Carbs
                </Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.text }]}>
                    {Math.round(averages.carbs)}g
                  </Text>
                  <TrendIcon trend={trends.carbs} />
                </View>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Fat</Text>
                <View style={styles.statValueRow}>
                  <Text style={[styles.statValue, { color: theme.text }]}>
                    {Math.round(averages.fat)}g
                  </Text>
                  <TrendIcon trend={trends.fat} />
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Daily Breakdown</Text>

            {loading ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                Loading...
              </Text>
            ) : (
              weekStats.map((day) => (
                <View
                  key={day.date}
                  style={[styles.dayRow, { borderBottomColor: theme.border }]}
                >
                  <View style={styles.dayInfo}>
                    <Text style={[styles.dayDate, { color: theme.text }]}>
                      {formatDate(day.date)}
                    </Text>
                    <Text style={[styles.dayMeals, { color: theme.textSecondary }]}>
                      {day.mealCount} meal{day.mealCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={styles.dayMacros}>
                    <Text style={[styles.dayMacroText, { color: theme.text }]}>
                      {Math.round(day.kcal)} cal
                    </Text>
                    <Text style={[styles.dayMacroText, { color: theme.textSecondary }]}>
                      P: {Math.round(day.protein)}g C: {Math.round(day.carbs)}g F:{' '}
                      {Math.round(day.fat)}g
                    </Text>
                  </View>
                </View>
              ))
            )}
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dayInfo: {
    flex: 1,
  },
  dayDate: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  dayMeals: {
    fontSize: 12,
  },
  dayMacros: {
    alignItems: 'flex-end',
  },
  dayMacroText: {
    fontSize: 12,
  },
});
