/*
  # Consolidate Duplicate RLS Policies

  ## Changes
    Consolidate multiple permissive policies to improve security clarity and reduce policy overhead

  ## Tables Updated
    - challenge_participants: Combine duplicate SELECT policies
    - daily_goal_instances: Remove overly permissive "Anyone" policies
    - profiles: Remove redundant policies and consolidate UPDATE policies

  ## Security Improvements
    - Clearer policy intent
    - Reduced policy evaluation overhead
    - Better security posture
*/

-- ============================================================================
-- CHALLENGE_PARTICIPANTS
-- ============================================================================

-- Remove overly permissive anon policy
DROP POLICY IF EXISTS "Anon users can view all participants" ON challenge_participants;

-- Consolidate the two SELECT policies into one that covers both cases
DROP POLICY IF EXISTS "Users can view participants as participant" ON challenge_participants;
DROP POLICY IF EXISTS "Users can view participants of their challenges" ON challenge_participants;

CREATE POLICY "Users can view challenge participants"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (
    -- User is a participant in the challenge
    (select auth.uid()) = user_id
    OR
    -- User created the challenge
    EXISTS (
      SELECT 1 FROM challenges
      WHERE challenges.id = challenge_participants.challenge_id
      AND challenges.created_by = (select auth.uid())
    )
  );

-- ============================================================================
-- DAILY_GOAL_INSTANCES
-- ============================================================================

-- Remove overly permissive "Anyone" policies
DROP POLICY IF EXISTS "Anyone can insert instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Anyone can view instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Anyone can update instances" ON daily_goal_instances;

-- Keep only the user-specific policies (already created in previous migration)
-- Users can view own daily goal instances
-- Users can insert own daily goal instances
-- Users can update own daily goal instances

-- ============================================================================
-- PROFILES
-- ============================================================================

-- Remove redundant "Users can view own profile" since "Authenticated users can view all profiles" covers it
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- Consolidate the two UPDATE policies into one
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own push token" ON profiles;

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
