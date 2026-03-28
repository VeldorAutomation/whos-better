import { supabase } from './supabase';

export interface StreakUpdateResult {
  streakDays: number;
  streakBoost: number;
  wasUpdated: boolean;
}

export async function updateUserStreak(userId: string, currentDate: string): Promise<StreakUpdateResult> {
  const { data: profile, error: fetchError } = await supabase
    .from('profiles')
    .select('streak_days, last_active_date')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchError || !profile) {
    console.error('Error fetching profile for streak update:', fetchError);
    return { streakDays: 0, streakBoost: 0, wasUpdated: false };
  }

  const lastActiveDate = profile.last_active_date;
  const currentDateObj = new Date(currentDate);

  if (lastActiveDate === currentDate) {
    return {
      streakDays: profile.streak_days,
      streakBoost: calculateStreakBoost(profile.streak_days),
      wasUpdated: false,
    };
  }

  let newStreakDays = 1;

  if (lastActiveDate) {
    const lastActiveDateObj = new Date(lastActiveDate);
    const daysDifference = Math.floor(
      (currentDateObj.getTime() - lastActiveDateObj.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysDifference === 1) {
      newStreakDays = profile.streak_days + 1;
    } else if (daysDifference === 0) {
      return {
        streakDays: profile.streak_days,
        streakBoost: calculateStreakBoost(profile.streak_days),
        wasUpdated: false,
      };
    }
  }

  const newStreakBoost = calculateStreakBoost(newStreakDays);

  const { error: updateError } = await supabase
    .from('profiles')
    .update({
      streak_days: newStreakDays,
      streak_boost: newStreakBoost,
      last_active_date: currentDate,
    })
    .eq('user_id', userId);

  if (updateError) {
    console.error('Error updating streak:', updateError);
    return { streakDays: profile.streak_days, streakBoost: calculateStreakBoost(profile.streak_days), wasUpdated: false };
  }

  if (newStreakDays > 1 && newStreakDays !== profile.streak_days) {
    await supabase.from('xp_events').insert({
      user_id: userId,
      source: 'streak',
      amount: 0,
      meta: { streak_days: newStreakDays, message: `${newStreakDays} day streak!` },
    });
  }

  return { streakDays: newStreakDays, streakBoost: newStreakBoost, wasUpdated: true };
}

export function calculateStreakBoost(streakDays: number): number {
  if (streakDays >= 30) {
    return 20;
  } else if (streakDays >= 7) {
    return 10;
  }
  return 0;
}
