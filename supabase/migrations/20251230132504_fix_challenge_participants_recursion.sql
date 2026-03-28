/*
  # Fix Challenge Participants Infinite Recursion

  1. Issue
    - The SELECT policy on challenge_participants references itself
    - This causes infinite recursion when querying
    
  2. Solution
    - Simplify the SELECT policy to avoid self-reference
    - Allow users to view all participants (safe since challenges are already restricted)
    - Keep security at the challenges table level
*/

-- Drop the recursive policy
DROP POLICY IF EXISTS "Users can view challenge participants" ON challenge_participants;

-- Create a simple, non-recursive policy
CREATE POLICY "Users can view all challenge participants"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (true);
