/*
  # Create Challenges Schema

  1. New Tables
    - `challenges`
      - `id` (uuid, primary key)
      - `chat_id` (uuid, reference to group or direct message pair)
      - `chat_type` (text, 'friend' or 'group')
      - `created_by` (uuid, reference to profiles)
      - `title` (text, e.g., "200 Push-ups in 24h")
      - `exercise_name` (text, e.g., "Push-ups")
      - `target_amount` (numeric, e.g., 200)
      - `target_unit` (text, e.g., "reps", "minutes", "km")
      - `duration_hours` (numeric, challenge duration)
      - `start_time` (timestamptz)
      - `end_time` (timestamptz)
      - `status` (text, 'active', 'completed', 'expired')
      - `created_at` (timestamptz)

    - `challenge_participants`
      - `id` (uuid, primary key)
      - `challenge_id` (uuid, reference to challenges)
      - `user_id` (uuid, reference to profiles)
      - `current_progress` (numeric, default 0)
      - `completed` (boolean, default false)
      - `joined_at` (timestamptz)

    - `challenge_progress_updates`
      - `id` (uuid, primary key)
      - `challenge_id` (uuid, reference to challenges)
      - `user_id` (uuid, reference to profiles)
      - `amount` (numeric, amount added in this update)
      - `video_url` (text, optional video evidence)
      - `notes` (text, optional notes)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage challenges
    - Policies for participants to view and update their progress
*/

CREATE TABLE IF NOT EXISTS challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id text NOT NULL,
  chat_type text NOT NULL CHECK (chat_type IN ('friend', 'group')),
  created_by uuid REFERENCES profiles(user_id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  exercise_name text NOT NULL,
  target_amount numeric NOT NULL,
  target_unit text NOT NULL,
  duration_hours numeric NOT NULL DEFAULT 24,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'expired')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS challenge_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid REFERENCES challenges(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE NOT NULL,
  current_progress numeric DEFAULT 0 NOT NULL,
  completed boolean DEFAULT false NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);

CREATE TABLE IF NOT EXISTS challenge_progress_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid REFERENCES challenges(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL,
  video_url text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_progress_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view challenges in their chats"
  ON challenges FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM challenge_participants
      WHERE challenge_participants.challenge_id = challenges.id
      AND challenge_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view challenges in their chats (anon)"
  ON challenges FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Authenticated users can create challenges"
  ON challenges FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Anon users can create challenges"
  ON challenges FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Challenge creators can update their challenges"
  ON challenges FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can view challenge participants"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM challenge_participants cp2
      WHERE cp2.challenge_id = challenge_participants.challenge_id
      AND cp2.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view challenge participants (anon)"
  ON challenge_participants FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can join challenges"
  ON challenge_participants FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can join challenges (anon)"
  ON challenge_participants FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Users can update their own participation"
  ON challenge_participants FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own participation (anon)"
  ON challenge_participants FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view progress updates"
  ON challenge_progress_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM challenge_participants
      WHERE challenge_participants.challenge_id = challenge_progress_updates.challenge_id
      AND challenge_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view progress updates (anon)"
  ON challenge_progress_updates FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can add their own progress"
  ON challenge_progress_updates FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can add their own progress (anon)"
  ON challenge_progress_updates FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_challenges_chat ON challenges(chat_id, chat_type);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_challenge ON challenge_participants(challenge_id);
CREATE INDEX IF NOT EXISTS idx_challenge_progress_challenge ON challenge_progress_updates(challenge_id);
CREATE INDEX IF NOT EXISTS idx_challenges_status ON challenges(status, end_time);