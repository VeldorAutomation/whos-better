import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Settings, Check, Edit, Flame, TrendingUp, Award, Target } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import EditGoalsModal from '@/components/EditGoalsModal';
import { calculateDifficulty, calculateFinalXP, calculateLevelFromXP, calculateLeague, type GoalType } from '@/lib/xp';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { getRandomQuote } from '@/lib/quotes';
import { updateUserStreak } from '@/lib/streaks';
import { useSubscription } from '@/hooks/useSubscription';
import Svg, { Circle } from 'react-native-svg';

interface Goal {
  id: string;
  type: string;
  target_value: number;
  target_unit: string;
  category: string;
  active: boolean;
  display_order: number;
}

interface DailyGoalInstance {
  id: string;
  goal_id: string;
  status: 'pending' | 'completed' | 'missed';
  date: string;
  earned_xp: number;
}

interface Profile {
  user_id: string;
  total_xp: number;
  streak_boost: number;
  streak_days: number;
  level: number;
}

interface WeeklyStats {
  totalCompleted: number;
  successRate: number;
  bestStreak: number;
}

const GOAL_ICONS: { [key: string]: any } = {
  'Morning Workout': '🏃',
  'Hydration': '💧',
  'Protein Intake': '🍗',
  'Sleep': '😴',
  'Meditation': '🧘',
  'Reading': '📚',
  'Training': '💪',
  'Nutrition': '🥗',
  'Cardio': '❤️',
  'Stretching': '🤸',
};

function getGoalIcon(goalType: string): string {
  return GOAL_ICONS[goalType] || '🎯';
}

function CircularProgress({ progress, size = 120, strokeWidth = 10, theme }: any) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          stroke={theme.backgroundTertiary}
          fill="none"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <Circle
          stroke={theme.success}
          fill="none"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.progressTextContainer}>
        <Text style={[styles.progressPercentage, { color: theme.text }]}>
          {Math.round(progress)}%
        </Text>
      </View>
    </View>
  );
}

