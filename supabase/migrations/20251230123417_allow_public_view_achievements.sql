/*
  # Allow Public Viewing of User Achievements

  1. Changes
    - Drop existing restrictive SELECT policy on user_achievements
    - Add new policy allowing anyone to view all user achievements
    - Keep INSERT policy restricted to own achievements

  2. Security
    - Users can view achievements of all users (public profile data)
    - Users can only insert their own achievements
*/

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Users can view own achievements" ON user_achievements;

-- Create new policy allowing anyone to view achievements
CREATE POLICY "Anyone can view user achievements"
  ON user_achievements
  FOR SELECT
  USING (true);
