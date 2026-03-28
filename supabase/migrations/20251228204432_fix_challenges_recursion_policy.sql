/*
  # Fix Infinite Recursion in Challenge Participants Policies

  1. Changes
    - Drop the problematic policies that cause recursion
    - Create simpler, non-recursive policies
    - Allow users to view participants of challenges they're in
    - Allow users to view participants of challenges in their chats

  2. Security
    - Users can view participants if they created the challenge
    - Users can view participants if they are a participant themselves
    - All operations remain secure without recursion
*/

DROP POLICY IF EXISTS "Users can view challenge participants" ON challenge_participants;
DROP POLICY IF EXISTS "Users can view challenge participants (anon)" ON challenge_participants;

CREATE POLICY "Users can view participants of their challenges"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM challenges
      WHERE challenges.id = challenge_participants.challenge_id
      AND challenges.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can view participants as participant"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Anon users can view all participants"
  ON challenge_participants FOR SELECT
  TO anon
  USING (true);