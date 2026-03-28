/*
  # Create Training System Schema

  1. New Tables
    - `workout_types`
      - `id` (uuid, primary key)
      - `name` (text, unique) - e.g., pushups, squats, pullups, running, cycling
      - `category` (text) - strength, cardio, mobility
      - `icon` (text) - icon identifier for UI
      - `default_unit` (text) - reps, minutes, km, etc.
      - `requires_video` (boolean) - whether this workout type benefits from video analysis
      - `created_at` (timestamptz)
    
    - `training_goals`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `workout_type_id` (uuid, foreign key to workout_types)
      - `target_value` (numeric) - target reps, distance, duration, etc.
      - `target_unit` (text) - reps, km, minutes, etc.
      - `frequency_per_week` (integer) - how many times per week
      - `active` (boolean, default true)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `training_sessions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `workout_type_id` (uuid, foreign key to workout_types)
      - `workout_type_name` (text) - denormalized for easier querying
      - `category` (text) - strength, cardio, mobility
      - `session_date` (date) - the date of the workout
      - `reps` (integer, nullable) - for strength exercises
      - `sets` (integer, nullable) - for strength exercises
      - `duration_minutes` (integer, nullable) - for cardio/mobility
      - `distance` (numeric, nullable) - for cardio (in km)
      - `pace` (text, nullable) - for running/cycling (e.g., "5:30/km")
      - `elevation` (integer, nullable) - for cardio (in meters)
      - `calories` (integer, nullable) - estimated calories burned
      - `heart_rate_avg` (integer, nullable) - average heart rate
      - `media_url` (text, nullable) - URL to photo/video in storage
      - `media_type` (text, nullable) - photo, video, strava_screenshot
      - `ai_analysis` (jsonb) - AI-generated analysis and metrics
      - `form_notes` (text, nullable) - notes about form quality
      - `user_notes` (text, nullable) - user's personal notes
      - `xp_earned` (integer, default 0) - XP awarded for this session
      - `is_strava_import` (boolean, default false) - whether imported from Strava
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Storage
    - Create `training-videos` bucket for workout media files

  3. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to:
      - Read/insert/update/delete their own training sessions
      - Read/insert/update/delete their own training goals
      - Read all workout types (reference data)

  4. Indexes
    - Index on user_id and session_date for training_sessions
    - Index on workout_type_id for training_sessions
    - Index on user_id for training_goals

  5. Notes
    - workout_types is a reference table with predefined exercise types
    - training_sessions supports both strength (reps/sets) and cardio (distance/duration)
    - AI analysis results stored as JSONB for flexibility
    - Media files stored in Supabase storage bucket
    - Sessions can be linked to daily goal instances for XP tracking
*/

-- Create workout_types reference table
CREATE TABLE IF NOT EXISTS workout_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  category text NOT NULL CHECK (category IN ('strength', 'cardio', 'mobility')),
  icon text NOT NULL DEFAULT 'dumbbell',
  default_unit text NOT NULL,
  requires_video boolean DEFAULT false,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Insert default workout types
INSERT INTO workout_types (name, category, icon, default_unit, requires_video) VALUES
  ('pushups', 'strength', 'activity', 'reps', true),
  ('pullups', 'strength', 'activity', 'reps', true),
  ('squats', 'strength', 'activity', 'reps', true),
  ('deadlifts', 'strength', 'activity', 'reps', true),
  ('bench_press', 'strength', 'activity', 'reps', false),
  ('running', 'cardio', 'activity', 'km', false),
  ('cycling', 'cardio', 'bike', 'km', false),
  ('rowing', 'cardio', 'activity', 'km', false),
  ('jump_rope', 'cardio', 'activity', 'minutes', false),
  ('yoga', 'mobility', 'stretch-horizontal', 'minutes', false),
  ('stretching', 'mobility', 'stretch-horizontal', 'minutes', false),
  ('custom', 'strength', 'dumbbell', 'reps', false)
ON CONFLICT (name) DO NOTHING;

-- Create training_goals table
CREATE TABLE IF NOT EXISTS training_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  workout_type_id uuid REFERENCES workout_types(id) ON DELETE CASCADE NOT NULL,
  target_value numeric NOT NULL CHECK (target_value > 0),
  target_unit text NOT NULL,
  frequency_per_week integer NOT NULL CHECK (frequency_per_week > 0 AND frequency_per_week <= 7),
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(user_id, workout_type_id)
);

-- Create training_sessions table
CREATE TABLE IF NOT EXISTS training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  workout_type_id uuid REFERENCES workout_types(id) ON DELETE SET NULL,
  workout_type_name text NOT NULL,
  category text NOT NULL CHECK (category IN ('strength', 'cardio', 'mobility')),
  session_date date NOT NULL,
  reps integer CHECK (reps >= 0),
  sets integer CHECK (sets >= 0),
  duration_minutes integer CHECK (duration_minutes >= 0),
  distance numeric CHECK (distance >= 0),
  pace text,
  elevation integer CHECK (elevation >= 0),
  calories integer CHECK (calories >= 0),
  heart_rate_avg integer CHECK (heart_rate_avg >= 0),
  media_url text,
  media_type text CHECK (media_type IN ('photo', 'video', 'strava_screenshot')),
  ai_analysis jsonb DEFAULT '{}'::jsonb,
  form_notes text,
  user_notes text,
  xp_earned integer DEFAULT 0,
  is_strava_import boolean DEFAULT false,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE workout_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for workout_types (public read-only reference data)
CREATE POLICY "Anyone can read workout types"
  ON workout_types
  FOR SELECT
  TO authenticated
  USING (true);

-- Policies for training_goals
CREATE POLICY "Users can read own training goals"
  ON training_goals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own training goals"
  ON training_goals
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own training goals"
  ON training_goals
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own training goals"
  ON training_goals
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for training_sessions
CREATE POLICY "Users can read own training sessions"
  ON training_sessions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own training sessions"
  ON training_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own training sessions"
  ON training_sessions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own training sessions"
  ON training_sessions
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_training_goals_user_id ON training_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_training_goals_workout_type ON training_goals(workout_type_id);
CREATE INDEX IF NOT EXISTS idx_training_sessions_user_date ON training_sessions(user_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_training_sessions_workout_type ON training_sessions(workout_type_id);
CREATE INDEX IF NOT EXISTS idx_training_sessions_category ON training_sessions(category);

-- Create function to update training_goals updated_at timestamp
CREATE OR REPLACE FUNCTION update_training_goals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for training_goals
DROP TRIGGER IF EXISTS set_training_goals_updated_at ON training_goals;
CREATE TRIGGER set_training_goals_updated_at
  BEFORE UPDATE ON training_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_training_goals_updated_at();

-- Create function to update training_sessions updated_at timestamp
CREATE OR REPLACE FUNCTION update_training_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for training_sessions
DROP TRIGGER IF EXISTS set_training_sessions_updated_at ON training_sessions;
CREATE TRIGGER set_training_sessions_updated_at
  BEFORE UPDATE ON training_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_training_sessions_updated_at();

-- Create storage bucket for training media
INSERT INTO storage.buckets (id, name, public)
VALUES ('training-videos', 'training-videos', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for training-videos bucket
CREATE POLICY "Users can upload own training media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'training-videos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can read own training media"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'training-videos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own training media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'training-videos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own training media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'training-videos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
