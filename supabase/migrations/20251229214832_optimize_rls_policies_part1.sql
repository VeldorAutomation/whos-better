/*
  # Optimize RLS Policies - Part 1

  ## Changes
    Optimize RLS policies to use `(select auth.uid())` instead of `auth.uid()`
    This prevents re-evaluation of auth functions for each row, improving query performance at scale

  ## Tables Updated
    - profiles
    - daily_goal_instances
    - proofs
    - xp_events
    - users
*/

-- PROFILES table
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own push token" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own push token"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- DAILY_GOAL_INSTANCES table
DROP POLICY IF EXISTS "Users can view own daily goal instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Users can insert own daily goal instances" ON daily_goal_instances;
DROP POLICY IF EXISTS "Users can update own daily goal instances" ON daily_goal_instances;

CREATE POLICY "Users can view own daily goal instances"
  ON daily_goal_instances FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own daily goal instances"
  ON daily_goal_instances FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own daily goal instances"
  ON daily_goal_instances FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- PROOFS table
DROP POLICY IF EXISTS "Users can view own proofs" ON proofs;
DROP POLICY IF EXISTS "Users can insert own proofs" ON proofs;

CREATE POLICY "Users can view own proofs"
  ON proofs FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own proofs"
  ON proofs FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- XP_EVENTS table
DROP POLICY IF EXISTS "Users can view own xp events" ON xp_events;
DROP POLICY IF EXISTS "Users can insert own xp events" ON xp_events;

CREATE POLICY "Users can view own xp events"
  ON xp_events FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own xp events"
  ON xp_events FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- USERS table
DROP POLICY IF EXISTS "Users can view own user record" ON users;
DROP POLICY IF EXISTS "Users can insert own user record" ON users;
DROP POLICY IF EXISTS "Users can update own user record" ON users;

CREATE POLICY "Users can view own user record"
  ON users FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Users can insert own user record"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can update own user record"
  ON users FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);
