/*
  # Fix Security and Performance Issues
  
  1. Add Missing Foreign Key Indexes
    - Add index on `proofs.user_id`
    - Add index on `training_goals.workout_type_id`
    - Add index on `training_sessions.workout_type_id`
  
  2. Optimize RLS Policies (Auth Initialization)
    - Wrap `auth.uid()` with `(select auth.uid())` to prevent re-evaluation per row
    - Applies to multiple tables: group_messages, direct_messages, challenges, 
      unread_notifications, water_intake, favorite_meals, recipes, recipe_ingredients, meal_plans
  
  3. Remove Unused Indexes
    - Remove indexes that are not being used to reduce overhead
  
  4. Fix Function Search Paths
    - Already handled in previous migrations
*/

-- Add missing foreign key indexes
CREATE INDEX IF NOT EXISTS idx_proofs_user_id ON proofs(user_id);
CREATE INDEX IF NOT EXISTS idx_training_goals_workout_type_id ON training_goals(workout_type_id);
CREATE INDEX IF NOT EXISTS idx_training_sessions_workout_type_id ON training_sessions(workout_type_id);

-- Remove unused indexes
DROP INDEX IF EXISTS idx_goals_display_order;
DROP INDEX IF EXISTS idx_proofs_daily_goal_instance_id;
DROP INDEX IF EXISTS idx_proofs_goal_id;
DROP INDEX IF EXISTS idx_user_achievements_achievement_id;
DROP INDEX IF EXISTS idx_groups_owner_id;
DROP INDEX IF EXISTS idx_direct_messages_is_read;
DROP INDEX IF EXISTS idx_recipes_user;
DROP INDEX IF EXISTS idx_challenge_progress_updates_user_id;
DROP INDEX IF EXISTS idx_challenges_created_by;
DROP INDEX IF EXISTS idx_challenge_participants_user_id;
DROP INDEX IF EXISTS idx_group_messages_is_read;
DROP INDEX IF EXISTS idx_group_messages_proof_id;
DROP INDEX IF EXISTS idx_group_messages_user_id;
DROP INDEX IF EXISTS idx_recipe_ingredients_recipe;
DROP INDEX IF EXISTS idx_meal_plans_user_date;

-- Optimize RLS policies for group_messages
DROP POLICY IF EXISTS "Users can delete own group messages" ON group_messages;
CREATE POLICY "Users can delete own group messages"
  ON group_messages
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Optimize RLS policies for direct_messages
DROP POLICY IF EXISTS "Users can delete own direct messages" ON direct_messages;
CREATE POLICY "Users can delete own direct messages"
  ON direct_messages
  FOR DELETE
  TO authenticated
  USING (sender_id = (select auth.uid()));

-- Optimize RLS policies for challenges
DROP POLICY IF EXISTS "Users can delete challenges they created" ON challenges;
CREATE POLICY "Users can delete challenges they created"
  ON challenges
  FOR DELETE
  TO authenticated
  USING (created_by = (select auth.uid()));

-- Optimize RLS policies for unread_notifications
DROP POLICY IF EXISTS "System can insert notification counts" ON unread_notifications;
DROP POLICY IF EXISTS "Users can update own notification counts" ON unread_notifications;
DROP POLICY IF EXISTS "Users can view own notification counts" ON unread_notifications;

CREATE POLICY "System can insert notification counts"
  ON unread_notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update own notification counts"
  ON unread_notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can view own notification counts"
  ON unread_notifications
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Optimize RLS policies for water_intake
DROP POLICY IF EXISTS "Users can delete own water intake" ON water_intake;
DROP POLICY IF EXISTS "Users can insert own water intake" ON water_intake;
DROP POLICY IF EXISTS "Users can update own water intake" ON water_intake;
DROP POLICY IF EXISTS "Users can view own water intake" ON water_intake;

CREATE POLICY "Users can delete own water intake"
  ON water_intake
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can insert own water intake"
  ON water_intake
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update own water intake"
  ON water_intake
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can view own water intake"
  ON water_intake
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Optimize RLS policies for favorite_meals
DROP POLICY IF EXISTS "Users can delete own favorites" ON favorite_meals;
DROP POLICY IF EXISTS "Users can insert own favorites" ON favorite_meals;
DROP POLICY IF EXISTS "Users can update own favorites" ON favorite_meals;
DROP POLICY IF EXISTS "Users can view own favorites" ON favorite_meals;

CREATE POLICY "Users can delete own favorites"
  ON favorite_meals
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can insert own favorites"
  ON favorite_meals
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update own favorites"
  ON favorite_meals
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can view own favorites"
  ON favorite_meals
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Optimize RLS policies for recipes
DROP POLICY IF EXISTS "Users can delete own recipes" ON recipes;
DROP POLICY IF EXISTS "Users can insert own recipes" ON recipes;
DROP POLICY IF EXISTS "Users can update own recipes" ON recipes;
DROP POLICY IF EXISTS "Users can view own recipes" ON recipes;

CREATE POLICY "Users can delete own recipes"
  ON recipes
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can insert own recipes"
  ON recipes
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update own recipes"
  ON recipes
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can view own recipes"
  ON recipes
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Optimize RLS policies for recipe_ingredients
DROP POLICY IF EXISTS "Users can delete ingredients from own recipes" ON recipe_ingredients;
DROP POLICY IF EXISTS "Users can insert ingredients for own recipes" ON recipe_ingredients;
DROP POLICY IF EXISTS "Users can update ingredients of own recipes" ON recipe_ingredients;
DROP POLICY IF EXISTS "Users can view ingredients of accessible recipes" ON recipe_ingredients;

CREATE POLICY "Users can delete ingredients from own recipes"
  ON recipe_ingredients
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can insert ingredients for own recipes"
  ON recipe_ingredients
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can update ingredients of own recipes"
  ON recipe_ingredients
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can view ingredients of accessible recipes"
  ON recipe_ingredients
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = (select auth.uid())
    )
  );

-- Optimize RLS policies for meal_plans
DROP POLICY IF EXISTS "Users can delete own meal plans" ON meal_plans;
DROP POLICY IF EXISTS "Users can insert own meal plans" ON meal_plans;
DROP POLICY IF EXISTS "Users can update own meal plans" ON meal_plans;
DROP POLICY IF EXISTS "Users can view own meal plans" ON meal_plans;

CREATE POLICY "Users can delete own meal plans"
  ON meal_plans
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can insert own meal plans"
  ON meal_plans
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update own meal plans"
  ON meal_plans
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can view own meal plans"
  ON meal_plans
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));