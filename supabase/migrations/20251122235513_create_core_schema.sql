/*
  # Winter Arc Self-Improvement Tracker - Core Schema

  1. New Tables
    - `users`
      - `id` (uuid, primary key)
      - `clerk_id` (text, unique) - Clerk authentication ID
      - `created_at` (timestamptz)
    
    - `profiles`
      - `user_id` (uuid, foreign key to users)
      - `username` (text, unique)
      - `avatar_url` (text, nullable)
      - `league` (text) - Rookie, Iron, Bronze, Silver, Gold, Platinum, Onyx, Titan
      - `title` (text, nullable)
      - `level` (integer, default 1)
      - `total_xp` (integer, default 0)
      - `streak_days` (integer, default 0)
      - `streak_boost` (integer, default 0) - 0, 10, or 20
      - `timezone` (text, default 'UTC')
      - `settings` (jsonb) - dedication answers, last seen date, etc.
      - `created_at` (timestamptz)
    
    - `goals`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `category` (text) - physical, nutrition, discipline, custom
      - `type` (text) - pushups, run, calories, reading, etc.
      - `target_value` (numeric)
      - `target_unit` (text) - reps, km, kcal, minutes, etc.
      - `requires_proof` (boolean)
      - `active` (boolean, default true)
      - `created_at` (timestamptz)
    
    - `daily_goal_instances`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `goal_id` (uuid, foreign key to goals)
      - `date` (date) - user's local date
      - `status` (text) - pending, completed, missed
      - `completion_type` (text) - none, manual, proof
      - `earned_xp` (integer, default 0)
      - `created_at` (timestamptz)
    
    - `proofs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `goal_id` (uuid, foreign key to goals)
      - `daily_goal_instance_id` (uuid, foreign key to daily_goal_instances)
      - `kind` (text) - screenshot, photo, video, manual
      - `file_url` (text, nullable)
      - `ai_result` (jsonb)
      - `is_public` (boolean, default false)
      - `shared_to_group_id` (uuid, nullable)
      - `caption` (text, nullable)
      - `created_at` (timestamptz)
    
    - `meals`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `photo_url` (text, nullable)
      - `ai_macros` (jsonb) - AI-generated macros
      - `edited_macros` (jsonb) - User-edited macros
      - `logged_at` (timestamptz)
    
    - `xp_events`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `source` (text) - proof, streak, challenge, flame_bonus
      - `amount` (integer)
      - `meta` (jsonb)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own user record"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  avatar_url text,
  league text DEFAULT 'Rookie' CHECK (league IN ('Rookie','Iron','Bronze','Silver','Gold','Platinum','Onyx','Titan')),
  title text,
  level integer DEFAULT 1,
  total_xp integer DEFAULT 0,
  streak_days integer DEFAULT 0,
  streak_boost integer DEFAULT 0 CHECK (streak_boost IN (0, 10, 20)),
  timezone text DEFAULT 'UTC',
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create goals table
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  category text NOT NULL CHECK (category IN ('physical','nutrition','discipline','custom')),
  type text NOT NULL,
  target_value numeric NOT NULL,
  target_unit text NOT NULL,
  requires_proof boolean DEFAULT false,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goals"
  ON goals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
  ON goals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
  ON goals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
  ON goals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create daily_goal_instances table
CREATE TABLE IF NOT EXISTS daily_goal_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  goal_id uuid REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending','completed','missed')),
  completion_type text DEFAULT 'none' CHECK (completion_type IN ('none','manual','proof')),
  earned_xp integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(goal_id, date)
);

ALTER TABLE daily_goal_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own daily goal instances"
  ON daily_goal_instances FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily goal instances"
  ON daily_goal_instances FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own daily goal instances"
  ON daily_goal_instances FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create proofs table
CREATE TABLE IF NOT EXISTS proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  goal_id uuid REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  daily_goal_instance_id uuid REFERENCES daily_goal_instances(id) ON DELETE CASCADE NOT NULL,
  kind text NOT NULL CHECK (kind IN ('screenshot','photo','video','manual')),
  file_url text,
  ai_result jsonb DEFAULT '{}'::jsonb,
  is_public boolean DEFAULT false,
  shared_to_group_id uuid,
  caption text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE proofs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own proofs"
  ON proofs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own proofs"
  ON proofs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create meals table
CREATE TABLE IF NOT EXISTS meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  photo_url text,
  ai_macros jsonb DEFAULT '{}'::jsonb,
  edited_macros jsonb DEFAULT '{}'::jsonb,
  logged_at timestamptz DEFAULT now()
);

ALTER TABLE meals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meals"
  ON meals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meals"
  ON meals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meals"
  ON meals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meals"
  ON meals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create xp_events table
CREATE TABLE IF NOT EXISTS xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  source text NOT NULL CHECK (source IN ('proof','streak','challenge','flame_bonus')),
  amount integer NOT NULL,
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE xp_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own xp events"
  ON xp_events FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own xp events"
  ON xp_events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_goal_instances_user_date ON daily_goal_instances(user_id, date);
CREATE INDEX IF NOT EXISTS idx_daily_goal_instances_goal_date ON daily_goal_instances(goal_id, date);
CREATE INDEX IF NOT EXISTS idx_proofs_user_id ON proofs(user_id);
CREATE INDEX IF NOT EXISTS idx_meals_user_id ON meals(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_events_user_id ON xp_events(user_id);