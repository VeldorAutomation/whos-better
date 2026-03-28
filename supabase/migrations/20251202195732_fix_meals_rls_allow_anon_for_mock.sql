/*
  # Fix RLS Policies to Allow Anon Role for Mock User

  1. Problem
    - Policies only allow "authenticated" role
    - Mock user connects as "anon" role (no real auth session)
    - All operations are blocked

  2. Solution
    - Update policies to allow both "authenticated" and "anon" roles
    - Keep user_id checks to ensure data isolation
    - Allow mock user ID specifically for development

  3. Security Note
    - This is TEMPORARY for development
    - When real auth is enabled, change policies back to "authenticated" only
    - The user_id check still prevents unauthorized access
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can insert own meals" ON meals;
DROP POLICY IF EXISTS "Users can view own meals" ON meals;
DROP POLICY IF EXISTS "Users can update own meals" ON meals;
DROP POLICY IF EXISTS "Users can delete own meals" ON meals;

-- Create new permissive policies for both authenticated and anon roles

-- INSERT policy
CREATE POLICY "Users can insert own meals"
  ON meals
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (
    user_id = '00000000-0000-0000-0000-000000000001'::uuid
    OR auth.uid() = user_id
  );

-- SELECT policy
CREATE POLICY "Users can view own meals"
  ON meals
  FOR SELECT
  TO authenticated, anon
  USING (
    user_id = '00000000-0000-0000-0000-000000000001'::uuid
    OR auth.uid() = user_id
  );

-- UPDATE policy
CREATE POLICY "Users can update own meals"
  ON meals
  FOR UPDATE
  TO authenticated, anon
  USING (
    user_id = '00000000-0000-0000-0000-000000000001'::uuid
    OR auth.uid() = user_id
  )
  WITH CHECK (
    user_id = '00000000-0000-0000-0000-000000000001'::uuid
    OR auth.uid() = user_id
  );

-- DELETE policy
CREATE POLICY "Users can delete own meals"
  ON meals
  FOR DELETE
  TO authenticated, anon
  USING (
    user_id = '00000000-0000-0000-0000-000000000001'::uuid
    OR auth.uid() = user_id
  );