export default function Checklist() {
  const { user, profile, refreshProfile } = useAuth();
  const { isPremium } = useSubscription();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [instances, setInstances] = useState<DailyGoalInstance[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats>({ totalCompleted: 0, successRate: 0, bestStreak: 0 });
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const loadWeeklyStats = useCallback(async () => {
    if (!user) return;

    try {
      const today = new Date();
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(today.getDate() - 7);

      const { data: weekData, error } = await supabase
        .from('daily_goal_instances')
        .select('status, date')
        .eq('user_id', user.id)
        .gte('date', sevenDaysAgo.toISOString().split('T')[0])
        .lte('date', today.toISOString().split('T')[0]);

      if (error) throw error;

      const completed = weekData?.filter(d => d.status === 'completed').length || 0;
      const total = weekData?.length || 0;
      const successRate = total > 0 ? (completed / total) * 100 : 0;

      let currentStreak = 0;
      let maxStreak = 0;
      const sortedData = (weekData || []).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      for (const item of sortedData) {
        if (item.status === 'completed') {
          currentStreak++;
          maxStreak = Math.max(maxStreak, currentStreak);
        } else {
          currentStreak = 0;
        }
      }

      setWeeklyStats({
        totalCompleted: completed,
        successRate: Math.round(successRate),
        bestStreak: maxStreak,
      });
    } catch (error) {
      console.error('Error loading weekly stats:', error);
    }
  }, [user]);

  const loadGoals = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data: goalsData, error: goalsError } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .eq('active', true)
        .order('display_order', { ascending: true });

      if (goalsError) throw goalsError;
      setGoals(goalsData || []);

      const today = new Date().toISOString().split('T')[0];
      const { data: instancesData, error: instancesError } = await supabase
        .from('daily_goal_instances')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today);

      if (instancesError) throw instancesError;
      setInstances(instancesData || []);

      await loadWeeklyStats();
    } catch (error) {
      console.error('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  }, [user, loadWeeklyStats]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const toggleGoalCompletion = async (goalId: string) => {
    if (!user || !profile) return;

    const today = new Date().toISOString().split('T')[0];
    const existingInstance = instances.find(i => i.goal_id === goalId);
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    try {
      if (existingInstance) {
        const newStatus = existingInstance.status === 'completed' ? 'pending' : 'completed';

        if (newStatus === 'completed') {
          if (Platform.OS !== 'web' && preferences.haptic_enabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }

          const streakResult = await updateUserStreak(user.id, today);
          const currentStreakBoost = streakResult.wasUpdated ? streakResult.streakBoost : profile.streak_boost;
          const currentStreakDays = streakResult.streakDays;

          const { baseXP } = calculateDifficulty(goal.type as GoalType, goal.target_value);
          const earnedXP = calculateFinalXP(baseXP, 'manual', currentStreakBoost, isPremium);

          setInstances(prev =>
            prev.map(i =>
              i.id === existingInstance.id
                ? { ...i, status: newStatus, earned_xp: earnedXP }
                : i
            )
          );

          const { error: updateError } = await supabase
            .from('daily_goal_instances')
            .update({
              status: newStatus,
              earned_xp: earnedXP
            })
            .eq('id', existingInstance.id);

          if (updateError) throw updateError;

          const { error: xpEventError } = await supabase
            .from('xp_events')
            .insert({
              user_id: user.id,
              source: 'proof',
              amount: earnedXP,
              meta: { goal_id: goalId, goal_type: goal.type },
            });

          if (xpEventError) throw xpEventError;

          const newTotalXP = (profile.total_xp || 0) + earnedXP;
          const newLevel = calculateLevelFromXP(newTotalXP);
          const newLeague = calculateLeague(newLevel);

          const { error: profileError } = await supabase
            .from('profiles')
            .update({
              total_xp: newTotalXP,
              level: newLevel,
              league: newLeague,
              streak_days: currentStreakDays,
              streak_boost: currentStreakBoost,
              last_active_date: today,
            })
            .eq('user_id', user.id);

          if (profileError) throw profileError;

          refreshProfile();
        } else {
          if (Platform.OS !== 'web' && preferences.haptic_enabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }

          setInstances(prev =>
            prev.map(i =>
              i.id === existingInstance.id
                ? { ...i, status: newStatus, earned_xp: 0 }
                : i
            )
          );

          const { error: updateError } = await supabase
            .from('daily_goal_instances')
            .update({
              status: newStatus,
              earned_xp: 0
            })
            .eq('id', existingInstance.id);

          if (updateError) throw updateError;

          if (existingInstance.earned_xp > 0) {
            const newTotalXP = Math.max(0, (profile.total_xp || 0) - existingInstance.earned_xp);
            const newLevel = calculateLevelFromXP(newTotalXP);
            const newLeague = calculateLeague(newLevel);

            const { error: profileError } = await supabase
              .from('profiles')
              .update({
                total_xp: newTotalXP,
                level: newLevel,
                league: newLeague
              })
              .eq('user_id', user.id);

            if (profileError) throw profileError;

            refreshProfile();
          }
        }
      } else {
        if (Platform.OS !== 'web' && preferences.haptic_enabled) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        const streakResult = await updateUserStreak(user.id, today);
        const currentStreakBoost = streakResult.wasUpdated ? streakResult.streakBoost : profile.streak_boost;
        const currentStreakDays = streakResult.streakDays;

        const { baseXP } = calculateDifficulty(goal.type as GoalType, goal.target_value);
        const earnedXP = calculateFinalXP(baseXP, 'manual', currentStreakBoost, isPremium);

        const newInstance = {
          id: `temp-${Date.now()}`,
          goal_id: goalId,
          status: 'completed' as const,
          date: today,
          earned_xp: earnedXP,
        };
        setInstances(prev => [...prev, newInstance]);

        const { data: insertedData, error: insertError } = await supabase
          .from('daily_goal_instances')
          .insert({
            user_id: user.id,
            goal_id: goalId,
            date: today,
            status: 'completed',
            completion_type: 'manual',
            earned_xp: earnedXP,
          })
          .select()
          .single();

        if (insertError) throw insertError;

        if (insertedData) {
          setInstances(prev =>
            prev.map(i =>
              i.id === newInstance.id
                ? { ...insertedData }
                : i
            )
          );
        }

        const { error: xpEventError } = await supabase
          .from('xp_events')
          .insert({
            user_id: user.id,
            source: 'proof',
            amount: earnedXP,
            meta: { goal_id: goalId, goal_type: goal.type },
          });

        if (xpEventError) throw xpEventError;

        const newTotalXP = (profile.total_xp || 0) + earnedXP;
        const newLevel = calculateLevelFromXP(newTotalXP);
        const newLeague = calculateLeague(newLevel);

        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            total_xp: newTotalXP,
            level: newLevel,
            league: newLeague,
            streak_days: currentStreakDays,
            streak_boost: currentStreakBoost,
            last_active_date: today,
          })
          .eq('user_id', user.id);

        if (profileError) throw profileError;

        refreshProfile();
      }
    } catch (error) {
      console.error('Error toggling goal:', error);
      await loadGoals();
    }
  };

  const isGoalCompleted = (goalId: string) => {
    const instance = instances.find(i => i.goal_id === goalId);
    return instance?.status === 'completed';
  };

  const activeGoalIds = goals.map(g => g.id);
  const completedCount = instances.filter(
    i => i.status === 'completed' && activeGoalIds.includes(i.goal_id)
  ).length;
  const totalCount = goals.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const totalXPToday = instances
    .filter(i => i.status === 'completed' && activeGoalIds.includes(i.goal_id))
    .reduce((sum, i) => sum + (i.earned_xp || 0), 0);

  const currentLevel = profile?.level || 1;
  const currentXP = profile?.total_xp || 0;
  const xpForCurrentLevel = Math.pow(currentLevel - 1, 2) * 100;
  const xpForNextLevel = Math.pow(currentLevel, 2) * 100;
  const xpInCurrentLevel = currentXP - xpForCurrentLevel;
  const xpNeededForLevel = xpForNextLevel - xpForCurrentLevel;
  const levelProgress = (xpInCurrentLevel / xpNeededForLevel) * 100;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Today's Goals</Text>
            <Text style={[styles.date, { color: theme.textSecondary }]}>{new Date().toLocaleDateString()}</Text>
          </View>
        </View>
        <View style={styles.content}>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Today's Goals</Text>
            <Text style={[styles.date, { color: theme.textSecondary }]}>{new Date().toLocaleDateString()}</Text>
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setEditModalVisible(true)}
          >
            <Settings size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {goals.length > 0 && (
          <>
            <View style={[styles.progressSection, { backgroundColor: theme.backgroundSecondary }]}>
              <CircularProgress progress={progressPercentage} theme={theme} />
              <View style={styles.progressStats}>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: theme.background }]}>
                    <Flame size={20} color="#FF6B35" strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={[styles.statValue, { color: theme.text }]}>{profile?.streak_days || 0}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Day Streak</Text>
                  </View>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: theme.background }]}>
                    <Target size={20} color={theme.primary} strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={[styles.statValue, { color: theme.text }]}>{completedCount}/{totalCount}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Completed</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.gamificationSection, { backgroundColor: theme.backgroundSecondary }]}>
              <View style={styles.levelInfo}>
                <Award size={24} color={theme.primary} strokeWidth={2} />
                <View style={styles.levelTextContainer}>
                  <Text style={[styles.levelText, { color: theme.text }]}>Level {currentLevel}</Text>
                  <View style={styles.levelProgressBar}>
                    <View
                      style={[
                        styles.levelProgressFill,
                        {
                          width: `${Math.min(levelProgress, 100)}%`,
                          backgroundColor: theme.primary
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.levelProgressText, { color: theme.textSecondary }]}>
                    {Math.round(xpInCurrentLevel)} / {xpNeededForLevel} XP
                  </Text>
                </View>
              </View>
              <Text style={[styles.xpEarned, { color: theme.success }]}>+{totalXPToday} XP Today</Text>
            </View>

            <View style={styles.statsSection}>
              <Text style={[styles.statsSectionTitle, { color: theme.text }]}>This Week</Text>
              <View style={styles.statsGrid}>
                <View style={[styles.statsCard, { backgroundColor: theme.backgroundSecondary }]}>
                  <TrendingUp size={20} color={theme.success} strokeWidth={2} />
                  <Text style={[styles.statsCardValue, { color: theme.text }]}>{weeklyStats.totalCompleted}</Text>
                  <Text style={[styles.statsCardLabel, { color: theme.textSecondary }]}>Goals Done</Text>
                </View>
                <View style={[styles.statsCard, { backgroundColor: theme.backgroundSecondary }]}>
                  <Target size={20} color={theme.primary} strokeWidth={2} />
                  <Text style={[styles.statsCardValue, { color: theme.text }]}>{weeklyStats.successRate}%</Text>
                  <Text style={[styles.statsCardLabel, { color: theme.textSecondary }]}>Success Rate</Text>
                </View>
                <View style={[styles.statsCard, { backgroundColor: theme.backgroundSecondary }]}>
                  <Flame size={20} color="#FF6B35" strokeWidth={2} />
                  <Text style={[styles.statsCardValue, { color: theme.text }]}>{weeklyStats.bestStreak}</Text>
                  <Text style={[styles.statsCardLabel, { color: theme.textSecondary }]}>Best Streak</Text>
                </View>
              </View>
            </View>

            <View style={[styles.quoteContainer, { backgroundColor: theme.backgroundSecondary }]}>
              <Text style={[styles.quoteText, { color: theme.textSecondary }]}>
                {completedCount === totalCount
                  ? getRandomQuote('allTasksComplete')
                  : completedCount > 0
                  ? getRandomQuote('taskComplete')
                  : getRandomQuote('checklistBefore')}
              </Text>
            </View>
          </>
        )}

        <View style={styles.content}>
          {goals.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No goals yet. Tap the settings icon to add your first goal!
            </Text>
          ) : (
            goals.map((goal) => {
              const completed = isGoalCompleted(goal.id);
              const icon = getGoalIcon(goal.type);

              return (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: completed ? theme.success : 'transparent'
                    }
                  ]}
                  onPress={() => toggleGoalCompletion(goal.id)}
                >
                  <Text style={styles.goalIcon}>{icon}</Text>
                  <View style={styles.goalInfo}>
                    <Text style={[styles.goalType, { color: completed ? theme.success : theme.text }]}>
                      {goal.type}
                    </Text>
                    <Text style={[styles.goalTarget, { color: theme.textSecondary }]}>
                      {goal.target_value} {goal.target_unit}
                    </Text>
                  </View>
                  <View style={[
                    styles.goalCheckbox,
                    {
                      borderColor: completed ? theme.success : theme.backgroundTertiary,
                      backgroundColor: completed ? theme.success : theme.background
                    }
                  ]}>
                    {completed && (
                      <Check size={20} color="#fff" strokeWidth={3} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[styles.floatingButton, { backgroundColor: theme.success }]}
        onPress={() => setEditModalVisible(true)}
      >
        <Edit size={24} color="#000" strokeWidth={2} />
        <Text style={styles.floatingButtonText}>Edit Goals</Text>
      </TouchableOpacity>

      <EditGoalsModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        onSave={() => {
          loadGoals();
          setEditModalVisible(false);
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
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  editButton: {
    padding: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  date: {
    fontSize: 16,
  },
  progressSection: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  progressTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercentage: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  progressStats: {
    flex: 1,
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
  },
  gamificationSection: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
  },
  levelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  levelTextContainer: {
    flex: 1,
  },
  levelText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  levelProgressBar: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  levelProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  levelProgressText: {
    fontSize: 12,
  },
  xpEarned: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statsSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  statsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statsCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  statsCardValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statsCardLabel: {
    fontSize: 12,
    textAlign: 'center',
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
  content: {
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 60,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    gap: 12,
  },
  goalIcon: {
    fontSize: 32,
  },
  goalInfo: {
    flex: 1,
  },
  goalType: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  goalTarget: {
    fontSize: 14,
  },
  goalCheckbox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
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
});
