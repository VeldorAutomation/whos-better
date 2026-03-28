/*
  # Optimize RLS Policies - Part 3

  ## Changes
    Continue optimizing RLS policies to use `(select auth.uid())`

  ## Tables Updated
    - privacy_settings
    - direct_messages
    - nutrition_goals
    - meals
    - user_preferences
*/

-- PRIVACY_SETTINGS table
DROP POLICY IF EXISTS "Users can view own privacy settings" ON privacy_settings;
DROP POLICY IF EXISTS "Users can update own privacy settings" ON privacy_settings;
DROP POLICY IF EXISTS "Users can insert own privacy settings" ON privacy_settings;

CREATE POLICY "Users can view own privacy settings"
  ON privacy_settings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own privacy settings"
  ON privacy_settings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own privacy settings"
  ON privacy_settings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- DIRECT_MESSAGES table
DROP POLICY IF EXISTS "Users can view their messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can send messages to friends" ON direct_messages;
DROP POLICY IF EXISTS "Users can mark received messages as read" ON direct_messages;

CREATE POLICY "Users can view their messages"
  ON direct_messages FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IN (sender_id, receiver_id));

CREATE POLICY "Users can send messages to friends"
  ON direct_messages FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = sender_id);

CREATE POLICY "Users can mark received messages as read"
  ON direct_messages FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = receiver_id)
  WITH CHECK ((select auth.uid()) = receiver_id);

-- NUTRITION_GOALS table
DROP POLICY IF EXISTS "Users can read own nutrition goals" ON nutrition_goals;
DROP POLICY IF EXISTS "Users can insert own nutrition goals" ON nutrition_goals;
DROP POLICY IF EXISTS "Users can update own nutrition goals" ON nutrition_goals;
DROP POLICY IF EXISTS "Users can delete own nutrition goals" ON nutrition_goals;

CREATE POLICY "Users can read own nutrition goals"
  ON nutrition_goals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own nutrition goals"
  ON nutrition_goals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own nutrition goals"
  ON nutrition_goals FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own nutrition goals"
  ON nutrition_goals FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- MEALS table
DROP POLICY IF EXISTS "Users can insert own meals" ON meals;
DROP POLICY IF EXISTS "Users can view own meals" ON meals;
DROP POLICY IF EXISTS "Users can update own meals" ON meals;
DROP POLICY IF EXISTS "Users can delete own meals" ON meals;

CREATE POLICY "Users can insert own meals"
  ON meals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own meals"
  ON meals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own meals"
  ON meals FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own meals"
  ON meals FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- USER_PREFERENCES table
DROP POLICY IF EXISTS "Users can insert own preferences" ON user_preferences;
DROP POLICY IF EXISTS "Users can update own preferences" ON user_preferences;
DROP POLICY IF EXISTS "Users can read own preferences" ON user_preferences;

CREATE POLICY "Users can insert own preferences"
  ON user_preferences FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own preferences"
  ON user_preferences FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can read own preferences"
  ON user_preferences FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);
