import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Settings, Dumbbell, Activity as ActivityIcon, StretchHorizontal } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import Avatar from '@/components/Avatar';
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { TrainingSession } from '@/types/database';
import { getDistanceUnit, convertDistance, calculatePace, formatDistance } from '@/lib/units';
import { calculateStreakBoost } from '@/lib/streaks';
import { useSubscription } from '@/hooks/useSubscription';

interface LifetimeStats {
  totalGoalsCompleted: number;
  totalMealsLogged: number;
  totalWorkoutsLogged: number;
  totalChallengesParticipated: number;
}

interface Achievement {
  achievement_code: string;
  achievement_name: string;
  achievement_description: string;
  xp_reward: number;
}

export default function Profile() {
  const router = useRouter();
  const { profile } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const { isPremium } = useSubscription();
  const [activeTab, setActiveTab] = useState<'profile' | 'activities'>('profile');
  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>({
    totalGoalsCompleted: 0,
    totalMealsLogged: 0,
    totalWorkoutsLogged: 0,
    totalChallengesParticipated: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loadingAchievements, setLoadingAchievements] = useState(true);
  const [activities, setActivities] = useState<TrainingSession[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);

  const loadLifetimeStats = useCallback(async () => {
    if (!profile) return;

    try {
      setLoadingStats(true);

      const [goalsResult, mealsResult, workoutsResult, challengesResult] = await Promise.all([
        supabase
          .from('daily_goal_instances')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profile.user_id)
          .eq('status', 'completed'),

        supabase
          .from('meals')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profile.user_id),

        supabase
          .from('training_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profile.user_id),

        supabase
          .from('challenge_participants')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profile.user_id),
      ]);

      setLifetimeStats({
        totalGoalsCompleted: goalsResult.count || 0,
        totalMealsLogged: mealsResult.count || 0,
        totalWorkoutsLogged: workoutsResult.count || 0,
        totalChallengesParticipated: challengesResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading lifetime stats:', error);
    } finally {
      setLoadingStats(false);
    }
  }, [profile]);

  const loadAchievements = useCallback(async () => {
    if (!profile) return;

    try {
      setLoadingAchievements(true);

      const { data, error } = await supabase.rpc('check_and_award_achievements', {
        p_user_id: profile.user_id,
      });

      if (error) throw error;
      setAchievements(data || []);
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setLoadingAchievements(false);
    }
  }, [profile]);

  const loadActivities = useCallback(async () => {
    if (!profile) return;

    try {
      setLoadingActivities(true);
      const { data, error } = await supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', profile.user_id)
        .order('session_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoadingActivities(false);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      if (profile) {
        loadLifetimeStats();
        loadAchievements();
        loadActivities();
      }
    }, [profile, loadLifetimeStats, loadAchievements, loadActivities])
  );

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'strength':
        return <Dumbbell size={18} color={theme.text} strokeWidth={2} />;
      case 'cardio':
        return <ActivityIcon size={18} color={theme.text} strokeWidth={2} />;
      case 'mobility':
        return <StretchHorizontal size={18} color={theme.text} strokeWidth={2} />;
      default:
        return <ActivityIcon size={18} color={theme.text} strokeWidth={2} />;
    }
  };

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading...</Text>
      </View>
    );
  }

  const actualStreakBoost = calculateStreakBoost(profile.streak_days);
  const premiumBoost = isPremium ? 20 : 0;

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Profile</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => router.push('/settings')}
        >
          <Settings size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'profile' && { borderBottomColor: theme.success, borderBottomWidth: 3 }
          ]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'profile' ? theme.text : theme.textSecondary },
            activeTab === 'profile' && styles.tabTextActive
          ]}>
            Profile
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'activities' && { borderBottomColor: theme.success, borderBottomWidth: 3 }
          ]}
          onPress={() => setActiveTab('activities')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'activities' ? theme.text : theme.textSecondary },
            activeTab === 'activities' && styles.tabTextActive
          ]}>
            Activities
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'profile' ? (
        <>
          <View style={[styles.profileCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Avatar
              profile={profile}
              size={80}
              backgroundColor={theme.backgroundTertiary}
              textColor={theme.text}
            />
            <Text style={[styles.username, { color: theme.text }]}>{profile.username}</Text>
            <View style={[styles.leagueBadge, { backgroundColor: theme.backgroundTertiary }]}>
              <Text style={[styles.leagueText, { color: theme.text }]}>{profile.league}</Text>
            </View>
            {profile.title && (
              <Text style={[styles.title, { color: theme.text }]}>{profile.title}</Text>
            )}
          </View>

          <View style={[styles.metricsCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Core Metrics</Text>
            <View style={styles.metric}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Level</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>{profile.level}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Total XP</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>{profile.total_xp}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Streak Days</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>{profile.streak_days}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Streak XP Boost</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>+{actualStreakBoost}%</Text>
            </View>
            <View style={styles.metric}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Premium XP Boost</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>+{premiumBoost}%</Text>
            </View>
          </View>

          <View style={[styles.statsCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Lifetime Stats</Text>
            {loadingStats ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Loading stats...</Text>
            ) : (
              <>
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Goals Completed</Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>{lifetimeStats.totalGoalsCompleted}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Meals Logged</Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>{lifetimeStats.totalMealsLogged}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Workouts Logged</Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>{lifetimeStats.totalWorkoutsLogged}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Challenges Participated</Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>{lifetimeStats.totalChallengesParticipated}</Text>
                </View>
              </>
            )}
          </View>

          <View style={[styles.achievementsCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Achievements</Text>
            {loadingAchievements ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Loading achievements...</Text>
            ) : achievements.length === 0 ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No achievements unlocked yet</Text>
            ) : (
              <View style={styles.achievementsList}>
                {achievements.map((achievement) => (
                  <View key={achievement.achievement_code} style={[styles.achievementItem, { backgroundColor: theme.backgroundTertiary }]}>
                    <View style={styles.achievementContent}>
                      <View style={styles.achievementHeader}>
                        <Text style={[styles.achievementName, { color: theme.text }]}>{achievement.achievement_name}</Text>
                        <View style={[styles.xpBadge, { backgroundColor: theme.background }]}>
                          <Text style={[styles.xpText, { color: theme.primary }]}>+{achievement.xp_reward} XP</Text>
                        </View>
                      </View>
                      <Text style={[styles.achievementDescription, { color: theme.textSecondary }]}>{achievement.achievement_description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      ) : (
        <View style={styles.activitiesContainer}>
          {loadingActivities ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Loading activities...</Text>
          ) : activities.length === 0 ? (
            <View style={styles.emptyActivities}>
              <ActivityIcon size={48} color={theme.backgroundTertiary} strokeWidth={2} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No activities yet</Text>
            </View>
          ) : (
            activities.map((activity) => {
              const displayDistance = activity.distance
                ? formatDistance(
                    preferences.units === 'imperial'
                      ? convertDistance(activity.distance, 'metric', 'imperial')
                      : activity.distance,
                    preferences.units
                  )
                : null;

              const displayPace = activity.pace || (activity.distance && activity.duration_minutes
                ? calculatePace(activity.distance, activity.duration_minutes, preferences.units)
                : null);

              return (
                <View key={activity.id} style={[styles.activityCard, { backgroundColor: theme.backgroundSecondary }]}>
                  <View style={styles.activityHeader}>
                    <View style={styles.activityTitleRow}>
                      {getCategoryIcon(activity.category)}
                      <Text style={[styles.activityTitle, { color: theme.text }]}>{activity.workout_type_name}</Text>
                    </View>
                    <Text style={[styles.activityDate, { color: theme.textSecondary }]}>
                      {new Date(activity.session_date).toLocaleDateString()}
                    </Text>
                  </View>

                  {activity.media_url && (
                    <Image source={{ uri: activity.media_url }} style={styles.activityImage} />
                  )}

                  <View style={styles.activityStatsGrid}>
                    {activity.reps && activity.sets && (
                      <View style={[styles.activityStatBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.activityStatValue, { color: theme.text }]}>{activity.sets} × {activity.reps}</Text>
                        <Text style={[styles.activityStatLabel, { color: theme.textSecondary }]}>Reps</Text>
                      </View>
                    )}
                    {displayDistance && (
                      <View style={[styles.activityStatBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.activityStatValue, { color: theme.text }]}>{displayDistance}</Text>
                        <Text style={[styles.activityStatLabel, { color: theme.textSecondary }]}>Distance</Text>
                      </View>
                    )}
                    {activity.duration_minutes && (
                      <View style={[styles.activityStatBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.activityStatValue, { color: theme.text }]}>{activity.duration_minutes}</Text>
                        <Text style={[styles.activityStatLabel, { color: theme.textSecondary }]}>Minutes</Text>
                      </View>
                    )}
                    {displayPace && (
                      <View style={[styles.activityStatBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.activityStatValue, { color: theme.text }]}>{displayPace}</Text>
                        <Text style={[styles.activityStatLabel, { color: theme.textSecondary }]}>Pace</Text>
                      </View>
                    )}
                    {activity.calories && (
                      <View style={[styles.activityStatBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.activityStatValue, { color: theme.text }]}>{activity.calories}</Text>
                        <Text style={[styles.activityStatLabel, { color: theme.textSecondary }]}>Calories</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  settingsButton: {
    padding: 8,
  },
  profileCard: {
    margin: 20,
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    gap: 16,
  },
  username: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  leagueBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  leagueText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  metricsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  metric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricLabel: {
    fontSize: 16,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },
  achievementsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
  },
  achievementsList: {
    gap: 12,
  },
  achievementItem: {
    padding: 16,
    borderRadius: 8,
  },
  achievementContent: {
    gap: 8,
  },
  achievementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  achievementName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  achievementDescription: {
    fontSize: 14,
  },
  xpBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  xpText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: 'bold',
  },
  activitiesContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  emptyActivities: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  activityCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  activityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  activityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  activityDate: {
    fontSize: 12,
  },
  activityImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  activityStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activityStatBox: {
    flex: 1,
    minWidth: '30%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activityStatValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  activityStatLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
