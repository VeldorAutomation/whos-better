export interface User {
  id: string;
  email: string;
  email_verified: boolean;
  created_at: string;
}

export interface Profile {
  user_id: string;
  username: string;
  avatar_url: string | null;
  profile_picture_url: string | null;
  league: string;
  title: string | null;
  level: number;
  total_xp: number;
  streak_days: number;
  streak_boost: number;
  last_active_date: string | null;
  timezone: string;
  settings: Record<string, any>;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  category: string;
  type: string;
  target_value: number;
  target_unit: string;
  requires_proof: boolean;
  active: boolean;
  created_at: string;
}

export interface DailyGoalInstance {
  id: string;
  user_id: string;
  goal_id: string;
  date: string;
  status: 'pending' | 'completed' | 'missed';
  completion_type: 'none' | 'manual' | 'proof';
  earned_xp: number;
  created_at: string;
}

export interface Proof {
  id: string;
  user_id: string;
  goal_id: string;
  daily_goal_instance_id: string;
  kind: 'screenshot' | 'photo' | 'video' | 'manual';
  file_url: string | null;
  ai_result: Record<string, any>;
  is_public: boolean;
  shared_to_group_id: string | null;
  caption: string | null;
  created_at: string;
}

export interface Meal {
  id: string;
  user_id: string;
  photo_url: string | null;
  ai_macros: Record<string, any>;
  edited_macros: Record<string, any>;
  logged_at: string;
}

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

export interface XPEvent {
  id: string;
  user_id: string;
  source: 'proof' | 'streak' | 'challenge' | 'flame_bonus';
  amount: number;
  meta: Record<string, any>;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'owner' | 'member';
  created_at: string;
}

export interface GroupMessage {
  id: string;
  group_id: string;
  user_id: string | null;
  type: 'text' | 'proof_share' | 'system';
  content: string | null;
  proof_id: string | null;
  created_at: string;
}

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface PrivacySettings {
  user_id: string;
  show_age: boolean;
  show_height_weight: boolean;
  show_nutrition_stats: boolean;
  show_lifetime_stats: boolean;
}

export interface WorkoutType {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'mobility';
  icon: string;
  default_unit: string;
  requires_video: boolean;
  created_at: string;
}

export interface TrainingGoal {
  id: string;
  user_id: string;
  workout_type_id: string;
  target_value: number;
  target_unit: string;
  frequency_per_week: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TrainingSession {
  id: string;
  user_id: string;
  workout_type_id: string | null;
  workout_type_name: string;
  category: 'strength' | 'cardio' | 'mobility';
  session_date: string;
  reps: number | null;
  sets: number | null;
  duration_minutes: number | null;
  distance: number | null;
  pace: string | null;
  elevation: number | null;
  calories: number | null;
  heart_rate_avg: number | null;
  media_url: string | null;
  media_type: 'photo' | 'video' | 'strava_screenshot' | null;
  ai_analysis: Record<string, any>;
  form_notes: string | null;
  user_notes: string | null;
  xp_earned: number;
  is_strava_import: boolean;
  created_at: string;
  updated_at: string;
}
