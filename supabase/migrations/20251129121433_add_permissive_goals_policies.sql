/*
  # Add Permissive Policies for Goals (Mock Auth Support)

  1. Changes
    - Add policies that allow anon users to manage goals
    - This enables the mock auth setup to work properly
    - These policies should be removed when real auth is re-enabled

  2. Security Note
    - TEMPORARY: These policies bypass RLS for development
    - Remove when switching back to Supabase Auth
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view own goals" ON goals;
DROP POLICY IF EXISTS "Users can insert own goals" ON goals;
DROP POLICY IF EXISTS "Users can update own goals" ON goals;
DROP POLICY IF EXISTS "Users can delete own goals" ON goals;

-- Add permissive policies that work with mock auth
CREATE POLICY "Anyone can view goals"
  ON goals FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert goals"
  ON goals FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update goals"
  ON goals FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete goals"
  ON goals FOR DELETE
  USING (true);

-- Do the same for daily_goal_instances
DROP POLICY IF EXISTS "Users can view own instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Users can insert own instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Users can update own instances" ON daily_goal_instances;

CREATE POLICY "Anyone can view instances"
  ON daily_goal_instances FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert instances"
  ON daily_goal_instances FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update instances"
  ON daily_goal_instances FOR UPDATE
  USING (true)
  WITH CHECK (true);
