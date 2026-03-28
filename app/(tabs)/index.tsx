import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Users, Sparkles, Crown, Trophy, AlertTriangle, Target, Utensils, Dumbbell, TrendingUp, Award, Flame } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { calculateXPForNextLevel } from '@/lib/xp';
import { getDailyQuote } from '@/lib/quotes';
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useSubscription } from '@/hooks/useSubscription';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';

export default function Home() {
  const router = useRouter();
  const { profile } = useAuth();
  const { isPremium } = useSubscription();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const { unreadCounts } = useUnreadNotifications();
  const [todayStats, setTodayStats] = useState({ completed: 0, total: 0, xpEarned: 0 });
  const [recentAchievements, setRecentAchievements] = useState<any[]>([]);
  const [activeChallenges, setActiveChallenges] = useState<any[]>([]);
  const [friendActivity, setFriendActivity] = useState<any[]>([]);
  const [hasLoggedToday, setHasLoggedToday] = useState({ meals: false, training: false });
  const [streakAtRisk, setStreakAtRisk] = useState(false);

  const loadTodayStats = useCallback(async () => {
    if (!profile) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: instances, error } = await supabase
        .from('daily_goal_instances')
        .select('status, earned_xp')
        .eq('user_id', profile.user_id)
        .eq('date', today);

      if (error) throw error;

      const completed = instances?.filter(i => i.status === 'completed').length || 0;
      const total = instances?.length || 0;
      const xpEarned = instances?.reduce((sum, i) => sum + (i.earned_xp || 0), 0) || 0;

      setTodayStats({ completed, total, xpEarned });

      const { data: achievements } = await supabase
        .from('user_achievements')
        .select(`
          unlocked_at,
          achievements (
            id,
            name,
            description
          )
        `)
        .eq('user_id', profile.user_id)
        .order('unlocked_at', { ascending: false })
        .limit(3);

      setRecentAchievements(achievements || []);

      const { data: challenges } = await supabase
        .from('challenge_participants')
        .select(`
          current_progress,
          challenges (
            id,
            title,
            target_amount,
            end_time
          )
        `)
        .eq('user_id', profile.user_id)
        .eq('challenges.status', 'active')
        .limit(3);

      setActiveChallenges(challenges || []);

      const { data: friends } = await supabase
        .from('friendships')
        .select('requester_id, addressee_id')
        .or(`requester_id.eq.${profile.user_id},addressee_id.eq.${profile.user_id}`)
        .eq('status', 'accepted');

      const friendIds = friends?.map(f =>
        f.requester_id === profile.user_id ? f.addressee_id : f.requester_id
      ) || [];

      if (friendIds.length > 0) {
        const { data: activities } = await supabase
          .from('profiles')
          .select('user_id, username, level, total_xp')
          .in('user_id', friendIds)
          .order('total_xp', { ascending: false })
          .limit(5);

        setFriendActivity(activities || []);
      }

      const { data: meals } = await supabase
        .from('meals')
        .select('id')
        .eq('user_id', profile.user_id)
        .gte('logged_at', today)
        .limit(1);

      const { data: training } = await supabase
        .from('training_sessions')
        .select('id')
        .eq('user_id', profile.user_id)
        .gte('created_at', today)
        .limit(1);

      setHasLoggedToday({
        meals: (meals?.length || 0) > 0,
        training: (training?.length || 0) > 0,
      });

      const lastActiveDate = profile.last_active_date;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      setStreakAtRisk(lastActiveDate !== today && lastActiveDate !== yesterdayStr);
    } catch (error) {
      console.error('Error loading today stats:', error);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      if (profile) {
        loadTodayStats();
      }
    }, [profile, loadTodayStats])
  );

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.loadingText, { color: theme.text }]}>Loading...</Text>
      </View>
    );
  }

  const calculateXPForCurrentLevel = (level: number): number => {
    let totalXP = 0;
    for (let i = 2; i <= level; i++) {
      totalXP += 100 * i * i;
    }
    return totalXP;
  };

  const currentLevelStartXP = calculateXPForCurrentLevel(profile.level);
  const nextLevelXP = calculateXPForCurrentLevel(profile.level + 1);
  const xpInCurrentLevel = profile.total_xp - currentLevelStartXP;
  const xpNeededForNextLevel = nextLevelXP - currentLevelStartXP;
  const progressPercentage = Math.min(100, Math.max(0, (xpInCurrentLevel / xpNeededForNextLevel) * 100));

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.quote, { color: theme.textSecondary }]}>
          {getDailyQuote()}
        </Text>
        <TouchableOpacity
          style={[styles.friendsButton, { backgroundColor: theme.backgroundSecondary }]}
          onPress={() => router.push('/(tabs)/friends')}
        >
          <Users size={24} color={theme.text} strokeWidth={2} />
          {unreadCounts.totalUnread > 0 && (
            <View style={[styles.badge, { backgroundColor: theme.error }]}>
              <Text style={styles.badgeText}>
                {unreadCounts.totalUnread > 99 ? '99+' : unreadCounts.totalUnread}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}>
        <View style={styles.userInfo}>
          <Text style={[styles.username, { color: theme.text }]}>{profile.username}</Text>
          <View style={[styles.leagueBadge, { backgroundColor: theme.primary }]}>
            <Text style={styles.leagueText}>{profile.league}</Text>
          </View>
        </View>

        <View style={styles.xpContainer}>
          <View style={[styles.xpBar, { backgroundColor: theme.backgroundTertiary }]}>
            <View style={[styles.xpFill, { width: `${progressPercentage}%`, backgroundColor: theme.primary }]} />
          </View>
          <View style={styles.xpInfo}>
            <Text style={[styles.levelText, { color: theme.text }]}>Level {profile.level}</Text>
            <Text style={[styles.xpText, { color: theme.textSecondary }]}>{xpInCurrentLevel} / {xpNeededForNextLevel} XP</Text>
          </View>
        </View>

        <View style={styles.streakContainer}>
          <View>
            <Text style={[styles.streakText, { color: theme.text }]}>
              Current streak: {profile.streak_days} days
            </Text>
            {isPremium && (
              <View style={styles.premiumBoostRow}>
                <Crown size={14} color="#FFD700" strokeWidth={2} />
                <Text style={[styles.premiumBoostText, { color: '#FFD700' }]}>
                  Premium: +20% XP
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.boostText, { color: theme.success }]}>
            Total boost: +{profile.streak_boost + (isPremium ? 20 : 0)}%
          </Text>
        </View>
      </View>

      <View style={[styles.todayCard, { backgroundColor: theme.backgroundSecondary }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Today</Text>
        <Text style={[styles.todayText, { color: theme.textSecondary }]}>{todayStats.completed}/{todayStats.total} goals completed</Text>
        <Text style={[styles.todayXP, { color: theme.success }]}>{todayStats.xpEarned} XP earned today</Text>
      </View>

      {streakAtRisk && (
        <View style={[styles.alertCard, { backgroundColor: theme.error + '20', borderColor: theme.error }]}>
          <View style={styles.alertHeader}>
            <AlertTriangle size={20} color={theme.error} strokeWidth={2} />
            <Text style={[styles.alertTitle, { color: theme.error }]}>Streak at Risk!</Text>
          </View>
          <Text style={[styles.alertText, { color: theme.text }]}>
            Complete a goal today to maintain your {profile.streak_days}-day streak
          </Text>
        </View>
      )}

      {!hasLoggedToday.meals && !hasLoggedToday.training && new Date().getHours() >= 12 && (
        <View style={[styles.reminderCard, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.reminderHeader}>
            <Target size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.reminderTitle, { color: theme.text }]}>Daily Reminder</Text>
          </View>
          <View style={styles.reminderRow}>
            {!hasLoggedToday.meals && (
              <TouchableOpacity
                style={[styles.reminderButton, { backgroundColor: theme.primary + '20' }]}
                onPress={() => router.push('/(tabs)/meals')}
              >
                <Utensils size={16} color={theme.primary} strokeWidth={2} />
                <Text style={[styles.reminderButtonText, { color: theme.primary }]}>Log Meal</Text>
              </TouchableOpacity>
            )}
            {!hasLoggedToday.training && (
              <TouchableOpacity
                style={[styles.reminderButton, { backgroundColor: theme.primary + '20' }]}
                onPress={() => router.push('/(tabs)/training')}
              >
                <Dumbbell size={16} color={theme.primary} strokeWidth={2} />
                <Text style={[styles.reminderButtonText, { color: theme.primary }]}>Log Training</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {recentAchievements.length > 0 && (
        <View style={[styles.achievementsCard, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.cardHeader}>
            <Trophy size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Recent Achievements</Text>
          </View>
          {recentAchievements.map((item: any, index: number) => (
            <View key={index} style={[styles.achievementItem, { borderBottomColor: theme.backgroundTertiary }]}>
              <View style={[styles.achievementIcon, { backgroundColor: theme.primary + '20' }]}>
                <Award size={20} color={theme.primary} strokeWidth={2} />
              </View>
              <View style={styles.achievementInfo}>
                <Text style={[styles.achievementName, { color: theme.text }]}>{item.achievements?.name}</Text>
                <Text style={[styles.achievementTime, { color: theme.textSecondary }]}>
                  {new Date(item.unlocked_at).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {activeChallenges.length > 0 && (
        <View style={[styles.challengesCard, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.cardHeader}>
            <Target size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Active Challenges</Text>
          </View>
          {activeChallenges.map((item: any, index: number) => (
            <TouchableOpacity
              key={index}
              style={[styles.challengeItem, { borderBottomColor: theme.backgroundTertiary }]}
              onPress={() => router.push('/(tabs)/friends')}
            >
              <View style={styles.challengeInfo}>
                <Text style={[styles.challengeName, { color: theme.text }]}>{item.challenges?.title}</Text>
                <View style={styles.challengeProgress}>
                  <View style={[styles.challengeProgressBar, { backgroundColor: theme.backgroundTertiary }]}>
                    <View
                      style={[
                        styles.challengeProgressFill,
                        {
                          width: `${Math.min(100, (item.current_progress / item.challenges?.target_amount) * 100)}%`,
                          backgroundColor: theme.primary
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.challengeProgressText, { color: theme.textSecondary }]}>
                    {item.current_progress} / {item.challenges?.target_amount}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {friendActivity.length > 0 && (
        <View style={[styles.friendActivityCard, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.cardHeader}>
            <TrendingUp size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Friend Leaderboard</Text>
          </View>
          {friendActivity.map((friend: any, index: number) => (
            <TouchableOpacity
              key={friend.user_id}
              style={[styles.friendItem, { borderBottomColor: theme.backgroundTertiary }]}
              onPress={() => router.push(`/user/${friend.user_id}`)}
            >
              <View style={styles.friendRank}>
                <Text style={[styles.friendRankText, { color: theme.textSecondary }]}>{index + 1}</Text>
              </View>
              <View style={styles.friendInfo}>
                <Text style={[styles.friendName, { color: theme.text }]}>{friend.username}</Text>
                <Text style={[styles.friendLevel, { color: theme.textSecondary }]}>Level {friend.level}</Text>
              </View>
              <View style={styles.friendXP}>
                <Flame size={14} color={theme.primary} strokeWidth={2} />
                <Text style={[styles.friendXPText, { color: theme.primary }]}>{friend.total_xp} XP</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {(() => {
        const currentLevelStartXP = calculateXPForCurrentLevel(profile.level);
        const nextLevelXP = calculateXPForCurrentLevel(profile.level + 1);
        const xpNeeded = nextLevelXP - profile.total_xp;

        return (
          <View style={[styles.milestoneCard, { backgroundColor: theme.backgroundSecondary }]}>
            <View style={styles.cardHeader}>
              <Target size={20} color={theme.primary} strokeWidth={2} />
              <Text style={[styles.cardTitle, { color: theme.text }]}>Next Milestone</Text>
            </View>
            <Text style={[styles.milestoneText, { color: theme.text }]}>Level {profile.level + 1}</Text>
            <Text style={[styles.milestoneSubtext, { color: theme.textSecondary }]}>
              {xpNeeded} XP remaining
            </Text>
          </View>
        );
      })()}

      <View style={[styles.comingSoonCard, { backgroundColor: theme.backgroundSecondary, borderColor: theme.primary + '40' }]}>
        <View style={styles.comingSoonHeader}>
          <Sparkles size={24} color={theme.primary} strokeWidth={2} />
          <Text style={[styles.comingSoonTitle, { color: theme.primary }]}>Coming Soon</Text>
        </View>
        <Text style={[styles.comingSoonText, { color: theme.text }]}>Community Challenges</Text>
        <Text style={[styles.comingSoonDescription, { color: theme.textSecondary }]}>
          Compete with the entire community in global fitness challenges. Stay tuned!
        </Text>
      </View>

      <View style={[styles.groupsCard, { backgroundColor: theme.backgroundSecondary }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Groups</Text>
        <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No recent activity</Text>
      </View>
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
  quote: {
    flex: 1,
    fontSize: 16,
    fontStyle: 'italic',
  },
  friendsButton: {
    padding: 8,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  card: {
    margin: 20,
    padding: 20,
    borderRadius: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  username: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  leagueBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  leagueText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  xpContainer: {
    marginBottom: 20,
  },
  xpBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  xpFill: {
    height: '100%',
    borderRadius: 4,
  },
  xpInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelText: {
    fontSize: 14,
  },
  xpText: {
    fontSize: 14,
  },
  streakContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  streakText: {
    fontSize: 14,
    marginBottom: 4,
  },
  premiumBoostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  premiumBoostText: {
    fontSize: 12,
    fontWeight: '600',
  },
  boostText: {
    fontSize: 14,
    fontWeight: '600',
  },
  todayCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  todayText: {
    fontSize: 16,
    marginBottom: 8,
  },
  todayXP: {
    fontSize: 14,
  },
  comingSoonCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  comingSoonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  comingSoonTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  comingSoonText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  comingSoonDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  groupsCard: {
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
  alertCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  alertText: {
    fontSize: 14,
    lineHeight: 20,
  },
  reminderCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  reminderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  reminderRow: {
    flexDirection: 'row',
    gap: 12,
  },
  reminderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  reminderButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  achievementsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  achievementIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  achievementTime: {
    fontSize: 13,
  },
  challengesCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  challengeItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  challengeInfo: {
    flex: 1,
  },
  challengeName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  challengeProgress: {
    gap: 6,
  },
  challengeProgressBar: {
    height: 6,
    borderRadius: 3,
  },
  challengeProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  challengeProgressText: {
    fontSize: 12,
  },
  friendActivityCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  friendRank: {
    width: 30,
    alignItems: 'center',
  },
  friendRankText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  friendInfo: {
    flex: 1,
    marginLeft: 12,
  },
  friendName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  friendLevel: {
    fontSize: 13,
  },
  friendXP: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  friendXPText: {
    fontSize: 14,
    fontWeight: '600',
  },
  milestoneCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  milestoneText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  milestoneSubtext: {
    fontSize: 14,
  },
});
