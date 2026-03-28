import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Image, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { ChevronLeft, Dumbbell, Activity as ActivityIcon, StretchHorizontal, MoreVertical } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import Avatar from '@/components/Avatar';
import { BlockUserModal } from '@/components/BlockUserModal';
import { Profile, TrainingSession } from '@/types/database';
import { getDistanceUnit, convertDistance, calculatePace, formatDistance } from '@/lib/units';

interface Achievement {
  achievement_code: string;
  achievement_name: string;
  achievement_description: string;
  xp_reward: number;
}

export default function UserProfile() {
  const { id, username } = useLocalSearchParams();
  const router = useRouter();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'activities'>('profile');
  const [activities, setActivities] = useState<TrainingSession[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loadingAchievements, setLoadingAchievements] = useState(true);
  const [blockModalVisible, setBlockModalVisible] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    loadProfile();
    loadActivities();
    loadAchievements();
    loadCurrentUser();
    checkIfBlocked();
  }, [id]);

  const loadCurrentUser = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const checkIfBlocked = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_blocks')
        .select('id')
        .eq('blocker_id', user.id)
        .eq('blocked_id', id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking block status:', error);
      }

      setIsBlocked(!!data);
    } catch (error) {
      console.error('Error checking block status:', error);
    }
  };

  const loadProfile = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', id)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadActivities = async () => {
    try {
      setLoadingActivities(true);
      const { data, error } = await supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', id)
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
  };

  const loadAchievements = async () => {
    try {
      setLoadingAchievements(true);

      const { data: achievementsData, error: achievementsError } = await supabase
        .from('user_achievements')
        .select(`
          achievement_code,
          unlocked_at,
          achievements (
            code,
            name,
            description,
            xp_reward
          )
        `)
        .eq('user_id', id)
        .order('unlocked_at', { ascending: false });

      if (achievementsError) throw achievementsError;

      const formattedAchievements = (achievementsData || []).map((ua: any) => ({
        achievement_code: ua.achievements.code,
        achievement_name: ua.achievements.name,
        achievement_description: ua.achievements.description,
        xp_reward: ua.achievements.xp_reward,
      }));

      setAchievements(formattedAchievements);
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setLoadingAchievements(false);
    }
  };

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

  const showUserActions = () => {
    if (isBlocked) {
      Alert.alert('User Blocked', 'You have already blocked this user.');
      return;
    }
    setBlockModalVisible(true);
  };

  const handleBlockSuccess = () => {
    setIsBlocked(true);
    router.back();
  };

  const isOwnProfile = currentUserId === id;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Stack.Screen
          options={{
            title: username as string,
            headerShown: true,
            headerStyle: { backgroundColor: theme.background },
            headerTintColor: theme.text,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
              </TouchableOpacity>
            ),
            headerRight: !isOwnProfile
              ? () => (
                  <TouchableOpacity onPress={showUserActions} style={styles.moreButton}>
                    <MoreVertical size={24} color={theme.text} strokeWidth={2} />
                  </TouchableOpacity>
                )
              : undefined,
          }}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Stack.Screen
          options={{
            title: username as string,
            headerShown: true,
            headerStyle: { backgroundColor: theme.background },
            headerTintColor: theme.text,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
              </TouchableOpacity>
            ),
            headerRight: !isOwnProfile
              ? () => (
                  <TouchableOpacity onPress={showUserActions} style={styles.moreButton}>
                    <MoreVertical size={24} color={theme.text} strokeWidth={2} />
                  </TouchableOpacity>
                )
              : undefined,
          }}
        />
        <Text style={[styles.errorText, { color: theme.textSecondary }]}>Profile not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          title: profile.username,
          headerShown: true,
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
            </TouchableOpacity>
          ),
          headerRight: !isOwnProfile
            ? () => (
                <TouchableOpacity onPress={showUserActions} style={styles.moreButton}>
                  <MoreVertical size={24} color={theme.text} strokeWidth={2} />
                </TouchableOpacity>
              )
            : undefined,
        }}
      />

      <BlockUserModal
        visible={blockModalVisible}
        onClose={() => setBlockModalVisible(false)}
        userId={id as string}
        username={profile.username}
        onBlockSuccess={handleBlockSuccess}
      />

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
            {profile.title && <Text style={[styles.title, { color: theme.text }]}>{profile.title}</Text>}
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
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>XP Boost</Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>+{profile.streak_boost}%</Text>
            </View>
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
                          <Text style={[styles.xpText, { color: theme.success }]}>+{achievement.xp_reward} XP</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
  },
  backButton: {
    paddingHorizontal: 8,
  },
  moreButton: {
    paddingHorizontal: 8,
  },
  profileCard: {
    marginTop: 20,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  username: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  leagueBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  leagueText: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 14,
  },
  metricsCard: {
    margin: 20,
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  metric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 14,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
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
  achievementsCard: {
    marginHorizontal: 20,
    marginBottom: 40,
    borderRadius: 16,
    padding: 20,
  },
  achievementsList: {
    gap: 12,
  },
  achievementItem: {
    padding: 16,
    borderRadius: 12,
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
    lineHeight: 20,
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
});
